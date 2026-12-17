import React from "react";
import { Funnel } from "lucide-react";

export default function FilterDropdown({ label = "Loc du lieu", options = [], value, onChange }) {
  return (
    <div className="inline-flex min-w-[180px] items-center gap-2 rounded-xl border border-admin-border bg-white px-3 py-2 shadow-sm">
      <Funnel className="h-4 w-4 text-slate-500" />
      <select
        className="w-full bg-transparent text-sm font-medium text-slate-700 outline-none"
        onChange={(event) => onChange?.(event.target.value)}
        value={value}
      >
        <option value="">{label}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
}
