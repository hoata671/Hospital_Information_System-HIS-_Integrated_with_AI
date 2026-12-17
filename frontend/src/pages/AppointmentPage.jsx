import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, CalendarPlus } from "lucide-react";
import { toast } from "react-toastify";

import {
  cancelAppointment,
  createAppointment,
  getAppointments,
  rescheduleAppointment,
} from "../api/appointmentApi";
import {
  getAppointmentTimeSlotOptions,
  getDepartmentOptions,
  getDoctorOptions,
} from "../api/optionsApi";
import AppointmentCard from "../components/appointment/AppointmentCard";
import FloatingChatWidget from "../components/dashboard/FloatingChatWidget";
import Sidebar from "../components/layout/Sidebar";
import TopHeader from "../components/layout/TopHeader";
import { getApiErrorMessage } from "../utils/apiError";
import "../styles/dashboard.css";

const initialForm = {
  departmentId: "",
  doctorId: "",
  appointmentDate: "",
  timeSlot: "",
  symptomDescription: "",
};

function AppointmentListSkeleton() {
  return (
    <div className="appointment-list">
      {[0, 1, 2].map((item) => (
        <div className="appointment-card" aria-hidden="true" key={item}>
          <span className="placeholder doctor-avatar" />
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
        </div>
      ))}
    </div>
  );
}

