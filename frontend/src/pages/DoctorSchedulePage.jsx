import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";

import { getDoctorSchedule } from "../api/doctorApi";
import { getSchedulePeriodOptions } from "../api/optionsApi";
import AppointmentTimeline from "../components/doctor/AppointmentTimeline";
import { getApiErrorMessage } from "../utils/apiError";
import { DoctorShell } from "./DoctorDashboardPage";

export default function DoctorSchedulePage() {
  const [appointments, setAppointments] = useState([]);
  const [period, setPeriod] = useState("");
  const [date, setDate] = useState("");
  const [loading, setLoading] = useState(false);
  const [periodOptions, setPeriodOptions] = useState([]);

  async function loadSchedule(nextPeriod = period, nextDate = date) {
    setLoading(true);
    try {
      const data = nextDate
        ? await getDoctorSchedule({ date: nextDate, period: nextPeriod || undefined })
        : await getDoctorSchedule({ period: nextPeriod || undefined });
      setAppointments(data);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Khong the tai lich kham."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadSchedule("", "");
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let mounted = true;
    async function loadPeriodOptions() {
      try {
        const rows = await getSchedulePeriodOptions();
        if (!mounted) return;
        setPeriodOptions(rows || []);
      } catch {
        if (!mounted) return;
        setPeriodOptions([]);
      }
    }
    loadPeriodOptions();
    return () => {
      mounted = false;
    };
  }, []);

  return (
    <DoctorShell title="Lich kham cua toi">
      <div className="card border-0 shadow-sm rounded-4 mb-4">
        <div className="card-body d-flex flex-wrap gap-3 align-items-end">
          <div>
            <label className="form-label">Ngay kham</label>
            <input className="form-control rounded-3" onChange={(e) => setDate(e.target.value)} type="date" value={date} />
          </div>
          <div>
            <label className="form-label">Buoi</label>
            <select className="form-select rounded-3" onChange={(e) => setPeriod(e.target.value)} value={period}>
              {periodOptions.map((option) => (
                <option key={`${option.value || "all"}`} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <button className="btn btn-primary rounded-3" onClick={() => loadSchedule()} type="button">
            {loading && <span className="spinner-border spinner-border-sm me-2" />}
            Loc lich
          </button>
        </div>
      </div>
      <AppointmentTimeline appointments={appointments} />
    </DoctorShell>
  );
}
