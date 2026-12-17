import React from "react";
import AppointmentCard from "../appointment/AppointmentCard";

function AppointmentSkeleton() {
  return (
    <div className="appointment-card" aria-hidden="true">
      <div className="placeholder-glow">
        <span className="placeholder doctor-avatar" />
      </div>
      <div className="appointment-info">
        <p className="placeholder-glow mb-2">
          <span className="placeholder col-7 rounded" />
        </p>
        <p className="placeholder-glow mb-2">
          <span className="placeholder col-5 rounded" />
        </p>
        <p className="placeholder-glow mb-0">
          <span className="placeholder col-6 rounded" />
        </p>
      </div>
      <div className="appointment-actions">
        <span className="placeholder rounded-3" />
        <span className="placeholder rounded-3" />
      </div>
    </div>
  );
}

export default function UpcomingAppointments({
  appointments = [],
  cancelingId = "",
  error = "",
  loading = false,
  onCancel,
  onEdit,
}) {
  return (
    <section className="dashboard-panel">
      <div className="section-heading">
        <h2>Lịch khám sắp tới</h2>
        <button onClick={() => (window.location.href = "/appointments")} type="button">
          Xem tất cả
        </button>
      </div>

      {error && (
        <div className="empty-state warning" role="alert">
          {error}
        </div>
      )}

      {loading && (
        <div className="appointment-list">
          <AppointmentSkeleton />
          <AppointmentSkeleton />
        </div>
      )}

      {!loading && !error && appointments.length === 0 && (
        <div className="empty-state">
          <strong>Chưa có lịch khám sắp tới</strong>
          <span>Đặt lịch mới để bệnh viện sắp xếp bác sĩ và khung giờ phù hợp.</span>
        </div>
      )}

      {!loading && (
        <div className="appointment-list">
          {appointments.map((appointment) => (
            <AppointmentCard
              appointment={appointment}
              canceling={cancelingId === appointment.id}
              key={appointment.id}
              onCancel={onCancel}
              onEdit={onEdit}
            />
          ))}
        </div>
      )}
    </section>
  );
}
