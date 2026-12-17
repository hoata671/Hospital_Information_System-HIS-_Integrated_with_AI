from fastapi import APIRouter, Depends
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.core.database import get_database
from app.core.dependencies import get_current_patient_user
from app.schemas.patient_schema import PatientProfileResponse, PatientProfileUpdate
from app.services.patient_service import PatientService
from app.utils.response import run_route_safely


router = APIRouter(prefix="/api/patient", tags=["Patient Profile"])


def get_patient_service(
    database: AsyncIOMotorDatabase = Depends(get_database),
) -> PatientService:
    return PatientService(database)


@router.get("/profile", response_model=PatientProfileResponse)
async def get_profile(
    current_user: dict = Depends(get_current_patient_user),
    patient_service: PatientService = Depends(get_patient_service),
) -> PatientProfileResponse:
    return await run_route_safely(
        lambda: patient_service.get_or_create_profile(current_user)
    )


@router.put("/profile", response_model=PatientProfileResponse)
async def update_profile(
    payload: PatientProfileUpdate,
    current_user: dict = Depends(get_current_patient_user),
    patient_service: PatientService = Depends(get_patient_service),
) -> PatientProfileResponse:
    return await run_route_safely(
        lambda: patient_service.update_profile(user=current_user, payload=payload)
    )
