"""Create or update an admin user.

Usage:
    python -m app.scripts.create_admin               # interactive prompts
    python -m app.scripts.create_admin --username u --password p
"""
from __future__ import annotations

import argparse
import getpass
import sys

from app.core.db import SessionLocal
from app.core.security import hash_password
from app.repositories.admin_repo import AdminRepository


def main() -> int:
    parser = argparse.ArgumentParser(description="Create or update an admin user")
    parser.add_argument("--username", help="Admin username")
    parser.add_argument("--password", help="Admin password (omit to be prompted)")
    args = parser.parse_args()

    username = args.username or input("Username: ").strip()
    password = args.password or getpass.getpass("Password: ")

    if not username or not password:
        print("Username and password are required.", file=sys.stderr)
        return 1

    with SessionLocal() as db:
        repo = AdminRepository(db)
        existing = repo.get_by_username(username)
        if existing:
            existing.password_hash = hash_password(password)
            db.commit()
            print(f"Updated password for admin '{username}'.")
        else:
            repo.create(username=username, password_hash=hash_password(password))
            db.commit()
            print(f"Created admin '{username}'.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
