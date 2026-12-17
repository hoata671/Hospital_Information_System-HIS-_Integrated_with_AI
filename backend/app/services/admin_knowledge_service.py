from datetime import datetime, timezone
import re
from typing import Any

from bson import ObjectId
from fastapi import HTTPException, status
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.models.knowledge_model import KNOWLEDGE_COLLECTION, build_knowledge_document
from app.models.medical_record_model import MEDICAL_RECORD_COLLECTION
from app.schemas.admin_schema import AdminKnowledgeCreate, AdminKnowledgeUpdate
from app.services.embedding_service import EmbeddingService


class AdminKnowledgeService:
    def __init__(self, database: AsyncIOMotorDatabase):
        self.knowledge = database[KNOWLEDGE_COLLECTION]
        self.medical_records = database[MEDICAL_RECORD_COLLECTION]
        self.embedding_service = EmbeddingService()

    async def list_knowledge(
        self,
        *,
        page: int,
        page_size: int,
        search: str | None,
        source: str | None,
        tag: str | None,
    ) -> dict[str, Any]:
        query: dict[str, Any] = {"isDeleted": {"$ne": True}}
        if search:
            query["$or"] = [
                {"title": {"$regex": search, "$options": "i"}},
                {"content": {"$regex": search, "$options": "i"}},
                {"source": {"$regex": search, "$options": "i"}},
                {"tags": {"$regex": search, "$options": "i"}},
            ]
        if source:
            query["source"] = source
        if tag:
            tag_tokens = [token.strip().lower() for token in tag.split(",") if token.strip()]
            if tag_tokens:
                query["tags"] = {"$in": tag_tokens}
        total = await self.knowledge.count_documents(query)
        cursor = self.knowledge.find(query).sort("createdAt", -1).skip((page - 1) * page_size).limit(page_size)
        items = [self._serialize(item) async for item in cursor]
        return {"items": items, "meta": {"total": total, "page": page, "page_size": page_size}}

    async def create_knowledge(self, *, admin_user: dict[str, Any], payload: AdminKnowledgeCreate) -> dict[str, Any]:
        normalized_title = " ".join(payload.title.split())
        normalized_content = " ".join(payload.content.split())
        embedding = await self.embedding_service.generate_embedding(f"{normalized_title}\n{normalized_content}")
        doc = build_knowledge_document(
            title=normalized_title,
            content=normalized_content,
            source=payload.source,
            tags=payload.tags,
            embedding=embedding,
            created_by=str(admin_user["_id"]),
        )
        result = await self.knowledge.insert_one(doc)
        doc["_id"] = result.inserted_id
        return self._serialize(doc)

    async def update_knowledge(self, knowledge_id: str, payload: AdminKnowledgeUpdate) -> dict[str, Any]:
        object_id = self._parse_id(knowledge_id)
        current = await self.knowledge.find_one({"_id": object_id, "isDeleted": {"$ne": True}})
        if not current:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Knowledge not found.")
        updates = payload.model_dump(exclude_unset=True)
        changed_text = False
        if "title" in updates or "content" in updates:
            changed_text = True
        if "title" in updates and updates["title"] is not None:
            updates["title"] = " ".join(updates["title"].split())
        if "content" in updates and updates["content"] is not None:
            updates["content"] = " ".join(updates["content"].split())
        if "tags" in updates and updates["tags"] is not None:
            updates["tags"] = [tag.strip().lower() for tag in updates["tags"] if tag.strip()]
        if changed_text:
            title = updates.get("title", current["title"])
            content = updates.get("content", current["content"])
            updates["embedding"] = await self.embedding_service.generate_embedding(f"{title}\n{content}")
        updates["updatedAt"] = datetime.now(timezone.utc)
        updated = await self.knowledge.find_one_and_update(
            {"_id": object_id, "isDeleted": {"$ne": True}},
            {"$set": updates},
            return_document=True,
        )
        return self._serialize(updated)

    async def delete_knowledge(self, knowledge_id: str) -> dict[str, str]:
        object_id = self._parse_id(knowledge_id)
        result = await self.knowledge.update_one(
            {"_id": object_id, "isDeleted": {"$ne": True}},
            {"$set": {"isDeleted": True, "updatedAt": datetime.now(timezone.utc)}},
        )
        if result.matched_count == 0:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Knowledge not found.")
        return {"message": "Knowledge deleted successfully."}

    async def create_from_medical_record(self, *, admin_user: dict[str, Any], record_id: str) -> dict[str, Any]:
        object_id = self._parse_id(record_id)
        record = await self.medical_records.find_one({"_id": object_id})
        if not record:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Medical record not found.")
        title = " ".join(f"{record['symptoms']} - {record['diagnosis']}".split())
        content = " ".join(f"{record['treatmentPlan']} Prescription: {record.get('prescription', '')}".split())
        tags = [tag.strip().lower() for tag in record["symptoms"].split(",") if tag.strip()]
        payload = AdminKnowledgeCreate(title=title, content=content, source="medical_record", tags=tags)
        return await self.create_knowledge(admin_user=admin_user, payload=payload)

    async def search_medical_records(self, *, search: str, limit: int = 10) -> list[dict[str, Any]]:
        keyword = (search or "").strip()
        if not keyword:
            return []
        cursor = (
            self.medical_records.find(
                {
                    "$or": [
                        {"symptoms": {"$regex": keyword, "$options": "i"}},
                        {"diagnosis": {"$regex": keyword, "$options": "i"}},
                    ]
                }
            )
            .sort("createdAt", -1)
            .limit(limit)
        )
        return [
            {
                "id": str(doc["_id"]),
                "symptoms": doc.get("symptoms", ""),
                "diagnosis": doc.get("diagnosis", ""),
                "treatment_plan": doc.get("treatmentPlan", ""),
                "prescription": doc.get("prescription", ""),
                "created_at": doc.get("createdAt"),
            }
            async for doc in cursor
        ]

    async def search_tags(self, *, query: str, limit: int = 12) -> list[str]:
        keyword = (query or "").strip().lower()
        if not keyword:
            return []
        escaped_keyword = re.escape(keyword)
        pipeline = [
            {"$match": {"isDeleted": {"$ne": True}}},
            {"$unwind": "$tags"},
            {"$addFields": {"tagNormalized": {"$toLower": "$tags"}}},
            {"$match": {"tagNormalized": {"$regex": escaped_keyword, "$options": "i"}}},
            {"$group": {"_id": "$tagNormalized"}},
            {"$sort": {"_id": 1}},
            {"$limit": limit},
        ]
        rows = await self.knowledge.aggregate(pipeline).to_list(length=limit)
        return [row["_id"] for row in rows if row.get("_id")]

    @staticmethod
    def _parse_id(value: str) -> ObjectId:
        if not ObjectId.is_valid(value):
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Invalid knowledge id.")
        return ObjectId(value)

    @staticmethod
    def _serialize(doc: dict[str, Any]) -> dict[str, Any]:
        return {
            "id": str(doc["_id"]),
            "title": doc["title"],
            "content": doc["content"],
            "source": doc.get("source", ""),
            "tags": doc.get("tags", []),
            "created_by": doc.get("createdBy"),
            "created_at": doc.get("createdAt"),
            "updated_at": doc.get("updatedAt"),
        }
