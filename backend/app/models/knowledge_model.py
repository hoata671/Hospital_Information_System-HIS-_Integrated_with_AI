from datetime import datetime, timezone
from typing import Any

from motor.motor_asyncio import AsyncIOMotorDatabase
from pymongo import ASCENDING, TEXT


KNOWLEDGE_COLLECTION = "knowledge_base"
KNOWLEDGE_VECTOR_INDEX = "knowledge_embedding_index"


def build_knowledge_document(
    *,
    title: str,
    content: str,
    source: str,
    tags: list[str],
    embedding: list[float],
    created_by: str,
) -> dict[str, Any]:
    now = datetime.now(timezone.utc)
    return {
        "title": title,
        "content": content,
        "source": source,
        "tags": tags,
        "embedding": embedding,
        "createdBy": created_by,
        "isDeleted": False,
        "createdAt": now,
        "updatedAt": now,
    }


async def ensure_knowledge_indexes(database: AsyncIOMotorDatabase) -> None:
    knowledge_base = database[KNOWLEDGE_COLLECTION]
    await knowledge_base.create_index([("source", ASCENDING)])
    await knowledge_base.create_index([("isDeleted", ASCENDING)])
    await knowledge_base.create_index([("createdBy", ASCENDING)])
    await knowledge_base.create_index([("title", TEXT), ("content", TEXT), ("tags", TEXT), ("source", TEXT)])
