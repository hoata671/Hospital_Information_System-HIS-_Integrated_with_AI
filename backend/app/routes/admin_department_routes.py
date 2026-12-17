from fastapi import APIRouter, Depends, Query, status
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.core.database import get_database
from app.core.dependencies import get_current_admin_user
from app.schemas.admin_schema import DepartmentCreate, DepartmentListQuery, DepartmentUpdate
from app.services.admin_department_service import AdminDepartmentService
from app.utils.response import run_route_safely


router = APIRouter(prefix="/api/admin/departments", tags=["Admin Departments"])


def get_service(database: AsyncIOMotorDatabase = Depends(get_database)) -> AdminDepartmentService:
    return AdminDepartmentService(database)


@router.get("")
async def list_departments(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    search: str | None = None,
    status_filter: str | None = Query(default=None, alias="status", pattern="^(active|inactive)$"),
    current_admin: dict = Depends(get_current_admin_user),
    service: AdminDepartmentService = Depends(get_service),
):
    _ = DepartmentListQuery(page=page, page_size=page_size, search=search, status=status_filter)
    return await run_route_safely(
        lambda: service.list_departments_filtered(
            page=page,
            page_size=page_size,
            search=search,
            status_filter=status_filter,
        )
    )


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_department(
    payload: DepartmentCreate,
    current_admin: dict = Depends(get_current_admin_user),
    service: AdminDepartmentService = Depends(get_service),
):
    return await run_route_safely(lambda: service.create_department(payload))


@router.put("/{department_id}")
async def update_department(
    department_id: str,
    payload: DepartmentUpdate,
    current_admin: dict = Depends(get_current_admin_user),
    service: AdminDepartmentService = Depends(get_service),
):
    return await run_route_safely(lambda: service.update_department(department_id, payload))


@router.delete("/{department_id}")
async def delete_department(
    department_id: str,
    current_admin: dict = Depends(get_current_admin_user),
    service: AdminDepartmentService = Depends(get_service),
):
    return await run_route_safely(lambda: service.delete_department(department_id))
