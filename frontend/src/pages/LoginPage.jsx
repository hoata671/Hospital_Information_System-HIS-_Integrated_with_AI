import React, { useRef, useState } from "react";
import { toast } from "react-toastify";

import { useAuth } from "../context/AuthContext";
import { getApiErrorMessage } from "../utils/apiError";

export default function LoginPage() {
  const { error, loading, login } = useAuth();
  const invalidNoticeShownRef = useRef(false);
  const [formData, setFormData] = useState({
    usernameOrEmail: "",
    password: "",
  });

  function handleChange(event) {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    invalidNoticeShownRef.current = false;
    try {
      const authData = await login(formData);
      if (authData.user?.role === "admin") window.location.href = "/admin/dashboard";
      else if (authData.user?.role === "doctor") window.location.href = "/doctor/dashboard";
      else window.location.href = "/dashboard";
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Không thể đăng nhập. Vui lòng thử lại."));
    }
  }

  function handleInvalid(event) {
    event.preventDefault();
    if (!invalidNoticeShownRef.current) {
      toast.warning("Vui lòng nhập đầy đủ thông tin đăng nhập.");
      invalidNoticeShownRef.current = true;
    }
  }

  return (
    <main className="min-vh-100 d-flex align-items-center bg-light">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-12 col-md-8 col-lg-5">
            <section className="bg-white rounded-4 shadow-sm p-4 p-md-5">
              <div className="mb-4">
                <p className="text-primary fw-semibold mb-1">HIS Integrated AI</p>
                <h1 className="h3 fw-bold mb-2">Đăng nhập hệ thống</h1>
                <p className="text-secondary mb-0">
                  Truy cập cổng thông tin để quản lý lịch khám và tương tác trợ lý AI.
                </p>
              </div>

              {error && (
                <div className="alert alert-danger" role="alert">
                  {error}
                </div>
              )}

              <form onInvalid={handleInvalid} onSubmit={handleSubmit}>
                <div className="mb-3">
                  <label className="form-label" htmlFor="usernameOrEmail">
                    Email hoặc tên đăng nhập
                  </label>
                  <input
                    className="form-control form-control-lg"
                    id="usernameOrEmail"
                    name="usernameOrEmail"
                    onChange={handleChange}
                    placeholder="example@his.com"
                    required
                    type="text"
                    value={formData.usernameOrEmail}
                  />
                </div>

                <div className="mb-4">
                  <label className="form-label" htmlFor="password">
                    Mật khẩu
                  </label>
                  <input
                    className="form-control form-control-lg"
                    id="password"
                    name="password"
                    onChange={handleChange}
                    required
                    type="password"
                    value={formData.password}
                  />
                </div>

                <button className="btn btn-primary btn-lg w-100" disabled={loading} type="submit">
                  {loading ? "Đang đăng nhập..." : "Đăng nhập"}
                </button>
              </form>

              <p className="text-center text-secondary mt-4 mb-0">
                Chưa có tài khoản?{" "}
                <a className="fw-semibold" href="/register">
                  Đăng ký
                </a>
              </p>
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}
