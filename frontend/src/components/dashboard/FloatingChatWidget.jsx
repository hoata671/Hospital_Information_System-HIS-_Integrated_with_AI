import React from "react";
import { Bot, MessageCircle, Send, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { sendChatbotQuery } from "../../api/chatbotApi";
import { getApiErrorMessage } from "../../utils/apiError";

const initialMessages = [
  {
    id: "welcome",
    role: "assistant",
    content:
      "Xin chào, tôi là trợ lý AI của HISbyThang. Bạn có thể hỏi về quy trình khám, đặt lịch hoặc định hướng khoa khám phù hợp.",
  },
];

function buildAssistantContent(response) {
  const parts = [response.answer];

  if (response.suggested_department) {
    parts.push(`Khoa gợi ý: ${response.suggested_department}`);
  }

  if (response.next_action) {
    parts.push(`Bước tiếp theo: ${response.next_action}`);
  }

  return parts.filter(Boolean).join("\n\n");
}

function TypingIndicator() {
  return (
    <div className="message-row assistant">
      <div className="chat-avatar">
        <Bot size={17} />
      </div>
      <div className="message-bubble typing-bubble" aria-label="AI đang suy nghĩ">
        <span />
        <span />
        <span />
      </div>
    </div>
  );
}

export default function FloatingChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState(initialMessages);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const scrollAnchorRef = useRef(null);

  useEffect(() => {
    if (open) {
      scrollAnchorRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, loading, open]);

  async function handleSubmit(event) {
    event.preventDefault();

    const query = input.trim();
    if (!query || loading) {
      return;
    }

    const userMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: query,
    };

    setMessages((current) => [...current, userMessage]);
    setInput("");
    setError("");
    setLoading(true);

    try {
      const response = await sendChatbotQuery(query);
      setMessages((current) => [
        ...current,
        {
          id: `assistant-${Date.now()}`,
          role: "assistant",
          content: buildAssistantContent(response),
        },
      ]);
    } catch (err) {
      const detail = getApiErrorMessage(
        err,
        "Chatbot tạm thời chưa thể phản hồi. Vui lòng thử lại sau.",
      );
      setError(detail);
      setMessages((current) => [
        ...current,
        {
          id: `assistant-error-${Date.now()}`,
          role: "assistant",
          content: detail,
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="floating-chat">
      {!open && (
        <div className="chat-tooltip">
          Bạn cần tư vấn khoa khám bệnh? Hãy hỏi tôi!
        </div>
      )}

      {open && (
        <section className="chat-window" aria-label="AI Chatbot">
          <header className="chat-window-header">
            <div className="chat-title">
              <span className="chat-title-icon">
                <Bot size={19} />
              </span>
              <div>
                <strong>AI Chatbot</strong>
                <small>Trợ lý hành chính và điều hướng khám</small>
              </div>
            </div>
            <button
              aria-label="Đóng chatbot"
              className="chat-close"
              onClick={() => setOpen(false)}
              type="button"
            >
              <X size={19} />
            </button>
          </header>

          <div className="chat-history">
            {messages.map((message) => (
              <div className={`message-row ${message.role}`} key={message.id}>
                {message.role === "assistant" && (
                  <div className="chat-avatar">
                    <Bot size={17} />
                  </div>
                )}
                <div className="message-bubble">
                  {message.content.split("\n").map((line, index) => (
                    <span key={`${message.id}-${index}`}>
                      {line}
                      {index < message.content.split("\n").length - 1 && <br />}
                    </span>
                  ))}
                </div>
              </div>
            ))}
            {loading && <TypingIndicator />}
            <div ref={scrollAnchorRef} />
          </div>

          {error && <div className="chat-error">{error}</div>}

          <form className="chat-input-row" onSubmit={handleSubmit}>
            <input
              aria-label="Nhập câu hỏi cho chatbot"
              disabled={loading}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Nhập câu hỏi của bạn..."
              type="text"
              value={input}
            />
            <button
              aria-label="Gửi câu hỏi"
              disabled={loading || !input.trim()}
              type="submit"
            >
              <Send size={18} />
            </button>
          </form>
        </section>
      )}

      <button
        aria-label={open ? "Đóng AI Chatbot" : "Mở AI Chatbot"}
        className="chat-fab"
        onClick={() => setOpen((current) => !current)}
        type="button"
      >
        {open ? <X size={27} /> : <MessageCircle size={27} />}
      </button>
    </div>
  );
}
