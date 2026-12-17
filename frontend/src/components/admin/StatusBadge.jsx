import React from "react";
import clsx from "clsx";

const STATUS_STYLES = {
  active: "bg-emerald-100 text-emerald-700",
  inactive: "bg-slate-200 text-slate-600",
  confirmed: "bg-emerald-100 text-emerald-700",
  scheduled: "bg-sky-100 text-sky-700",
  pending: "bg-amber-100 text-amber-700",
  cancelled: "bg-rose-100 text-rose-700",
  completed: "bg-violet-100 text-violet-700",
  rescheduled: "bg-orange-100 text-orange-700",
  default: "bg-slate-100 text-slate-700",
};

export default function StatusBadge({ status }) {
  const normalized = String(status || "").toLowerCase();
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold",
        STATUS_STYLES[normalized] || STATUS_STYLES.default,
      )}
    >
      {status || "N/A"}
    </span>
  );
}
