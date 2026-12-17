import authApi from "./authApi";

export async function getAdminPatients(params) {
  const response = await authApi.get("/admin/patients", { params });
  return response.data;
}

export async function createAdminPatient(payload) {
  const response = await authApi.post("/admin/patients", payload);
  return response.data;
}

export async function updateAdminPatient(patientId, payload) {
  const response = await authApi.put(`/admin/patients/${patientId}`, payload);
  return response.data;
}

export async function deleteAdminPatient(patientId) {
  const response = await authApi.delete(`/admin/patients/${patientId}`);
  return response.data;
}
