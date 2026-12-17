import React, { useEffect, useState } from "react";

const EMPTY_OPTIONS = [];

const DEFAULT_FORM = {
  username: "",
  email: "",
  password: "",
  role: "",
  status: "",
  full_name: "",
  phone_number: "",
  dob: "",
  gender: "",
  address: "",
};

export default function UserFormModal({
  open,
  mode = "create",
  type = "user",
  initialData = null,
  loading = false,
  roleOptions = EMPTY_OPTIONS,
  statusOptions = EMPTY_OPTIONS,
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState(DEFAULT_FORM);

  useEffect(() => {
    if (!open) return;
    const next = { ...DEFAULT_FORM, ...(initialData || {}) };
    if (!next.role && roleOptions.length > 0) next.role = roleOptions[0].value;
    if (!next.status && statusOptions.length > 0) next.status = statusOptions[0].value;
    setForm(next);
  }, [open, initialData, mode, type]);

  useEffect(() => {
    if (!open) return;
    setForm((prev) => {
      const nextRole = prev.role || roleOptions[0]?.value || "";
      const nextStatus = prev.status || statusOptions[0]?.value || "";
      if (nextRole === prev.role && nextStatus === prev.status) return prev;
      return { ...prev, role: nextRole, status: nextStatus };
    });
  }, [open, roleOptions, statusOptions]);

  if (!open) return null;

  const isUser = type === "user";
  const title = `${mode === "create" ? "Tao moi" : "Cap nhat"} ${isUser ? "nguoi dung" : "benh nhan"}`;
  const resolvedRoleOptions = roleOptions;
  const resolvedStatusOptions = statusOptions;

  const handleChange = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const submit = (event) => {
    event.preventDefault();
    const payload = { ...form };
    if (isUser && mode === "update" && !String(payload.password || "").trim()) {
      delete payload.password;
    }
    if (!isUser && payload.gender) {
      payload.gender = String(payload.gender).trim().toLowerCase();
    }
    onSubmit?.(payload);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
      <form className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-card" onSubmit={submit}>
        <h3 className="text-lg font-semibold text-slate-800">{title}</h3>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {isUser ? (
            <>
              <input className="rounded-xl border p-2.5" placeholder="Username" value={form.username} onChange={(e) => handleChange("username", e.target.value)} />
              <input className="rounded-xl border p-2.5" placeholder="Email" type="email" value={form.email} onChange={(e) => handleChange("email", e.target.value)} />
              <input
                className="rounded-xl border p-2.5"
                placeholder={mode === "create" ? "Password" : "Nhap mat khau moi"}
                type="password"
                value={form.password}
                onChange={(e) => handleChange("password", e.target.value)}
              />
              <select className="rounded-xl border p-2.5" value={form.role} onChange={(e) => handleChange("role", e.target.value)}>
                {resolvedRoleOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <select className="rounded-xl border p-2.5" value={form.status} onChange={(e) => handleChange("status", e.target.value)}>
                {resolvedStatusOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </>
          ) : (
            <>
              {mode === "create" && <input className="rounded-xl border p-2.5" placeholder="Username" value={form.username} onChange={(e) => handleChange("username", e.target.value)} />}
              {mode === "create" && <input className="rounded-xl border p-2.5" placeholder="Email" type="email" value={form.email} onChange={(e) => handleChange("email", e.target.value)} />}
              {mode === "create" && <input className="rounded-xl border p-2.5" placeholder="Password" type="password" value={form.password} onChange={(e) => handleChange("password", e.target.value)} />}
              <input className="rounded-xl border p-2.5" placeholder="Ho ten" value={form.full_name} onChange={(e) => handleChange("full_name", e.target.value)} />
              <input className="rounded-xl border p-2.5" placeholder="So dien thoai" value={form.phone_number} onChange={(e) => handleChange("phone_number", e.target.value)} />
              <input className="rounded-xl border p-2.5" type="date" value={form.dob || ""} onChange={(e) => handleChange("dob", e.target.value)} />
              <select
                className="rounded-xl border p-2.5"
                value={(form.gender || "").toLowerCase()}
                onChange={(e) => handleChange("gender", e.target.value)}
              >
                <option value="">Chon gioi tinh</option>
                <option value="male">male</option>
                <option value="female">female</option>
                <option value="other">other</option>
              </select>
              <input className="rounded-xl border p-2.5 md:col-span-2" placeholder="Dia chi" value={form.address || ""} onChange={(e) => handleChange("address", e.target.value)} />
              <select className="rounded-xl border p-2.5" value={form.status} onChange={(e) => handleChange("status", e.target.value)}>
                {resolvedStatusOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </>
          )}
        </div>
        <div className="mt-5 flex justify-end gap-3">
          <button className="rounded-xl border px-4 py-2" onClick={onClose} type="button">Huy</button>
          <button className="rounded-xl bg-admin-primary px-4 py-2 text-white disabled:opacity-60" disabled={loading} type="submit">
            {loading ? "Dang luu..." : "Luu"}
          </button>
        </div>
      </form>
    </div>
  );
}
