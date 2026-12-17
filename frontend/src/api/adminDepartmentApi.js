import authApi from "./authApi";

export async function getAdminDepartments(params) {
  const response = await authApi.get("/admin/departments", { params });
  return response.data;
}

export async function createAdminDepartment(payload) {
  const response = await authApi.post("/admin/departments", payload);
  return response.data;
}

export async function updateAdminDepartment(id, payload) {
  const response = await authApi.put(`/admin/departments/${id}`, payload);
  return response.data;
}

export async function deleteAdminDepartment(id) {
  const response = await authApi.delete(`/admin/departments/${id}`);
  return response.data;
}
