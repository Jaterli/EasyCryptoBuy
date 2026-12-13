"""Verificación on-chain de los pagos.

Un pedido solo se confirma si su transacción en blockchain:
  1. se ejecutó con éxito y se envió al contrato de pagos,
  2. emitió un evento PaymentReceived del contrato con el id de ese pedido,
  3. la envió la wallet del pedido,
  4. pagó con el token del pedido,
  5. pagó al menos el importe registrado para el pedido.

Toda confirmación (update_transaction, listener y check_pending_transactions)
debe pasar por aquí, para que no haya caminos que confirmen sin comprobar.
"""
from dataclasses import dataclass
from decimal import ROUND_DOWN, Decimal

from django.conf import settings
from web3.logs import DISCARD

ZERO_ADDRESS = "0x0000000000000000000000000000000000000000"

# Decimales con los que el frontend convierte el importe a unidades del token
TOKEN_DECIMALS = {
    "ETH": 18,
    "USDT": 6,
    "USDC": 6,
    "LINK": 18,
}


@dataclass
class PaymentCheck:
    ok: bool
    reason: str = ""


def _lower(value) -> str:
    return str(value or "").lower()


def expected_token_address(token: str) -> str | None:
    """Dirección del token en el contrato; ETH se registra como address(0)."""
    if token == "ETH":
        return ZERO_ADDRESS
    address = settings.TOKEN_ADDRESSES.get(token)
    return _lower(address) if address else None


def required_units(amount, token: str) -> int:
    """Importe mínimo, en unidades del token, que debe recibir el contrato."""
    decimals = TOKEN_DECIMALS[token]
    units = Decimal(str(amount)) * (Decimal(10) ** decimals)
    # El frontend trunca a los decimales del token al convertir: hacemos lo mismo
    return int(units.to_integral_value(rounding=ROUND_DOWN))


def check_payment(tx, receipt, events, contract_address: str) -> PaymentCheck:
    """Comprueba un recibo y sus eventos PaymentReceived ya decodificados contra un pedido."""
    if receipt is None:
        return PaymentCheck(False, "Transacción no encontrada en la blockchain")
    if receipt.get("status") != 1:
        return PaymentCheck(False, "La transacción falló en la blockchain")

    contract = _lower(contract_address)
    if _lower(receipt.get("to")) != contract:
        return PaymentCheck(False, "La transacción no se envió al contrato de pagos")

    if tx.token not in TOKEN_DECIMALS:
        return PaymentCheck(False, f"Token no soportado: {tx.token}")
    token_address = expected_token_address(tx.token)
    if not token_address:
        return PaymentCheck(False, f"Dirección del token {tx.token} no configurada")

    order_events = [
        e for e in events
        if _lower(e.get("address")) == contract and int(e["args"]["transactionId"]) == tx.id
    ]
    if not order_events:
        return PaymentCheck(False, "La transacción no contiene un pago para este pedido")

    minimum = required_units(tx.amount, tx.token)
    for event in order_events:
        args = event["args"]
        if _lower(args["sender"]) != _lower(tx.wallet_address):
            continue
        if _lower(args["token"]) != token_address:
            continue
        if int(args["amount"]) < minimum:
            continue
        return PaymentCheck(True)

    return PaymentCheck(
        False,
        "El pago no coincide con el pedido (wallet, token o importe insuficiente)",
    )


def verify_receipt(contract, receipt, tx) -> PaymentCheck:
    """Decodifica los eventos del recibo con el contrato (síncrono o asíncrono) y verifica el pago."""
    if receipt is None:
        return PaymentCheck(False, "Transacción no encontrada en la blockchain")
    events = contract.events.PaymentReceived().process_receipt(receipt, errors=DISCARD)
    return check_payment(tx, receipt, events, contract.address)
