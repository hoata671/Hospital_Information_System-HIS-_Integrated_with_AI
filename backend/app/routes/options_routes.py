from fastapi import APIRouter, Depends, Query
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.core.database import get_database
from app.core.dependencies import get_current_user
from app.services.options_service import OptionsService
from app.utils.response import run_route_safely


router = APIRouter(prefix="/api/options", tags=["Options"])


def get_options_service(
    database: AsyncIOMotorDatabase = Depends(get_database),
) -> OptionsService:
    return OptionsService(database)


@router.get("/departments")
async def get_departments(
    q: str | None = Query(default=None),
    limit: int = Query(default=30, ge=1, le=100),
    include_inactive: bool = Query(default=False),
    current_user: dict = Depends(get_current_user),
    options_service: OptionsService = Depends(get_options_service),
):
    return await run_route_safely(
        lambda: options_service.get_departments(
            query=q,
            limit=limit,
            include_inactive=include_inactive,
        )
    )


@router.get("/doctors")
async def get_doctors(
    department_id: str | None = Query(default=None),
    q: str | None = Query(default=None),
    limit: int = Query(default=30, ge=1, le=100),
    current_user: dict = Depends(get_current_user),
    options_service: OptionsService = Depends(get_options_service),
):
    return await run_route_safely(
        lambda: options_service.get_doctors(
            department_id=department_id,
            query=q,
            limit=limit,
        )
    )


@router.get("/roles")
async def get_roles(
    current_user: dict = Depends(get_current_user),
):
    return await run_route_safely(OptionsService.get_roles)


@router.get("/user-statuses")
async def get_user_statuses(
    current_user: dict = Depends(get_current_user),
):
    return await run_route_safely(OptionsService.get_user_statuses)


@router.get("/department-statuses")
async def get_department_statuses(
    current_user: dict = Depends(get_current_user),
):
    return await run_route_safely(OptionsService.get_department_statuses)


@router.get("/appointment-statuses")
async def get_appointment_statuses(
    current_user: dict = Depends(get_current_user),
):
    return await run_route_safely(OptionsService.get_appointment_statuses)


@router.get("/appointment-time-slots")
async def get_appointment_time_slots(
    current_user: dict = Depends(get_current_user),
):
    return await run_route_safely(OptionsService.get_time_slots)


@router.get("/knowledge/sources")
async def get_knowledge_sources(
    q: str | None = Query(default=None),
    limit: int = Query(default=20, ge=1, le=100),
    current_user: dict = Depends(get_current_user),
    options_service: OptionsService = Depends(get_options_service),
):
    return await run_route_safely(lambda: options_service.get_knowledge_sources(query=q, limit=limit))


@router.get("/knowledge/tags")
async def get_knowledge_tags(
    q: str | None = Query(default=None),
    limit: int = Query(default=20, ge=1, le=100),
    current_user: dict = Depends(get_current_user),
    options_service: OptionsService = Depends(get_options_service),
):
    return await run_route_safely(lambda: options_service.get_knowledge_tags(query=q, limit=limit))


@router.get("/doctor-specializations")
async def get_doctor_specializations(
    q: str | None = Query(default=None),
    limit: int = Query(default=20, ge=1, le=100),
    current_user: dict = Depends(get_current_user),
    options_service: OptionsService = Depends(get_options_service),
):
    return await run_route_safely(
        lambda: options_service.get_doctor_specializations(query=q, limit=limit)
    )


@router.get("/genders")
async def get_gender_options(
    current_user: dict = Depends(get_current_user),
):
    return await run_route_safely(OptionsService.get_genders)


@router.get("/schedule-periods")
async def get_schedule_period_options(
    current_user: dict = Depends(get_current_user),
):
    return await run_route_safely(OptionsService.get_schedule_periods)
