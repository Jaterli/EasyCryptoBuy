import json
import time

from django.core.cache import cache
from django.test import RequestFactory, TestCase, override_settings
from eth_account import Account
from eth_account.messages import encode_defunct
from rest_framework.test import APIClient

from config.client_ip import get_client_ip
from users.models import UserProfile


def signed_payload(account, nonce, context="register", timestamp=None, domain="localhost", signer=None):
    message = json.dumps({
        "texto": "Firma de prueba",
        "nonce": nonce,
        "timestamp": timestamp if timestamp is not None else int(time.time() * 1000),  # como Date.now()
        "context": context,
        "domain": domain,
    })
    signature = (signer or account).sign_message(encode_defunct(text=message)).signature.hex()
    return {"wallet_address": account.address, "message": message, "signature": signature}


class WalletSignatureTestBase(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.account = Account.create()

    def nonce(self, address=None):
        response = self.client.get(f"/api/users/get-wallet-nonce/{address or self.account.address}")
        self.assertEqual(response.status_code, 200)
        return response.json()["nonce"]

    def register(self, **kwargs):
        payload = signed_payload(self.account, kwargs.pop("nonce", None) or self.nonce(), **kwargs)
        payload.update({"name": "Ana", "email": "ana@example.com"})
        return self.client.post("/api/users/register-wallet", payload, format="json")


class RegisterWalletTests(WalletSignatureTestBase):
    def test_valid_signature_registers_and_returns_session(self):
        response = self.register()
        self.assertEqual(response.status_code, 200, response.json())
        data = response.json()
        self.assertTrue(data["access_token"] and data["refresh_token"])
        self.assertTrue(UserProfile.objects.filter(wallet_address__iexact=self.account.address).exists())

    def test_without_signature_is_rejected(self):
        response = self.client.post("/api/users/register-wallet", {
            "wallet_address": self.account.address, "name": "Ana", "email": "ana@example.com",
        }, format="json")
        self.assertEqual(response.status_code, 400)
        self.assertFalse(UserProfile.objects.exists())

    def test_signature_from_another_wallet_is_rejected(self):
        response = self.register(signer=Account.create())
        self.assertEqual(response.status_code, 401)
        self.assertFalse(UserProfile.objects.exists())

    def test_login_signature_cannot_be_used_to_register(self):
        self.assertEqual(self.register(context="login").status_code, 400)

    def test_nonce_cannot_be_reused(self):
        nonce = self.nonce()
        self.assertEqual(self.register(nonce=nonce).status_code, 200)
        UserProfile.objects.all().delete()
        self.assertEqual(self.register(nonce=nonce).status_code, 401)

    def test_expired_message_is_rejected(self):
        old_ms = int((time.time() - 600) * 1000)
        self.assertEqual(self.register(timestamp=old_ms).status_code, 400)

    def test_future_message_is_rejected(self):
        future_ms = int((time.time() + 600) * 1000)
        self.assertEqual(self.register(timestamp=future_ms).status_code, 400)

    def test_wallet_already_registered(self):
        self.assertEqual(self.register().status_code, 200)
        self.assertEqual(self.register().status_code, 400)


class WalletAuthTests(WalletSignatureTestBase):
    def setUp(self):
        super().setUp()
        self.assertEqual(self.register().status_code, 200)

    def login(self, **kwargs):
        kwargs.setdefault("context", "login")
        payload = signed_payload(self.account, self.nonce(), **kwargs)
        return self.client.post("/api/users/wallet-auth", payload, format="json")

    def test_valid_login(self):
        response = self.login()
        self.assertEqual(response.status_code, 200, response.json())
        self.assertIn("access_token", response.json())

    def test_expired_login_message_is_rejected(self):
        # Antes nunca caducaba: Date.now() en ms frente a time.time() en segundos
        self.assertEqual(self.login(timestamp=int((time.time() - 600) * 1000)).status_code, 400)

    def test_register_signature_cannot_be_used_to_login(self):
        self.assertEqual(self.login(context="register").status_code, 400)


class RateLimitTests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.address = Account.create().address

    def get_nonce(self, **headers):
        return self.client.get(f"/api/users/get-wallet-nonce/{self.address}", **headers)

    def test_limit_is_per_ip_not_global(self):
        for _ in range(10):
            self.assertEqual(self.get_nonce(REMOTE_ADDR="10.0.0.1").status_code, 200)
        self.assertEqual(self.get_nonce(REMOTE_ADDR="10.0.0.1").status_code, 429)
        # Otro visitante no queda bloqueado
        self.assertEqual(self.get_nonce(REMOTE_ADDR="10.0.0.2").status_code, 200)

    @override_settings(TRUSTED_PROXY_COUNT=1)
    def test_behind_proxy_uses_client_ip(self):
        proxy = {"REMOTE_ADDR": "172.18.0.2"}
        for _ in range(10):
            self.assertEqual(self.get_nonce(HTTP_X_FORWARDED_FOR="203.0.113.5", **proxy).status_code, 200)
        self.assertEqual(self.get_nonce(HTTP_X_FORWARDED_FOR="203.0.113.5", **proxy).status_code, 429)
        # Inventar una IP al principio de la cabecera no sirve para saltarse el límite
        spoofed = "1.2.3.4, 203.0.113.5"
        self.assertEqual(self.get_nonce(HTTP_X_FORWARDED_FOR=spoofed, **proxy).status_code, 429)
        # Otro cliente detrás del mismo proxy sí puede
        self.assertEqual(self.get_nonce(HTTP_X_FORWARDED_FOR="198.51.100.7", **proxy).status_code, 200)


class ClientIpTests(TestCase):
    def request(self, **meta):
        return RequestFactory().get("/", **meta)

    @override_settings(TRUSTED_PROXY_COUNT=0)
    def test_without_proxy_ignores_forwarded_header(self):
        self.assertEqual(get_client_ip(self.request(REMOTE_ADDR="10.0.0.1", HTTP_X_FORWARDED_FOR="1.1.1.1")), "10.0.0.1")

    @override_settings(TRUSTED_PROXY_COUNT=1)
    def test_one_proxy_takes_last_hop(self):
        self.assertEqual(get_client_ip(self.request(REMOTE_ADDR="172.18.0.2", HTTP_X_FORWARDED_FOR="9.9.9.9, 203.0.113.5")), "203.0.113.5")

    @override_settings(TRUSTED_PROXY_COUNT=2)
    def test_two_proxies(self):
        self.assertEqual(get_client_ip(self.request(REMOTE_ADDR="172.18.0.2", HTTP_X_FORWARDED_FOR="203.0.113.5, 104.16.0.1")), "203.0.113.5")
