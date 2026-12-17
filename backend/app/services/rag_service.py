from datetime import datetime
from typing import Any

from motor.motor_asyncio import AsyncIOMotorDatabase

from app.models.knowledge_model import KNOWLEDGE_COLLECTION, KNOWLEDGE_VECTOR_INDEX
from app.services.embedding_service import EmbeddingService


class RagService:
    def __init__(
        self,
        database: AsyncIOMotorDatabase,
        embedding_service: EmbeddingService | None = None,
    ) -> None:
        self.knowledge_base = database[KNOWLEDGE_COLLECTION]
        self.embedding_service = embedding_service or EmbeddingService()

    async def search_relevant_documents(
        self,
        query: str,
        *,
        top_k: int = 5,
        num_candidates: int = 100,
    ) -> list[dict[str, Any]]:
        if top_k < 1 or top_k > 5:
            raise ValueError("top_k must be between 1 and 5.")

        query_embedding = await self.embedding_service.generate_embedding(query)

        pipeline = [
            {
                "$vectorSearch": {
                    "index": KNOWLEDGE_VECTOR_INDEX,
                    "path": "embedding",
                    "queryVector": query_embedding,
                    "filter": {"isDeleted": {"$ne": True}},
                    "numCandidates": max(num_candidates, top_k),
                    "limit": top_k,
                }
            },
            {
                "$project": {
                    "_id": 1,
                    "title": 1,
                    "content": 1,
                    "source": 1,
                    "createdAt": 1,
                    "score": {"$meta": "vectorSearchScore"},
                }
            },
        ]

        cursor = self.knowledge_base.aggregate(pipeline)
        documents: list[dict[str, Any]] = []

        async for document in cursor:
            documents.append(self._serialize_document(document))

        return documents

    @staticmethod
    def _serialize_document(document: dict[str, Any]) -> dict[str, Any]:
        created_at = document.get("createdAt")
        return {
            "id": str(document["_id"]),
            "title": document.get("title", ""),
            "content": document.get("content", ""),
            "source": document.get("source", ""),
            "score": document.get("score", 0),
            "created_at": created_at.isoformat()
            if isinstance(created_at, datetime)
            else created_at,
        }
