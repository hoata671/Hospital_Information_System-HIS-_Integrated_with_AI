from datetime import datetime, timezone
from enum import StrEnum
from typing import Any

from motor.motor_asyncio import AsyncIOMotorDatabase
from pymongo import ASCENDING


USER_COLLECTION = "users"


class UserRole(StrEnum):
    PATIENT = "patient"
    DOCTOR = "doctor"
    ADMIN = "admin"


def build_user_document(
    *,
    username: str,
    email: str,
    password_hash: str,
    description: str | None = None,
) -> dict[str, Any]:
    now = datetime.now(timezone.utc)
    return {
        "username": username,
        "email": email,
        "passwordHash": password_hash,
        "role": UserRole.PATIENT.value,
        "status": "active",
        "lastLogin": None,
        "isDeleted": False,
        "description": description or "",
        "createdAt": now,
        "updatedAt": now,
    }


async def ensure_user_indexes(database: AsyncIOMotorDatabase) -> None:
    users = database[USER_COLLECTION]
    await users.create_index([("email", ASCENDING)], unique=True)
    await users.create_index([("username", ASCENDING)], unique=True)
    await users.create_index([("role", ASCENDING), ("status", ASCENDING)])
    await users.create_index([("isDeleted", ASCENDING)])
