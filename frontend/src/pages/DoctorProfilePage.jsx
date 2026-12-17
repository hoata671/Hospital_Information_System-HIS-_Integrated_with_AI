import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { getDoctorProfile, updateDoctorProfile } from "../api/doctorApi";
import { getDepartmentOptions } from "../api/optionsApi";
import AsyncSelect from "../components/common/AsyncSelect";
import { DoctorShell } from "./DoctorDashboardPage";
import { getApiErrorMessage } from "../utils/apiError";

const DEFAULT_FORM = {
  full_name: "",
  specialization: "",
  department_id: "",
  phone_number: "",
  address: "",
  avatar_url: "",
  password: "",
};

export default function DoctorProfilePage() {
  const [form, setForm] = useState(DEFAULT_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function loadProfile() {
      try {
        const profile = await getDoctorProfile();
        setForm((prev) => ({
          ...prev,
          full_name: profile.full_name || "",
          specialization: profile.specialization || "",
          department_id: profile.department_id || "",
          phone_number: profile.phone_number || "",
          address: profile.address || "",
          avatar_url: profile.avatar_url || "",
          password: "",
        }));
      } catch (error) {
        toast.error(getApiErrorMessage(error, "Khong the tai ho so bac si."));
      } finally {
        setLoading(false);
      }
    }
    loadProfile();
  }, []);

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!form.full_name.trim() || !form.department_id) {
      toast.error("Ho ten va khoa khong duoc de trong.");
      return;
    }
    const payload = {
      full_name: form.full_name.trim(),
      specialization: form.specialization.trim(),
      department_id: form.department_id,
      phone_number: form.phone_number.trim(),
      address: form.address.trim(),
      avatar_url: form.avatar_url.trim(),
    };
    if (form.password.trim()) payload.password = form.password.trim();

    setSaving(true);
    try {
      await updateDoctorProfile(payload);
      setForm((prev) => ({ ...prev, password: "" }));
      toast.success("Cap nhat thong tin ca nhan thanh cong.");
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Khong the cap nhat ho so bac si."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <DoctorShell title="Cap nhat thong tin ca nhan">
      <div className="card border-0 shadow-sm rounded-4">
        <div className="card-body">
          {loading ? (
            <div className="d-flex align-items-center gap-2">
              <span className="spinner-border spinner-border-sm text-primary" />
              <span>Dang tai ho so...</span>
            </div>
          ) : (
            <form className="row g-3" onSubmit={handleSubmit}>
              <div className="col-12 col-md-6">
                <label className="form-label fw-semibold">Ho va ten</label>
                <input
                  className="form-control"
                  value={form.full_name}
                  onChange={(e) => setForm((p) => ({ ...p, full_name: e.target.value }))}
                />
              </div>
              <div className="col-12 col-md-6">
                <label className="form-label fw-semibold">Khoa</label>
                <AsyncSelect
                  className="doctor-profile-department-select"
                  loadOptions={async (keyword) =>
                    getDepartmentOptions({ q: keyword || "", limit: 30 })
                  }
                  minSearchLength={0}
                  onChange={(nextValue, option) =>
                    setForm((prev) => ({
                      ...prev,
                      department_id: String(nextValue || ""),
                      specialization: String(option?.label || prev.specialization || ""),
                    }))
                  }
                  placeholder="Chon hoac tim khoa"
                  value={form.department_id}
                />
              </div>
              <div className="col-12 col-md-6">
                <label className="form-label fw-semibold">So dien thoai</label>
                <input
                  className="form-control"
                  value={form.phone_number}
                  onChange={(e) => setForm((p) => ({ ...p, phone_number: e.target.value }))}
                />
              </div>
              <div className="col-12 col-md-6">
                <label className="form-label fw-semibold">Dia chi</label>
                <input
                  className="form-control"
                  value={form.address}
                  onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                />
              </div>
              <div className="col-12">
                <label className="form-label fw-semibold">Avatar URL (tuy chon)</label>
                <input
                  className="form-control"
                  value={form.avatar_url}
                  onChange={(e) => setForm((p) => ({ ...p, avatar_url: e.target.value }))}
                />
              </div>
              <div className="col-12">
                <label className="form-label fw-semibold">Mat khau moi (tuy chon)</label>
                <input
                  className="form-control"
                  placeholder="De trong neu khong thay doi"
                  type="password"
                  value={form.password}
                  onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
                />
              </div>
              <div className="col-12 d-flex justify-content-end">
                <button className="btn btn-primary rounded-3 px-4" disabled={saving} type="submit">
                  {saving ? "Dang luu..." : "Luu thay doi"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </DoctorShell>
  );
}
