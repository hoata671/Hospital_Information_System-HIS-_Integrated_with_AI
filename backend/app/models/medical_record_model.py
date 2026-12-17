from datetime import datetime, timezone
from typing import Any

from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorDatabase
from pymongo import ASCENDING, DESCENDING, TEXT


MEDICAL_RECORD_COLLECTION = "medical_records"


def _clean_text(value: str) -> str:
    return " ".join(value.split())


def build_medical_record_document(
    *,
    patient_id: ObjectId,
    doctor_id: ObjectId,
    appointment_id: ObjectId,
    symptoms: str,
    diagnosis: str,
    treatment_plan: str,
    prescription: str,
    notes: str,
) -> dict[str, Any]:
    now = datetime.now(timezone.utc)
    return {
        "patientId": patient_id,
        "doctorId": doctor_id,
        "appointmentId": appointment_id,
        "symptoms": _clean_text(symptoms),
        "diagnosis": _clean_text(diagnosis),
        "treatmentPlan": _clean_text(treatment_plan),
        "prescription": _clean_text(prescription),
        "notes": _clean_text(notes),
        "createdAt": now,
        "updatedAt": now,
    }


async def ensure_medical_record_indexes(database: AsyncIOMotorDatabase) -> None:
    records = database[MEDICAL_RECORD_COLLECTION]
    await records.create_index([("patientId", ASCENDING), ("createdAt", DESCENDING)])
    await records.create_index([("doctorId", ASCENDING), ("createdAt", DESCENDING)])
    await records.create_index([("appointmentId", ASCENDING)], unique=True)
    await records.create_index(
        [
            ("symptoms", TEXT),
            ("diagnosis", TEXT),
            ("treatmentPlan", TEXT),
            ("prescription", TEXT),
            ("notes", TEXT),
        ]
    )
