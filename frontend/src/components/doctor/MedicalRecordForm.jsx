import React from "react";
import { useState } from "react";

const initialForm = {
  symptoms: "",
  diagnosis: "",
  treatment_plan: "",
  prescription: "",
  notes: "",
};

export default function MedicalRecordForm({ appointmentId, patientId, onSubmit, submitting }) {
  const [formData, setFormData] = useState(initialForm);

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    onSubmit?.({ ...formData, patient_id: patientId, appointment_id: appointmentId });
  }

  return (
    <form className="card border-0 shadow-sm rounded-4" onSubmit={handleSubmit}>
      <div className="card-body">
        <h2 className="h5 fw-bold mb-3">Tạo hồ sơ bệnh án</h2>
        {["symptoms", "diagnosis", "treatment_plan", "prescription", "notes"].map((field) => (
          <div className="mb-3" key={field}>
            <label className="form-label fw-semibold" htmlFor={field}>{labels[field]}</label>
            <textarea
              className="form-control rounded-3"
              id={field}
              name={field}
              onChange={handleChange}
              required={["symptoms", "diagnosis", "treatment_plan"].includes(field)}
              rows="3"
              value={formData[field]}
            />
          </div>
        ))}
        <button className="btn btn-primary rounded-3" disabled={submitting || !patientId || !appointmentId} type="submit">
          {submitting && <span className="spinner-border spinner-border-sm me-2" />}
          Lưu hồ sơ bệnh án
        </button>
      </div>
    </form>
  );
}

const labels = {
  symptoms: "Triệu chứng",
  diagnosis: "Chẩn đoán",
  treatment_plan: "Kế hoạch điều trị",
  prescription: "Đơn thuốc",
  notes: "Ghi chú",
};
