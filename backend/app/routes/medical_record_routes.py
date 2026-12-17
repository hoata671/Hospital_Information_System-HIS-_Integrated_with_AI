from fastapi import APIRouter, Depends, status
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.core.database import get_database
from app.core.dependencies import get_current_doctor_user
from app.schemas.medical_record_schema import (
    MedicalRecordCreate,
    MedicalRecordResponse,
    MedicalRecordUpdate,
)
from app.services.medical_record_service import MedicalRecordService
from app.utils.response import run_route_safely


router = APIRouter(prefix="/api/medical-records", tags=["Medical Records"])


def get_medical_record_service(
    database: AsyncIOMotorDatabase = Depends(get_database),
) -> MedicalRecordService:
    return MedicalRecordService(database)


@router.post(
    "",
    response_model=MedicalRecordResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_medical_record(
    payload: MedicalRecordCreate,
    current_user: dict = Depends(get_current_doctor_user),
    medical_record_service: MedicalRecordService = Depends(get_medical_record_service),
) -> MedicalRecordResponse:
    return await run_route_safely(
        lambda: medical_record_service.create_record(
            user=current_user,
            payload=payload,
        )
    )


@router.put("/{record_id}", response_model=MedicalRecordResponse)
async def update_medical_record(
    record_id: str,
    payload: MedicalRecordUpdate,
    current_user: dict = Depends(get_current_doctor_user),
    medical_record_service: MedicalRecordService = Depends(get_medical_record_service),
) -> MedicalRecordResponse:
    return await run_route_safely(
        lambda: medical_record_service.update_record(
            user=current_user,
            record_id=record_id,
            payload=payload,
        )
    )


@router.get("/patient/{patient_id}", response_model=list[MedicalRecordResponse])
async def get_patient_medical_records(
    patient_id: str,
    current_user: dict = Depends(get_current_doctor_user),
    medical_record_service: MedicalRecordService = Depends(get_medical_record_service),
) -> list[MedicalRecordResponse]:
    return await run_route_safely(
        lambda: medical_record_service.list_patient_records(
            user=current_user,
            patient_id=patient_id,
        )
    )
