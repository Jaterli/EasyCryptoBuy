import time
import logging
from django.http import JsonResponse
from django.db import transaction
from django.contrib.auth.models import User
from .models import UserProfile
import json
import re
import uuid
from django.core.cache import cache
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework import status
from hexbytes import HexBytes
from web3 import Web3
from eth_account.messages import encode_defunct
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.authentication import JWTAuthentication
from rest_framework_simplejwt.exceptions import InvalidToken, TokenError
from django_ratelimit.decorators import ratelimit
from .serializers import UserProfileSerializer

logger = logging.getLogger(__name__)


SIGNATURE_MAX_AGE_SECONDS = 120
SIGNATURE_MAX_CLOCK_SKEW_SECONDS = 30
ALLOWED_SIGNATURE_DOMAINS = ["localhost", "127.0.0.1", "easycryptobuy.jaterli.com"]


def _too_many_requests():
    return Response({'success': False, 'error': 'Demasiadas peticiones. Inténtalo de nuevo en un minuto.'}, status=429)


def _nonce_cache_key(wallet):
    return f"wallet_nonce_{wallet.lower()}"


def _verify_wallet_signature(wallet, signature, signed_message, expected_context):
    """Verifica que `wallet` firmó `signed_message` con un nonce vigente y para `expected_context`.

    Devuelve None si la firma es válida, o una Response de error. Si es válida, el nonce
    queda consumido y no puede reutilizarse.
    """
    if not all([wallet, signature, signed_message]):
        return Response({'success': False, 'error': 'Missing authentication data'}, status=400)
    if not Web3.is_address(wallet):
        return Response({'success': False, 'error': 'Invalid wallet address'}, status=400)
    wallet = wallet.lower()

    try:
        message_data = json.loads(signed_message)
        texto = message_data.get('texto', '')
        nonce = message_data.get('nonce')
        timestamp = int(message_data.get('timestamp'))
        context = message_data.get('context', 'login')
        domain = message_data.get('domain', '')
    except (json.JSONDecodeError, TypeError, ValueError, AttributeError):
        return Response({'success': False, 'error': 'Message must be valid JSON'}, status=400)
    if not all([texto, nonce, timestamp]):
        return Response({'success': False, 'error': 'Missing required message fields'}, status=400)

    # El frontend envía Date.now() (milisegundos); se aceptan también segundos
    if timestamp > 10**11:
        timestamp //= 1000
    age = int(time.time()) - timestamp
    if age > SIGNATURE_MAX_AGE_SECONDS or age < -SIGNATURE_MAX_CLOCK_SKEW_SECONDS:
        return Response({'success': False, 'error': 'Message expired'}, status=400)

    if context != expected_context:
        return Response({'success': False, 'error': 'Invalid message context'}, status=400)
    if domain and domain not in ALLOWED_SIGNATURE_DOMAINS:
        return Response({'success': False, 'error': 'Unauthorized domain'}, status=403)

    cached_nonce = cache.get(_nonce_cache_key(wallet))
    if not cached_nonce or cached_nonce != nonce:
        return Response({'success': False, 'error': 'Invalid or expired nonce'}, status=401)

    try:
        recovered_addr = Web3().eth.account.recover_message(
            encode_defunct(text=signed_message), signature=HexBytes(signature)
        )
    except Exception:
        return Response({'success': False, 'error': 'Signature verification failed'}, status=401)
    if recovered_addr.lower() != wallet:
        return Response({'success': False, 'error': 'Signature verification failed'}, status=401)

    cache.delete(_nonce_cache_key(wallet))
    return None


def _wallet_tokens(user, wallet):
    refresh = RefreshToken.for_user(user)
    refresh['wallet'] = wallet.lower()
    refresh['auth_type'] = 'wallet'
    return {'access_token': str(refresh.access_token), 'refresh_token': str(refresh)}


@ratelimit(key='ip', rate='10/m', block=False)
@api_view(['GET'])
@permission_classes([AllowAny])
def get_wallet_nonce(request, wallet_address):
    if getattr(request, 'limited', False):
        return _too_many_requests()
    if not Web3.is_address(wallet_address):
        return Response({'error': 'Invalid wallet address'}, status=400)

    nonce = str(uuid.uuid4())
    # Guardar el nonce temporalmente (5 min) asociado a la wallet
    cache.set(_nonce_cache_key(wallet_address), nonce, timeout=300)
    return Response({'nonce': nonce})


