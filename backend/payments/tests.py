from decimal import Decimal
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

from django.contrib.auth.models import User
from django.db.models import F
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from company.models import Product
from payments.models import Transaction
from payments.verification import PaymentCheck, check_payment, required_units
from users.models import UserProfile

CONTRACT = "0x1111111111111111111111111111111111111111"
WALLET = "0xAbCdEf0000000000000000000000000000000001"
OTHER_WALLET = "0x2222222222222222222222222222222222222222"
USDC = "0x94a9D9AC8a22534E3FaCa9F4e7F2E2cf85d5E4C8"
ZERO = "0x0000000000000000000000000000000000000000"
TOKENS = {"USDC": USDC, "USDT": "0x3333333333333333333333333333333333333333",
          "LINK": "0x4444444444444444444444444444444444444444", "ETH": ZERO}


def make_tx(**kwargs):
    data = {"id": 7, "wallet_address": WALLET, "token": "USDC", "amount": Decimal("12.5")}
    data.update(kwargs)
    return SimpleNamespace(**data)


def make_event(tx_id=7, sender=WALLET, token=USDC, amount=12_500_000, address=CONTRACT):
    return {"address": address, "args": {"transactionId": tx_id, "sender": sender, "token": token, "amount": amount}}


def make_receipt(status=1, to=CONTRACT):
    return {"status": status, "to": to}


@override_settings(TOKEN_ADDRESSES=TOKENS)
class CheckPaymentTests(TestCase):
    def check(self, tx=None, receipt=None, events=None):
        return check_payment(
            tx or make_tx(),
            make_receipt() if receipt is None else receipt,
            [make_event()] if events is None else events,
            CONTRACT,
        )

    def test_valid_token_payment(self):
        self.assertTrue(self.check().ok)

    def test_overpayment_is_accepted(self):
        self.assertTrue(self.check(events=[make_event(amount=13_000_000)]).ok)

    def test_valid_eth_payment(self):
        tx = make_tx(token="ETH", amount=Decimal("0.005"))
        self.assertTrue(self.check(tx=tx, events=[make_event(token=ZERO, amount=5 * 10**15)]).ok)

    def test_addresses_compared_case_insensitively(self):
        event = make_event(sender=WALLET.lower(), token=USDC.upper().replace("0X", "0x"))
        self.assertTrue(self.check(events=[event]).ok)

    def test_insufficient_amount_is_rejected(self):
        # 1 unidad menos de lo registrado
        self.assertFalse(self.check(events=[make_event(amount=12_499_999)]).ok)

    def test_dust_payment_is_rejected(self):
        self.assertFalse(self.check(events=[make_event(amount=1)]).ok)

    def test_payment_for_another_order_is_rejected(self):
        self.assertFalse(self.check(events=[make_event(tx_id=8)]).ok)

    def test_payment_from_another_wallet_is_rejected(self):
        self.assertFalse(self.check(events=[make_event(sender=OTHER_WALLET)]).ok)

    def test_payment_with_another_token_is_rejected(self):
        self.assertFalse(self.check(events=[make_event(token=TOKENS["USDT"])]).ok)

    def test_event_from_another_contract_is_rejected(self):
        self.assertFalse(self.check(events=[make_event(address=OTHER_WALLET)]).ok)

    def test_transaction_not_sent_to_contract_is_rejected(self):
        # p. ej. una transferencia de 0 ETH a uno mismo
        self.assertFalse(self.check(receipt=make_receipt(to=WALLET), events=[]).ok)

    def test_failed_transaction_is_rejected(self):
        self.assertFalse(self.check(receipt=make_receipt(status=0)).ok)

    def test_missing_receipt_is_rejected(self):
        self.assertFalse(check_payment(make_tx(), None, [], CONTRACT).ok)

    def test_no_payment_event_is_rejected(self):
        self.assertFalse(self.check(events=[]).ok)


class RequiredUnitsTests(TestCase):
    def test_truncates_like_the_frontend(self):
        self.assertEqual(required_units(Decimal("1.2345678"), "USDC"), 1_234_567)
        self.assertEqual(required_units(Decimal("0.000000000000000001"), "ETH"), 1)


