from datetime import datetime, time, timezone
from typing import Any

from bson import ObjectId
from fastapi import HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from pymongo import DESCENDING, ReturnDocument

from app.models.appointment_model import (
    APPOINTMENT_COLLECTION,
    AppointmentStatus,
    build_appointment_document,
)
from app.models.department_model import DEPARTMENT_COLLECTION
from app.models.doctor_model import DOCTOR_COLLECTION
from app.models.patient_model import PATIENT_COLLECTION, build_patient_document
from app.schemas.appointment_schema import (
    AppointmentCreate,
    AppointmentRescheduleRequest,
    AppointmentResponse,
    AppointmentUpdate,
)


def _parse_object_id(value: str, field_name: str) -> ObjectId:
    if not ObjectId.is_valid(value):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"{field_name} must be a valid ObjectId.",
        )
    return ObjectId(value)


def _date_to_utc_datetime(value) -> datetime:
    return datetime.combine(value, time.min, tzinfo=timezone.utc)


def serialize_appointment(appointment: dict[str, Any]) -> AppointmentResponse:
    status_value = _normalize_status(appointment["status"])
    return AppointmentResponse(
        id=str(appointment["_id"]),
        patient_id=str(appointment["patientId"]),
        doctor_id=str(appointment["doctorId"]),
        department_id=str(appointment["departmentId"]),
        doctor_name=appointment["doctorName"],
        department_name=appointment["departmentName"],
        appointment_date=appointment["appointmentDate"].date(),
        time_slot=appointment["timeSlot"],
        symptom_description=appointment.get("symptomDescription", ""),
        status=AppointmentStatus(status_value),
        created_at=appointment["createdAt"],
        updated_at=appointment["updatedAt"],
    )


def _normalize_status(status_value: str) -> str:
    legacy_statuses = {
        "waiting": AppointmentStatus.SCHEDULED.value,
        "examined": AppointmentStatus.COMPLETED.value,
        "canceled": AppointmentStatus.CANCELLED.value,
    }
    return legacy_statuses.get(status_value, status_value)


