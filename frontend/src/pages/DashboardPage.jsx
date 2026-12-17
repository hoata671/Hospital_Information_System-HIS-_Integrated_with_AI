import React from "react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";

import {
  cancelAppointment,
  getAppointments,
  rescheduleAppointment,
} from "../api/appointmentApi";
import { getAppointmentTimeSlotOptions } from "../api/optionsApi";
import { getPatientProfile } from "../api/patientApi";
import FloatingChatWidget from "../components/dashboard/FloatingChatWidget";
import QuickActions from "../components/dashboard/QuickActions";
import UpcomingAppointments from "../components/dashboard/UpcomingAppointments";
import WelcomeHero from "../components/dashboard/WelcomeHero";
import Sidebar from "../components/layout/Sidebar";
import TopHeader from "../components/layout/TopHeader";
import { useAuth } from "../context/AuthContext";
import { getApiErrorMessage } from "../utils/apiError";
import "../styles/dashboard.css";

function sortUpcomingAppointments(appointments) {
  return [...appointments]
    .filter(
      (appointment) =>
        appointment.status !== "canceled" && appointment.status !== "cancelled",
    )
    .sort((a, b) => {
      const dateCompare =
        new Date(a.appointment_date).getTime() -
        new Date(b.appointment_date).getTime();

      if (dateCompare !== 0) {
        return dateCompare;
      }

      return a.time_slot.localeCompare(b.time_slot);
    });
}

