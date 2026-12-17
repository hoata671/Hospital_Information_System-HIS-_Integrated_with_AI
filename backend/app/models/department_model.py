from datetime import datetime, timezone
from typing import Any

from motor.motor_asyncio import AsyncIOMotorDatabase
from pymongo import ASCENDING, TEXT


DEPARTMENT_COLLECTION = "departments"


def build_department_document(
    *,
    name: str,
    description: str,
    location: str,
    status: str = "active",
) -> dict[str, Any]:
    now = datetime.now(timezone.utc)
    return {
        "name": " ".join(name.split()),
        "description": " ".join(description.split()),
        "location": " ".join(location.split()),
        "status": status,
        "createdAt": now,
        "updatedAt": now,
    }


async def ensure_department_indexes(database: AsyncIOMotorDatabase) -> None:
    departments = database[DEPARTMENT_COLLECTION]
    await departments.create_index([("name", ASCENDING)], unique=True)
    await departments.create_index([("status", ASCENDING)])
    await departments.create_index([("name", TEXT), ("description", TEXT), ("location", TEXT)])