class PaymentViewsTestBase(TestCase):
    def setUp(self):
        user = User.objects.create_user(username=WALLET, password="x")
        UserProfile.objects.create(user=user, wallet_address=WALLET, name="Test", email="t@example.com")
        self.product = Product.objects.create(name="Martillo", amount_usd=Decimal("10.00"), stock_quantity=5)
        self.client = APIClient()
        self.client.force_authenticate(user=user)

        web3_patch = patch("payments.views.Web3")
        self.web3_cls = web3_patch.start()
        self.addCleanup(web3_patch.stop)
        self.web3 = self.web3_cls.return_value
        self.web3.is_connected.return_value = True


@override_settings(WEB3_PROVIDER="http://rpc.test", TOKEN_ADDRESSES=TOKENS, PAYMENT_PRICE_TOLERANCE="0.02")
class RegisterTransactionTests(PaymentViewsTestBase):
    def register(self, amount, quantity=2, token="USDC"):
        return self.client.post("/api/payments/register-transaction", {
            "wallet_address": WALLET, "amount": amount, "token": token,
            "cart_items": [{"product_id": self.product.id, "quantity": quantity}],
        }, format="json")

    @patch("payments.views.get_token_price_usd", return_value=1.0)
    def test_accepts_amount_that_covers_total(self, _):
        response = self.register("20")
        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(Transaction.objects.get().amount, Decimal("20"))

    @patch("payments.views.get_token_price_usd", return_value=1.0)
    def test_accepts_amount_within_price_tolerance(self, _):
        self.assertEqual(self.register("19.7").status_code, 200)

    @patch("payments.views.get_token_price_usd", return_value=1.0)
    def test_rejects_amount_below_total(self, _):
        response = self.register("1")
        self.assertEqual(response.status_code, 400)
        self.assertEqual(Transaction.objects.count(), 0)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 5)

    @patch("payments.views.get_token_price_usd", return_value=2000.0)
    def test_eth_amount_uses_backend_price(self, _):
        self.assertEqual(self.register("0.0001", token="ETH").status_code, 400)  # 0,20 USD
        self.assertEqual(self.register("0.01", token="ETH").status_code, 200)    # 20 USD

    @patch("payments.views.get_token_price_usd", return_value=1.0)
    def test_rejects_invalid_quantity(self, _):
        for quantity in (0, -1, "2", 1.5):
            self.assertEqual(self.register("20", quantity=quantity).status_code, 400, quantity)

    @patch("payments.views.get_token_price_usd", return_value=1.0)
    def test_rejects_unsupported_token(self, _):
        self.assertEqual(self.register("20", token="DOGE").status_code, 400)

    def test_fails_closed_when_price_unavailable(self):
        from payments._services.coingecko import CoinGeckoServiceError
        with patch("payments.views.get_token_price_usd", side_effect=CoinGeckoServiceError("down")):
            self.assertEqual(self.register("20").status_code, 503)
        self.assertEqual(Transaction.objects.count(), 0)


@override_settings(WEB3_PROVIDER="http://rpc.test", PAYMENT_CONTRACT_ADDRESS=CONTRACT)
class UpdateTransactionTests(PaymentViewsTestBase):
    REAL_HASH = "0x" + "ab" * 32

    def setUp(self):
        super().setUp()
        self.tx = Transaction.objects.create(
            wallet_address=WALLET, amount=Decimal("20"), amount_usd=Decimal("20"),
            transaction_hash=WALLET, token="USDC", status="pending",
        )
        self.web3.eth.get_transaction_receipt.return_value = MagicMock()

    def update(self, amount="20", token="USDC"):
        return self.client.put(f"/api/payments/update-transaction/{self.tx.id}", {
            "wallet_address": WALLET, "amount": amount, "token": token, "transaction_hash": self.REAL_HASH,
        }, format="json")

    @patch("payments.views.verify_receipt", return_value=PaymentCheck(False, "importe insuficiente"))
    def test_rejects_unverified_payment(self, _):
        response = self.update()
        self.assertEqual(response.status_code, 400)
        self.tx.refresh_from_db()
        self.assertEqual(self.tx.transaction_hash, WALLET)

    @patch("payments.views.verify_receipt", return_value=PaymentCheck(True))
    def test_attaches_hash_of_verified_payment(self, _):
        self.assertEqual(self.update().status_code, 200)
        self.tx.refresh_from_db()
        self.assertEqual(self.tx.transaction_hash, self.REAL_HASH)

    @patch("payments.views.verify_receipt", return_value=PaymentCheck(True))
    def test_client_cannot_lower_amount_or_change_token(self, verify):
        self.update(amount="0.000001", token="LINK")
        self.tx.refresh_from_db()
        self.assertEqual(self.tx.amount, Decimal("20"))
        self.assertEqual(self.tx.token, "USDC")
        # La verificación se hace con el importe y token registrados
        checked_tx = verify.call_args.args[2]
        self.assertEqual(checked_tx.amount, Decimal("20"))
        self.assertEqual(checked_tx.token, "USDC")


