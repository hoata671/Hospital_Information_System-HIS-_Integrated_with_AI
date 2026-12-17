from fastapi import APIRouter, Depends
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.core.database import get_database
from app.core.dependencies import get_current_admin_user
from app.schemas.admin_schema import AdminUserRoleUpdate, AdminUserStatusUpdate
from app.services.admin_permission_service import AdminPermissionService
from app.utils.response import run_route_safely


router = APIRouter(prefix="/api/admin/users", tags=["Admin Permissions"])


def get_service(database: AsyncIOMotorDatabase = Depends(get_database)) -> AdminPermissionService:
    return AdminPermissionService(database)


@router.put("/{user_id}/role")
async def update_role(
    user_id: str,
    payload: AdminUserRoleUpdate,
    current_admin: dict = Depends(get_current_admin_user),
    service: AdminPermissionService = Depends(get_service),
):
    return await run_route_safely(
        lambda: service.update_role(current_admin=current_admin, user_id=user_id, payload=payload)
    )


@router.put("/{user_id}/status")
async def update_status(
    user_id: str,
    payload: AdminUserStatusUpdate,
    current_admin: dict = Depends(get_current_admin_user),
    service: AdminPermissionService = Depends(get_service),
):
    return await run_route_safely(
        lambda: service.update_status(current_admin=current_admin, user_id=user_id, payload=payload)
    )
