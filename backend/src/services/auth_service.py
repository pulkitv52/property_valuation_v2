from __future__ import annotations

import json
import logging
import threading
from pathlib import Path
from typing import Any

from backend.src.config import settings
from backend.src.utils.security import hash_password, verify_password

LOGGER = logging.getLogger(__name__)
FILE_LOCK = threading.Lock()


def get_users_file_path() -> Path:
    """Get the path to users.json, creating parent folders if necessary."""
    users_dir = settings.raw_data_dir
    users_dir.mkdir(parents=True, exist_ok=True)
    return users_dir / 'users.json'


def load_users() -> dict[str, dict[str, Any]]:
    """
    Load users from users.json. If the file does not exist,
    seed it with default admin credentials from the settings.
    """
    users_file = get_users_file_path()
    
    with FILE_LOCK:
        if not users_file.exists():
            # Seed the default admin account securely
            hashed_pw, salt_hex = hash_password(settings.admin_password)
            default_admin = {
                settings.admin_username: {
                    'username': settings.admin_username,
                    'hashed_password': hashed_pw,
                    'salt': salt_hex,
                    'full_name': 'System Administrator',
                    'department': 'Finance IT Division',
                    'role': 'admin'
                }
            }
            try:
                with open(users_file, 'w', encoding='utf-8') as f:
                    json.dump(default_admin, f, indent=4)
                LOGGER.info('Seeded default admin user in %s', users_file)
                return default_admin
            except Exception as exc:
                LOGGER.error('Failed to write default users file: %s', exc)
                return {}

        try:
            with open(users_file, 'r', encoding='utf-8') as f:
                return json.load(f)
        except Exception as exc:
            LOGGER.error('Failed to read users file: %s', exc)
            return {}


def save_users(users: dict[str, dict[str, Any]]) -> bool:
    """Save users dict back to users.json file."""
    users_file = get_users_file_path()
    with FILE_LOCK:
        try:
            with open(users_file, 'w', encoding='utf-8') as f:
                json.dump(users, f, indent=4)
            return True
        except Exception as exc:
            LOGGER.error('Failed to save users file: %s', exc)
            return False


def register_user(
    username: str, 
    password: str, 
    full_name: str, 
    department: str, 
    role: str = 'user'
) -> bool:
    """
    Register a new user with PBKDF2 password hashing.
    Returns True if successful, or False if username is already taken.
    """
    users = load_users()
    normalized_username = username.strip().lower()
    
    if normalized_username in users:
        return False
        
    hashed_pw, salt_hex = hash_password(password)
    users[normalized_username] = {
        'username': username.strip(),  # preserve original casing for display
        'hashed_password': hashed_pw,
        'salt': salt_hex,
        'full_name': full_name.strip(),
        'department': department.strip(),
        'role': role
    }
    
    return save_users(users)


def authenticate_user(username: str, password: str) -> dict[str, Any] | None:
    """
    Authenticate a user against stored credentials in users.json.
    Returns the user dict (excluding secrets) if successful, or None.
    """
    users = load_users()
    normalized_username = username.strip().lower()
    
    if normalized_username not in users:
        return None
        
    user_record = users[normalized_username]
    if verify_password(password, user_record['hashed_password'], user_record['salt']):
        # Return user details without secrets
        return {
            'username': user_record['username'],
            'full_name': user_record['full_name'],
            'department': user_record['department'],
            'role': user_record['role']
        }
        
    return None
