import React from "react";
import {
  CalendarDays,
  FileText,
  LogOut,
  Stethoscope,
  UserRound,
  UsersRound,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

const menus = [
  { label: "Bảng điều khiển bác sĩ", icon: Stethoscope, path: "/doctor/dashboard" },
  { label: "Lịch khám", icon: CalendarDays, path: "/doctor/schedule" },
  { label: "Danh sách bệnh nhân", icon: UsersRound, path: "/doctor/patients" },
  { label: "Hồ sơ bệnh án", icon: FileText, path: "/doctor/medical-records" },
  { label: "Hồ sơ cá nhân của tôi", icon: UserRound, path: "/doctor/profile" },
];

export default function DoctorSidebar() {
  const { logout, user } = useAuth();
  const pathname = window.location.pathname;

  async function handleLogout() {
    await logout();
    window.location.href = "/login";
  }

  return (
    <aside className="doctor-sidebar">
      <div>
        <div className="d-flex align-items-center gap-2 mb-4">
          <span className="doctor-brand-icon"><Stethoscope size={22} /></span>
          <strong className="fs-5 text-primary">HIS Doctor</strong>
        </div>
        <nav className="d-grid gap-2">
          {menus.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.path || pathname.startsWith(`${item.path}/`);
            return (
              <button
                className={`doctor-nav-item ${active ? "active" : ""}`}
                key={item.label}
                onClick={() => (window.location.href = item.path)}
                type="button"
              >
                <Icon size={19} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
      <div className="card border-0 bg-light rounded-4">
        <div className="card-body d-flex align-items-center gap-2">
          <span className="doctor-avatar-sm">{user?.username?.slice(0, 1).toUpperCase() || "D"}</span>
          <div className="min-w-0 flex-grow-1">
            <div className="fw-bold text-truncate">{user?.username || "Doctor"}</div>
            <small className="text-secondary">Bác sĩ</small>
          </div>
          <button className="btn btn-light rounded-3" onClick={handleLogout} title="Đăng xuất" type="button">
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </aside>
  );
}
