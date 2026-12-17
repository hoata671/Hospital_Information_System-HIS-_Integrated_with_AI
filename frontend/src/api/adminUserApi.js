import authApi from "./authApi";

export async function getAdminUsers(params) {
  const response = await authApi.get("/admin/users", { params });
  return response.data;
}

export async function createAdminUser(payload) {
  const response = await authApi.post("/admin/users", payload);
  return response.data;
}

export async function updateAdminUser(userId, payload) {
  const response = await authApi.put(`/admin/users/${userId}`, payload);
  return response.data;
}

export async function deleteAdminUser(userId) {
  const response = await authApi.delete(`/admin/users/${userId}`);
  return response.data;
}

export async function updateAdminUserRole(userId, role) {
  const response = await authApi.put(`/admin/users/${userId}/role`, { role });
  return response.data;
}

export async function updateAdminUserStatus(userId, status) {
  const response = await authApi.put(`/admin/users/${userId}/status`, { status });
  return response.data;
}
