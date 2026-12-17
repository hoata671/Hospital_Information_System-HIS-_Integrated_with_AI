import React, { useEffect, useMemo, useState } from "react";
import { ArrowLeft, CalendarDays, FileText, Phone, UserRound } from "lucide-react";
import { toast } from "react-toastify";

import { getDoctorPatientHistory, getDoctorSchedule } from "../api/doctorApi";
import PatientCard from "../components/doctor/PatientCard";
import StatusBadge from "../components/doctor/StatusBadge";
import { getApiErrorMessage } from "../utils/apiError";
import { DoctorShell } from "./DoctorDashboardPage";

export default function PatientDetailPage() {
  const patientId = window.location.pathname.split("/").pop();
  const isList = window.location.pathname === "/doctor/patients";
  const [history, setHistory] = useState(null);
  const [schedule, setSchedule] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRecord, setSelectedRecord] = useState(null);

  useEffect(() => {
    let mounted = true;
    async function loadData() {
      setLoading(true);
      try {
        if (isList) {
          const rows = await getDoctorSchedule();
          if (mounted) setSchedule(rows || []);
        } else {
          const data = await getDoctorPatientHistory(patientId);
          if (mounted) setHistory(data);
        }
      } catch (err) {
        toast.error(getApiErrorMessage(err, "Khong the tai thong tin benh nhan."));
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadData();
    return () => {
      mounted = false;
    };
  }, [isList, patientId]);

  const patients = useMemo(() => {
    const map = new Map();
    schedule.forEach((item) => {
      if (!map.has(item.patient_id)) {
        map.set(item.patient_id, {
          id: item.patient_id,
          patient_id: item.patient_id,
          full_name: item.patient_name,
          phone_number: item.patient_phone,
          latest_appointment_date: item.appointment_date,
          latest_time_slot: item.time_slot,
        });
      }
    });
    return [...map.values()];
  }, [schedule]);

  if (isList) {
    return (
      <DoctorShell title="Danh sach benh nhan">
        {loading && <span className="spinner-border spinner-border-sm text-primary" />}
        {!loading && patients.length === 0 && (
          <div className="card border-0 shadow-sm rounded-4">
            <div className="card-body text-secondary">Chua co benh nhan nao trong lich kham cua bac si.</div>
          </div>
        )}
        <div className="row g-3">
          {patients.map((patient) => (
            <div className="col-12 col-md-6 col-xl-4" key={patient.patient_id}>
              <PatientCard patient={patient} />
            </div>
          ))}
        </div>
      </DoctorShell>
    );
  }

  return (
    <DoctorShell title="Chi tiet benh nhan">
      <button className="btn btn-outline-secondary rounded-3 mb-3" onClick={() => (window.location.href = "/doctor/patients")} type="button">
        <ArrowLeft size={17} className="me-1" />
        Quay lai danh sach
      </button>

      {loading && <span className="spinner-border text-primary" />}
      {!loading && !history && (
        <div className="card border-0 shadow-sm rounded-4">
          <div className="card-body text-secondary">Khong tim thay thong tin benh nhan.</div>
        </div>
      )}

      {!loading && history && (
        <div className="row g-4">
          <div className="col-12 col-xl-4">
            <PatientOverview patient={history.patient} />
          </div>
          <div className="col-12 col-xl-8">
            <div className="card border-0 shadow-sm rounded-4 mb-4">
              <div className="card-body">
                <div className="d-flex align-items-center gap-2 mb-3">
                  <CalendarDays size={20} className="text-primary" />
                  <h2 className="h5 fw-bold mb-0">Lich su lich kham</h2>
                </div>
                {history.appointments.length === 0 && (
                  <div className="text-secondary">Chua co lich kham voi bac si nay.</div>
                )}
                <div className="d-grid gap-2">
                  {history.appointments.map((item) => (
                    <div className="border rounded-3 p-3" key={item.id}>
                      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                        <div>
                          <div className="fw-semibold">{formatDate(item.appointment_date)} - {item.time_slot}</div>
                          <small className="text-secondary">{item.symptom_description || "Chua co mo ta trieu chung"}</small>
                        </div>
                        <StatusBadge status={item.status} />
                      </div>
                      {["scheduled", "confirmed", "in_progress", "rescheduled"].includes(item.status) && (
                        <button
                          className="btn btn-outline-primary btn-sm rounded-3 mt-3"
                          onClick={() => (window.location.href = `/doctor/medical-records?patientId=${history.patient.id}&appointmentId=${item.id}`)}
                          type="button"
                        >
                          Tao ho so benh an
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="card border-0 shadow-sm rounded-4">
              <div className="card-body">
                <div className="d-flex align-items-center gap-2 mb-3">
                  <FileText size={20} className="text-primary" />
                  <h2 className="h5 fw-bold mb-0">Ho so benh an</h2>
                </div>
                {history.medical_records.length === 0 && (
                  <div className="text-secondary">Benh nhan chua co ho so benh an voi bac si nay.</div>
                )}
                {history.medical_records.map((record) => (
                  <div className="border rounded-3 p-3 mb-2" key={record.id}>
                    <div className="fw-bold">{record.diagnosis}</div>
                    <small className="text-secondary">{new Date(record.created_at).toLocaleString("vi-VN")}</small>
                    <p className="mb-1 mt-2"><strong>Trieu chung:</strong> {record.symptoms}</p>
                    <p className="mb-0"><strong>Dieu tri:</strong> {record.treatment_plan}</p>
                    <button className="btn btn-outline-primary btn-sm rounded-3 mt-3" onClick={() => setSelectedRecord(record)} type="button">
                      Xem chi tiet
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedRecord && (
        <RecordDetailModal
          patient={history?.patient}
          record={selectedRecord}
          onClose={() => setSelectedRecord(null)}
        />
      )}
    </DoctorShell>
  );
}

function PatientOverview({ patient }) {
  return (
    <div className="card border-0 shadow-sm rounded-4 h-100">
      <div className="card-body">
        <div className="d-flex align-items-center gap-3 mb-3">
          <span className="doctor-icon bg-primary-subtle text-primary"><UserRound size={22} /></span>
          <div className="min-w-0">
            <div className="fw-bold text-truncate">{patient.full_name}</div>
            <small className="text-secondary">BN: {patient.id}</small>
          </div>
        </div>
        <InfoLine label="Dien thoai" value={patient.phone_number || "Chua cap nhat"} icon={<Phone size={15} />} />
        <InfoLine label="Gioi tinh" value={patient.gender || "Chua cap nhat"} />
        <InfoLine label="Ngay sinh" value={patient.dob ? formatDate(patient.dob) : "Chua cap nhat"} />
        <InfoLine label="Dia chi" value={patient.address || "Chua cap nhat"} />
        {patient.description && <InfoLine label="Ghi chu" value={patient.description} />}
      </div>
    </div>
  );
}

function InfoLine({ label, value, icon = null }) {
  return (
    <div className="border-top py-2">
      <div className="small text-secondary">{icon} {label}</div>
      <div className="fw-semibold">{value}</div>
    </div>
  );
}

function RecordDetailModal({ patient, record, onClose }) {
  return (
    <div className="modal d-block bg-dark bg-opacity-50" tabIndex="-1">
      <div className="modal-dialog modal-lg modal-dialog-centered">
        <div className="modal-content rounded-4">
          <div className="modal-header">
            <h3 className="modal-title h5">Chi tiet benh an</h3>
            <button className="btn-close" onClick={onClose} type="button" />
          </div>
          <div className="modal-body">
            <div className="border rounded-3 p-3 mb-3 bg-light">
              <div className="fw-bold">{patient?.full_name || "Benh nhan"}</div>
              <small className="text-secondary">{patient?.phone_number || "Chua cap nhat so dien thoai"}</small>
            </div>
            <DetailRow label="Trieu chung" value={record.symptoms} />
            <DetailRow label="Chan doan" value={record.diagnosis} />
            <DetailRow label="Ke hoach dieu tri" value={record.treatment_plan} />
            <DetailRow label="Don thuoc" value={record.prescription || "Khong co"} />
            <DetailRow label="Ghi chu" value={record.notes || "Khong co"} />
          </div>
          <div className="modal-footer">
            <button className="btn btn-primary rounded-3" onClick={onClose} type="button">Dong</button>
          </div>
        </div>
      </div>
    </div>
  );
}

function DetailRow({ label, value }) {
  return (
    <div className="mb-3">
      <div className="small fw-bold text-secondary mb-1">{label}</div>
      <div>{value}</div>
    </div>
  );
}

function formatDate(value) {
  if (!value) return "";
  return new Date(value).toLocaleDateString("vi-VN");
}
