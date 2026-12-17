from datetime import date

from fastapi import APIRouter, Depends, Query
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.core.database import get_database
from app.core.dependencies import get_current_doctor_user
from app.schemas.doctor_schema import (
    DoctorAppointmentResponse,
    DoctorDashboardSummaryResponse,
    DoctorPatientHistoryItemResponse,
    DoctorProfileResponse,
    DoctorProfileUpdateRequest,
    PatientHistoryResponse,
    PatientInfoResponse,
)
from app.services.doctor_service import DoctorService
from app.services.patient_history_service import PatientHistoryService
from app.utils.response import run_route_safely


router = APIRouter(prefix="/api/doctor", tags=["Doctor"])


def get_doctor_service(
    database: AsyncIOMotorDatabase = Depends(get_database),
) -> DoctorService:
    return DoctorService(database)


def get_patient_history_service(
    database: AsyncIOMotorDatabase = Depends(get_database),
) -> PatientHistoryService:
    return PatientHistoryService(database)


@router.get("/schedule", response_model=list[DoctorAppointmentResponse])
async def get_schedule(
    schedule_date: date | None = Query(default=None),
    period: str | None = Query(default=None, pattern="^(morning|afternoon)$"),
    current_user: dict = Depends(get_current_doctor_user),
    doctor_service: DoctorService = Depends(get_doctor_service),
) -> list[DoctorAppointmentResponse]:
    return await run_route_safely(
        lambda: doctor_service.get_schedule(
            user=current_user,
            schedule_date=schedule_date,
            period=period,
        )
    )


@router.get("/profile", response_model=DoctorProfileResponse)
async def get_profile(
    current_user: dict = Depends(get_current_doctor_user),
    doctor_service: DoctorService = Depends(get_doctor_service),
) -> DoctorProfileResponse:
    return await run_route_safely(lambda: doctor_service.get_profile(current_user))


@router.put("/profile", response_model=DoctorProfileResponse)
async def update_profile(
    payload: DoctorProfileUpdateRequest,
    current_user: dict = Depends(get_current_doctor_user),
    doctor_service: DoctorService = Depends(get_doctor_service),
) -> DoctorProfileResponse:
    return await run_route_safely(lambda: doctor_service.update_profile(user=current_user, payload=payload))


@router.get("/schedule/today", response_model=list[DoctorAppointmentResponse])
async def get_today_schedule(
    period: str | None = Query(default=None, pattern="^(morning|afternoon)$"),
    current_user: dict = Depends(get_current_doctor_user),
    doctor_service: DoctorService = Depends(get_doctor_service),
) -> list[DoctorAppointmentResponse]:
    return await run_route_safely(
        lambda: doctor_service.get_today_schedule(user=current_user, period=period)
    )


@router.get("/dashboard-summary", response_model=DoctorDashboardSummaryResponse)
async def get_dashboard_summary(
    current_user: dict = Depends(get_current_doctor_user),
    doctor_service: DoctorService = Depends(get_doctor_service),
) -> DoctorDashboardSummaryResponse:
    return await run_route_safely(lambda: doctor_service.get_dashboard_summary(current_user))


@router.get("/history", response_model=list[DoctorPatientHistoryItemResponse])
async def get_patient_history_items(
    limit: int = Query(default=20, ge=1, le=100),
    current_user: dict = Depends(get_current_doctor_user),
    doctor_service: DoctorService = Depends(get_doctor_service),
) -> list[DoctorPatientHistoryItemResponse]:
    return await run_route_safely(
        lambda: doctor_service.get_patient_history_items(user=current_user, limit=limit)
    )


@router.get("/patient/{patient_id}", response_model=PatientInfoResponse)
async def get_patient_info(
    patient_id: str,
    current_user: dict = Depends(get_current_doctor_user),
    patient_history_service: PatientHistoryService = Depends(get_patient_history_service),
) -> PatientInfoResponse:
    return await run_route_safely(
        lambda: patient_history_service.get_patient_info(patient_id)
    )


@router.get("/patient/{patient_id}/history", response_model=PatientHistoryResponse)
async def get_patient_history(
    patient_id: str,
    current_user: dict = Depends(get_current_doctor_user),
    patient_history_service: PatientHistoryService = Depends(get_patient_history_service),
) -> PatientHistoryResponse:
    return await run_route_safely(
        lambda: patient_history_service.get_patient_history(
            user=current_user,
            patient_id=patient_id,
        )
    )
