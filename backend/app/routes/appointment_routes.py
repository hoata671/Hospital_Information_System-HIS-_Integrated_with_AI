from fastapi import APIRouter, Depends, status
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.core.database import get_database
from app.core.dependencies import get_current_patient_user
from app.schemas.appointment_schema import (
    AppointmentCancelResponse,
    AppointmentCreate,
    AppointmentRescheduleRequest,
    AppointmentResponse,
    AppointmentUpdate,
)
from app.services.appointment_service import AppointmentService
from app.utils.response import run_route_safely


router = APIRouter(prefix="/api/appointments", tags=["Appointments"])


def get_appointment_service(
    database: AsyncIOMotorDatabase = Depends(get_database),
) -> AppointmentService:
    return AppointmentService(database)


@router.post("", response_model=AppointmentResponse, status_code=status.HTTP_201_CREATED)
async def create_appointment(
    payload: AppointmentCreate,
    current_user: dict = Depends(get_current_patient_user),
    appointment_service: AppointmentService = Depends(get_appointment_service),
) -> AppointmentResponse:
    return await run_route_safely(
        lambda: appointment_service.create_appointment(
            user=current_user,
            payload=payload,
        )
    )


@router.get("", response_model=list[AppointmentResponse])
async def list_appointments(
    current_user: dict = Depends(get_current_patient_user),
    appointment_service: AppointmentService = Depends(get_appointment_service),
) -> list[AppointmentResponse]:
    return await run_route_safely(
        lambda: appointment_service.list_patient_appointments(user=current_user)
    )


@router.put("/{appointment_id}", response_model=AppointmentResponse)
async def update_appointment(
    appointment_id: str,
    payload: AppointmentUpdate,
    current_user: dict = Depends(get_current_patient_user),
    appointment_service: AppointmentService = Depends(get_appointment_service),
) -> AppointmentResponse:
    return await run_route_safely(
        lambda: appointment_service.update_appointment(
            user=current_user,
            appointment_id=appointment_id,
            payload=payload,
        )
    )


@router.put("/{appointment_id}/reschedule", response_model=AppointmentResponse)
async def reschedule_appointment(
    appointment_id: str,
    payload: AppointmentRescheduleRequest,
    current_user: dict = Depends(get_current_patient_user),
    appointment_service: AppointmentService = Depends(get_appointment_service),
) -> AppointmentResponse:
    return await run_route_safely(
        lambda: appointment_service.reschedule_appointment(
            user=current_user,
            appointment_id=appointment_id,
            payload=payload,
        )
    )


@router.put("/{appointment_id}/cancel", response_model=AppointmentCancelResponse)
async def cancel_appointment_by_update(
    appointment_id: str,
    current_user: dict = Depends(get_current_patient_user),
    appointment_service: AppointmentService = Depends(get_appointment_service),
) -> AppointmentCancelResponse:
    appointment = await run_route_safely(
        lambda: appointment_service.cancel_appointment(
            user=current_user,
            appointment_id=appointment_id,
        )
    )
    return AppointmentCancelResponse(
        message="Appointment cancelled successfully.",
        appointment=appointment,
    )


@router.delete("/{appointment_id}", response_model=AppointmentCancelResponse)
async def cancel_appointment(
    appointment_id: str,
    current_user: dict = Depends(get_current_patient_user),
    appointment_service: AppointmentService = Depends(get_appointment_service),
) -> AppointmentCancelResponse:
    appointment = await run_route_safely(
        lambda: appointment_service.cancel_appointment(
            user=current_user,
            appointment_id=appointment_id,
        )
    )
    return AppointmentCancelResponse(
        message="Appointment cancelled successfully.",
        appointment=appointment,
    )