@override_settings(TOKEN_ADDRESSES=TOKENS)
class VerifyReceiptDecodingTests(TestCase):
    """verify_receipt con un log PaymentReceived codificado con el ABI real del contrato."""

    def setUp(self):
        from django.conf import settings
        from web3 import Web3
        self.contract = Web3().eth.contract(
            address=Web3.to_checksum_address(CONTRACT), abi=settings.PAYMENT_CONTRACT_ABI
        )

    def receipt(self, amount, tx_id=7):
        from eth_abi import encode
        from hexbytes import HexBytes
        log = {
            "address": self.contract.address, "logIndex": 0, "transactionIndex": 0, "blockNumber": 1,
            "transactionHash": HexBytes("0x" + "ab" * 32), "blockHash": HexBytes("0x" + "cd" * 32),
            "topics": [
                HexBytes(self.contract.events.PaymentReceived().topic),
                HexBytes(encode(["address"], [WALLET])),
                HexBytes(encode(["uint256"], [tx_id])),
            ],
            "data": HexBytes(encode(["uint256", "address", "string"], [amount, USDC, "USDC"])),
        }
        return {"status": 1, "to": self.contract.address, "logs": [log]}

    def test_decodes_and_accepts_valid_payment(self):
        from payments.verification import verify_receipt
        self.assertTrue(verify_receipt(self.contract, self.receipt(12_500_000), make_tx()).ok)

    def test_decodes_and_rejects_dust_payment(self):
        from payments.verification import verify_receipt
        self.assertFalse(verify_receipt(self.contract, self.receipt(1), make_tx()).ok)


@override_settings(WEB3_PROVIDER="http://rpc.test", PAYMENT_CONTRACT_ADDRESS=CONTRACT, TOKEN_ADDRESSES=TOKENS)
class OwnershipPermissionTests(PaymentViewsTestBase):
    """Un cliente solo puede ver, crear, modificar, borrar y facturar sus propios pedidos."""

    def setUp(self):
        super().setUp()
        other = User.objects.create_user(username=OTHER_WALLET, password="x")
        UserProfile.objects.create(user=other, wallet_address=OTHER_WALLET, name="Otro", email="o@example.com")
        self.other_tx = Transaction.objects.create(
            wallet_address=OTHER_WALLET, amount=Decimal("20"), amount_usd=Decimal("20"),
            transaction_hash="0x" + "cd" * 32, token="USDC", status="pending",
        )
        self.own_tx = Transaction.objects.create(
            wallet_address=WALLET.lower(), amount=Decimal("20"), amount_usd=Decimal("20"),
            transaction_hash="0x" + "ef" * 32, token="USDC", status="confirmed",
        )

    def test_cannot_register_order_for_another_wallet(self):
        response = self.client.post("/api/payments/register-transaction", {
            "wallet_address": OTHER_WALLET, "amount": "20", "token": "USDC",
            "cart_items": [{"product_id": self.product.id, "quantity": 1}],
        }, format="json")
        self.assertEqual(response.status_code, 403)

    def test_cannot_update_another_users_order(self):
        response = self.client.put(f"/api/payments/update-transaction/{self.other_tx.id}", {
            "wallet_address": WALLET, "amount": "20", "token": "USDC", "transaction_hash": "0x" + "12" * 32,
        }, format="json")
        self.assertEqual(response.status_code, 404)

    def test_cannot_delete_another_users_order(self):
        response = self.client.delete(f"/api/payments/delete-transaction/{self.other_tx.id}")
        self.assertEqual(response.status_code, 404)
        self.assertTrue(Transaction.objects.filter(id=self.other_tx.id).exists())

    def test_lists_only_own_transactions(self):
        self.assertEqual(self.client.get(f"/api/payments/get-transactions-by-wallet/{OTHER_WALLET}").status_code, 403)
        response = self.client.get(f"/api/payments/get-transactions-by-wallet/{WALLET}")
        self.assertEqual(response.status_code, 200)
        ids = [t["id"] for t in response.json()["transactions"]]
        self.assertEqual(ids, [self.own_tx.id])  # dirección en otra capitalización: también es suya

    def test_cannot_read_another_users_order_items_or_detail(self):
        self.assertEqual(self.client.get(f"/api/payments/get-transaction-order-items/{self.other_tx.id}").status_code, 404)
        self.assertEqual(self.client.get(f"/api/payments/get-transaction-detail/{self.other_tx.transaction_hash}").status_code, 404)
        self.assertEqual(self.client.get(f"/api/payments/get-transaction-detail/{self.own_tx.transaction_hash}").status_code, 200)

    def test_invoice_requires_session_and_ownership(self):
        url = "/api/payments/generate-invoice/{}"
        self.assertEqual(APIClient().get(url.format(self.own_tx.id)).status_code, 401)
        self.assertEqual(self.client.get(url.format(self.other_tx.id)).status_code, 404)
        response = self.client.get(url.format(self.own_tx.id))
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["Content-Type"], "application/pdf")

    def test_staff_can_download_any_invoice(self):
        staff = User.objects.create_user(username="admin", password="x", is_staff=True)
        client = APIClient()
        client.force_authenticate(user=staff)
        self.assertEqual(client.get(f"/api/payments/generate-invoice/{self.other_tx.id}").status_code, 200)


