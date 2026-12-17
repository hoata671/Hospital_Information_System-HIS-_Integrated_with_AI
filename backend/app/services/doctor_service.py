from datetime import date, datetime, time, timezone
from typing import Any

from bson import ObjectId
from fastapi import HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from pymongo import ASCENDING, DESCENDING
from pymongo.errors import DuplicateKeyError

from app.models.appointment_model import APPOINTMENT_COLLECTION
from app.models.department_model import DEPARTMENT_COLLECTION
from app.models.doctor_model import DOCTOR_COLLECTION
from app.models.medical_record_model import MEDICAL_RECORD_COLLECTION
from app.models.patient_model import PATIENT_COLLECTION
from app.models.user_model import USER_COLLECTION
from app.core.security import get_password_hash
from app.schemas.doctor_schema import (
    DoctorAppointmentResponse,
    DoctorDashboardSummaryResponse,
    DoctorPatientHistoryItemResponse,
    DoctorProfileResponse,
    DoctorProfileUpdateRequest,
)


def parse_object_id(value: str, field_name: str) -> ObjectId:
    if not ObjectId.is_valid(value):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"{field_name} must be a valid ObjectId.",
        )
    return ObjectId(value)


def serialize_doctor(doctor: dict[str, Any]) -> DoctorProfileResponse:
    department_id = doctor.get("departmentId")
    return DoctorProfileResponse(
        id=str(doctor["_id"]),
        user_id=str(doctor["userId"]),
        full_name=doctor["fullName"],
        specialization=doctor["specialization"],
        certificate_id=doctor["certificateID"],
        department_id=str(department_id) if department_id else "",
        phone_number=doctor.get("phoneNumber", ""),
        address=doctor.get("address", ""),
        avatar_url=doctor.get("avatarUrl", ""),
    )


def serialize_doctor_appointment(
    appointment: dict[str, Any],
    patient: dict[str, Any] | None,
) -> DoctorAppointmentResponse:
    return DoctorAppointmentResponse(
        id=str(appointment["_id"]),
        patient_id=str(appointment["patientId"]),
        patient_name=patient.get("fullName", "Unknown patient") if patient else "Unknown patient",
        patient_phone=patient.get("phoneNumber", "") if patient else "",
        doctor_id=str(appointment["doctorId"]),
        department_id=str(appointment["departmentId"]),
        appointment_date=appointment["appointmentDate"].date(),
        time_slot=appointment["timeSlot"],
        symptom_description=appointment.get("symptomDescription", ""),
        status=appointment["status"],
        created_at=appointment["createdAt"],
        updated_at=appointment["updatedAt"],
    )


