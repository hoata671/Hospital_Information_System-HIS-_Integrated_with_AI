from typing import Any

from bson import ObjectId
from fastapi import HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from pymongo import DESCENDING

from app.models.appointment_model import APPOINTMENT_COLLECTION
from app.models.doctor_model import DOCTOR_COLLECTION
from app.models.medical_record_model import MEDICAL_RECORD_COLLECTION
from app.models.patient_model import PATIENT_COLLECTION
from app.schemas.doctor_schema import PatientHistoryResponse, PatientInfoResponse
from app.services.doctor_service import serialize_doctor_appointment, parse_object_id
from app.services.medical_record_service import serialize_medical_record


def serialize_patient_info(patient: dict[str, Any]) -> PatientInfoResponse:
    return PatientInfoResponse(
        id=str(patient["_id"]),
        user_id=str(patient["userId"]),
        full_name=patient["fullName"],
        dob=patient.get("dob").date() if patient.get("dob") else None,
        gender=patient.get("gender", ""),
        phone_number=patient.get("phoneNumber", ""),
        address=patient.get("address", ""),
        description=patient.get("description", ""),
        created_at=patient["createdAt"],
        updated_at=patient["updatedAt"],
    )


class PatientHistoryService:
    def __init__(self, database: AsyncIOMotorDatabase):
        self.doctors = database[DOCTOR_COLLECTION]
        self.patients = database[PATIENT_COLLECTION]
        self.appointments = database[APPOINTMENT_COLLECTION]
        self.records = database[MEDICAL_RECORD_COLLECTION]

    async def get_patient_info(self, patient_id: str) -> PatientInfoResponse:
        patient = await self._get_patient(parse_object_id(patient_id, "patient_id"))
        return serialize_patient_info(patient)

    async def get_patient_history(self, *, user: dict[str, Any], patient_id: str) -> PatientHistoryResponse:
        object_id = parse_object_id(patient_id, "patient_id")
        patient = await self._get_patient(object_id)
        patient_ref_filter = {"$in": [object_id, str(object_id)]}
        doctor_filter = await self._doctor_reference_query(user)

        appointment_cursor = self.appointments.find(
            {"patientId": patient_ref_filter, **doctor_filter}
        ).sort(
            [("appointmentDate", DESCENDING), ("timeSlot", DESCENDING)]
        )
        appointments = [
            serialize_doctor_appointment(appointment, patient)
            async for appointment in appointment_cursor
        ]

        record_cursor = self.records.find(
            {"patientId": patient_ref_filter, **doctor_filter}
        ).sort(
            [("createdAt", DESCENDING)]
        )
        records = [serialize_medical_record(record) async for record in record_cursor]

        return PatientHistoryResponse(
            patient=serialize_patient_info(patient),
            appointments=appointments,
            medical_records=records,
        )

    async def _get_patient(self, patient_id: ObjectId) -> dict[str, Any]:
        patient = await self.patients.find_one({"_id": patient_id})
        if not patient:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Patient was not found.",
            )
        return patient

    async def _doctor_reference_query(self, user: dict[str, Any]) -> dict[str, Any]:
        doctor = await self.doctors.find_one({"userId": user["_id"]})
        if not doctor:
            return {"doctorId": {"$in": [user["_id"], str(user["_id"])]}}

        candidates: list[Any] = [doctor["_id"], str(doctor["_id"])]
        user_id = doctor.get("userId")
        if user_id is not None:
            candidates.extend([user_id, str(user_id)])

        unique_candidates: list[Any] = []
        for value in candidates:
            if value not in unique_candidates:
                unique_candidates.append(value)

        return {"doctorId": {"$in": unique_candidates}}
