import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export default function Pagination({
  page = 1,
  totalPages = 1,
  onPageChange,
  disabled = false,
}) {
  const prevDisabled = disabled || page <= 1;
  const nextDisabled = disabled || page >= totalPages;

  return (
    <div className="flex w-full flex-wrap items-center justify-end gap-2 sm:w-auto sm:flex-nowrap">
      <button
        className="inline-flex h-9 items-center gap-1 rounded-lg border border-admin-border px-2.5 text-sm text-slate-600 disabled:opacity-50 sm:px-3"
        disabled={prevDisabled}
        onClick={() => onPageChange?.(page - 1)}
        type="button"
      >
        <ChevronLeft className="h-4 w-4" />
        Trước
      </button>
      <span className="rounded-lg bg-admin-dark px-3 py-2 text-sm font-semibold text-white">
        {page}
      </span>
      <span className="text-sm text-slate-500 whitespace-nowrap">/ {Math.max(totalPages, 1)}</span>
      <button
        className="inline-flex h-9 items-center gap-1 rounded-lg border border-admin-border px-2.5 text-sm text-slate-600 disabled:opacity-50 sm:px-3"
        disabled={nextDisabled}
        onClick={() => onPageChange?.(page + 1)}
        type="button"
      >
        Sau
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}
