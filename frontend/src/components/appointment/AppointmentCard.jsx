import React from "react";
import { CalendarDays, Pencil, UserRound, X } from "lucide-react";

const statusMeta = {
  scheduled: { label: "ĐÃ LÊN LỊCH", className: "primary" },
  confirmed: { label: "ĐÃ XÁC NHẬN", className: "confirmed" },
  completed: { label: "ĐÃ HOÀN THÀNH", className: "confirmed" },
  cancelled: { label: "ĐÃ HỦY", className: "canceled" },
  rescheduled: { label: "ĐÃ ĐỔI LỊCH", className: "pending" },
  waiting: { label: "ĐÃ LÊN LỊCH", className: "primary" },
  canceled: { label: "ĐÃ HỦY", className: "canceled" },
};

function formatDate(dateValue) {
  if (!dateValue) {
    return "Chưa có ngày";
  }

  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(dateValue));
}

export default function AppointmentCard({
  appointment,
  canceling = false,
  onCancel,
  onEdit,
}) {
  const meta = statusMeta[appointment.status] || statusMeta.scheduled;
  const doctorInitial = appointment.doctor_name?.slice(0, 2).toUpperCase();
  const isCompleted = appointment.status === "completed";
  const isCancelled =
    appointment.status === "cancelled" || appointment.status === "canceled";
  const actionsDisabled = isCompleted || isCancelled;

  return (
    <article className="appointment-card">
      <div className="doctor-avatar" aria-hidden="true">
        {doctorInitial || <UserRound size={22} />}
      </div>

      <div className="appointment-info">
        <div className="appointment-title-row">
          <h3>{appointment.doctor_name}</h3>
          <span className={`status-badge ${meta.className}`}>{meta.label}</span>
        </div>
        <p>{appointment.department_name}</p>
        <div className="appointment-time">
          <CalendarDays size={16} />
          <span>
            {formatDate(appointment.appointment_date)} - {appointment.time_slot}
          </span>
        </div>
        {appointment.symptom_description && (
          <p className="appointment-note">{appointment.symptom_description}</p>
        )}
      </div>

      <div className="appointment-actions">
        <button
          aria-label="Đổi lịch khám"
          disabled={actionsDisabled}
          onClick={() => onEdit?.(appointment)}
          title={isCompleted ? "Không thể đổi lịch đã hoàn thành" : "Đổi lịch"}
          type="button"
        >
          <Pencil size={17} />
        </button>
        <button
          aria-label="Hủy lịch khám"
          disabled={canceling || actionsDisabled}
          onClick={() => onCancel?.(appointment)}
          title={isCompleted ? "Không thể hủy lịch đã hoàn thành" : "Hủy lịch"}
          type="button"
        >
          <X size={18} />
        </button>
      </div>
    </article>
  );
}
