from __future__ import annotations

import base64
import hashlib
import hmac
import json
import secrets
import time
from typing import Any


def base64url_encode(data: bytes) -> str:
    """Encode bytes to a Base64Url string (without padding and URL-safe)."""
    return base64.urlsafe_b64encode(data).decode('utf-8').rstrip('=')


def base64url_decode(data: str) -> bytes:
    """Decode a Base64Url string back to bytes, adding required padding."""
    padding = '=' * (4 - (len(data) % 4)) if len(data) % 4 != 0 else ''
    return base64.urlsafe_b64decode(data + padding)


def sign_jwt(payload: dict[str, Any], secret: str) -> str:
    """
    Generate an HS256 JWT token using built-in hmac and hashlib modules.
    
    Format: header_b64.payload_b64.signature_b64
    """
    header = {'alg': 'HS256', 'typ': 'JWT'}
    header_json = json.dumps(header, separators=(',', ':')).encode('utf-8')
    payload_json = json.dumps(payload, separators=(',', ':')).encode('utf-8')
    
    header_b64 = base64url_encode(header_json)
    payload_b64 = base64url_encode(payload_json)
    
    signature_input = f'{header_b64}.{payload_b64}'.encode('utf-8')
    signature = hmac.new(secret.encode('utf-8'), signature_input, hashlib.sha256).digest()
    signature_b64 = base64url_encode(signature)
    
    return f'{header_b64}.{payload_b64}.{signature_b64}'


def verify_jwt(token: str, secret: str) -> dict[str, Any] | None:
    """
    Verify an HS256 JWT token signature and expiration.
    Returns the payload dict if valid, or None if invalid/expired.
    """
    try:
        parts = token.split('.')
        if len(parts) != 3:
            return None
        
        header_b64, payload_b64, signature_b64 = parts
        signature_input = f'{header_b64}.{payload_b64}'.encode('utf-8')
        
        # Verify HMAC signature (prevent timing attacks)
        expected_sig = hmac.new(secret.encode('utf-8'), signature_input, hashlib.sha256).digest()
        expected_sig_b64 = base64url_encode(expected_sig)
        
        if not hmac.compare_digest(signature_b64, expected_sig_b64):
            return None
        
        payload_bytes = base64url_decode(payload_b64)
        payload = json.loads(payload_bytes.decode('utf-8'))
        
        # Verify expiration
        if 'exp' in payload and payload['exp'] < time.time():
            return None
            
        return payload
    except Exception:
        return None


def hash_password(password: str, salt_hex: str | None = None) -> tuple[str, str]:
    """
    Hash a password using PBKDF2-HMAC-SHA256 with 100,000 iterations.
    Returns (hashed_password_hex, salt_hex).
    """
    if salt_hex is None:
        salt = secrets.token_bytes(16)
    else:
        salt = bytes.fromhex(salt_hex)
        
    key = hashlib.pbkdf2_hmac(
        hash_name='sha256',
        password=password.encode('utf-8'),
        salt=salt,
        iterations=100000
    )
    return key.hex(), salt.hex()


def verify_password(password: str, hashed_password_hex: str, salt_hex: str) -> bool:
    """
    Verify a password by checking its pbkdf2 hash against the stored hash.
    Uses hmac.compare_digest to prevent timing attacks.
    """
    new_hashed_hex, _ = hash_password(password, salt_hex)
    return hmac.compare_digest(new_hashed_hex, hashed_password_hex)