class DoctorService:
    def __init__(self, database: AsyncIOMotorDatabase):
        self.doctors = database[DOCTOR_COLLECTION]
        self.departments = database[DEPARTMENT_COLLECTION]
        self.appointments = database[APPOINTMENT_COLLECTION]
        self.records = database[MEDICAL_RECORD_COLLECTION]
        self.patients = database[PATIENT_COLLECTION]
        self.users = database[USER_COLLECTION]

    async def get_doctor_by_user(self, user: dict[str, Any]) -> dict[str, Any]:
        doctor = await self.doctors.find_one({"userId": user["_id"]})
        if not doctor:
            # Auto bootstrap profile for legacy doctor users created without doctor document.
            default_full_name = user.get("username", "Doctor").strip() or "Doctor"
            default_certificate = f"AUTO-{str(user['_id'])[-10:]}".upper()
            try:
                result = await self.doctors.insert_one(
                    {
                        "userId": user["_id"],
                        "fullName": default_full_name,
                        "specialization": "Chưa cập nhật",
                        "certificateID": default_certificate,
                        "departmentId": None,
                        "phoneNumber": "",
                        "address": "",
                        "avatarUrl": "",
                        "createdAt": datetime.now(timezone.utc),
                        "updatedAt": datetime.now(timezone.utc),
                    }
                )
                doctor = await self.doctors.find_one({"_id": result.inserted_id})
            except DuplicateKeyError:
                doctor = await self.doctors.find_one({"userId": user["_id"]})
            if not doctor:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Doctor profile was not found.",
                )
        return doctor

    async def get_profile(self, user: dict[str, Any]) -> DoctorProfileResponse:
        return serialize_doctor(await self.get_doctor_by_user(user))

    async def update_profile(
        self,
        *,
        user: dict[str, Any],
        payload: DoctorProfileUpdateRequest,
    ) -> DoctorProfileResponse:
        doctor = await self.get_doctor_by_user(user)
        data = payload.model_dump(exclude_unset=True)

        doctor_updates: dict[str, Any] = {}
        if "full_name" in data and data["full_name"] is not None:
            doctor_updates["fullName"] = " ".join(data["full_name"].split())
        if "department_id" in data and data["department_id"] is not None:
            department_object_id = parse_object_id(data["department_id"], "department_id")
            department = await self.departments.find_one({"_id": department_object_id})
            if not department:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Department was not found.",
                )
            doctor_updates["departmentId"] = department_object_id
            if "specialization" not in data or data["specialization"] is None:
                doctor_updates["specialization"] = str(department.get("name", "")).strip()
        if "specialization" in data and data["specialization"] is not None:
            doctor_updates["specialization"] = " ".join(data["specialization"].split())
        if "phone_number" in data and data["phone_number"] is not None:
            doctor_updates["phoneNumber"] = data["phone_number"].strip()
        if "address" in data and data["address"] is not None:
            doctor_updates["address"] = data["address"].strip()
        if "avatar_url" in data and data["avatar_url"] is not None:
            doctor_updates["avatarUrl"] = data["avatar_url"].strip()
        if doctor_updates:
            doctor_updates["updatedAt"] = datetime.now(timezone.utc)
            await self.doctors.update_one({"_id": doctor["_id"]}, {"$set": doctor_updates})

        if data.get("password"):
            await self.users.update_one(
                {"_id": doctor["userId"]},
                {"$set": {"passwordHash": get_password_hash(data["password"]), "updatedAt": datetime.now(timezone.utc)}},
            )

        fresh = await self.doctors.find_one({"_id": doctor["_id"]})
        return serialize_doctor(fresh)

    async def get_schedule(
        self,
        *,
        user: dict[str, Any],
        schedule_date: date | None = None,
        period: str | None = None,
    ) -> list[DoctorAppointmentResponse]:
        doctor = await self.get_doctor_by_user(user)
        query: dict[str, Any] = self._doctor_reference_query(doctor)

        if schedule_date is not None:
            start = datetime.combine(schedule_date, time.min, tzinfo=timezone.utc)
            end = datetime.combine(schedule_date, time.max, tzinfo=timezone.utc)
            query["appointmentDate"] = {"$gte": start, "$lte": end}

        cursor = self.appointments.find(query).sort(
            [("appointmentDate", ASCENDING), ("timeSlot", ASCENDING)]
        )

        items: list[DoctorAppointmentResponse] = []
        async for appointment in cursor:
            if period and not self._matches_period(appointment["timeSlot"], period):
                continue
            patient = await self._find_patient_by_reference(appointment.get("patientId"))
            items.append(serialize_doctor_appointment(appointment, patient))

        return items

    async def get_today_schedule(
        self,
        *,
        user: dict[str, Any],
        period: str | None = None,
    ) -> list[DoctorAppointmentResponse]:
        local_today = datetime.now().astimezone().date()
        return await self.get_schedule(
            user=user,
            schedule_date=local_today,
            period=period,
        )

    async def get_dashboard_summary(self, user: dict[str, Any]) -> DoctorDashboardSummaryResponse:
        appointments = await self.get_schedule(user=user)
        today_appointments = await self.get_today_schedule(user=user)
        pending_results = 0
        for appointment in appointments:
            if appointment.status not in {"confirmed", "in_progress", "rescheduled"}:
                continue
            if not await self.records.find_one({"appointmentId": parse_object_id(appointment.id, "appointment_id")}):
                pending_results += 1

        return DoctorDashboardSummaryResponse(
            waiting=sum(1 for item in appointments if item.status in {"scheduled", "confirmed", "rescheduled"}),
            completed=sum(1 for item in today_appointments if item.status == "completed"),
            pending_results=pending_results,
            update_requests=sum(1 for item in appointments if item.status == "rescheduled"),
        )

    async def get_patient_history_items(
        self,
        *,
        user: dict[str, Any],
        limit: int = 20,
    ) -> list[DoctorPatientHistoryItemResponse]:
        doctor = await self.get_doctor_by_user(user)
        cursor = self.appointments.find(self._doctor_reference_query(doctor)).sort(
            [("appointmentDate", DESCENDING), ("timeSlot", DESCENDING)]
        ).limit(limit)

        items: list[DoctorPatientHistoryItemResponse] = []
        async for appointment in cursor:
            patient = await self._find_patient_by_reference(appointment.get("patientId"))
            record = await self.records.find_one({"appointmentId": appointment["_id"]})
            items.append(
                DoctorPatientHistoryItemResponse(
                    appointment_id=str(appointment["_id"]),
                    patient_id=str(appointment.get("patientId", "")),
                    patient_name=patient.get("fullName", "Unknown patient") if patient else "Unknown patient",
                    patient_phone=patient.get("phoneNumber", "") if patient else "",
                    appointment_date=appointment["appointmentDate"].date(),
                    time_slot=appointment.get("timeSlot", ""),
                    symptom_description=appointment.get("symptomDescription", ""),
                    diagnosis=record.get("diagnosis", "") if record else "",
                    status=appointment.get("status", ""),
                    record_id=str(record["_id"]) if record else "",
                    created_at=appointment.get("createdAt", appointment["appointmentDate"]),
                )
            )
        return items

    @staticmethod
    def _matches_period(time_slot: str, period: str) -> bool:
        normalized = period.lower()
        try:
            hour = int(time_slot.split(":", 1)[0])
        except (ValueError, AttributeError, IndexError):
            return True
        if normalized == "morning":
            return hour < 12
        if normalized == "afternoon":
            return hour >= 12
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Period must be either morning or afternoon.",
        )

    async def _find_patient_by_reference(self, patient_ref: Any) -> dict[str, Any] | None:
        if isinstance(patient_ref, ObjectId):
            return await self.patients.find_one({"_id": patient_ref})

        if isinstance(patient_ref, str) and ObjectId.is_valid(patient_ref):
            return await self.patients.find_one({"_id": ObjectId(patient_ref)})

        return None

    @staticmethod
    def _doctor_reference_query(doctor: dict[str, Any]) -> dict[str, Any]:
        candidates: list[Any] = [doctor["_id"], str(doctor["_id"])]
        user_id = doctor.get("userId")
        if user_id is not None:
            candidates.extend([user_id, str(user_id)])

        unique_candidates: list[Any] = []
        for value in candidates:
            if value not in unique_candidates:
                unique_candidates.append(value)

        return {"doctorId": {"$in": unique_candidates}}
