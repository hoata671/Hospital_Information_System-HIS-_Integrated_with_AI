import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";

import { getGenderOptions } from "../api/optionsApi";
import { getPatientProfile, updatePatientProfile } from "../api/patientApi";
import FloatingChatWidget from "../components/dashboard/FloatingChatWidget";
import Sidebar from "../components/layout/Sidebar";
import TopHeader from "../components/layout/TopHeader";
import { getApiErrorMessage } from "../utils/apiError";
import "../styles/dashboard.css";

const emptyForm = {
  full_name: "",
  phone_number: "",
  dob: "",
  gender: "",
  address: "",
};

export default function ProfilePage() {
  const [profile, setProfile] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [showEditModal, setShowEditModal] = useState(false);
  const [genderOptions, setGenderOptions] = useState([]);

  useEffect(() => {
    let mounted = true;
    async function loadProfile() {
      try {
        const data = await getPatientProfile();
        if (!mounted) return;
        setProfile(data);
        setFormData({
          full_name: data.full_name || "",
          phone_number: data.phone_number || "",
          dob: data.dob || "",
          gender: data.gender || "",
          address: data.address || "",
        });
      } catch (err) {
        const message = getApiErrorMessage(err, "Khong the tai ho so benh nhan.");
        if (mounted) setError(message);
        toast.error(message);
      } finally {
        if (mounted) setLoading(false);
      }
    }
    loadProfile();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    let mounted = true;
    async function loadGenders() {
      try {
        const rows = await getGenderOptions();
        if (mounted && Array.isArray(rows) && rows.length > 0) {
          setGenderOptions(rows);
        }
      } catch {}
    }
    loadGenders();
    return () => {
      mounted = false;
    };
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      const updated = await updatePatientProfile(formData);
      setProfile(updated);
      setShowEditModal(false);
      toast.success("Cap nhat ho so thanh cong.");
    } catch (err) {
      const message = getApiErrorMessage(err, "Khong the cap nhat ho so.");
      setError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="patient-dashboard-shell">
      <Sidebar profile={profile} />

      <main className="dashboard-main">
        <TopHeader />

        <section className="bg-white border rounded-4 p-4 shadow-sm">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-4">
            <div>
              <p className="text-primary fw-semibold mb-1">Ho so benh nhan</p>
              <h2 className="h4 fw-bold mb-0">Thong tin ca nhan</h2>
            </div>
            <button
              className="btn btn-primary rounded-3"
              disabled={loading || !profile}
              onClick={() => setShowEditModal(true)}
              type="button"
            >
              Chinh sua ho so
            </button>
          </div>

          {loading && (
            <div className="row g-3">
              {[0, 1, 2, 3, 4, 5].map((item) => (
                <div className="col-12 col-md-6" key={item}>
                  <div className="placeholder-glow">
                    <span className="placeholder col-4 rounded mb-2 d-block" />
                    <span className="placeholder col-9 rounded d-block py-3" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {!loading && error && <div className="alert alert-danger">{error}</div>}

          {!loading && profile && (
            <div className="row g-3">
              <ProfileField label="Ma benh nhan" value={profile.patient_code} />
              <ProfileField label="Email" value={profile.email} />
              <ProfileField label="Ho va ten" value={profile.full_name} />
              <ProfileField label="So dien thoai" value={profile.phone_number} />
              <ProfileField label="Ngay sinh" value={profile.dob} />
              <ProfileField label="Gioi tinh" value={formatGender(profile.gender)} />
              <ProfileField label="Dia chi" value={profile.address} wide />
            </div>
          )}
        </section>
      </main>

      {showEditModal && (
        <div className="modal d-block bg-dark bg-opacity-50" tabIndex="-1">
          <div className="modal-dialog modal-dialog-centered">
            <form className="modal-content rounded-4" onSubmit={handleSubmit}>
              <div className="modal-header">
                <h3 className="modal-title h5">Cap nhat ho so</h3>
                <button className="btn-close" onClick={() => setShowEditModal(false)} type="button" />
              </div>
              <div className="modal-body">
                <div className="row g-3">
                  <div className="col-12">
                    <label className="form-label" htmlFor="full_name">Ho va ten</label>
                    <input className="form-control" id="full_name" minLength="2" name="full_name" onChange={handleChange} required value={formData.full_name} />
                  </div>
                  <div className="col-12">
                    <label className="form-label" htmlFor="phone_number">So dien thoai</label>
                    <input className="form-control" id="phone_number" name="phone_number" onChange={handleChange} pattern="(\\+84|0)[0-9]{9,10}" required value={formData.phone_number} />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label" htmlFor="dob">Ngay sinh</label>
                    <input className="form-control" id="dob" name="dob" onChange={handleChange} required type="date" value={formData.dob} />
                  </div>
                  <div className="col-12 col-md-6">
                    <label className="form-label" htmlFor="gender">Gioi tinh</label>
                    <select className="form-select" id="gender" name="gender" onChange={handleChange} required value={formData.gender}>
                      {genderOptions.map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-12">
                    <label className="form-label" htmlFor="address">Dia chi</label>
                    <textarea className="form-control" id="address" name="address" onChange={handleChange} required rows="3" value={formData.address} />
                  </div>
                  <div className="col-12">
                    <div className="alert alert-info mb-0">Email va vai tro tai khoan khong the thay doi tai day.</div>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button className="btn btn-outline-secondary rounded-3" onClick={() => setShowEditModal(false)} type="button">Huy</button>
                <button className="btn btn-primary rounded-3" disabled={saving} type="submit">
                  {saving && <span className="spinner-border spinner-border-sm me-2" />}
                  Luu thay doi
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

function ProfileField({ label, value, wide = false }) {
  return (
    <div className={wide ? "col-12" : "col-12 col-md-6"}>
      <div className="border rounded-4 p-3 h-100 bg-light">
        <small className="text-secondary fw-semibold">{label}</small>
        <div className="fw-bold mt-1">{value || "Chua cap nhat"}</div>
      </div>
    </div>
  );
}

function formatGender(value) {
  const labels = {
    male: "Nam",
    female: "Nu",
    other: "Khac",
  };
  return labels[value] || value;
}
