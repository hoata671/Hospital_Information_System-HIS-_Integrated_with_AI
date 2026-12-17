import re
from typing import Any

from fastapi import HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.schemas.chatbot_schema import ChatbotQueryResponse, RetrievedKnowledge
from app.services.openai_service import OpenAIService
from app.services.rag_service import RagService


CHATBOT_FALLBACK_MESSAGE = (
    "Hệ thống đang bận, vui lòng thử lại sau. "
    "Nếu bạn có triệu chứng nặng hoặc cần hỗ trợ khẩn cấp, hãy liên hệ bệnh viện "
    "hoặc đến cơ sở y tế gần nhất."
)

DEPARTMENT_PATTERNS = [
    (r"tim|đau ngực|hồi hộp|khó thở", "Khoa Tim mạch"),
    (r"đau đầu|chóng mặt|co giật|tê yếu|thần kinh", "Khoa Thần kinh"),
    (r"ho|khò khè|viêm phổi|hô hấp", "Khoa Hô hấp"),
    (r"đau bụng|tiêu hóa|buồn nôn|dạ dày|gan", "Khoa Tiêu hóa"),
    (r"da|ngứa|phát ban|dị ứng", "Khoa Da liễu"),
    (r"sốt|mệt mỏi|nội tổng quát", "Khoa Nội tổng quát"),
]


class ChatbotService:
    def __init__(
        self,
        database: AsyncIOMotorDatabase,
        rag_service: RagService | None = None,
        openai_service: OpenAIService | None = None,
    ) -> None:
        self.database = database
        self.rag_service = rag_service
        self.openai_service = openai_service

    async def answer_query(self, query: str) -> ChatbotQueryResponse:
        normalized_query = " ".join(query.split())
        if not normalized_query:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Query must not be empty.",
            )

        documents: list[dict[str, Any]] = []
        try:
            rag_service = self.rag_service or RagService(self.database)
            documents = await rag_service.search_relevant_documents(
                normalized_query,
                top_k=5,
            )
        except Exception:
            # RAG failure should not expose database/vector-search details to patients.
            documents = []

        context = self._build_context(documents)

        try:
            openai_service = self.openai_service or OpenAIService()
            answer = await openai_service.generate_chatbot_answer(
                user_query=normalized_query,
                context=context,
            )
        except Exception:
            answer = CHATBOT_FALLBACK_MESSAGE

        return ChatbotQueryResponse(
            answer=answer,
            suggested_department=self._suggest_department(normalized_query, answer),
            next_action=self._suggest_next_action(normalized_query),
            retrieved_documents=[
                RetrievedKnowledge(
                    id=document["id"],
                    title=document["title"],
                    content=document["content"],
                    source=document["source"],
                    score=float(document.get("score", 0)),
                )
                for document in documents
            ],
        )

    @staticmethod
    def _build_context(documents: list[dict[str, Any]]) -> str:
        if not documents:
            return ""

        context_blocks = []
        for index, document in enumerate(documents, start=1):
            content = document.get("content", "")
            if len(content) > 900:
                content = f"{content[:900].strip()}..."

            context_blocks.append(
                "\n".join(
                    [
                        f"[Tài liệu {index}] {document.get('title', 'Không tiêu đề')}",
                        f"Nguồn: {document.get('source', 'Nội bộ')}",
                        f"Nội dung: {content}",
                    ]
                )
            )

        return "\n\n".join(context_blocks)

    @staticmethod
    def _suggest_department(query: str, answer: str) -> str | None:
        combined = f"{query}\n{answer}".lower()
        for pattern, department in DEPARTMENT_PATTERNS:
            if re.search(pattern, combined):
                return department
        return None

    @staticmethod
    def _suggest_next_action(query: str) -> str:
        urgent_keywords = [
            "đau ngực",
            "khó thở",
            "ngất",
            "mất ý thức",
            "chảy máu",
        ]
        lowered = query.lower()
        if any(keyword in lowered for keyword in urgent_keywords):
            return "Nếu triệu chứng nặng hoặc diễn tiến nhanh, hãy đến cấp cứu ngay."

        return "Bạn có thể đặt lịch khám hoặc liên hệ bệnh viện để được hướng dẫn chi tiết."