class CompanyDashboardPermissionTests(TestCase):
    def test_dashboard_requires_admin(self):
        self.assertEqual(APIClient().get("/api/company/company-dashboard").status_code, 401)
        customer = User.objects.create_user(username=WALLET, password="x")
        client = APIClient()
        client.force_authenticate(user=customer)
        self.assertEqual(client.get("/api/company/company-dashboard").status_code, 403)
        staff = User.objects.create_user(username="admin", password="x", is_staff=True)
        client.force_authenticate(user=staff)
        self.assertEqual(client.get("/api/company/company-dashboard").status_code, 200)


@override_settings(WEB3_PROVIDER="http://rpc.test", TOKEN_ADDRESSES=TOKENS, PAYMENT_PRICE_TOLERANCE="0.02")
class StockReservationTests(PaymentViewsTestBase):
    def register(self, quantity):
        return self.client.post("/api/payments/register-transaction", {
            "wallet_address": WALLET, "amount": str(10 * quantity), "token": "USDC",
            "cart_items": [{"product_id": self.product.id, "quantity": quantity}],
        }, format="json")

    @patch("payments.views.get_token_price_usd", return_value=1.0)
    def test_reserves_stock(self, _):
        self.assertEqual(self.register(2).status_code, 200)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 3)

    def test_stock_sold_meanwhile_is_not_oversold(self):
        """Otra compra se lleva el stock entre la comprobación inicial y la reserva."""
        def sell_out_meanwhile(_token):
            Product.objects.filter(id=self.product.id).update(stock_quantity=1)
            return 1.0

        with patch("payments.views.get_token_price_usd", side_effect=sell_out_meanwhile):
            response = self.register(2)
        self.assertEqual(response.status_code, 400)
        self.assertIn("Disponible: 1", response.json()["message"])
        self.assertEqual(Transaction.objects.count(), 0)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 1)

    @patch("payments.views.get_token_price_usd", return_value=1.0)
    def test_deleting_pending_order_restores_stock(self, _):
        tx_id = self.register(2).json()["transaction_id"]
        Product.objects.filter(id=self.product.id).update(stock_quantity=F("stock_quantity") - 1)  # otra venta
        self.assertEqual(self.client.delete(f"/api/payments/delete-transaction/{tx_id}").status_code, 200)
        self.product.refresh_from_db()
        self.assertEqual(self.product.stock_quantity, 4)  # 5 - 2 - 1 + 2
