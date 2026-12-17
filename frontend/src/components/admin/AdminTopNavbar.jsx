import React from "react";
import { Bell, Plus } from "lucide-react";
import SearchBar from "./SearchBar";

export default function AdminTopNavbar({ searchValue, onSearchChange }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-admin-border bg-white px-6 py-4">
      <SearchBar onChange={onSearchChange} value={searchValue} />
      <div className="flex items-center gap-3">
        <button
          className="relative grid h-10 w-10 place-content-center rounded-xl border border-admin-border text-slate-600"
          type="button"
        >
          <Bell className="h-5 w-5" />
          <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-500" />
        </button>
        <button
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-admin-dark px-4 text-sm font-semibold text-white"
          type="button"
        >
          <Plus className="h-4 w-4" />
          Thêm dữ liệu
        </button>
      </div>
    </header>
  );
}
