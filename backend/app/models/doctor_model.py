from datetime import datetime, timezone
from typing import Any

from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorDatabase
from pymongo import ASCENDING, TEXT


DOCTOR_COLLECTION = "doctors"


def build_doctor_document(
    *,
    user_id: ObjectId,
    full_name: str,
    specialization: str,
    certificate_id: str,
    department_id: ObjectId,
) -> dict[str, Any]:
    now = datetime.now(timezone.utc)
    return {
        "userId": user_id,
        "fullName": " ".join(full_name.split()),
        "specialization": " ".join(specialization.split()),
        "certificateID": " ".join(certificate_id.split()),
        "departmentId": department_id,
        "createdAt": now,
        "updatedAt": now,
    }


async def ensure_doctor_indexes(database: AsyncIOMotorDatabase) -> None:
    doctors = database[DOCTOR_COLLECTION]
    await doctors.create_index([("userId", ASCENDING)], unique=True)
    await doctors.create_index([("departmentId", ASCENDING)])
    await doctors.create_index([("certificateID", ASCENDING)], unique=True)
    await doctors.create_index([("fullName", TEXT), ("specialization", TEXT)])
