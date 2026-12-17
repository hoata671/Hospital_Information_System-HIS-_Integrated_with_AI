from datetime import datetime, time, timezone
from typing import Any

from bson import ObjectId
from fastapi import HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from pymongo.errors import DuplicateKeyError

from app.core.security import get_password_hash
from app.models.patient_model import PATIENT_COLLECTION, build_patient_document
from app.models.user_model import USER_COLLECTION
from app.schemas.admin_schema import AdminPatientCreate, AdminPatientUpdate


class AdminPatientService:
    def __init__(self, database: AsyncIOMotorDatabase):
        self.database = database
        self.patients = database[PATIENT_COLLECTION]
        self.users = database[USER_COLLECTION]

    async def list_patients(self, *, page: int, page_size: int, search: str | None) -> dict[str, Any]:
        return await self.list_patients_filtered(
            page=page,
            page_size=page_size,
            search=search,
            status_filter=None,
            include_deleted=False,
        )

    async def list_patients_filtered(
        self,
        *,
        page: int,
        page_size: int,
        search: str | None,
        status_filter: str | None,
        include_deleted: bool,
    ) -> dict[str, Any]:
        pipeline = [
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
                "$addFields": {
                    "patientCode": {
                        "$concat": [
                            "BN-",
                            {"$toString": {"$year": "$createdAt"}},
                            "-",
                            {
                                "$cond": [
                                    {"$lt": [{"$month": "$createdAt"}, 10]},
                                    {"$concat": ["0", {"$toString": {"$month": "$createdAt"}}]},
                                    {"$toString": {"$month": "$createdAt"}},
                                ]
                            },
                        ]
                    }
                }
            },
        ]
        user_match: dict[str, Any] = {}
        if not include_deleted:
            user_match["user.isDeleted"] = {"$ne": True}
        if status_filter:
            user_match["user.status"] = status_filter
        if user_match:
            pipeline.append({"$match": user_match})
        if search:
            pipeline.append(
                {
                    "$match": {
                        "$or": [
                            {"fullName": {"$regex": search, "$options": "i"}},
                            {"phoneNumber": {"$regex": search, "$options": "i"}},
                            {"patientCode": {"$regex": search, "$options": "i"}},
                            {"user.email": {"$regex": search, "$options": "i"}},
                            {"user.username": {"$regex": search, "$options": "i"}},
                        ]
                    }
                }
            )

        pipeline += [
            {"$sort": {"createdAt": -1}},
            {
                "$facet": {
                    "items": [{"$skip": (page - 1) * page_size}, {"$limit": page_size}],
                    "meta": [{"$count": "total"}],
                }
            },
        ]

        result = await self.patients.aggregate(pipeline).to_list(length=1)
        payload = result[0] if result else {"items": [], "meta": []}
        items = [self._serialize(item, item.get("user")) for item in payload.get("items", [])]
        total = payload.get("meta", [{}])[0].get("total", 0) if payload.get("meta") else 0
        return {"items": items, "meta": {"total": total, "page": page, "page_size": page_size}}

    async def create_patient(self, payload: AdminPatientCreate) -> dict[str, Any]:
        now = datetime.now(timezone.utc)
        user_doc = {
            "username": payload.username.strip(),
            "email": payload.email.lower(),
            "passwordHash": get_password_hash(payload.password),
            "role": "patient",
            "status": payload.status,
            "isDeleted": False,
            "lastLogin": None,
            "description": "",
            "createdAt": now,
            "updatedAt": now,
        }
        try:
            user_result = await self.users.insert_one(user_doc)
        except DuplicateKeyError as exc:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email or username already exists.") from exc
        user_id = user_result.inserted_id
        patient_doc = build_patient_document(
            user_id=user_id,
            full_name=payload.full_name,
            dob=datetime.combine(payload.dob, time.min, tzinfo=timezone.utc) if payload.dob else None,
            gender=payload.gender,
            phone_number=payload.phone_number,
            address=payload.address,
            description="",
            medical_records=None,
        )
        result = await self.patients.insert_one(patient_doc)
        patient_doc["_id"] = result.inserted_id
        user = await self.users.find_one({"_id": user_id})
        return self._serialize(patient_doc, user)

    async def update_patient(self, patient_id: str, payload: AdminPatientUpdate) -> dict[str, Any]:
        object_id = self._parse_id(patient_id)
        patient = await self.patients.find_one({"_id": object_id})
        if not patient:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found.")

        updates: dict[str, Any] = {}
        data = payload.model_dump(exclude_unset=True)
        field_map = {
            "full_name": "fullName",
            "phone_number": "phoneNumber",
            "gender": "gender",
            "address": "address",
            "description": "description",
        }
        for src, dst in field_map.items():
            if src in data:
                updates[dst] = data[src]
        if "dob" in data:
            updates["dob"] = datetime.combine(data["dob"], time.min, tzinfo=timezone.utc) if data["dob"] else None
        updates["updatedAt"] = datetime.now(timezone.utc)
        await self.patients.update_one({"_id": object_id}, {"$set": updates})

        if "status" in data:
            await self.users.update_one(
                {"_id": patient["userId"]},
                {"$set": {"status": data["status"], "updatedAt": datetime.now(timezone.utc)}},
            )
        patient = await self.patients.find_one({"_id": object_id})
        user = await self.users.find_one({"_id": patient["userId"]})
        return self._serialize(patient, user)

    async def delete_patient(self, patient_id: str) -> dict[str, str]:
        object_id = self._parse_id(patient_id)
        patient = await self.patients.find_one({"_id": object_id})
        if not patient:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Patient not found.")
        await self.users.update_one(
            {"_id": patient["userId"]},
            {"$set": {"isDeleted": True, "status": "inactive", "updatedAt": datetime.now(timezone.utc)}},
        )
        return {"message": "Patient account deactivated successfully."}

    @staticmethod
    def _parse_id(value: str) -> ObjectId:
        if not ObjectId.is_valid(value):
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Invalid patient id.")
        return ObjectId(value)

    @staticmethod
    def _serialize(patient: dict[str, Any], user: dict[str, Any] | None) -> dict[str, Any]:
        return {
            "id": str(patient["_id"]),
            "user_id": str(patient["userId"]),
            "patient_id": str(patient["_id"]),
            "full_name": patient.get("fullName", ""),
            "phone_number": patient.get("phoneNumber", ""),
            "dob": patient["dob"].date().isoformat() if patient.get("dob") else None,
            "gender": patient.get("gender", ""),
            "address": patient.get("address", ""),
            "status": (user or {}).get("status", "active"),
            "email": (user or {}).get("email", ""),
            "updated_at": patient.get("updatedAt"),
        }
