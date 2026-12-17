from pydantic import BaseModel, Field


class ChatbotQueryRequest(BaseModel):
    query: str = Field(..., min_length=2, max_length=2000)


class RetrievedKnowledge(BaseModel):
    id: str
    title: str
    content: str
    source: str
    score: float = 0


class ChatbotQueryResponse(BaseModel):
    answer: str
    suggested_department: str | None = None
    next_action: str | None = None
    retrieved_documents: list[RetrievedKnowledge] = []