export default function DashboardPage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [profileError, setProfileError] = useState("");
  const [appointments, setAppointments] = useState([]);
  const [loadingAppointments, setLoadingAppointments] = useState(true);
  const [appointmentError, setAppointmentError] = useState("");
  const [cancelingId, setCancelingId] = useState("");
  const [appointmentToCancel, setAppointmentToCancel] = useState(null);
  const [appointmentToReschedule, setAppointmentToReschedule] = useState(null);
  const [savingReschedule, setSavingReschedule] = useState(false);
  const [timeSlots, setTimeSlots] = useState([]);
  const [rescheduleForm, setRescheduleForm] = useState({
    appointmentDate: "",
    timeSlot: "",
    symptomDescription: "",
  });

  useEffect(() => {
    let mounted = true;

    async function loadDashboardData() {
      try {
        const [profileData, appointmentData] = await Promise.all([
          getPatientProfile(),
          getAppointments(),
        ]);

        if (mounted) {
          setProfile(profileData);
          setAppointments(appointmentData);
        }
      } catch (err) {
        if (!mounted) {
          return;
        }

        const message = getApiErrorMessage(
          err,
          "Không thể tải dữ liệu Dashboard.",
        );
        setProfileError("Không thể tải hồ sơ bệnh nhân.");
        setAppointmentError("Không thể tải danh sách lịch khám.");
        toast.error(message);
      } finally {
        if (mounted) {
          setLoadingProfile(false);
          setLoadingAppointments(false);
        }
      }
    }

    loadDashboardData();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    async function loadTimeSlots() {
      try {
        const rows = await getAppointmentTimeSlotOptions();
        const slots = (rows || []).map((item) => item.value).filter(Boolean);
        if (!mounted) return;
        setTimeSlots(slots);
        setRescheduleForm((current) => ({
          ...current,
          timeSlot: current.timeSlot || slots[0] || "",
        }));
      } catch (err) {
        if (!mounted) return;
        setTimeSlots([]);
      }
    }
    loadTimeSlots();
    return () => {
      mounted = false;
    };
  }, []);

  const upcomingAppointments = useMemo(
    () => sortUpcomingAppointments(appointments).slice(0, 3),
    [appointments],
  );

  function openRescheduleModal(appointment) {
    setAppointmentToReschedule(appointment);
    setRescheduleForm({
      appointmentDate: appointment.appointment_date || "",
      timeSlot: appointment.time_slot || timeSlots[0] || "",
      symptomDescription: appointment.symptom_description || "",
    });
  }

  function handleRescheduleChange(event) {
    const { name, value } = event.target;
    setRescheduleForm((current) => ({ ...current, [name]: value }));
  }

  async function handleRescheduleSubmit(event) {
    event.preventDefault();
    if (!appointmentToReschedule) {
      return;
    }

    setSavingReschedule(true);
    setAppointmentError("");

    try {
      const updated = await rescheduleAppointment(appointmentToReschedule.id, {
        appointment_date: rescheduleForm.appointmentDate,
        time_slot: rescheduleForm.timeSlot,
        symptom_description: rescheduleForm.symptomDescription,
      });
      setAppointments((current) =>
        current.map((item) => (item.id === updated.id ? updated : item)),
      );
      setAppointmentToReschedule(null);
      toast.success("Đã gửi yêu cầu đổi lịch khám.");
    } catch (err) {
      const message = getApiErrorMessage(err, "Không thể đổi lịch khám.");
      setAppointmentError(message);
      toast.error(message);
    } finally {
      setSavingReschedule(false);
    }
  }

  async function handleCancelConfirmed() {
    if (!appointmentToCancel) {
      return;
    }

    setCancelingId(appointmentToCancel.id);
    setAppointmentError("");

    try {
      const result = await cancelAppointment(appointmentToCancel.id);
      setAppointments((current) =>
        current.map((item) =>
          item.id === appointmentToCancel.id ? result.appointment : item,
        ),
      );
      setAppointmentToCancel(null);
      toast.success("Đã hủy lịch khám.");
    } catch (err) {
      const message = getApiErrorMessage(
        err,
        "Không thể hủy lịch khám. Vui lòng thử lại.",
      );
      setAppointmentError(message);
      toast.error(message);
    } finally {
      setCancelingId("");
    }
  }

  const displayName =
    profile?.full_name || user?.username || (loadingProfile ? "Patient" : "Patient");

  return (
    <div className="patient-dashboard-shell">
      <Sidebar profile={profile} />

      <main className="dashboard-main">
        <TopHeader />

        {profileError && (
          <div className="alert alert-warning profile-alert" role="alert">
            {profileError}
          </div>
        )}

        <WelcomeHero name={displayName} />

        <div className="dashboard-grid">
          <UpcomingAppointments
            appointments={upcomingAppointments}
            cancelingId={cancelingId}
            error={appointmentError}
            loading={loadingAppointments}
            onCancel={setAppointmentToCancel}
            onEdit={openRescheduleModal}
          />
          <QuickActions />
        </div>
      </main>

      {appointmentToCancel && (
        <div className="modal d-block bg-dark bg-opacity-50" tabIndex="-1">
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-4">
              <div className="modal-header">
                <h3 className="modal-title h5">Xác nhận hủy lịch</h3>
                <button
                  className="btn-close"
                  onClick={() => setAppointmentToCancel(null)}
                  type="button"
                />
              </div>
              <div className="modal-body">
                Bạn có chắc muốn hủy lịch khám với{" "}
                <strong>{appointmentToCancel.doctor_name}</strong> vào{" "}
                <strong>{appointmentToCancel.appointment_date}</strong> lúc{" "}
                <strong>{appointmentToCancel.time_slot}</strong>?
              </div>
              <div className="modal-footer">
                <button
                  className="btn btn-outline-secondary rounded-3"
                  onClick={() => setAppointmentToCancel(null)}
                  type="button"
                >
                  Đóng
                </button>
                <button
                  className="btn btn-danger rounded-3"
                  disabled={cancelingId === appointmentToCancel.id}
                  onClick={handleCancelConfirmed}
                  type="button"
                >
                  {cancelingId === appointmentToCancel.id && (
                    <span className="spinner-border spinner-border-sm me-2" />
                  )}
                  Hủy lịch
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {appointmentToReschedule && (
        <div className="modal d-block bg-dark bg-opacity-50" tabIndex="-1">
          <div className="modal-dialog modal-dialog-centered">
            <form className="modal-content rounded-4" onSubmit={handleRescheduleSubmit}>
              <div className="modal-header">
                <h3 className="modal-title h5">Đổi lịch khám</h3>
                <button
                  className="btn-close"
                  onClick={() => setAppointmentToReschedule(null)}
                  type="button"
                />
              </div>
              <div className="modal-body">
                <div className="row g-3">
                  <div className="col-12 col-md-6">
                    <label className="form-label" htmlFor="dashboardRescheduleDate">
                      Ngày khám mới
                    </label>
                    <input
                      className="form-control"
                      id="dashboardRescheduleDate"
                      name="appointmentDate"
                      onChange={handleRescheduleChange}
                      required
                      type="date"
                      value={rescheduleForm.appointmentDate}
                    />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label" htmlFor="dashboardRescheduleSlot">
                      Khung giờ mới
                    </label>
                    <select
                      className="form-select"
                      id="dashboardRescheduleSlot"
                      name="timeSlot"
                      onChange={handleRescheduleChange}
                      value={rescheduleForm.timeSlot}
                    >
                      {timeSlots.length === 0 && <option value="">Khong co khung gio</option>}
                      {timeSlots.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="col-12">
                    <label className="form-label" htmlFor="dashboardRescheduleSymptoms">
                      Mô tả triệu chứng
                    </label>
                    <textarea
                      className="form-control"
                      id="dashboardRescheduleSymptoms"
                      name="symptomDescription"
                      onChange={handleRescheduleChange}
                      rows="3"
                      value={rescheduleForm.symptomDescription}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button
                  className="btn btn-outline-secondary rounded-3"
                  onClick={() => setAppointmentToReschedule(null)}
                  type="button"
                >
                  Hủy
                </button>
                <button
                  className="btn btn-primary rounded-3"
                  disabled={savingReschedule}
                  type="submit"
                >
                  {savingReschedule && (
                    <span className="spinner-border spinner-border-sm me-2" />
                  )}
                  Lưu lịch mới
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <FloatingChatWidget />
    </div>
  );
}
