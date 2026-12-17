import React, { useEffect, useState } from "react";

const DEFAULT_FORM = { name: "", description: "", location: "", status: "" };

export default function DepartmentFormModal({
  open,
  initialData,
  loading,
  statusOptions = [],
  onClose,
  onSubmit,
}) {
  const [form, setForm] = useState(DEFAULT_FORM);

  useEffect(() => {
    if (!open) return;
    const next = { ...DEFAULT_FORM, ...(initialData || {}) };
    if (!next.status && statusOptions.length > 0) {
      next.status = statusOptions[0].value;
    }
    setForm(next);
  }, [open, initialData, statusOptions]);

  if (!open) return null;
  const resolvedStatusOptions = statusOptions;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
      <form
        className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-card"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit?.(form);
        }}
      >
        <h3 className="text-lg font-semibold">{initialData ? "Cap nhat khoa" : "Tao khoa moi"}</h3>
        <div className="mt-4 space-y-3">
          <input className="w-full rounded-xl border p-2.5" placeholder="Ten khoa" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
          <input className="w-full rounded-xl border p-2.5" placeholder="Vi tri" value={form.location} onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))} />
          <textarea className="w-full rounded-xl border p-2.5" placeholder="Mo ta" value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
          <select className="w-full rounded-xl border p-2.5" value={form.status} onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}>
            {resolvedStatusOptions.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </div>
        <div className="mt-5 flex justify-end gap-3">
          <button className="rounded-xl border px-4 py-2" onClick={onClose} type="button">Huy</button>
          <button className="rounded-xl bg-admin-primary px-4 py-2 text-white" disabled={loading} type="submit">{loading ? "Dang luu..." : "Luu"}</button>
        </div>
      </form>
    </div>
  );
}
