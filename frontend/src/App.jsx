import React, { Suspense, lazy, useEffect } from "react";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import DashboardPage from "./pages/DashboardPage";
import AppointmentPage from "./pages/AppointmentPage";
import ProfilePage from "./pages/ProfilePage";
import DoctorDashboardPage from "./pages/DoctorDashboardPage";
import DoctorSchedulePage from "./pages/DoctorSchedulePage";
import PatientDetailPage from "./pages/PatientDetailPage";
import MedicalRecordPage from "./pages/MedicalRecordPage";
import DoctorProfilePage from "./pages/DoctorProfilePage";
import AdminErrorBoundary from "./components/admin/AdminErrorBoundary";
const AdminDashboardPage = lazy(() => import("./pages/AdminDashboardPage"));
const AdminUsersPage = lazy(() => import("./pages/AdminUsersPage"));
const AdminPatientsPage = lazy(() => import("./pages/AdminPatientsPage"));
const AdminDepartmentsPage = lazy(() => import("./pages/AdminDepartmentsPage"));
const AdminAppointmentsPage = lazy(() => import("./pages/AdminAppointmentsPage"));
const AdminKnowledgePage = lazy(() => import("./pages/AdminKnowledgePage"));
const AdminPermissionsPage = lazy(() => import("./pages/AdminPermissionsPage"));
import { useAuth } from "./context/AuthContext";

function RedirectTo({ path }) {
  useEffect(() => {
    if (window.location.pathname !== path) {
      window.location.pathname = path;
    }
  }, [path]);
  return null;
}

export default function App() {
  const { isAuthenticated, user } = useAuth();
  const pathname = window.location.pathname;

  if (pathname === "/login") {
    if (!isAuthenticated) return <LoginPage />;
    if (user?.role === "admin") return <RedirectTo path="/admin/dashboard" />;
    if (user?.role === "doctor") return <DoctorDashboardPage />;
    return <DashboardPage />;
  }

  if (pathname.startsWith("/doctor")) {
    if (!isAuthenticated) return <LoginPage />;
    if (user?.role !== "doctor") return <DashboardPage />;
    if (pathname === "/doctor/dashboard") return <DoctorDashboardPage />;
    if (pathname === "/doctor/schedule") return <DoctorSchedulePage />;
    if (pathname === "/doctor/patients" || pathname.startsWith("/doctor/patient/")) return <PatientDetailPage />;
    if (pathname === "/doctor/medical-records") return <MedicalRecordPage />;
    if (pathname === "/doctor/profile") return <DoctorProfilePage />;
    return <DoctorDashboardPage />;
  }

  if (pathname.startsWith("/admin")) {
    if (!isAuthenticated) return <LoginPage />;
    if (user?.role !== "admin") {
      return user?.role === "doctor" ? <DoctorDashboardPage /> : <DashboardPage />;
    }
    return (
      <AdminErrorBoundary>
        <Suspense fallback={<div className="p-6 text-sm text-slate-500">Dang tai module Admin...</div>}>
          {pathname === "/admin/dashboard" && <AdminDashboardPage />}
          {pathname === "/admin/users" && <AdminUsersPage />}
          {pathname === "/admin/patients" && <AdminPatientsPage />}
          {pathname === "/admin/departments" && <AdminDepartmentsPage />}
          {pathname === "/admin/appointments" && <AdminAppointmentsPage />}
          {pathname === "/admin/knowledge" && <AdminKnowledgePage />}
          {pathname === "/admin/permissions" && <AdminPermissionsPage />}
          {!["/admin/dashboard", "/admin/users", "/admin/patients", "/admin/departments", "/admin/appointments", "/admin/knowledge", "/admin/permissions"].includes(pathname) && <AdminDashboardPage />}
        </Suspense>
      </AdminErrorBoundary>
    );
  }

  if (pathname === "/register") {
    if (isAuthenticated) {
      if (user?.role === "admin") return <RedirectTo path="/admin/dashboard" />;
      if (user?.role === "doctor") return <DoctorDashboardPage />;
      return <DashboardPage />;
    }
    return <RegisterPage />;
  }

  if (pathname === "/appointments") {
    return isAuthenticated ? <AppointmentPage /> : <LoginPage />;
  }

  if (pathname === "/profile") {
    return isAuthenticated ? <ProfilePage /> : <LoginPage />;
  }

  if (pathname === "/dashboard" || isAuthenticated) {
    if (!isAuthenticated) return <LoginPage />;
    return user?.role === "doctor" ? <DoctorDashboardPage /> : <DashboardPage />;
  }

  return <LoginPage />;
}
