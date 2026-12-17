from datetime import datetime, time, timezone
from typing import Any
from uuid import uuid4

from bson import ObjectId
from fastapi import HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.core.security import get_password_hash
from app.models.appointment_model import APPOINTMENT_COLLECTION, build_appointment_document
from app.models.department_model import DEPARTMENT_COLLECTION
from app.models.doctor_model import DOCTOR_COLLECTION
from app.models.patient_model import PATIENT_COLLECTION
from app.models.user_model import USER_COLLECTION
from app.schemas.admin_schema import AdminAppointmentCreate, AdminAppointmentUpdate


class AdminAppointmentService:
    def __init__(self, database: AsyncIOMotorDatabase):
        self.appointments = database[APPOINTMENT_COLLECTION]
        self.patients = database[PATIENT_COLLECTION]
        self.doctors = database[DOCTOR_COLLECTION]
        self.departments = database[DEPARTMENT_COLLECTION]
        self.users = database[USER_COLLECTION]

    async def list_appointments(
        self,
        *,
        page: int,
        page_size: int,
        search: str | None,
        status_filter: str | None,
        patient_id: str | None,
        doctor_id: str | None,
        department_id: str | None,
        appointment_date,
    ) -> dict[str, Any]:
        query: dict[str, Any] = {}
        if status_filter:
            query["status"] = status_filter
        if patient_id:
            query["patientId"] = self._parse_id(patient_id, "patient_id")
        if doctor_id:
            query["doctorId"] = self._parse_id(doctor_id, "doctor_id")
        if department_id:
            query["departmentId"] = self._parse_id(department_id, "department_id")
        if appointment_date:
            query["appointmentDate"] = datetime.combine(appointment_date, time.min, tzinfo=timezone.utc)

        pipeline: list[dict[str, Any]] = [{"$match": query}]
        pipeline += [
            {
                "$lookup": {
                    "from": PATIENT_COLLECTION,
                    "localField": "patientId",
                    "foreignField": "_id",
                    "as": "patient",
                }
            },
            {"$unwind": {"path": "$patient", "preserveNullAndEmptyArrays": True}},
        ]
        if search:
            pipeline.append(
                {
                    "$match": {
                        "$or": [
                            {"doctorName": {"$regex": search, "$options": "i"}},
                            {"departmentName": {"$regex": search, "$options": "i"}},
                            {"status": {"$regex": search, "$options": "i"}},
                            {"timeSlot": {"$regex": search, "$options": "i"}},
                            {"patient.fullName": {"$regex": search, "$options": "i"}},
                        ]
                    }
                }
            )

        pipeline += [
            {"$sort": {"appointmentDate": -1, "timeSlot": -1}},
            {
                "$facet": {
                    "items": [{"$skip": (page - 1) * page_size}, {"$limit": page_size}],
                    "meta": [{"$count": "total"}],
                }
            },
        ]
        result = await self.appointments.aggregate(pipeline).to_list(length=1)
        payload = result[0] if result else {"items": [], "meta": []}
        items = [self._serialize(item) for item in payload.get("items", [])]
        total = payload.get("meta", [{}])[0].get("total", 0) if payload.get("meta") else 0
        return {"items": items, "meta": {"total": total, "page": page, "page_size": page_size}}

    async def create_appointment(self, payload: AdminAppointmentCreate) -> dict[str, Any]:
        patient_id = await self._resolve_patient_id(payload)
        doctor_id = self._parse_id(payload.doctor_id, "doctor_id")
        department_id = self._parse_id(payload.department_id, "department_id")
        names = await self._resolve_doctor_department(
            doctor_id=doctor_id,
            department_id=department_id,
        )
        doc = build_appointment_document(
            patient_id=patient_id,
            doctor_id=doctor_id,
            department_id=department_id,
            doctor_name=names["doctor_name"],
            department_name=names["department_name"],
            appointment_date=datetime.combine(payload.appointment_date, time.min, tzinfo=timezone.utc),
            time_slot=payload.time_slot,
            symptom_description=payload.symptom_description,
        )
        doc["status"] = payload.status
        result = await self.appointments.insert_one(doc)
        doc["_id"] = result.inserted_id
        return self._serialize(doc)

    async def get_department_options(self) -> list[dict[str, str]]:
        cursor = self.departments.find(
            {
                "$or": [
                    {"status": "active"},
                    {"status": {"$exists": False}},
                    {"status": None},
                    {"status": ""},
                ]
            }
        ).sort("name", 1)
        return [{"id": str(doc["_id"]), "name": doc.get("name", "")} async for doc in cursor]

    async def get_doctor_options_by_department(self, department_id: str) -> list[dict[str, str]]:
        dept_id = self._parse_id(department_id, "department_id")
        pipeline = [
            {"$match": {"$or": [{"departmentId": dept_id}, {"departmentId": str(dept_id)}]}},
            {
                "$lookup": {
                    "from": USER_COLLECTION,
                    "localField": "userId",
                    "foreignField": "_id",
                    "as": "user",
                }
            },
            {"$unwind": "$user"},
            {
                "$match": {
                    "$or": [
                        {"user.status": "active"},
                        {"user.status": {"$exists": False}},
                        {"user.status": None},
                        {"user.status": ""},
                    ],
                    "user.isDeleted": {"$ne": True},
                    "user.role": "doctor",
                }
            },
            {"$sort": {"fullName": 1}},
        ]
        rows = await self.doctors.aggregate(pipeline).to_list(length=500)
        return [
            {"id": str(row["_id"]), "name": row.get("fullName", ""), "specialization": row.get("specialization", "")}
            for row in rows
        ]

    async def lookup_patient_by_phone(self, phone_number: str) -> dict[str, Any] | None:
        normalized = (phone_number or "").strip()
        if not normalized:
            return None
        patient = await self.patients.find_one({"phoneNumber": normalized})
        if not patient:
            return None
        return {
            "id": str(patient["_id"]),
            "full_name": patient.get("fullName", ""),
            "phone_number": patient.get("phoneNumber", ""),
        }

    async def _resolve_patient_id(self, payload: AdminAppointmentCreate) -> ObjectId:
        if payload.patient_id:
            patient_id = self._parse_id(payload.patient_id, "patient_id")
            if not await self.patients.find_one({"_id": patient_id}):
                raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found.")
            return patient_id

        if not payload.patient_phone:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="patient_phone is required when patient_id is not provided.",
            )

        existing = await self.patients.find_one({"phoneNumber": payload.patient_phone.strip()})
        if existing:
            return existing["_id"]

        if not payload.patient_name:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="patient_name is required for new manual patient workflow.",
            )

        now = datetime.now(timezone.utc)
        unique_key = uuid4().hex[:8]
        username = f"manual_{payload.patient_phone[-4:]}_{unique_key}"
        email = f"{username}@manual.local"
        user_doc = {
            "username": username,
            "email": email,
            "passwordHash": get_password_hash(uuid4().hex),
            "role": "patient",
            "status": "active",
            "isDeleted": False,
            "lastLogin": None,
            "description": "Manual patient created from admin appointment workflow.",
            "createdAt": now,
            "updatedAt": now,
        }
        user_result = await self.users.insert_one(user_doc)
        patient_doc = {
            "userId": user_result.inserted_id,
            "fullName": payload.patient_name.strip(),
            "dob": None,
            "gender": "",
            "phoneNumber": payload.patient_phone.strip(),
            "address": "",
            "description": "Manual patient record",
            "medical_records_Id": "",
            "createdAt": now,
            "updatedAt": now,
        }
        patient_result = await self.patients.insert_one(patient_doc)
        return patient_result.inserted_id

    async def update_appointment(self, appointment_id: str, payload: AdminAppointmentUpdate) -> dict[str, Any]:
        object_id = self._parse_id(appointment_id, "appointment_id")
        existing = await self.appointments.find_one({"_id": object_id})
        if not existing:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appointment not found.")

        updates = payload.model_dump(exclude_unset=True)
        next_doctor_id = existing.get("doctorId")
        next_department_id = existing.get("departmentId")
        if "doctor_id" in updates:
            next_doctor_id = self._parse_id(updates.pop("doctor_id"), "doctor_id")
            updates["doctorId"] = next_doctor_id
        if "department_id" in updates:
            next_department_id = self._parse_id(updates.pop("department_id"), "department_id")
            updates["departmentId"] = next_department_id
        updates.pop("doctor_name", None)
        updates.pop("department_name", None)
        if "doctorId" in updates or "departmentId" in updates:
            names = await self._resolve_doctor_department(
                doctor_id=next_doctor_id,
                department_id=next_department_id,
            )
            updates["doctorName"] = names["doctor_name"]
            updates["departmentName"] = names["department_name"]
        if "appointment_date" in updates:
            updates["appointmentDate"] = datetime.combine(updates.pop("appointment_date"), time.min, tzinfo=timezone.utc)
        if "time_slot" in updates:
            updates["timeSlot"] = updates.pop("time_slot")
        if "symptom_description" in updates:
            updates["symptomDescription"] = updates.pop("symptom_description")
        updates["updatedAt"] = datetime.now(timezone.utc)
        updated = await self.appointments.find_one_and_update(
            {"_id": object_id},
            {"$set": updates},
            return_document=True,
        )
        if not updated:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appointment not found.")
        return self._serialize(updated)

    async def delete_appointment(self, appointment_id: str) -> dict[str, str]:
        object_id = self._parse_id(appointment_id, "appointment_id")
        result = await self.appointments.delete_one({"_id": object_id})
        if result.deleted_count == 0:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Appointment not found.")
        return {"message": "Appointment deleted successfully."}

    @staticmethod
    def _parse_id(value: str, field_name: str) -> ObjectId:
        if not ObjectId.is_valid(value):
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=f"Invalid {field_name}.")
        return ObjectId(value)

    async def _resolve_doctor_department(
        self,
        *,
        doctor_id: ObjectId | str,
        department_id: ObjectId | str,
    ) -> dict[str, str]:
        if isinstance(doctor_id, str):
            doctor_id = self._parse_id(doctor_id, "doctor_id")
        if isinstance(department_id, str):
            department_id = self._parse_id(department_id, "department_id")

        department = await self.departments.find_one({"_id": department_id})
        if not department:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found.")

        doctor = await self.doctors.find_one(
            {
                "_id": doctor_id,
                "$or": [{"departmentId": department_id}, {"departmentId": str(department_id)}],
            }
        )
        if not doctor:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Doctor not found in selected department.",
            )

        return {
            "doctor_name": str(doctor.get("fullName", "")).strip(),
            "department_name": str(department.get("name", "")).strip(),
        }

    @staticmethod
    def _serialize(doc: dict[str, Any]) -> dict[str, Any]:
        return {
            "id": str(doc["_id"]),
            "patient_id": str(doc["patientId"]),
            "doctor_id": str(doc["doctorId"]),
            "department_id": str(doc["departmentId"]),
            "doctor_name": doc["doctorName"],
            "department_name": doc["departmentName"],
            "appointment_date": doc["appointmentDate"].date().isoformat(),
            "time_slot": doc["timeSlot"],
            "status": doc["status"],
            "symptom_description": doc.get("symptomDescription", ""),
            "created_at": doc["createdAt"],
            "updated_at": doc["updatedAt"],
        }