export default function AppointmentPage() {
  const [appointments, setAppointments] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [doctorOptions, setDoctorOptions] = useState([]);
  const [timeSlots, setTimeSlots] = useState([]);
  const [formData, setFormData] = useState(initialForm);
  const [rescheduleForm, setRescheduleForm] = useState({
    appointmentDate: "",
    timeSlot: "",
    symptomDescription: "",
  });
  const [loading, setLoading] = useState(true);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [savingReschedule, setSavingReschedule] = useState(false);
  const [cancelingId, setCancelingId] = useState("");
  const [error, setError] = useState("");
  const [appointmentToCancel, setAppointmentToCancel] = useState(null);
  const [appointmentToReschedule, setAppointmentToReschedule] = useState(null);
  const invalidNoticeShownRef = useRef(false);

  useEffect(() => {
    let mounted = true;
    async function loadAppointments() {
      try {
        const data = await getAppointments();
        if (mounted) setAppointments(data);
      } catch (err) {
        const message = getApiErrorMessage(err, "Khong the tai danh sach lich kham.");
        if (mounted) setError(message);
        toast.error(message);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadAppointments();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    async function loadBaseOptions() {
      setLoadingOptions(true);
      try {
        const [departmentRows, slotRows] = await Promise.all([
          getDepartmentOptions({ useFallback: false }),
          getAppointmentTimeSlotOptions(),
        ]);
        if (!mounted) return;
        const slots = (slotRows || []).map((item) => item.value).filter(Boolean);
        setDepartments(departmentRows || []);
        setTimeSlots(slots);
        setFormData((current) => ({
          ...current,
          departmentId: current.departmentId || departmentRows?.[0]?.value || "",
          timeSlot: current.timeSlot || slots?.[0] || "",
        }));
        setRescheduleForm((current) => ({
          ...current,
          timeSlot: current.timeSlot || slots?.[0] || "",
        }));
      } catch (err) {
        toast.error(getApiErrorMessage(err, "Khong the tai danh muc khoa va khung gio."));
      } finally {
        if (mounted) setLoadingOptions(false);
      }
    }
    loadBaseOptions();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    async function loadDoctors() {
      if (!formData.departmentId) {
        setDoctorOptions([]);
        setFormData((current) => ({ ...current, doctorId: "" }));
        return;
      }
      try {
        const rows = await getDoctorOptions({ departmentId: formData.departmentId, useFallback: false });
        if (!mounted) return;
        setDoctorOptions(rows || []);
        setFormData((current) => ({
          ...current,
          doctorId:
            rows?.some((doctor) => doctor.value === current.doctorId)
              ? current.doctorId
              : rows?.[0]?.value || "",
        }));
      } catch (err) {
        if (!mounted) return;
        setDoctorOptions([]);
        setFormData((current) => ({ ...current, doctorId: "" }));
        toast.error(getApiErrorMessage(err, "Khong the tai danh sach bac si."));
      }
    }
    loadDoctors();
    return () => {
      mounted = false;
    };
  }, [formData.departmentId]);

  const selectedDepartment = useMemo(
    () => departments.find((department) => department.value === formData.departmentId) || null,
    [departments, formData.departmentId],
  );

  const selectedDoctor = useMemo(
    () => doctorOptions.find((doctor) => doctor.value === formData.doctorId) || null,
    [doctorOptions, formData.doctorId],
  );

  function handleChange(event) {
    const { name, value } = event.target;
    if (name === "departmentId") {
      setFormData((current) => ({ ...current, departmentId: value, doctorId: "" }));
      return;
    }
    setFormData((current) => ({ ...current, [name]: value }));
  }

  function handleRescheduleChange(event) {
    const { name, value } = event.target;
    setRescheduleForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    invalidNoticeShownRef.current = false;
    setSubmitting(true);
    setError("");
    try {
      const created = await createAppointment({
        doctor_id: selectedDoctor?.value || "",
        department_id: selectedDepartment?.value || "",
        doctor_name: selectedDoctor?.label || "",
        department_name: selectedDepartment?.label || "",
        appointment_date: formData.appointmentDate,
        time_slot: formData.timeSlot,
        symptom_description: formData.symptomDescription,
      });
      setAppointments((current) => [created, ...current]);
      setFormData({
        ...initialForm,
        departmentId: departments?.[0]?.value || "",
        doctorId: "",
        timeSlot: timeSlots?.[0] || "",
      });
      toast.success("Da gui yeu cau dat lich kham.");
    } catch (err) {
      const message = getApiErrorMessage(err, "Khong the dat lich kham.");
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  function handleInvalid(event) {
    event.preventDefault();
    if (!invalidNoticeShownRef.current) {
      toast.warning("Vui long kiem tra lai thong tin dat lich.");
      invalidNoticeShownRef.current = true;
    }
  }

  function openRescheduleModal(appointment) {
    setAppointmentToReschedule(appointment);
    setRescheduleForm({
      appointmentDate: appointment.appointment_date || "",
      timeSlot: appointment.time_slot || timeSlots[0] || "",
      symptomDescription: appointment.symptom_description || "",
    });
  }

  async function handleRescheduleSubmit(event) {
    event.preventDefault();
    if (!appointmentToReschedule) return;
    setSavingReschedule(true);
    setError("");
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
      toast.success("Da gui yeu cau doi lich kham.");
    } catch (err) {
      const message = getApiErrorMessage(err, "Khong the doi lich kham.");
      setError(message);
      toast.error(message);
    } finally {
      setSavingReschedule(false);
    }
  }

  async function handleCancelConfirmed() {
    if (!appointmentToCancel) return;
    setCancelingId(appointmentToCancel.id);
    setError("");
    try {
      const result = await cancelAppointment(appointmentToCancel.id);
      setAppointments((current) =>
        current.map((item) =>
          item.id === appointmentToCancel.id ? result.appointment : item,
        ),
      );
      setAppointmentToCancel(null);
      toast.success("Da huy lich kham.");
    } catch (err) {
      const message = getApiErrorMessage(err, "Khong the huy lich kham. Vui long thu lai.");
      setError(message);
      toast.error(message);
    } finally {
      setCancelingId("");
    }
  }

  return (
    <div className="patient-dashboard-shell">
      <Sidebar />
      <main className="dashboard-main">
        <TopHeader />
        <button
          className="back-button"
          onClick={() => (window.location.href = "/dashboard")}
          type="button"
        >
          <ArrowLeft size={18} />
          Quay lai Dashboard
        </button>

        <div className="appointment-page-grid">
          <section className="booking-form-panel">
            <div className="section-heading">
              <h2>Dat lich kham moi</h2>
            </div>
            {error && (
              <div className="alert alert-danger" role="alert">
                {error}
              </div>
            )}
            <form onInvalid={handleInvalid} onSubmit={handleSubmit}>
              <div className="row g-3">
                <div className="col-12">
                  <label className="form-label" htmlFor="departmentId">Chon khoa</label>
                  <select
                    className="form-select form-select-lg"
                    id="departmentId"
                    name="departmentId"
                    onChange={handleChange}
                    value={formData.departmentId}
                    disabled={loadingOptions}
                    required
                  >
                    <option value="">{loadingOptions ? "Dang tai khoa..." : "Chon khoa"}</option>
                    {departments.map((department) => (
                      <option key={department.value} value={department.value}>
                        {department.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-12">
                  <label className="form-label" htmlFor="doctorId">Chon bac si</label>
                  <select
                    className="form-select form-select-lg"
                    id="doctorId"
                    name="doctorId"
                    onChange={handleChange}
                    value={formData.doctorId}
                    disabled={loadingOptions || !formData.departmentId}
                    required
                  >
                    <option value="">
                      {!formData.departmentId ? "Chon khoa truoc" : "Chon bac si"}
                    </option>
                    {doctorOptions.map((doctor) => (
                      <option key={doctor.value} value={doctor.value}>
                        {doctor.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label" htmlFor="appointmentDate">Ngay kham</label>
                  <input
                    className="form-control form-control-lg"
                    id="appointmentDate"
                    name="appointmentDate"
                    onChange={handleChange}
                    required
                    type="date"
                    value={formData.appointmentDate}
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label" htmlFor="timeSlot">Khung gio</label>
                  <select
                    className="form-select form-select-lg"
                    id="timeSlot"
                    name="timeSlot"
                    onChange={handleChange}
                    value={formData.timeSlot}
                    disabled={loadingOptions}
                    required
                  >
                    <option value="">{loadingOptions ? "Dang tai khung gio..." : "Chon khung gio"}</option>
                    {timeSlots.map((slot) => (
                      <option key={slot} value={slot}>{slot}</option>
                    ))}
                  </select>
                </div>
                <div className="col-12">
                  <label className="form-label" htmlFor="symptomDescription">Mo ta trieu chung</label>
                  <textarea
                    className="form-control"
                    id="symptomDescription"
                    name="symptomDescription"
                    onChange={handleChange}
                    rows="4"
                    value={formData.symptomDescription}
                  />
                </div>
              </div>
              <button className="btn btn-primary btn-lg booking-submit" disabled={submitting} type="submit">
                {submitting ? (
                  <span className="spinner-border spinner-border-sm" aria-hidden="true" />
                ) : (
                  <CalendarPlus size={19} />
                )}
                {submitting ? "Dang gui yeu cau..." : "Dat lich kham"}
              </button>
            </form>
          </section>

          <section className="dashboard-panel">
            <div className="section-heading">
              <h2>Lich kham cua toi</h2>
            </div>
            {loading && <AppointmentListSkeleton />}
            {!loading && appointments.length === 0 && (
              <div className="empty-state">
                <strong>Chua co lich kham</strong>
                <span>Hoan tat form ben trai de tao yeu cau dat lich dau tien.</span>
              </div>
            )}
            {!loading && (
              <div className="appointment-list">
                {appointments.map((appointment) => (
                  <AppointmentCard
                    appointment={appointment}
                    canceling={cancelingId === appointment.id}
                    key={appointment.id}
                    onCancel={setAppointmentToCancel}
                    onEdit={openRescheduleModal}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      </main>

      {appointmentToCancel && (
        <div className="modal d-block bg-dark bg-opacity-50" tabIndex="-1">
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content rounded-4">
              <div className="modal-header">
                <h3 className="modal-title h5">Xac nhan huy lich</h3>
                <button className="btn-close" onClick={() => setAppointmentToCancel(null)} type="button" />
              </div>
              <div className="modal-body">
                Ban co chac muon huy lich kham voi <strong>{appointmentToCancel.doctor_name}</strong> vao{" "}
                <strong>{appointmentToCancel.appointment_date}</strong> luc <strong>{appointmentToCancel.time_slot}</strong>?
              </div>
              <div className="modal-footer">
                <button className="btn btn-outline-secondary rounded-3" onClick={() => setAppointmentToCancel(null)} type="button">Dong</button>
                <button className="btn btn-danger rounded-3" disabled={cancelingId === appointmentToCancel.id} onClick={handleCancelConfirmed} type="button">
                  {cancelingId === appointmentToCancel.id && <span className="spinner-border spinner-border-sm me-2" />}
                  Huy lich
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
                <h3 className="modal-title h5">Doi lich kham</h3>
                <button className="btn-close" onClick={() => setAppointmentToReschedule(null)} type="button" />
              </div>
              <div className="modal-body">
                <div className="row g-3">
                  <div className="col-12 col-md-6">
                    <label className="form-label" htmlFor="rescheduleDate">Ngay kham moi</label>
                    <input
                      className="form-control"
                      id="rescheduleDate"
                      name="appointmentDate"
                      onChange={handleRescheduleChange}
                      required
                      type="date"
                      value={rescheduleForm.appointmentDate}
                    />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label" htmlFor="rescheduleSlot">Khung gio moi</label>
                    <select
                      className="form-select"
                      id="rescheduleSlot"
                      name="timeSlot"
                      onChange={handleRescheduleChange}
                      value={rescheduleForm.timeSlot}
                      disabled={loadingOptions}
                    >
                      {timeSlots.map((slot) => (
                        <option key={slot} value={slot}>{slot}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-12">
                    <label className="form-label" htmlFor="rescheduleSymptoms">Mo ta trieu chung</label>
                    <textarea
                      className="form-control"
                      id="rescheduleSymptoms"
                      name="symptomDescription"
                      onChange={handleRescheduleChange}
                      rows="3"
                      value={rescheduleForm.symptomDescription}
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-outline-secondary rounded-3" onClick={() => setAppointmentToReschedule(null)} type="button">Huy</button>
                <button className="btn btn-primary rounded-3" disabled={savingReschedule} type="submit">
                  {savingReschedule && <span className="spinner-border spinner-border-sm me-2" />}
                  Luu lich moi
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
