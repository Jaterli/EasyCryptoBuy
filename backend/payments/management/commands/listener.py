# listener.py - Con verificación de transacciones perdidas al iniciar
import os
import asyncio
import logging
from django.core.management.base import BaseCommand
from django.conf import settings
from web3 import AsyncWeb3, WebSocketProvider
from web3.utils.subscriptions import LogsSubscription
from payments.models import Transaction
from payments.verification import verify_receipt
from asgiref.sync import sync_to_async
from django.utils import timezone
from datetime import timedelta

logger = logging.getLogger(__name__)

class Command(BaseCommand):
    help = 'Escucha eventos de PaymentReceived del contrato'

    def handle(self, *args, **options):
        logger.info("Iniciando listener de eventos...")
        asyncio.run(self.async_handler())

    async def async_handler(self):
        max_retries = 10
        retry_count = 0
        ws_provider_url = os.environ.get('WEB3_WS_PROVIDER')
        
        if not ws_provider_url:
            logger.error("WEB3_WS_PROVIDER no está definido en las variables de entorno.")
            return

        while True:
            try:
                async with AsyncWeb3(WebSocketProvider(ws_provider_url)) as w3:
                    logger.info("Conectado a la blockchain. Configurando contrato...")
                    
                    contract = w3.eth.contract(
                        address=settings.PAYMENT_CONTRACT_ADDRESS,
                        abi=settings.PAYMENT_CONTRACT_ABI
                    )

                    # Verificar transacciones pendientes que puedan haber sido confirmadas
                    await self.check_pending_transactions(w3, contract)

                    subscription = LogsSubscription(
                        address=contract.address,
                        topics=[contract.events.PaymentReceived().topic],
                        handler=lambda ctx: self.handle_payment_event(ctx, contract)
                    )

                    await w3.subscription_manager.subscribe([subscription])
                    logger.info("Escuchando eventos...")
                    retry_count = 0
                    await w3.subscription_manager.handle_subscriptions()

            except Exception as e:
                wait_time = min(60, 2 ** retry_count)
                logger.warning(f"Error: {e}. Reintentando conexión en {wait_time}s...")
                await asyncio.sleep(wait_time)
                retry_count = min(retry_count + 1, max_retries)

    async def check_pending_transactions(self, w3, contract):
        """Verifica transacciones pendientes que podrían haberse confirmado mientras el listener estaba offline"""
        try:
            # Buscar transacciones pendientes con hash que parezca real (no placeholder)
            pending_transactions = await sync_to_async(list)(
                Transaction.objects.filter(
                    status='pending'
                ).exclude(
                    transaction_hash__regex=r'^0x[a-fA-F0-9]{40}$'  # Excluir placeholders que son direcciones de wallet
                )
            )
            
            if not pending_transactions:
                return
                
            logger.info(f"Verificando {len(pending_transactions)} transacciones pendientes...")
            
            for tx in pending_transactions:
                try:
                    # Confirmar solo si la transacción es un pago válido de este pedido
                    receipt = await w3.eth.get_transaction_receipt(tx.transaction_hash)
                    check = verify_receipt(contract, receipt, tx)

                    if check.ok:
                        tx.status = 'confirmed'
                        await sync_to_async(tx.save)(update_fields=['status'])
                        logger.info(f"Transacción {tx.id} verificada on-chain y marcada como confirmed")
                    else:
                        logger.warning(f"Transacción pendiente {tx.id} no confirmada: {check.reason}")
                        
                except Exception as e:
                    logger.debug(f"Error verificando transacción {tx.id}: {e}")
                    
        except Exception as e:
            logger.error(f"Error en check_pending_transactions: {e}")

    async def handle_payment_event(self, context, contract):
        log = context.result
        try:
            event = contract.events.PaymentReceived().process_log(log)
            transaction_id = event['args']['transactionId']
            sender_address = event['args']['sender'].lower()
            tx_hash = '0x' + log['transactionHash'].hex()  

            logger.info(f"Evento recibido: TX Hash {tx_hash}, Transaction ID {transaction_id}, Sender {sender_address}")

            max_retries = 5
            base_delay = 5

            tx = None
            await asyncio.sleep(base_delay)

            for attempt in range(max_retries):
                tx = await sync_to_async(Transaction.objects.filter(id=transaction_id).first)()
                if tx:
                    break
                if attempt == max_retries - 1:
                    logger.error(f"Transacción {transaction_id} no existe")
                    return
                delay = base_delay * (2 ** attempt)
                logger.warning(f"Transacción no encontrada (intento {attempt + 1}/{max_retries}). Reintentando en {delay}s...")
                await asyncio.sleep(delay)

            if tx.status == 'confirmed':
                logger.info(f"Transacción {tx.id} ya confirmada.")
                return
            if tx.status not in ('pending', 'confirming'):
                logger.warning(f"Evento para la transacción {tx.id} en estado '{tx.status}': se ignora")
                return

            hash_in_use = await sync_to_async(
                Transaction.objects.exclude(id=tx.id).filter(transaction_hash=tx_hash).exists
            )()
            if hash_in_use:
                logger.warning(f"El hash {tx_hash} ya está asociado a otra transacción: se ignora")
                return

            # Verificar el pago completo (contrato, pedido, wallet, token e importe)
            receipt = await contract.w3.eth.get_transaction_receipt(tx_hash)
            check = verify_receipt(contract, receipt, tx)
            if not check.ok:
                logger.warning(f"Pago rechazado para la transacción {tx.id} ({tx_hash}): {check.reason}")
                return

            # Actualizar la transacción con el hash real y marcarla como confirmada
            tx.transaction_hash = tx_hash
            tx.status = 'confirmed'
            await sync_to_async(tx.save)(update_fields=['transaction_hash', 'status'])
            
            logger.info(f"Transacción {tx.id} confirmada - Hash actualizado a {tx_hash}")

        except Exception as e:
            logger.error(f"Error procesando evento: {e}", exc_info=True)