import React, { useEffect, useMemo, useState } from "react";
import { ClipboardCheck, FileClock, ListChecks, UsersRound } from "lucide-react";
import { toast } from "react-toastify";

import {
  getDoctorDashboardSummary,
  getDoctorHistory,
  getTodayDoctorSchedule,
} from "../api/doctorApi";
import AppointmentTimeline from "../components/doctor/AppointmentTimeline";
import DoctorSidebar from "../components/doctor/DoctorSidebar";
import StatisticCard from "../components/doctor/StatisticCard";
import { getApiErrorMessage } from "../utils/apiError";
import "../styles/dashboard.css";

export default function DoctorDashboardPage() {
  const [appointments, setAppointments] = useState([]);
  const [summary, setSummary] = useState(null);
  const [historyItems, setHistoryItems] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const [scheduleRows, summaryData] = await Promise.all([
          getTodayDoctorSchedule(),
          getDoctorDashboardSummary(),
        ]);
        setAppointments(scheduleRows);
        setSummary(summaryData);
      } catch (err) {
        toast.error(getApiErrorMessage(err, "Khong the tai dashboard bac si."));
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const stats = useMemo(() => {
    if (summary) {
      return {
        waiting: summary.waiting || 0,
        completed: summary.completed || 0,
        pendingResults: summary.pending_results || 0,
        updateRequests: summary.update_requests || 0,
      };
    }

    return {
      waiting: appointments.filter((item) => ["scheduled", "confirmed", "rescheduled"].includes(item.status)).length,
      completed: appointments.filter((item) => item.status === "completed").length,
      pendingResults: appointments.filter((item) => item.status === "in_progress").length,
      updateRequests: appointments.filter((item) => item.status === "rescheduled").length,
    };
  }, [appointments, summary]);

  async function openHistoryPanel() {
    setShowHistory(true);
    setHistoryLoading(true);
    try {
      setHistoryItems(await getDoctorHistory({ limit: 20 }));
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Khong the tai lich su kham benh."));
    } finally {
      setHistoryLoading(false);
    }
  }

  return (
    <DoctorShell title="Bang dieu khien bac si">
      <div className="row g-3 mb-4">
        <div className="col-12 col-md-6 col-xl-3">
          <StatisticCard icon={UsersRound} label="Benh nhan cho" value={stats.waiting} tone="warning" />
        </div>
        <div className="col-12 col-md-6 col-xl-3">
          <StatisticCard icon={ClipboardCheck} label="Da hoan thanh hom nay" value={stats.completed} tone="success" />
        </div>
        <div className="col-12 col-md-6 col-xl-3">
          <StatisticCard icon={FileClock} label="Ket qua cho xu ly" value={stats.pendingResults} tone="primary" />
        </div>
        <div className="col-12 col-md-6 col-xl-3">
          <StatisticCard icon={ListChecks} label="Yeu cau cap nhat" value={stats.updateRequests} tone="info" />
        </div>
      </div>

      <div className="row g-4">
        <div className="col-12 col-xl-8">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h2 className="h5 fw-bold mb-0">Lich kham hom nay</h2>
            {loading && <span className="spinner-border spinner-border-sm text-primary" />}
          </div>
          <AppointmentTimeline appointments={appointments} />
        </div>
        <div className="col-12 col-xl-4">
          <div className="card border-0 shadow-sm rounded-4">
            <div className="card-body">
              <h2 className="h5 fw-bold mb-3">Thao tac nhanh</h2>
              <button className="btn btn-primary rounded-3 w-100 mb-2" onClick={() => (window.location.href = "/doctor/medical-records")}>
                Tao ho so benh an
              </button>
              <button className="btn btn-outline-primary rounded-3 w-100 mb-2" onClick={openHistoryPanel}>
                Xem lich su benh nhan
              </button>
              <button className="btn btn-outline-secondary rounded-3 w-100" onClick={() => (window.location.href = "/doctor/profile")}>
                Cap nhat thong tin ca nhan
              </button>
              <hr />
              <div className="mt-3" />
              <h3 className="h6 fw-bold">Ghi chu ky thuat</h3>
              <p className="text-secondary mb-0">Ho so benh an can nhap ro trieu chung, chan doan va ke hoach dieu tri de phuc vu chatbot.</p>
              <div className="mt-3" />
              <h3 className="h6 fw-bold">Ghi chu chuyen mon</h3>
              <p className="text-secondary mb-0">Luon kiem tra thong tin benh nhan truoc khi thuc hien thao tac.</p>
            </div>
          </div>
        </div>
      </div>

      {showHistory && (
        <div className="card border-0 shadow-sm rounded-4 mt-4">
          <div className="card-body">
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
              <h2 className="h5 fw-bold mb-0">Lich su kham benh gan day</h2>
              <button className="btn btn-outline-secondary btn-sm rounded-3" onClick={() => setShowHistory(false)} type="button">
                Dong
              </button>
            </div>
            {historyLoading && <span className="spinner-border spinner-border-sm text-primary" />}
            {!historyLoading && historyItems.length === 0 && (
              <div className="text-secondary">Chua co lich su kham benh de hien thi.</div>
            )}
            {!historyLoading && historyItems.length > 0 && (
              <div className="d-grid gap-2">
                {historyItems.map((item) => (
                  <div className="border rounded-3 p-3" key={item.appointment_id}>
                    <div className="d-flex flex-wrap justify-content-between gap-2">
                      <div>
                        <div className="fw-bold">{item.patient_name}</div>
                        <small className="text-secondary">{item.patient_phone || "Chua cap nhat so dien thoai"}</small>
                      </div>
                      <small className="text-secondary">{item.appointment_date} - {item.time_slot}</small>
                    </div>
                    <div className="small mt-2">
                      <div><strong>Trieu chung:</strong> {item.symptom_description || "Chua co mo ta"}</div>
                      <div><strong>Chan doan:</strong> {item.diagnosis || "Chua co chan doan"}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </DoctorShell>
  );
}

export function DoctorShell({ title, children }) {
  return (
    <div className="doctor-shell">
      <DoctorSidebar />
      <main className="doctor-main">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
          <div>
            <p className="text-primary fw-semibold mb-1">HIS Doctor Portal</p>
            <h1 className="h3 fw-bold mb-0">{title}</h1>
          </div>
          <div className="bg-white border rounded-pill px-3 py-2 text-secondary">Tim kiem benh nhan, lich kham...</div>
        </div>
        {children}
      </main>
    </div>
  );
}