@ratelimit(key='ip', rate='10/m', block=False)
@api_view(['POST'])
@permission_classes([AllowAny])
def wallet_auth(request):
    if getattr(request, 'limited', False):
        return _too_many_requests()

    wallet = request.data.get('wallet_address', '')
    try:
        error = _verify_wallet_signature(
            wallet, request.data.get('signature'), request.data.get('message'), expected_context='login'
        )
        if error:
            return error

        try:
            profile = UserProfile.objects.get(wallet_address__iexact=wallet)
        except UserProfile.DoesNotExist:
            return Response({'success': False, 'error': 'Wallet not registered'}, status=401)

        return Response({'success': True, **_wallet_tokens(profile.user, wallet)})

    except Exception as e:
        logger.error(f"Auth error: {str(e)}", exc_info=True)
        return Response({'success': False, 'error': 'Authentication failed'}, status=500)


@api_view(['GET'])
@permission_classes([AllowAny])
def verify_token(request):
    token = request.META.get('HTTP_AUTHORIZATION', '').split('Bearer ')[-1]
    
    if not token:
        logger.error(f"Token no proporcionado.")
        return Response(
            {'valid': False, 'error': 'Token no proporcionado'},
            status=status.HTTP_400_BAD_REQUEST
        )
    try:
        # Validar el token
        auth = JWTAuthentication()
        validated_token = auth.get_validated_token(token)
        user = auth.get_user(validated_token)
        
        # Opcional: Verificar datos adicionales en el token
        wallet = validated_token.get('wallet', '')
        
        return Response({
            'valid': True,
            'user_id': user.id,
            'wallet': wallet,
            'exp': validated_token['exp']  # Tiempo de expiración
        })
        
    except (InvalidToken, TokenError) as e:
        logger.error(f"Token NO válido.")
        return Response(
            {'valid': False, 'error': str(e)},
            status=status.HTTP_401_UNAUTHORIZED
        )


@ratelimit(key='ip', rate='5/m', block=False)
@api_view(['POST'])
@permission_classes([AllowAny])
def register_wallet(request):
    """Registra una wallet. Exige firmar un mensaje con contexto 'register', para
    demostrar que quien registra controla la wallet. Devuelve ya los tokens de sesión."""
    if getattr(request, 'limited', False):
        return _too_many_requests()

    data = request.data
    wallet_address = (data.get('wallet_address') or '').strip()
    name = data.get('name')
    email = data.get('email')

    if not wallet_address:
        return Response({'success': False, 'error': 'La dirección de la wallet es obligatoria.'}, status=400)
    if name is not None and not str(name).strip():
        return Response({'success': False, 'error': 'El nombre no puede estar vacío.'}, status=400)
    if email:
        email_regex = r'^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$'
        if not re.match(email_regex, email):
            return Response({'success': False, 'error': 'El correo electrónico no es válido.'}, status=400)

    error = _verify_wallet_signature(
        wallet_address, data.get('signature'), data.get('message'), expected_context='register'
    )
    if error:
        return error

    if email and UserProfile.objects.filter(email__iexact=email).exists():
        return Response({'success': False, 'error': 'El correo electrónico ya está asociado a otra cuenta.'}, status=400)
    if UserProfile.objects.filter(wallet_address__iexact=wallet_address).exists():
        return Response({'success': False, 'error': 'La wallet ya está asociada a un usuario.'}, status=400)

    try:
        with transaction.atomic():
            user, _ = User.objects.get_or_create(
                username=wallet_address,
                defaults={'email': email} if email else {}
            )
            if name:
                user.first_name = name
                user.save(update_fields=['first_name'])
            UserProfile.objects.create(user=user, wallet_address=wallet_address, name=name, email=email)
    except Exception as e:
        logger.error(f"Error registrando la wallet {wallet_address}: {e}", exc_info=True)
        return Response({'success': False, 'error': 'No se pudo registrar la wallet.'}, status=500)

    return Response({
        'success': True,
        'message': 'Wallet asociada correctamente.',
        **_wallet_tokens(user, wallet_address),
    })


@api_view(["GET"])
@permission_classes([AllowAny])
def check_wallet(request, wallet_address):
    if request.method == 'GET':
        if not wallet_address:
            return JsonResponse({'success': False, 'error': 'La dirección de la wallet es obligatoria.'}, status=400)

        is_registered = UserProfile.objects.filter(wallet_address=wallet_address).exists()
        return JsonResponse({'success': True, 'isRegistered': is_registered})
    return JsonResponse({'success': False, 'error': 'Método no permitido.'}, status=405)


@api_view(['GET', 'PATCH'])
@permission_classes([IsAuthenticated])
def user_profile(request):
    profile = request.user.profile
    
    if request.method == 'GET':
        serializer = UserProfileSerializer(profile)
        return Response(serializer.data)
    
    elif request.method == 'PATCH':
        serializer = UserProfileSerializer(profile, data=request.data, partial=True)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=400)