class AppointmentService:
    def __init__(self, database: AsyncIOMotorDatabase):
        self.appointments = database[APPOINTMENT_COLLECTION]
        self.patients = database[PATIENT_COLLECTION]
        self.doctors = database[DOCTOR_COLLECTION]
        self.departments = database[DEPARTMENT_COLLECTION]

    async def _get_or_create_patient_id(self, user: dict[str, Any]) -> ObjectId:
        patient = await self.patients.find_one({"userId": user["_id"]})
        if patient:
            return patient["_id"]

        patient_document = build_patient_document(
            user_id=user["_id"],
            full_name=user.get("username", "Patient"),
            description=user.get("description", ""),
        )
        result = await self.patients.insert_one(patient_document)
        return result.inserted_id

    async def create_appointment(
        self,
        *,
        user: dict[str, Any],
        payload: AppointmentCreate,
    ) -> AppointmentResponse:
        patient_id = await self._get_or_create_patient_id(user)
        doctor_id = _parse_object_id(payload.doctor_id, "doctor_id")
        department_id = _parse_object_id(payload.department_id, "department_id")
        names = await self._resolve_doctor_department(
            doctor_id=doctor_id,
            department_id=department_id,
        )
        appointment = build_appointment_document(
            patient_id=patient_id,
            doctor_id=doctor_id,
            department_id=department_id,
            doctor_name=names["doctor_name"],
            department_name=names["department_name"],
            appointment_date=_date_to_utc_datetime(payload.appointment_date),
            time_slot=payload.time_slot.strip(),
            symptom_description=payload.symptom_description,
        )

        result = await self.appointments.insert_one(appointment)
        appointment["_id"] = result.inserted_id
        return serialize_appointment(appointment)

    async def list_patient_appointments(
        self,
        *,
        user: dict[str, Any],
    ) -> list[AppointmentResponse]:
        patient_id = await self._get_or_create_patient_id(user)
        cursor = self.appointments.find({"patientId": patient_id}).sort(
            [("appointmentDate", DESCENDING), ("timeSlot", DESCENDING)]
        )
        return [serialize_appointment(item) async for item in cursor]

    async def update_appointment(
        self,
        *,
        user: dict[str, Any],
        appointment_id: str,
        payload: AppointmentUpdate,
    ) -> AppointmentResponse:
        patient_id = await self._get_or_create_patient_id(user)
        object_id = _parse_object_id(appointment_id, "appointment_id")
        existing = await self._get_patient_appointment(
            appointment_id=object_id,
            patient_id=patient_id,
        )
        self._ensure_can_modify(existing)
        updates: dict[str, Any] = {}
        payload_data = payload.model_dump(exclude_unset=True)
        next_doctor_id = existing.get("doctorId")
        next_department_id = existing.get("departmentId")

        field_map = {
            "doctor_id": "doctorId",
            "department_id": "departmentId",
            "appointment_date": "appointmentDate",
            "time_slot": "timeSlot",
            "symptom_description": "symptomDescription",
        }

        for source, target in field_map.items():
            if source not in payload_data:
                continue
            value = payload_data[source]
            if source in {"doctor_id", "department_id"} and value is not None:
                parsed_id = _parse_object_id(value, source)
                updates[target] = parsed_id
                if source == "doctor_id":
                    next_doctor_id = parsed_id
                else:
                    next_department_id = parsed_id
            elif source == "appointment_date" and value is not None:
                updates[target] = _date_to_utc_datetime(value)
            elif isinstance(value, str):
                updates[target] = value.strip()
            else:
                updates[target] = value

        if "doctorId" in updates or "departmentId" in updates:
            names = await self._resolve_doctor_department(
                doctor_id=next_doctor_id,
                department_id=next_department_id,
            )
            updates["doctorName"] = names["doctor_name"]
            updates["departmentName"] = names["department_name"]

        if not updates:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No appointment fields were provided for update.",
            )

        updates["updatedAt"] = datetime.now(timezone.utc)
        updated = await self.appointments.find_one_and_update(
            {"_id": object_id, "patientId": patient_id},
            {"$set": updates},
            return_document=ReturnDocument.AFTER,
        )

        if not updated:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Appointment was not found.",
            )

        return serialize_appointment(updated)

    async def reschedule_appointment(
        self,
        *,
        user: dict[str, Any],
        appointment_id: str,
        payload: AppointmentRescheduleRequest,
    ) -> AppointmentResponse:
        patient_id = await self._get_or_create_patient_id(user)
        object_id = _parse_object_id(appointment_id, "appointment_id")
        existing = await self._get_patient_appointment(
            appointment_id=object_id,
            patient_id=patient_id,
        )
        self._ensure_can_modify(existing)

        updated = await self.appointments.find_one_and_update(
            {"_id": object_id, "patientId": patient_id},
            {
                "$set": {
                    "appointmentDate": _date_to_utc_datetime(payload.appointment_date),
                    "timeSlot": payload.time_slot.strip(),
                    "symptomDescription": (
                        payload.symptom_description.strip()
                        if payload.symptom_description
                        else existing.get("symptomDescription", "")
                    ),
                    "status": AppointmentStatus.RESCHEDULED.value,
                    "updatedAt": datetime.now(timezone.utc),
                }
            },
            return_document=ReturnDocument.AFTER,
        )
        return serialize_appointment(updated)

    async def cancel_appointment(
        self,
        *,
        user: dict[str, Any],
        appointment_id: str,
    ) -> AppointmentResponse:
        patient_id = await self._get_or_create_patient_id(user)
        object_id = _parse_object_id(appointment_id, "appointment_id")
        existing = await self._get_patient_appointment(
            appointment_id=object_id,
            patient_id=patient_id,
        )
        self._ensure_can_cancel(existing)
        cancelled = await self.appointments.find_one_and_update(
            {"_id": object_id, "patientId": patient_id},
            {
                "$set": {
                    "status": AppointmentStatus.CANCELLED.value,
                    "updatedAt": datetime.now(timezone.utc),
                }
            },
            return_document=ReturnDocument.AFTER,
        )

        return serialize_appointment(cancelled)

    async def _get_patient_appointment(
        self,
        *,
        appointment_id: ObjectId,
        patient_id: ObjectId,
    ) -> dict[str, Any]:
        appointment = await self.appointments.find_one(
            {"_id": appointment_id, "patientId": patient_id}
        )
        if not appointment:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Appointment was not found.",
            )
        return appointment

    async def _resolve_doctor_department(
        self,
        *,
        doctor_id: ObjectId | str,
        department_id: ObjectId | str,
    ) -> dict[str, str]:
        if isinstance(doctor_id, str):
            doctor_id = _parse_object_id(doctor_id, "doctor_id")
        if isinstance(department_id, str):
            department_id = _parse_object_id(department_id, "department_id")

        department = await self.departments.find_one({"_id": department_id})
        if not department:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Department was not found.",
            )

        doctor = await self.doctors.find_one(
            {
                "_id": doctor_id,
                "$or": [
                    {"departmentId": department_id},
                    {"departmentId": str(department_id)},
                ],
            }
        )
        if not doctor:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Doctor was not found in selected department.",
            )

        return {
            "doctor_name": str(doctor.get("fullName", "")).strip(),
            "department_name": str(department.get("name", "")).strip(),
        }

    @staticmethod
    def _ensure_can_modify(appointment: dict[str, Any]) -> None:
        status_value = _normalize_status(appointment["status"])
        if status_value == AppointmentStatus.COMPLETED.value:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Completed appointments cannot be modified.",
            )

    @staticmethod
    def _ensure_can_cancel(appointment: dict[str, Any]) -> None:
        status_value = _normalize_status(appointment["status"])
        if status_value == AppointmentStatus.COMPLETED.value:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Completed appointments cannot be cancelled.",
            )
