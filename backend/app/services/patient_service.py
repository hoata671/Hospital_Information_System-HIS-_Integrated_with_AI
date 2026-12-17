from datetime import datetime, time, timezone
from typing import Any

from bson import ObjectId
from fastapi import HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.models.patient_model import PATIENT_COLLECTION, build_patient_document
from app.schemas.patient_schema import PatientProfileResponse, PatientProfileUpdate


def _patient_code(created_at: datetime, patient_id: ObjectId) -> str:
    return f"BN-{created_at.year}-{created_at.month:02d}"


def serialize_patient(patient: dict[str, Any], user: dict[str, Any]) -> PatientProfileResponse:
    created_at = patient["createdAt"]
    return PatientProfileResponse(
        id=str(patient["_id"]),
        user_id=str(patient["userId"]),
        patient_code=_patient_code(created_at, patient["_id"]),
        email=user["email"],
        role=user.get("role", "patient"),
        full_name=patient["fullName"],
        dob=patient.get("dob").date() if patient.get("dob") else None,
        gender=patient.get("gender", ""),
        phone_number=patient.get("phoneNumber", ""),
        address=patient.get("address", ""),
        description=patient.get("description", ""),
        medical_records=patient.get("medical_records", ""),
        created_at=created_at,
        updated_at=patient["updatedAt"],
    )


class PatientService:
    def __init__(self, database: AsyncIOMotorDatabase):
        self.patients = database[PATIENT_COLLECTION]

    async def get_or_create_profile(self, user: dict[str, Any]) -> PatientProfileResponse:
        patient = await self.patients.find_one({"userId": user["_id"]})
        if patient:
            return serialize_patient(patient, user)

        patient_document = build_patient_document(
            user_id=user["_id"],
            full_name=user.get("username", "Patient"),
            description=user.get("description", ""),
        )
        result = await self.patients.insert_one(patient_document)
        patient_document["_id"] = result.inserted_id
        return serialize_patient(patient_document, user)

    async def update_profile(
        self,
        *,
        user: dict[str, Any],
        payload: PatientProfileUpdate,
    ) -> PatientProfileResponse:
        updates: dict[str, Any] = {}
        payload_data = payload.model_dump(exclude_unset=True)

        field_map = {
            "full_name": "fullName",
            "dob": "dob",
            "gender": "gender",
            "phone_number": "phoneNumber",
            "address": "address",
        }

        for source, target in field_map.items():
            if source not in payload_data:
                continue

            value = payload_data[source]
            if source == "dob" and value is not None:
                updates[target] = datetime.combine(value, time.min, tzinfo=timezone.utc)
            elif isinstance(value, str):
                updates[target] = value.strip()
            else:
                updates[target] = value

        if not updates:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No profile fields were provided for update.",
            )

        updates["updatedAt"] = datetime.now(timezone.utc)

        patient = await self.patients.find_one({"userId": user["_id"]})
        if not patient:
            patient_document = build_patient_document(
                user_id=user["_id"],
                full_name=user.get("username", "Patient"),
                description=user.get("description", ""),
            )
            result = await self.patients.insert_one(patient_document)
            patient_document["_id"] = result.inserted_id

        await self.patients.update_one({"userId": user["_id"]}, {"$set": updates})
        patient = await self.patients.find_one({"userId": user["_id"]})

        return serialize_patient(patient, user)
