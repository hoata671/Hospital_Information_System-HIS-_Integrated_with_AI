from fastapi import APIRouter, Depends, Query, status
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.core.database import get_database
from app.core.dependencies import get_current_admin_user
from app.schemas.admin_schema import (
    AdminKnowledgeCreate,
    AdminKnowledgeListQuery,
    AdminKnowledgeUpdate,
)
from app.services.admin_knowledge_service import AdminKnowledgeService
from app.utils.response import run_route_safely


router = APIRouter(prefix="/api/admin/knowledge", tags=["Admin Knowledge"])


def get_service(database: AsyncIOMotorDatabase = Depends(get_database)) -> AdminKnowledgeService:
    return AdminKnowledgeService(database)


@router.get("")
async def list_knowledge(
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    search: str | None = None,
    source: str | None = None,
    tag: str | None = None,
    current_admin: dict = Depends(get_current_admin_user),
    service: AdminKnowledgeService = Depends(get_service),
):
    _ = AdminKnowledgeListQuery(
        page=page,
        page_size=page_size,
        search=search,
        source=source,
        tag=tag,
    )
    return await run_route_safely(
        lambda: service.list_knowledge(
            page=page,
            page_size=page_size,
            search=search,
            source=source,
            tag=tag,
        )
    )


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_knowledge(
    payload: AdminKnowledgeCreate,
    current_admin: dict = Depends(get_current_admin_user),
    service: AdminKnowledgeService = Depends(get_service),
):
    return await run_route_safely(lambda: service.create_knowledge(admin_user=current_admin, payload=payload))


@router.put("/{knowledge_id}")
async def update_knowledge(
    knowledge_id: str,
    payload: AdminKnowledgeUpdate,
    current_admin: dict = Depends(get_current_admin_user),
    service: AdminKnowledgeService = Depends(get_service),
):
    return await run_route_safely(lambda: service.update_knowledge(knowledge_id, payload))


@router.delete("/{knowledge_id}")
async def delete_knowledge(
    knowledge_id: str,
    current_admin: dict = Depends(get_current_admin_user),
    service: AdminKnowledgeService = Depends(get_service),
):
    return await run_route_safely(lambda: service.delete_knowledge(knowledge_id))


@router.post("/from-medical-record/{record_id}", status_code=status.HTTP_201_CREATED)
async def create_from_medical_record(
    record_id: str,
    current_admin: dict = Depends(get_current_admin_user),
    service: AdminKnowledgeService = Depends(get_service),
):
    return await run_route_safely(lambda: service.create_from_medical_record(admin_user=current_admin, record_id=record_id))


@router.get("/medical-records/search")
async def search_medical_records(
    search: str = Query(..., min_length=1),
    limit: int = Query(default=10, ge=1, le=30),
    current_admin: dict = Depends(get_current_admin_user),
    service: AdminKnowledgeService = Depends(get_service),
):
    return await run_route_safely(lambda: service.search_medical_records(search=search, limit=limit))


@router.get("/tags/search")
async def search_knowledge_tags(
    q: str = Query(..., min_length=1),
    limit: int = Query(default=12, ge=1, le=50),
    current_admin: dict = Depends(get_current_admin_user),
    service: AdminKnowledgeService = Depends(get_service),
):
    return await run_route_safely(lambda: service.search_tags(query=q, limit=limit))
