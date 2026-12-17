from datetime import datetime, timezone
from typing import Any

from bson import ObjectId
from fastapi import HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from pymongo import DESCENDING, ReturnDocument
from pymongo.errors import DuplicateKeyError

from app.models.appointment_model import APPOINTMENT_COLLECTION, AppointmentStatus
from app.models.doctor_model import DOCTOR_COLLECTION
from app.models.medical_record_model import MEDICAL_RECORD_COLLECTION, build_medical_record_document
from app.models.patient_model import PATIENT_COLLECTION
from app.schemas.medical_record_schema import (
    MedicalRecordCreate,
    MedicalRecordResponse,
    MedicalRecordUpdate,
)
from app.services.doctor_service import DoctorService, parse_object_id


def serialize_medical_record(record: dict[str, Any]) -> MedicalRecordResponse:
    return MedicalRecordResponse(
        id=str(record["_id"]),
        patient_id=str(record["patientId"]),
        doctor_id=str(record["doctorId"]),
        appointment_id=str(record["appointmentId"]),
        symptoms=record["symptoms"],
        diagnosis=record["diagnosis"],
        treatment_plan=record["treatmentPlan"],
        prescription=record.get("prescription", ""),
        notes=record.get("notes", ""),
        created_at=record["createdAt"],
        updated_at=record["updatedAt"],
    )


class MedicalRecordService:
    def __init__(self, database: AsyncIOMotorDatabase):
        self.doctors = database[DOCTOR_COLLECTION]
        self.patients = database[PATIENT_COLLECTION]
        self.appointments = database[APPOINTMENT_COLLECTION]
        self.records = database[MEDICAL_RECORD_COLLECTION]

    async def create_record(
        self,
        *,
        user: dict[str, Any],
        payload: MedicalRecordCreate,
    ) -> MedicalRecordResponse:
        doctor = await self._get_doctor(user)
        patient_id = parse_object_id(payload.patient_id, "patient_id")
        appointment_id = parse_object_id(payload.appointment_id, "appointment_id")

        await self._ensure_patient_exists(patient_id)
        appointment = await self.appointments.find_one(
            {
                "_id": appointment_id,
                "patientId": patient_id,
                **self._doctor_reference_query(doctor),
            }
        )
        if not appointment:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Appointment for this doctor and patient was not found.",
            )

        record_document = build_medical_record_document(
            patient_id=patient_id,
            doctor_id=doctor["_id"],
            appointment_id=appointment_id,
            symptoms=payload.symptoms,
            diagnosis=payload.diagnosis,
            treatment_plan=payload.treatment_plan,
            prescription=payload.prescription,
            notes=payload.notes,
        )

        try:
            result = await self.records.insert_one(record_document)
        except DuplicateKeyError as exc:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="A medical record already exists for this appointment.",
            ) from exc

        record_document["_id"] = result.inserted_id
        await self.appointments.update_one(
            {"_id": appointment_id},
            {
                "$set": {
                    "status": AppointmentStatus.COMPLETED.value,
                    "updatedAt": datetime.now(timezone.utc),
                }
            },
        )
        return serialize_medical_record(record_document)

    async def update_record(
        self,
        *,
        user: dict[str, Any],
        record_id: str,
        payload: MedicalRecordUpdate,
    ) -> MedicalRecordResponse:
        doctor = await self._get_doctor(user)
        object_id = parse_object_id(record_id, "record_id")
        payload_data = payload.model_dump(exclude_unset=True)
        if not payload_data:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No medical record fields were provided for update.",
            )

        field_map = {
            "symptoms": "symptoms",
            "diagnosis": "diagnosis",
            "treatment_plan": "treatmentPlan",
            "prescription": "prescription",
            "notes": "notes",
        }
        updates = {
            field_map[key]: value
            for key, value in payload_data.items()
            if key in field_map
        }
        updates["updatedAt"] = datetime.now(timezone.utc)

        record = await self.records.find_one_and_update(
            {"_id": object_id, **self._doctor_reference_query(doctor)},
            {"$set": updates},
            return_document=ReturnDocument.AFTER,
        )
        if not record:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Medical record was not found.",
            )

        return serialize_medical_record(record)

    async def list_patient_records(
        self,
        *,
        user: dict[str, Any],
        patient_id: str,
    ) -> list[MedicalRecordResponse]:
        doctor = await self._get_doctor(user)
        object_id = parse_object_id(patient_id, "patient_id")
        await self._ensure_patient_exists(object_id)
        cursor = self.records.find(
            {"patientId": object_id, **self._doctor_reference_query(doctor)}
        ).sort(
            [("createdAt", DESCENDING)]
        )
        return [serialize_medical_record(record) async for record in cursor]

    async def _get_doctor(self, user: dict[str, Any]) -> dict[str, Any]:
        return await DoctorService(self.doctors.database).get_doctor_by_user(user)

    async def _ensure_patient_exists(self, patient_id: ObjectId) -> None:
        patient = await self.patients.find_one({"_id": patient_id})
        if not patient:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Patient was not found.",
            )

    @staticmethod
    def _doctor_reference_query(doctor: dict[str, Any]) -> dict[str, Any]:
        doctor_candidates: list[Any] = [doctor["_id"], str(doctor["_id"])]
        user_id = doctor.get("userId")
        if user_id is not None:
            doctor_candidates.extend([user_id, str(user_id)])

        unique_candidates: list[Any] = []
        for value in doctor_candidates:
            if value not in unique_candidates:
                unique_candidates.append(value)

        return {"doctorId": {"$in": unique_candidates}}
