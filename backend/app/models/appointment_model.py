from datetime import datetime, timezone
from enum import StrEnum
from typing import Any

from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorDatabase
from pymongo import ASCENDING


APPOINTMENT_COLLECTION = "appointments"


class AppointmentStatus(StrEnum):
    SCHEDULED = "scheduled"
    CONFIRMED = "confirmed"
    COMPLETED = "completed"
    CANCELLED = "cancelled"
    RESCHEDULED = "rescheduled"
    IN_PROGRESS = "in_progress"


def build_appointment_document(
    *,
    patient_id: ObjectId,
    doctor_id: ObjectId,
    department_id: ObjectId,
    doctor_name: str,
    department_name: str,
    appointment_date: datetime,
    time_slot: str,
    symptom_description: str | None = None,
    status: AppointmentStatus = AppointmentStatus.SCHEDULED,
) -> dict[str, Any]:
    now = datetime.now(timezone.utc)
    return {
        "patientId": patient_id,
        "doctorId": doctor_id,
        "departmentId": department_id,
        "doctorName": doctor_name,
        "departmentName": department_name,
        "appointmentDate": appointment_date,
        "timeSlot": time_slot,
        "symptomDescription": symptom_description or "",
        "status": status.value,
        "createdAt": now,
        "updatedAt": now,
    }


async def ensure_appointment_indexes(database: AsyncIOMotorDatabase) -> None:
    appointments = database[APPOINTMENT_COLLECTION]
    await appointments.create_index([("patientId", ASCENDING)])
    await appointments.create_index(
        [
            ("doctorId", ASCENDING),
            ("appointmentDate", ASCENDING),
            ("timeSlot", ASCENDING),
        ]
    )
