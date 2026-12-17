import React from "react";
const statusMap = {
  waiting: ["Chờ khám", "bg-warning-subtle text-warning-emphasis"],
  scheduled: ["Đã lên lịch", "bg-warning-subtle text-warning-emphasis"],
  confirmed: ["Đã xác nhận", "bg-primary-subtle text-primary-emphasis"],
  in_progress: ["Đang khám", "bg-primary-subtle text-primary-emphasis"],
  rescheduled: ["Đã đổi lịch", "bg-info-subtle text-info-emphasis"],
  completed: ["Hoàn thành", "bg-success-subtle text-success-emphasis"],
  cancelled: ["Đã hủy", "bg-danger-subtle text-danger-emphasis"],
  canceled: ["Đã hủy", "bg-danger-subtle text-danger-emphasis"],
};

export default function StatusBadge({ status }) {
  const [label, className] = statusMap[status] || [status, "bg-secondary-subtle text-secondary-emphasis"];
  return <span className={`badge rounded-pill px-3 py-2 ${className}`}>{label}</span>;
}
