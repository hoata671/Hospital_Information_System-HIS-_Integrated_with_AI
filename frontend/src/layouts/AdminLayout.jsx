import React from "react";
import AdminSidebar from "../components/admin/AdminSidebar";
import AdminTopNavbar from "../components/admin/AdminTopNavbar";

export default function AdminLayout({ children, activeMenu = "users", userName, searchValue = "", onSearchChange }) {
  return (
    <div className="flex h-screen overflow-hidden bg-admin-light">
      <AdminSidebar activeKey={activeMenu} userName={userName} />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <AdminTopNavbar onSearchChange={onSearchChange} searchValue={searchValue} />
        <main className="flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6">
          <div className="mx-auto flex min-h-full w-full max-w-none min-w-0 flex-col [&>*]:flex [&>*]:h-full [&>*]:min-h-full [&>*]:w-full [&>*]:min-w-0 [&>*]:flex-col">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
