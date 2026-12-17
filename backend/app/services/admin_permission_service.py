from bson import ObjectId
from fastapi import HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.models.user_model import USER_COLLECTION
from app.schemas.admin_schema import AdminUserRoleUpdate, AdminUserStatusUpdate
from app.services.admin_user_service import AdminUserService


class AdminPermissionService:
    def __init__(self, database: AsyncIOMotorDatabase):
        self.database = database
        self.users = database[USER_COLLECTION]
        self.user_service = AdminUserService(database)

    async def update_role(
        self,
        *,
        current_admin: dict,
        user_id: str,
        payload: AdminUserRoleUpdate,
    ) -> dict:
        target_id = self._parse_id(user_id)
        if target_id == current_admin["_id"] and payload.role != "admin":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Admin cannot demote their own account.",
            )
        return await self.user_service.update_role(user_id, payload)

    async def update_status(
        self,
        *,
        current_admin: dict,
        user_id: str,
        payload: AdminUserStatusUpdate,
    ) -> dict:
        target_id = self._parse_id(user_id)
        target = await self.users.find_one({"_id": target_id, "isDeleted": {"$ne": True}})
        if not target:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

        if target_id == current_admin["_id"] and payload.status != "active":
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Admin cannot deactivate their own account.",
            )

        if target.get("role") == "admin" and payload.status == "inactive":
            active_admin_count = await self.users.count_documents(
                {
                    "role": "admin",
                    "status": "active",
                    "isDeleted": {"$ne": True},
                }
            )
            if active_admin_count <= 1:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="Cannot deactivate the last active admin.",
                )

        return await self.user_service.update_status(user_id, payload)

    @staticmethod
    def _parse_id(value: str) -> ObjectId:
        if not ObjectId.is_valid(value):
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Invalid user id.")
        return ObjectId(value)
