import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";

import { getDoctorPatient } from "../api/doctorApi";
import { createMedicalRecord, getPatientMedicalRecords } from "../api/medicalRecordApi";
import MedicalRecordForm from "../components/doctor/MedicalRecordForm";
import { getApiErrorMessage } from "../utils/apiError";
import { DoctorShell } from "./DoctorDashboardPage";

export default function MedicalRecordPage() {
  const params = new URLSearchParams(window.location.search);
  const patientId = params.get("patientId") || "";
  const appointmentId = params.get("appointmentId") || "";
  const [records, setRecords] = useState([]);
  const [patient, setPatient] = useState(null);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function loadRecords() {
    if (!patientId) return;
    try {
      setRecords(await getPatientMedicalRecords(patientId));
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Khong the tai ho so benh an."));
    }
  }

  useEffect(() => {
    loadRecords();
  }, [patientId]);

  useEffect(() => {
    let mounted = true;
    async function loadPatient() {
      if (!patientId) return;
      try {
        const data = await getDoctorPatient(patientId);
        if (mounted) setPatient(data);
      } catch (err) {
        toast.error(getApiErrorMessage(err, "Khong the tai thong tin benh nhan."));
      }
    }
    loadPatient();
    return () => {
      mounted = false;
    };
  }, [patientId]);

  async function handleSubmit(payload) {
    setSubmitting(true);
    try {
      await createMedicalRecord(payload);
      toast.success("Da tao ho so benh an.");
      await loadRecords();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Khong the tao ho so benh an."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <DoctorShell title="Ho so benh an">
      <div className="row g-4">
        <div className="col-12 col-xl-5">
          {patientId && appointmentId ? (
            <MedicalRecordForm appointmentId={appointmentId} patientId={patientId} onSubmit={handleSubmit} submitting={submitting} />
          ) : (
            <div className="card border-0 shadow-sm rounded-4">
              <div className="card-body text-secondary">Chon mot lich kham tu Timeline de tao ho so benh an.</div>
            </div>
          )}
        </div>
        <div className="col-12 col-xl-7">
          <div className="card border-0 shadow-sm rounded-4">
            <div className="card-body">
              <h2 className="h5 fw-bold mb-3">Lich su benh an</h2>
              {patient && (
                <div className="border rounded-3 p-3 mb-3 bg-light">
                  <div className="fw-bold">{patient.full_name}</div>
                  <small className="text-secondary">{patient.phone_number || "Chua cap nhat so dien thoai"}</small>
                </div>
              )}
              {records.map((record) => (
                <div className="border rounded-3 p-3 mb-3" key={record.id}>
                  <div className="fw-bold">{record.diagnosis}</div>
                  <small className="text-secondary">{new Date(record.created_at).toLocaleString("vi-VN")}</small>
                  <p className="mb-1 mt-2"><strong>Trieu chung:</strong> {record.symptoms}</p>
                  <p className="mb-0"><strong>Dieu tri:</strong> {record.treatment_plan}</p>
                  <button className="btn btn-outline-primary btn-sm rounded-3 mt-3" onClick={() => setSelectedRecord(record)} type="button">
                    Xem chi tiet
                  </button>
                </div>
              ))}
              {records.length === 0 && <div className="text-secondary">Chua co ho so de hien thi.</div>}
            </div>
          </div>
        </div>
      </div>

      {selectedRecord && (
        <div className="modal d-block bg-dark bg-opacity-50" tabIndex="-1">
          <div className="modal-dialog modal-lg modal-dialog-centered">
            <div className="modal-content rounded-4">
              <div className="modal-header">
                <h3 className="modal-title h5">Chi tiet benh an</h3>
                <button className="btn-close" onClick={() => setSelectedRecord(null)} type="button" />
              </div>
              <div className="modal-body">
                <div className="border rounded-3 p-3 mb-3 bg-light">
                  <div className="fw-bold">{patient?.full_name || "Benh nhan"}</div>
                  <small className="text-secondary">{patient?.phone_number || "Chua cap nhat so dien thoai"}</small>
                </div>
                <div className="d-grid gap-3">
                  <DetailRow label="Trieu chung" value={selectedRecord.symptoms} />
                  <DetailRow label="Chan doan" value={selectedRecord.diagnosis} />
                  <DetailRow label="Ke hoach dieu tri" value={selectedRecord.treatment_plan} />
                  <DetailRow label="Don thuoc" value={selectedRecord.prescription || "Khong co"} />
                  <DetailRow label="Ghi chu" value={selectedRecord.notes || "Khong co"} />
                  <DetailRow label="Ngay tao" value={new Date(selectedRecord.created_at).toLocaleString("vi-VN")} />
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-primary rounded-3" onClick={() => setSelectedRecord(null)} type="button">
                  Dong
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </DoctorShell>
  );
}

function DetailRow({ label, value }) {
  return (
    <div>
      <div className="small fw-bold text-secondary mb-1">{label}</div>
      <div>{value}</div>
    </div>
  );
}
