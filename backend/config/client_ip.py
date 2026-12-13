"""IP real del cliente para el rate limiting (django-ratelimit)."""
from django.conf import settings


def get_client_ip(request):
    """Devuelve la IP del cliente.

    Detrás de un proxy inverso, REMOTE_ADDR es la IP del proxy y todos los visitantes
    compartirían el mismo límite. Con TRUSTED_PROXY_COUNT proxies de confianza delante,
    la IP del cliente es la entrada de X-Forwarded-For que añadió el más externo de ellos.
    No se usa la primera entrada, porque el cliente puede escribirla a su antojo.
    """
    trusted = int(getattr(settings, "TRUSTED_PROXY_COUNT", 0) or 0)
    forwarded = request.META.get("HTTP_X_FORWARDED_FOR", "")
    if trusted > 0 and forwarded:
        hops = [ip.strip() for ip in forwarded.split(",") if ip.strip()]
        if len(hops) >= trusted:
            return hops[-trusted]
        if hops:
            return hops[0]
    return request.META.get("REMOTE_ADDR", "")
