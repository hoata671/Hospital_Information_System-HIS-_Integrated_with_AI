from fastapi import APIRouter, Depends, Query, status
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.core.database import get_database
from app.core.dependencies import get_current_admin_user
from app.schemas.admin_schema import AdminPatientCreate, AdminPatientListQuery, AdminPatientUpdate
from app.services.admin_patient_service import AdminPatientService
from app.utils.response import run_route_safely


router = APIRouter(prefix="/api/admin/patients", tags=["Admin Patients"])


def get_service(database: AsyncIOMotorDatabase = Depends(get_database)) -> AdminPatientService:
    return AdminPatientService(database)


@router.get("")
async def list_patients(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    search: str | None = None,
    status_filter: str | None = Query(default=None, alias="status", pattern="^(active|inactive)$"),
    include_deleted: bool = False,
    current_admin: dict = Depends(get_current_admin_user),
    service: AdminPatientService = Depends(get_service),
):
    _ = AdminPatientListQuery(
        page=page,
        page_size=page_size,
        search=search,
        status=status_filter,
        include_deleted=include_deleted,
    )
    return await run_route_safely(
        lambda: service.list_patients_filtered(
            page=page,
            page_size=page_size,
            search=search,
            status_filter=status_filter,
            include_deleted=include_deleted,
        )
    )


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_patient(
    payload: AdminPatientCreate,
    current_admin: dict = Depends(get_current_admin_user),
    service: AdminPatientService = Depends(get_service),
):
    return await run_route_safely(lambda: service.create_patient(payload))


@router.put("/{patient_id}")
async def update_patient(
    patient_id: str,
    payload: AdminPatientUpdate,
    current_admin: dict = Depends(get_current_admin_user),
    service: AdminPatientService = Depends(get_service),
):
    return await run_route_safely(lambda: service.update_patient(patient_id, payload))


@router.delete("/{patient_id}")
async def delete_patient(
    patient_id: str,
    current_admin: dict = Depends(get_current_admin_user),
    service: AdminPatientService = Depends(get_service),
):
    return await run_route_safely(lambda: service.delete_patient(patient_id))
