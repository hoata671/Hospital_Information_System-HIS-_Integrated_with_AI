import React from "react";
import { CalendarDays, Phone, UserRound } from "lucide-react";

export default function PatientCard({ patient }) {
  return (
    <div className="card border-0 shadow-sm rounded-4 h-100">
      <div className="card-body">
        <div className="d-flex align-items-center gap-3 mb-3">
          <span className="doctor-icon bg-primary-subtle text-primary"><UserRound size={21} /></span>
          <div className="min-w-0">
            <div className="fw-bold text-truncate">{patient.full_name || patient.patient_name}</div>
            <small className="text-secondary">BN: {patient.id || patient.patient_id}</small>
          </div>
        </div>
        <div className="text-secondary small mb-3">
          <Phone size={15} className="me-1" />
          {patient.phone_number || patient.patient_phone || "Chua cap nhat"}
        </div>
        {patient.latest_appointment_date && (
          <div className="text-secondary small mb-3">
            <CalendarDays size={15} className="me-1" />
            {new Date(patient.latest_appointment_date).toLocaleDateString("vi-VN")} {patient.latest_time_slot || ""}
          </div>
        )}
        <button
          className="btn btn-primary rounded-3 w-100"
          onClick={() => (window.location.href = `/doctor/patient/${patient.id || patient.patient_id}`)}
          type="button"
        >
          Xem chi tiet
        </button>
      </div>
    </div>
  );
}
