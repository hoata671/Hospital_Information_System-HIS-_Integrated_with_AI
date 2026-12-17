from fastapi import APIRouter, Depends, Query, status
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.core.database import get_database
from app.core.dependencies import get_current_admin_user
from app.schemas.admin_schema import AdminUserCreate, AdminUserListQuery, AdminUserUpdate
from app.services.admin_user_service import AdminUserService
from app.utils.response import run_route_safely


router = APIRouter(prefix="/api/admin/users", tags=["Admin Users"])


def get_service(database: AsyncIOMotorDatabase = Depends(get_database)) -> AdminUserService:
    return AdminUserService(database)


@router.get("")
async def list_users(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    search: str | None = None,
    role: str | None = Query(default=None, pattern="^(patient|doctor|admin)$"),
    status_filter: str | None = Query(default=None, alias="status", pattern="^(active|inactive)$"),
    include_deleted: bool = False,
    current_admin: dict = Depends(get_current_admin_user),
    service: AdminUserService = Depends(get_service),
):
    _ = AdminUserListQuery(
        page=page,
        page_size=page_size,
        search=search,
        role=role,
        status=status_filter,
        include_deleted=include_deleted,
    )
    return await run_route_safely(
        lambda: service.list_users(
            page=page,
            page_size=page_size,
            search=search,
            role=role,
            status_filter=status_filter,
            include_deleted=include_deleted,
        )
    )


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_user(
    payload: AdminUserCreate,
    current_admin: dict = Depends(get_current_admin_user),
    service: AdminUserService = Depends(get_service),
):
    return await run_route_safely(lambda: service.create_user(payload))


@router.put("/{user_id}")
async def update_user(
    user_id: str,
    payload: AdminUserUpdate,
    current_admin: dict = Depends(get_current_admin_user),
    service: AdminUserService = Depends(get_service),
):
    return await run_route_safely(lambda: service.update_user(user_id, payload))


@router.delete("/{user_id}")
async def delete_user(
    user_id: str,
    current_admin: dict = Depends(get_current_admin_user),
    service: AdminUserService = Depends(get_service),
):
    return await run_route_safely(lambda: service.delete_user(user_id))
