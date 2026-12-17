import React from "react";
import { Bot, CalendarPlus, FileText, HeartPulse } from "lucide-react";

const actions = [
  {
    title: "Đặt lịch khám mới",
    description: "Chọn khoa, bác sĩ và khung giờ phù hợp.",
    icon: CalendarPlus,
    tone: "blue",
  },
  {
    title: "Lưu ý y tế",
    description: "Hãy có mặt trước 15 phút và mang theo giấy tờ cần thiết.",
    icon: HeartPulse,
    tone: "green",
  },
  {
    title: "Hồ sơ cá nhân",
    description: "Cập nhật thông tin liên hệ và bệnh sử.",
    icon: FileText,
    tone: "orange",
  },
  {
    title: "Hỏi AI Chatbot",
    description: "Nhận định hướng khoa khám và quy trình.",
    icon: Bot,
    tone: "violet",
  },
];

export default function QuickActions() {
  return (
    <section className="dashboard-panel">
      <div className="section-heading">
        <h2>Thao tác nhanh</h2>
      </div>

      <div className="quick-action-list">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <button
              className="quick-action-card"
              key={action.title}
              onClick={() => {
                if (action.title === "Đặt lịch khám mới") {
                  window.location.href = "/appointments";
                }
                if (action.title === "Hồ sơ cá nhân") {
                  window.location.href = "/profile";
                }
              }}
              type="button"
            >
              <span className={`quick-icon ${action.tone}`}>
                <Icon size={22} />
              </span>
              <span>
                <strong>{action.title}</strong>
                <small>{action.description}</small>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
