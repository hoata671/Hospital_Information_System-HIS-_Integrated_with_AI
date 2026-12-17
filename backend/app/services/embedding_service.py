from openai import APIError, APITimeoutError, AsyncOpenAI

from app.core.config import settings


EMBEDDING_MODEL = "text-embedding-3-small"


class EmbeddingService:
    def __init__(self) -> None:
        if not settings.openai_api_key:
            raise ValueError("OPENAI_API_KEY is required for embedding generation.")

        self.client = AsyncOpenAI(api_key=settings.openai_api_key)

    async def generate_embedding(self, text: str) -> list[float]:
        normalized_text = " ".join(text.split())
        if not normalized_text:
            raise ValueError("Text for embedding must not be empty.")

        try:
            response = await self.client.embeddings.create(
                model=EMBEDDING_MODEL,
                input=normalized_text,
                encoding_format="float",
            )
        except APITimeoutError as exc:
            raise RuntimeError("OpenAI embedding request timed out.") from exc
        except APIError as exc:
            raise RuntimeError("OpenAI embedding request failed.") from exc

        if not response.data:
            raise RuntimeError("OpenAI did not return an embedding vector.")

        return list(response.data[0].embedding)

    async def generate_embeddings(self, texts: list[str]) -> list[list[float]]:
        normalized_texts = [" ".join(text.split()) for text in texts]
        normalized_texts = [text for text in normalized_texts if text]

        if not normalized_texts:
            raise ValueError("At least one non-empty text is required.")

        try:
            response = await self.client.embeddings.create(
                model=EMBEDDING_MODEL,
                input=normalized_texts,
                encoding_format="float",
            )
        except APITimeoutError as exc:
            raise RuntimeError("OpenAI embedding request timed out.") from exc
        except APIError as exc:
            raise RuntimeError("OpenAI embedding request failed.") from exc

        return [list(item.embedding) for item in response.data]
