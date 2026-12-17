import React, { useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import AdminLayout from "../layouts/AdminLayout";
import DashboardTable from "../components/admin/DashboardTable";
import FilterDropdown from "../components/admin/FilterDropdown";
import Pagination from "../components/admin/Pagination";
import StatusBadge from "../components/admin/StatusBadge";
import { getAdminUsers, updateAdminUserRole, updateAdminUserStatus } from "../api/adminUserApi";
import { getRoleOptions, getUserStatusOptions } from "../api/optionsApi";
import { getApiErrorMessage } from "../utils/apiError";
import { useGlobalSearch } from "../hooks/useGlobalSearch";

export default function AdminPermissionsPage() {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState({ page: 1, page_size: 10, total: 0 });
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState("");
  const [roleOptions, setRoleOptions] = useState([]);
  const [statusOptions, setStatusOptions] = useState([]);
  const { query, setFilter, setPage, debouncedSearch } = useGlobalSearch({ search: "", role: "", status: "", page: "1" });
  const search = query.search || "";
  const role = query.role || "";
  const status = query.status || "";

  const load = async (page = Number(query.page || 1)) => {
    setLoading(true);
    try {
      const data = await getAdminUsers({
        page,
        page_size: meta.page_size,
        search: debouncedSearch || undefined,
        role: role || undefined,
        status: status || undefined,
      });
      setItems(data.items || []);
      setMeta(data.meta || meta);
    } catch (error) {
      toast.error(getApiErrorMessage(error, "Khong tai duoc du lieu phan quyen."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(Number(query.page || 1));
  }, [debouncedSearch, role, status, query.page]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let mounted = true;
    async function loadOptions() {
      try {
        const [roles, statuses] = await Promise.all([getRoleOptions(), getUserStatusOptions()]);
        if (!mounted) return;
        setRoleOptions(roles || []);
        setStatusOptions(statuses || []);
      } catch {
        if (!mounted) return;
        setRoleOptions([]);
        setStatusOptions([]);
      }
    }
    loadOptions();
    return () => {
      mounted = false;
    };
  }, []);

  const patchOptimistic = (id, patch) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const handleRoleChange = async (user, nextRole) => {
    if (!nextRole || nextRole === user.role) return;
    const prevRole = user.role;
    patchOptimistic(user.id, { role: nextRole });
    setUpdatingId(user.id);
    try {
      await updateAdminUserRole(user.id, nextRole);
      toast.success("Cap nhat vai tro thanh cong.");
    } catch (error) {
      patchOptimistic(user.id, { role: prevRole });
      toast.error(getApiErrorMessage(error, "Khong the cap nhat vai tro."));
    } finally {
      setUpdatingId("");
    }
  };

  const handleStatusChange = async (user, nextStatus) => {
    if (!nextStatus || nextStatus === user.status) return;
    const prevStatus = user.status;
    patchOptimistic(user.id, { status: nextStatus });
    setUpdatingId(user.id);
    try {
      await updateAdminUserStatus(user.id, nextStatus);
      toast.success("Cap nhat trang thai thanh cong.");
    } catch (error) {
      patchOptimistic(user.id, { status: prevStatus });
      toast.error(getApiErrorMessage(error, "Khong the cap nhat trang thai."));
    } finally {
      setUpdatingId("");
    }
  };

  const columns = useMemo(
    () => [
      { key: "username", title: "Username", render: (row) => <p className="truncate font-semibold">{row.username}</p> },
      { key: "email", title: "Email", render: (row) => <p className="truncate text-slate-600">{row.email}</p> },
      { key: "role", title: "Role", render: (row) => <StatusBadge status={row.role} /> },
      { key: "status", title: "Status", render: (row) => <StatusBadge status={row.status} /> },
      {
        key: "actions",
        title: "Quick Actions",
        render: (row) => (
          <div className="flex flex-wrap gap-2">
            <select className="rounded-lg border px-2 py-1 text-xs" disabled={updatingId === row.id} onChange={(e) => handleRoleChange(row, e.target.value)} value={row.role}>
              {roleOptions.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
            <select className="rounded-lg border px-2 py-1 text-xs" disabled={updatingId === row.id} onChange={(e) => handleStatusChange(row, e.target.value)} value={row.status}>
              {statusOptions.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>
        ),
      },
    ],
    [roleOptions, statusOptions, updatingId],
  );

  return (
    <AdminLayout activeMenu="permissions" userName="Admin Root" searchValue={search} onSearchChange={(value) => setFilter("search", value)}>
      <section className="flex min-h-0 flex-1 flex-col gap-4">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Quick Access Permission Management</h1>
        </div>
        <div className="flex gap-2">
          <FilterDropdown label="Loc vai tro" value={role} onChange={(value) => setFilter("role", value)} options={roleOptions} />
          <FilterDropdown label="Loc trang thai" value={status} onChange={(value) => setFilter("status", value)} options={statusOptions} />
        </div>
        <DashboardTable columns={columns} rows={items} loading={loading} emptyText="Khong co du lieu phan quyen." />
        <div className="mt-auto flex justify-end pt-1">
          <Pagination page={meta.page} totalPages={Math.ceil((meta.total || 0) / (meta.page_size || 10)) || 1} onPageChange={setPage} disabled={loading} />
        </div>
      </section>
    </AdminLayout>
  );
}
