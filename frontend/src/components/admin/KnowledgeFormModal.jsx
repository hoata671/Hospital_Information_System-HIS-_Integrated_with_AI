import React, { useEffect, useState } from "react";
import TagAutocomplete from "./TagAutocomplete";

const DEFAULT_FORM = {
  title: "",
  content: "",
  source: "",
  tags: [],
};

export default function KnowledgeFormModal({
  open,
  initialData,
  loading,
  onClose,
  onSubmit,
  fetchTagSuggestions,
  sourceOptions = [],
}) {
  const [form, setForm] = useState(DEFAULT_FORM);

  useEffect(() => {
    if (!open) return;
    setForm({
      ...DEFAULT_FORM,
      ...(initialData || {}),
      source: initialData?.source || sourceOptions?.[0]?.value || "",
      tags: Array.isArray(initialData?.tags) ? initialData.tags : [],
    });
  }, [open, initialData, sourceOptions]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4">
      <form
        className="w-full max-w-3xl rounded-2xl bg-white p-6 shadow-card"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit?.({
            title: String(form.title || "").trim(),
            content: String(form.content || "").trim(),
            source: form.source,
            tags: Array.isArray(form.tags)
              ? [...new Set(form.tags.map((tag) => String(tag || "").trim().toLowerCase()).filter(Boolean))]
              : [],
          });
        }}
      >
        <h3 className="text-lg font-semibold text-slate-800">
          {initialData ? "Cap nhat tri thuc" : "Tao tri thuc moi"}
        </h3>

        <div className="mt-4 space-y-3">
          <input
            className="w-full rounded-xl border border-admin-border p-2.5"
            onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
            placeholder="Tieu de"
            required
            value={form.title}
          />

          <select
            className="w-full rounded-xl border border-admin-border p-2.5"
            onChange={(event) => setForm((prev) => ({ ...prev, source: event.target.value }))}
            value={form.source}
          >
            {sourceOptions.map((source) => (
              <option key={source.value} value={source.value}>
                {source.label}
              </option>
            ))}
          </select>

          <TagAutocomplete
            fetchSuggestions={fetchTagSuggestions}
            onChange={(nextTags) => setForm((prev) => ({ ...prev, tags: nextTags }))}
            placeholder="Nhap tags, Enter de them"
            value={form.tags}
          />

          <textarea
            className="min-h-40 w-full rounded-xl border border-admin-border p-2.5"
            onChange={(event) => setForm((prev) => ({ ...prev, content: event.target.value }))}
            placeholder="Noi dung"
            required
            value={form.content}
          />
        </div>

        <div className="mt-5 flex justify-end gap-3">
          <button className="rounded-xl border border-admin-border px-4 py-2" onClick={onClose} type="button">
            Huy
          </button>
          <button className="rounded-xl bg-admin-primary px-4 py-2 text-white" disabled={loading} type="submit">
            {loading ? "Dang luu..." : "Luu"}
          </button>
        </div>
      </form>
    </div>
  );
}
