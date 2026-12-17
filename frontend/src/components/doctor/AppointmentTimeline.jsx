import React from "react";
import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { Clock, FilePlus2 } from "lucide-react";

import StatusBadge from "./StatusBadge";

export default function AppointmentTimeline({ appointments = [], showActions = true }) {
  if (appointments.length === 0) {
    return (
      <div className="card border-0 shadow-sm rounded-4">
        <div className="card-body text-secondary">Chưa có lịch khám trong khoảng thời gian này.</div>
      </div>
    );
  }

  return (
    <div className="d-grid gap-3">
      {appointments.map((item) => (
        <div className="card border-0 shadow-sm rounded-4" key={item.id}>
          <div className="card-body d-flex flex-wrap align-items-center gap-3">
            <div className="doctor-time-pill">
              <Clock size={16} />
              {item.time_slot}
            </div>
            <div className="flex-grow-1 min-w-0">
              <div className="fw-bold">{item.patient_name}</div>
              <small className="text-secondary">{item.symptom_description || "Chưa có mô tả triệu chứng"}</small>
            </div>
            <StatusBadge status={item.status} />
            {showActions && (
              <button
                className="btn btn-outline-primary rounded-3"
                onClick={() =>
                  (window.location.href = `/doctor/medical-records?patientId=${item.patient_id}&appointmentId=${item.id}`)
                }
                type="button"
              >
                <FilePlus2 size={17} className="me-1" />
                Tạo hồ sơ
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
