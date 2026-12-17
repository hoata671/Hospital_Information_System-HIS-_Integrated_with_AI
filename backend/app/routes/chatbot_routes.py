from fastapi import APIRouter, Depends
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.core.database import get_database
from app.core.dependencies import get_current_patient_user
from app.schemas.chatbot_schema import ChatbotQueryRequest, ChatbotQueryResponse
from app.services.chatbot_service import ChatbotService
from app.utils.response import run_route_safely


router = APIRouter(prefix="/api/chatbot", tags=["AI Chatbot"])


def get_chatbot_service(
    database: AsyncIOMotorDatabase = Depends(get_database),
) -> ChatbotService:
    return ChatbotService(database)


@router.post("/query", response_model=ChatbotQueryResponse)
async def query_chatbot(
    payload: ChatbotQueryRequest,
    current_user: dict = Depends(get_current_patient_user),
    chatbot_service: ChatbotService = Depends(get_chatbot_service),
) -> ChatbotQueryResponse:
    return await run_route_safely(lambda: chatbot_service.answer_query(payload.query))
