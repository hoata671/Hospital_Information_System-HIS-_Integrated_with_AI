from datetime import datetime, timezone
from typing import Any

from bson import ObjectId
from fastapi import HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase
from pymongo.errors import DuplicateKeyError

from app.core.security import get_password_hash
from app.models.user_model import USER_COLLECTION
from app.schemas.admin_schema import (
    AdminUserCreate,
    AdminUserRoleUpdate,
    AdminUserStatusUpdate,
    AdminUserUpdate,
)
from app.services.auth_service import serialize_user


class AdminUserService:
    def __init__(self, database: AsyncIOMotorDatabase):
        self.users = database[USER_COLLECTION]

    async def list_users(
        self,
        *,
        page: int,
        page_size: int,
        search: str | None,
        role: str | None,
        status_filter: str | None,
        include_deleted: bool,
    ) -> dict[str, Any]:
        query: dict[str, Any] = {}
        if not include_deleted:
            query["isDeleted"] = {"$ne": True}
        if search:
            query["$or"] = [
                {"username": {"$regex": search, "$options": "i"}},
                {"email": {"$regex": search, "$options": "i"}},
                {"role": {"$regex": search, "$options": "i"}},
                {"status": {"$regex": search, "$options": "i"}},
            ]
        if role:
            query["role"] = role
        if status_filter:
            query["status"] = status_filter

        total = await self.users.count_documents(query)
        cursor = self.users.find(query).sort("createdAt", -1).skip((page - 1) * page_size).limit(page_size)
        items = [serialize_user(user).model_dump() async for user in cursor]
        return {"items": items, "meta": {"total": total, "page": page, "page_size": page_size}}

    async def create_user(self, payload: AdminUserCreate) -> dict[str, Any]:
        now = datetime.now(timezone.utc)
        doc = {
            "username": payload.username.strip(),
            "email": payload.email.lower(),
            "passwordHash": get_password_hash(payload.password),
            "role": payload.role,
            "status": payload.status,
            "isDeleted": False,
            "lastLogin": None,
            "description": payload.description or "",
            "createdAt": now,
            "updatedAt": now,
        }
        try:
            result = await self.users.insert_one(doc)
        except DuplicateKeyError as exc:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email or username already exists.") from exc
        doc["_id"] = result.inserted_id
        return serialize_user(doc).model_dump()

    async def update_user(self, user_id: str, payload: AdminUserUpdate) -> dict[str, Any]:
        object_id = self._parse_id(user_id)
        updates = payload.model_dump(exclude_unset=True)
        raw_password = updates.pop("password", None)
        if raw_password:
            updates["passwordHash"] = get_password_hash(raw_password)
        if "email" in updates and updates["email"] is not None:
            updates["email"] = str(updates["email"]).lower()
        if not updates:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No fields were provided for update.")
        updates["updatedAt"] = datetime.now(timezone.utc)
        try:
            updated = await self.users.find_one_and_update(
                {"_id": object_id, "isDeleted": {"$ne": True}},
                {"$set": updates},
                return_document=True,
            )
        except DuplicateKeyError as exc:
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email or username already exists.") from exc
        if not updated:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
        return serialize_user(updated).model_dump()

    async def delete_user(self, user_id: str) -> dict[str, str]:
        object_id = self._parse_id(user_id)
        result = await self.users.update_one(
            {"_id": object_id, "isDeleted": {"$ne": True}},
            {"$set": {"isDeleted": True, "status": "inactive", "updatedAt": datetime.now(timezone.utc)}},
        )
        if result.matched_count == 0:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
        return {"message": "User deactivated successfully."}

    async def update_role(self, user_id: str, payload: AdminUserRoleUpdate) -> dict[str, Any]:
        return await self.update_user(user_id, AdminUserUpdate(role=payload.role))

    async def update_status(self, user_id: str, payload: AdminUserStatusUpdate) -> dict[str, Any]:
        return await self.update_user(user_id, AdminUserUpdate(status=payload.status))

    @staticmethod
    def _parse_id(value: str) -> ObjectId:
        if not ObjectId.is_valid(value):
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Invalid user id.")
        return ObjectId(value)
