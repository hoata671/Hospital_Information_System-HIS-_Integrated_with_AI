from datetime import datetime, timezone
from typing import Any

from bson import ObjectId
from fastapi import HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from pymongo.errors import DuplicateKeyError

from app.models.appointment_model import APPOINTMENT_COLLECTION
from app.models.department_model import DEPARTMENT_COLLECTION, build_department_document
from app.models.doctor_model import DOCTOR_COLLECTION
from app.schemas.admin_schema import DepartmentCreate, DepartmentUpdate


class AdminDepartmentService:
    def __init__(self, database: AsyncIOMotorDatabase):
        self.departments = database[DEPARTMENT_COLLECTION]
        self.doctors = database[DOCTOR_COLLECTION]
        self.appointments = database[APPOINTMENT_COLLECTION]

    async def list_departments(self, *, page: int, page_size: int, search: str | None) -> dict[str, Any]:
        return await self.list_departments_filtered(page=page, page_size=page_size, search=search, status_filter=None)

    async def list_departments_filtered(
        self,
        *,
        page: int,
        page_size: int,
        search: str | None,
        status_filter: str | None,
    ) -> dict[str, Any]:
        query: dict[str, Any] = {}
        if search:
            query["$or"] = [
                {"name": {"$regex": search, "$options": "i"}},
                {"description": {"$regex": search, "$options": "i"}},
                {"location": {"$regex": search, "$options": "i"}},
            ]
        if status_filter:
            query["status"] = status_filter
        total = await self.departments.count_documents(query)
        cursor = self.departments.find(query).sort("createdAt", -1).skip((page - 1) * page_size).limit(page_size)
        items = [self._serialize(item) async for item in cursor]
        return {"items": items, "meta": {"total": total, "page": page, "page_size": page_size}}

    async def create_department(self, payload: DepartmentCreate) -> dict[str, Any]:
        doc = build_department_document(
            name=payload.name,
            description=payload.description,
            location=payload.location,
            status=payload.status,
        )
        try:
            result = await self.departments.insert_one(doc)
        except DuplicateKeyError as exc:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Department name already exists.") from exc
        doc["_id"] = result.inserted_id
        return self._serialize(doc)

    async def update_department(self, department_id: str, payload: DepartmentUpdate) -> dict[str, Any]:
        object_id = self._parse_id(department_id)
        updates = payload.model_dump(exclude_unset=True)
        if not updates:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No fields were provided for update.")
        updates["updatedAt"] = datetime.now(timezone.utc)
        try:
            updated = await self.departments.find_one_and_update(
                {"_id": object_id},
                {"$set": updates},
                return_document=True,
            )
        except DuplicateKeyError as exc:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Department name already exists.") from exc
        if not updated:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found.")
        return self._serialize(updated)

    async def delete_department(self, department_id: str) -> dict[str, str]:
        object_id = self._parse_id(department_id)
        active_doctor_docs = await self.doctors.aggregate(
            [
                {"$match": {"departmentId": object_id}},
                {
                    "$lookup": {
                        "from": "users",
                        "localField": "userId",
                        "foreignField": "_id",
                        "as": "user",
                    }
                },
                {"$unwind": "$user"},
                {"$match": {"user.isDeleted": {"$ne": True}, "user.status": "active"}},
                {"$count": "total"},
            ]
        ).to_list(length=1)
        active_doctors = active_doctor_docs[0]["total"] if active_doctor_docs else 0
        active_appointments = await self.appointments.count_documents(
            {"departmentId": object_id, "status": {"$in": ["scheduled", "confirmed", "in_progress", "rescheduled"]}}
        )
        if active_doctors > 0 or active_appointments > 0:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Cannot delete department while active doctors or appointments exist.",
            )
        result = await self.departments.delete_one({"_id": object_id})
        if result.deleted_count == 0:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found.")
        return {"message": "Department deleted successfully."}

    @staticmethod
    def _parse_id(value: str) -> ObjectId:
        if not ObjectId.is_valid(value):
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Invalid department id.")
        return ObjectId(value)

    @staticmethod
    def _serialize(doc: dict[str, Any]) -> dict[str, Any]:
        return {
            "id": str(doc["_id"]),
            "name": doc["name"],
            "description": doc.get("description", ""),
            "location": doc.get("location", ""),
            "status": doc.get("status", "active"),
            "created_at": doc.get("createdAt"),
            "updated_at": doc.get("updatedAt"),
        }
