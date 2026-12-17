import authApi from "./authApi";

export async function createAppointment(payload) {
  const response = await authApi.post("/appointments", payload);
  return response.data;
}

export async function getAppointments() {
  const response = await authApi.get("/appointments");
  return response.data;
}

export async function updateAppointment(id, payload) {
  const response = await authApi.put(`/appointments/${id}`, payload);
  return response.data;
}

export async function cancelAppointment(id) {
  const response = await authApi.put(`/appointments/${id}/cancel`);
  return response.data;
}

export async function rescheduleAppointment(id, payload) {
  const response = await authApi.put(`/appointments/${id}/reschedule`, payload);
  return response.data;
}
