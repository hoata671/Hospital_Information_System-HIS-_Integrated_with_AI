import React from "react";
import {
  Bot,
  CalendarPlus,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  UserRound,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

const menuItems = [
  { label: "Tổng quan", icon: LayoutDashboard, path: "/dashboard" },
  { label: "Đặt lịch khám mới", icon: CalendarPlus, path: "/appointments" },
  { label: "Lịch khám của tôi", icon: ClipboardList, path: "/appointments" },
  { label: "Hồ sơ cá nhân", icon: UserRound, path: "/profile" },
  { label: "Tương tác AI Chatbot", icon: Bot, path: "/dashboard" },
];

export default function Sidebar({ profile }) {
  const { logout, user } = useAuth();
  const displayName = profile?.full_name || user?.username || "Patient";
  const patientCode = profile?.patient_code || "BN-2026-05";
  const currentPath = window.location.pathname;

  async function handleLogout() {
    await logout();
    window.location.href = "/login";
  }

  return (
    <aside className="patient-sidebar">
      <div>
        <div className="brand-mark">HISbyThang</div>

        <nav className="sidebar-menu" aria-label="Patient navigation">
          {menuItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                className={`sidebar-menu-item ${
                  currentPath === item.path ? "active" : ""
                }`}
                key={item.label}
                onClick={() => (window.location.href = item.path)}
                type="button"
              >
                <Icon size={20} strokeWidth={2.2} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="profile-card">
        <div className="profile-avatar" aria-hidden="true">
          {displayName.slice(0, 1).toUpperCase()}
        </div>
        <div className="profile-meta">
          <strong>{displayName}</strong>
          <span>{patientCode}</span>
        </div>
        <button
          aria-label="Đăng xuất"
          className="icon-button logout-button"
          onClick={handleLogout}
          type="button"
        >
          <LogOut size={18} />
        </button>
      </div>
    </aside>
  );
}
