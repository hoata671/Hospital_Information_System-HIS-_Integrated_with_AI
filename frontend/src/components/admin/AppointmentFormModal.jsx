import React, { useEffect, useMemo, useState } from "react";
import {
  getAppointmentDepartmentOptions,
  getAppointmentDoctorOptions,
  lookupAppointmentPatientByPhone,
} from "../../api/adminAppointmentApi";
import {
  getAppointmentStatusOptions,
  getAppointmentTimeSlotOptions,
} from "../../api/optionsApi";
import AsyncSelect from "../common/AsyncSelect";

const DEFAULT_FORM = {
  patient_id: "",
  patient_name: "",
  patient_phone: "",
  doctor_id: "",
  department_id: "",
  doctor_name: "",
  department_name: "",
  appointment_date: "",
  time_slot: "",
  status: "",
  symptom_description: "",
};

export default function AppointmentFormModal({ open, initialData, loading, onClose, onSubmit }) {
  const [form, setForm] = useState(DEFAULT_FORM);
  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [statusOptions, setStatusOptions] = useState([]);
  const [timeSlotOptions, setTimeSlotOptions] = useState([]);
  const [patientLookupLoading, setPatientLookupLoading] = useState(false);
  const [patientFound, setPatientFound] = useState(null);

  const isUpdate = Boolean(initialData?.id);

  useEffect(() => {
    if (!open) return;
    setForm({ ...DEFAULT_FORM, ...(initialData || {}) });
    setPatientFound(null);
    Promise.all([
      getAppointmentDepartmentOptions(),
      getAppointmentStatusOptions(),
      getAppointmentTimeSlotOptions(),
    ])
      .then(([departmentRows, statuses, slots]) => {
        setDepartments(departmentRows || []);
        setStatusOptions(statuses || []);
        setTimeSlotOptions(slots || []);
        setForm((prev) => ({
          ...prev,
          status: prev.status || statuses?.[0]?.value || "",
          time_slot: prev.time_slot || slots?.[0]?.value || "",
        }));
      })
      .catch(() => {
        setDepartments([]);
        setStatusOptions([]);
        setTimeSlotOptions([]);
      });
  }, [open, initialData]);

  useEffect(() => {
    if (!open || !form.department_id) {
      setDoctors([]);
      return;
    }
    getAppointmentDoctorOptions(form.department_id).then(setDoctors).catch(() => setDoctors([]));
  }, [open, form.department_id]);

  const selectedDepartmentName = useMemo(
    () => departments.find((d) => d.id === form.department_id)?.name || "",
    [departments, form.department_id],
  );
  const selectedDoctor = useMemo(
    () => doctors.find((d) => d.id === form.doctor_id) || null,
    [doctors, form.doctor_id],
  );

  if (!open) return null;

  const handleLookupPatient = async () => {
    if (!form.patient_phone.trim()) return;
    setPatientLookupLoading(true);
    try {
      const patient = await lookupAppointmentPatientByPhone(form.patient_phone.trim());
      if (patient?.id) {
        setPatientFound(patient);
        setForm((prev) => ({
          ...prev,
          patient_id: patient.id,
          patient_name: patient.full_name || "",
        }));
      } else {
        setPatientFound(false);
        setForm((prev) => ({ ...prev, patient_id: "" }));
      }
    } finally {
      setPatientLookupLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
      <form
        className="w-full max-w-3xl rounded-2xl bg-white p-6 shadow-card"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit?.({
            ...form,
            doctor_name: selectedDoctor?.name || form.doctor_name,
            department_name: selectedDepartmentName || form.department_name,
          });
        }}
      >
        <h3 className="text-lg font-semibold">{isUpdate ? "Cap nhat lich hen" : "Tao lich hen"}</h3>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {!isUpdate && (
            <>
              <div className="md:col-span-2">
                <label className="mb-1 block text-sm text-slate-600">So dien thoai benh nhan</label>
                <div className="flex gap-2">
                  <input
                    className="flex-1 rounded-xl border p-2.5"
                    placeholder="Nhap so dien thoai"
                    value={form.patient_phone}
                    onChange={(e) => setForm((p) => ({ ...p, patient_phone: e.target.value }))}
                  />
                  <button className="rounded-xl border px-3 py-2 text-sm" disabled={patientLookupLoading} onClick={handleLookupPatient} type="button">
                    {patientLookupLoading ? "Dang tra..." : "Tra cuu"}
                  </button>
                </div>
              </div>
              <input
                className="rounded-xl border p-2.5 md:col-span-2"
                placeholder={patientFound ? "Ten benh nhan (tu dong)" : "Ten benh nhan"}
                value={form.patient_name}
                onChange={(e) => setForm((p) => ({ ...p, patient_name: e.target.value }))}
                readOnly={Boolean(patientFound)}
              />
            </>
          )}

          <AsyncSelect
            loadOptions={async () =>
              departments.map((item) => ({ value: item.id, label: item.name }))
            }
            onChange={(value) => setForm((p) => ({ ...p, department_id: String(value || ""), doctor_id: "" }))}
            placeholder="Chon khoa"
            searchable={false}
            value={form.department_id}
          />

          <AsyncSelect
            disabled={!form.department_id}
            loadOptions={async () =>
              doctors.map((item) => ({ value: item.id, label: item.name }))
            }
            onChange={(value) => setForm((p) => ({ ...p, doctor_id: String(value || "") }))}
            placeholder={form.department_id ? "Chon bac si" : "Chon khoa truoc"}
            searchable={false}
            value={form.doctor_id}
          />

          <input className="rounded-xl border p-2.5" type="date" value={form.appointment_date} onChange={(e) => setForm((p) => ({ ...p, appointment_date: e.target.value }))} />

          <AsyncSelect
            loadOptions={async () => timeSlotOptions}
            onChange={(value) => setForm((p) => ({ ...p, time_slot: String(value || "") }))}
            placeholder="Chon khung gio"
            searchable={false}
            value={form.time_slot}
          />

          <AsyncSelect
            loadOptions={async () => statusOptions}
            onChange={(value) => setForm((p) => ({ ...p, status: String(value || "scheduled") }))}
            placeholder="Chon trang thai"
            searchable={false}
            value={form.status}
          />

          <textarea className="rounded-xl border p-2.5 md:col-span-2" placeholder="Mo ta trieu chung" value={form.symptom_description} onChange={(e) => setForm((p) => ({ ...p, symptom_description: e.target.value }))} />
        </div>
        <div className="mt-5 flex justify-end gap-3">
          <button className="rounded-xl border px-4 py-2" onClick={onClose} type="button">Huy</button>
          <button className="rounded-xl bg-admin-primary px-4 py-2 text-white" disabled={loading} type="submit">{loading ? "Dang luu..." : "Luu"}</button>
        </div>
      </form>
    </div>
  );
}
