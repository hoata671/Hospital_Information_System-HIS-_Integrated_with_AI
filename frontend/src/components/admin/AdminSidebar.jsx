import React from "react";
import {
  ShieldCheck,
  Users,
  UserRound,
  Building2,
  CalendarCheck2,
  KeyRound,
  BrainCircuit,
  LogOut,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";

const MENU_ITEMS = [
  { key: "users", label: "Quản lý Người dùng", icon: Users, path: "/admin/users" },
  { key: "patients", label: "Quản lý thông tin bệnh nhân", icon: UserRound, path: "/admin/patients" },
  { key: "departments", label: "Quản lý Khoa phòng", icon: Building2, path: "/admin/departments" },
  { key: "appointments", label: "Quản lý Lịch khám", icon: CalendarCheck2, path: "/admin/appointments" },
  { key: "permissions", label: "Phân quyền truy cập", icon: KeyRound, path: "/admin/permissions" },
  { key: "knowledge", label: "Quản lý Tri thức AI", icon: BrainCircuit, path: "/admin/knowledge" },
];

export default function AdminSidebar({ activeKey = "users", userName = "Admin Root" }) {
  const { logout, loading } = useAuth();

  return (
    <aside className="sticky top-0 flex h-screen w-64 flex-shrink-0 flex-col overflow-y-auto bg-admin-dark px-3 py-6 text-slate-200 md:w-72 md:px-4">
      <div className="flex items-center gap-3 px-2">
        <div className="grid h-10 w-10 place-content-center rounded-xl bg-cyan-500/20 text-cyan-300">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <p className="text-xl font-bold text-white">HIS ADMIN</p>
      </div>

      <div className="mt-8 space-y-2">
        {MENU_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeKey === item.key;
          return (
            <button
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium transition ${
                isActive ? "bg-cyan-500/20 text-cyan-300" : "text-slate-300 hover:bg-admin-darkSoft"
              }`}
              key={item.key}
              onClick={() => {
                if (window.location.pathname !== item.path) window.location.pathname = item.path;
              }}
              type="button"
            >
              <Icon className="h-4 w-4" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-auto rounded-2xl border border-slate-700 bg-white/5 p-4">
        <p className="font-semibold text-white">{userName}</p>
        <p className="text-sm text-slate-400">Quản trị tối cao</p>
        <button
          aria-label="Đăng xuất"
          className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-600 px-3 py-2 text-sm font-medium text-slate-200 hover:bg-white/10 disabled:opacity-60"
          disabled={loading}
          onClick={async () => {
            await logout();
            window.location.pathname = "/login";
          }}
          type="button"
        >
          <LogOut className="h-4 w-4" />
          {loading ? "Đang đăng xuất..." : "Đăng xuất"}
        </button>
      </div>
    </aside>
  );
}
