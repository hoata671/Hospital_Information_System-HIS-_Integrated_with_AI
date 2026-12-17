import React from "react";
import { Search } from "lucide-react";

export default function SearchBar({
  value,
  onChange,
  placeholder = "Tra cứu bệnh nhân, bác sĩ, tài khoản hoặc hồ sơ...",
}) {
  return (
    <div className="relative w-full max-w-2xl">
      <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input
        className="h-11 w-full rounded-full border border-admin-border bg-slate-100 pl-11 pr-4 text-sm text-slate-700 outline-none transition focus:border-admin-primary"
        onChange={(event) => onChange?.(event.target.value)}
        placeholder={placeholder}
        type="text"
        value={value}
      />
    </div>
  );
}
