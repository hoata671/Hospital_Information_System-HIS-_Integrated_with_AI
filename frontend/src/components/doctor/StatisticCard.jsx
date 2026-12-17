import React from "react";
export default function StatisticCard({ icon: Icon, label, value, tone = "primary" }) {
  return (
    <div className="card border-0 shadow-sm rounded-4 h-100">
      <div className="card-body d-flex align-items-center gap-3">
        <span className={`doctor-icon bg-${tone}-subtle text-${tone}`}>
          {Icon && <Icon size={22} />}
        </span>
        <div>
          <div className="text-secondary small fw-semibold">{label}</div>
          <div className="h3 fw-bold mb-0">{value}</div>
        </div>
      </div>
    </div>
  );
}
