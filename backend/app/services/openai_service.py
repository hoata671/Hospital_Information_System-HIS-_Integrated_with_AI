from openai import APIError, APITimeoutError, AsyncOpenAI

from app.core.config import settings


CHAT_MODEL = "gpt-4o-mini"

SYSTEM_PROMPT = """
Bạn là trợ lý AI cho Cổng thông tin Bệnh nhân của hệ thống HIS.

Vai trò được phép:
- Hỗ trợ hành chính bệnh viện.
- Hướng dẫn quy trình đặt lịch, chuẩn bị hồ sơ, chọn khoa khám phù hợp.
- Tư vấn định hướng ban đầu dựa trên triệu chứng ở mức an toàn.
- Ưu tiên tri thức nội bộ được cung cấp trong phần NGỮ CẢNH.

Quy tắc bắt buộc:
- Không tự chẩn đoán bệnh, không kết luận bệnh lý, không thay thế bác sĩ.
- Không đưa phác đồ điều trị, liều thuốc, hoặc chỉ dẫn y khoa nguy hiểm.
- Nếu ngữ cảnh không đủ, nói rõ là chưa có đủ dữ liệu nội bộ và đưa hướng dẫn an toàn.
- Nếu có dấu hiệu cấp cứu như đau ngực dữ dội, khó thở, yếu liệt, mất ý thức, chảy máu nhiều,
  khuyến nghị người bệnh đi cấp cứu hoặc gọi số khẩn cấp tại địa phương.
- Trả lời ngắn gọn, rõ ràng, có căn cứ. Không bịa thông tin ngoài ngữ cảnh.

Định dạng phản hồi:
- Trả lời bằng tiếng Việt.
- Nếu phù hợp, nêu "Khoa gợi ý" và "Bước tiếp theo" dựa trên ngữ cảnh.
""".strip()


class OpenAIService:
    def __init__(self) -> None:
        if not settings.openai_api_key:
            raise ValueError("OPENAI_API_KEY is required for chatbot generation.")

        self.client = AsyncOpenAI(api_key=settings.openai_api_key)

    async def generate_chatbot_answer(
        self,
        *,
        user_query: str,
        context: str,
    ) -> str:
        try:
            response = await self.client.chat.completions.create(
                model=CHAT_MODEL,
                temperature=0.2,
                messages=[
                    {"role": "system", "content": SYSTEM_PROMPT},
                    {
                        "role": "user",
                        "content": (
                            "NGỮ CẢNH TRI THỨC NỘI BỘ:\n"
                            f"{context or 'Không tìm thấy tài liệu nội bộ phù hợp.'}\n\n"
                            "CÂU HỎI CỦA BỆNH NHÂN:\n"
                            f"{user_query}"
                        ),
                    },
                ],
            )
        except APITimeoutError as exc:
            raise RuntimeError("OpenAI chatbot request timed out.") from exc
        except APIError as exc:
            raise RuntimeError("OpenAI chatbot request failed.") from exc

        answer = response.choices[0].message.content if response.choices else None
        if not answer:
            raise RuntimeError("OpenAI did not return a chatbot answer.")

        return answer.strip()
