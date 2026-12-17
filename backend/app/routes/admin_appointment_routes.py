from datetime import date

from fastapi import APIRouter, Depends, Query, status
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.core.database import get_database
from app.core.dependencies import get_current_admin_user
from app.schemas.admin_schema import (
    AdminAppointmentCreate,
    AdminAppointmentListQuery,
    AdminAppointmentUpdate,
)
from app.services.admin_appointment_service import AdminAppointmentService
from app.utils.response import run_route_safely


router = APIRouter(prefix="/api/admin/appointments", tags=["Admin Appointments"])


def get_service(database: AsyncIOMotorDatabase = Depends(get_database)) -> AdminAppointmentService:
    return AdminAppointmentService(database)


@router.get("")
async def list_appointments(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    search: str | None = None,
    status_filter: str | None = Query(
        default=None,
        alias="status",
        pattern="^(scheduled|confirmed|in_progress|completed|cancelled|rescheduled)$",
    ),
    patient_id: str | None = None,
    doctor_id: str | None = None,
    department_id: str | None = None,
    appointment_date: str | None = None,
    current_admin: dict = Depends(get_current_admin_user),
    service: AdminAppointmentService = Depends(get_service),
):
    parsed_date = None
    if appointment_date:
        parsed_date = date.fromisoformat(appointment_date)
    _ = AdminAppointmentListQuery(
        page=page,
        page_size=page_size,
        search=search,
        status=status_filter,
        patient_id=patient_id,
        doctor_id=doctor_id,
        department_id=department_id,
        appointment_date=parsed_date,
    )
    return await run_route_safely(
        lambda: service.list_appointments(
            page=page,
            page_size=page_size,
            search=search,
            status_filter=status_filter,
            patient_id=patient_id,
            doctor_id=doctor_id,
            department_id=department_id,
            appointment_date=parsed_date,
        )
    )


@router.get("/departments/options")
async def department_options(
    current_admin: dict = Depends(get_current_admin_user),
    service: AdminAppointmentService = Depends(get_service),
):
    return await run_route_safely(service.get_department_options)


@router.get("/doctors/options")
async def doctor_options(
    department_id: str,
    current_admin: dict = Depends(get_current_admin_user),
    service: AdminAppointmentService = Depends(get_service),
):
    return await run_route_safely(lambda: service.get_doctor_options_by_department(department_id))


@router.get("/patients/lookup")
async def lookup_patient(
    phone_number: str,
    current_admin: dict = Depends(get_current_admin_user),
    service: AdminAppointmentService = Depends(get_service),
):
    return await run_route_safely(lambda: service.lookup_patient_by_phone(phone_number))


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_appointment(
    payload: AdminAppointmentCreate,
    current_admin: dict = Depends(get_current_admin_user),
    service: AdminAppointmentService = Depends(get_service),
):
    return await run_route_safely(lambda: service.create_appointment(payload))


@router.put("/{appointment_id}")
async def update_appointment(
    appointment_id: str,
    payload: AdminAppointmentUpdate,
    current_admin: dict = Depends(get_current_admin_user),
    service: AdminAppointmentService = Depends(get_service),
):
    return await run_route_safely(lambda: service.update_appointment(appointment_id, payload))


@router.delete("/{appointment_id}")
async def delete_appointment(
    appointment_id: str,
    current_admin: dict = Depends(get_current_admin_user),
    service: AdminAppointmentService = Depends(get_service),
):
    return await run_route_safely(lambda: service.delete_appointment(appointment_id))
