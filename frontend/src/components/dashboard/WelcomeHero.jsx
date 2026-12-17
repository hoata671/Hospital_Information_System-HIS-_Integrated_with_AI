import React from "react";
import { Bot, Stethoscope } from "lucide-react";

export default function WelcomeHero({ name = "Patient" }) {
  return (
    <section className="welcome-hero">
      <div className="hero-copy">
        <h2>Xin chào, {name}!</h2>
        <p>
          Theo dõi lịch khám, cập nhật hồ sơ và nhận hỗ trợ định hướng từ AI
          Chatbot của bệnh viện.
        </p>
        <button className="hero-action" type="button">
          <Bot size={19} />
          Hỏi đáp với AI Chatbot
        </button>
      </div>
      <Stethoscope className="hero-graphic" size={190} strokeWidth={1.2} />
    </section>
  );
}
