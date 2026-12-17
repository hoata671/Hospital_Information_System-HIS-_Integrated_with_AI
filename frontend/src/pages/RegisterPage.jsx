import React, { useRef, useState } from "react";
import { toast } from "react-toastify";

import { useAuth } from "../context/AuthContext";
import { getApiErrorMessage } from "../utils/apiError";

export default function RegisterPage() {
  const { error, loading, register } = useAuth();
  const invalidNoticeShownRef = useRef(false);
  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    description: "",
  });

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    invalidNoticeShownRef.current = false;
    try {
      await register(formData);
      window.location.href = "/dashboard";
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Không thể đăng ký. Vui lòng thử lại."));
    }
  }

  function handleInvalid(event) {
    event.preventDefault();
    if (!invalidNoticeShownRef.current) {
      toast.warning("Vui lòng kiểm tra lại thông tin đăng ký.");
      invalidNoticeShownRef.current = true;
    }
  }

  return (
    <main className="min-vh-100 d-flex align-items-center bg-light">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-12 col-md-9 col-lg-6">
            <section className="bg-white rounded-4 shadow-sm p-4 p-md-5">
              <div className="mb-4">
                <p className="text-primary fw-semibold mb-1">HIS Integrated AI</p>
                <h1 className="h3 fw-bold mb-2">Tạo tài khoản bệnh nhân</h1>
                <p className="text-secondary mb-0">
                  Đăng ký để đặt lịch khám, theo dõi hồ sơ và sử dụng tư vấn AI.
                </p>
              </div>

              {error && (
                <div className="alert alert-danger" role="alert">
                  {error}
                </div>
              )}

              <form onInvalid={handleInvalid} onSubmit={handleSubmit}>
                <div className="row g-3">
                  <div className="col-12 col-md-6">
                    <label className="form-label" htmlFor="username">Tên đăng nhập</label>
                    <input className="form-control form-control-lg" id="username" minLength="3" name="username" onChange={handleChange} required type="text" value={formData.username} />
                  </div>

                  <div className="col-12 col-md-6">
                    <label className="form-label" htmlFor="email">Email</label>
                    <input className="form-control form-control-lg" id="email" name="email" onChange={handleChange} placeholder="example@his.com" required type="email" value={formData.email} />
                  </div>

                  <div className="col-12">
                    <label className="form-label" htmlFor="password">Mật khẩu</label>
                    <input className="form-control form-control-lg" id="password" minLength="8" name="password" onChange={handleChange} required type="password" value={formData.password} />
                    <div className="form-text">Tối thiểu 8 ký tự.</div>
                  </div>

                  <div className="col-12">
                    <label className="form-label" htmlFor="description">Mô tả ngắn</label>
                    <textarea className="form-control" id="description" name="description" onChange={handleChange} placeholder="Thông tin bổ sung nếu cần" rows="3" value={formData.description} />
                  </div>
                </div>

                <button className="btn btn-primary btn-lg w-100 mt-4" disabled={loading} type="submit">
                  {loading ? "Đang tạo tài khoản..." : "Đăng ký"}
                </button>
              </form>

              <p className="text-center text-secondary mt-4 mb-0">
                Đã có tài khoản?{" "}
                <a className="fw-semibold" href="/login">
                  Đăng nhập
                </a>
              </p>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
