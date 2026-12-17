from datetime import datetime, timezone
from typing import Any

from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorDatabase
from pymongo import ASCENDING


PATIENT_COLLECTION = "patients"


def build_patient_document(
    *,
    user_id: ObjectId,
    full_name: str,
    dob: datetime | None = None,
    gender: str | None = None,
    phone_number: str | None = None,
    address: str | None = None,
    description: str | None = None,
    medical_records: str | None = None,
) -> dict[str, Any]:
    now = datetime.now(timezone.utc)
    return {
        "userId": user_id,
        "fullName": full_name,
        "dob": dob,
        "gender": gender or "",
        "phoneNumber": phone_number or "",
        "address": address or "",
        "description": description or "",
        "medical_records_Id": medical_records or "",
        "createdAt": now,
        "updatedAt": now,
    }


async def ensure_patient_indexes(database: AsyncIOMotorDatabase) -> None:
    patients = database[PATIENT_COLLECTION]
    await patients.create_index([("userId", ASCENDING)], unique=True)
