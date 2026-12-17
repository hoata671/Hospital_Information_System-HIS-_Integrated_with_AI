import authApi from "./authApi";
import { getDepartmentOptions, getDoctorOptions, normalizeOptionRows } from "./optionsApi";

export async function getAdminAppointments(params) {
  const response = await authApi.get("/admin/appointments", { params });
  return response.data;
}

export async function createAdminAppointment(payload) {
  const response = await authApi.post("/admin/appointments", payload);
  return response.data;
}

export async function updateAdminAppointment(id, payload) {
  const response = await authApi.put(`/admin/appointments/${id}`, payload);
  return response.data;
}

export async function deleteAdminAppointment(id) {
  const response = await authApi.delete(`/admin/appointments/${id}`);
  return response.data;
}

export async function getAppointmentDepartmentOptions() {
  const options = await getDepartmentOptions({ useFallback: false });
  return options.map((item) => ({
    ...item,
    id: item.value,
    name: item.label,
  }));
}

export async function getAppointmentDoctorOptions(departmentId) {
  const options = await getDoctorOptions({ departmentId, useFallback: false });
  return options.map((item) => ({
    ...item,
    id: item.value,
    name: item.label,
  }));
}

export async function lookupAppointmentPatientByPhone(phoneNumber) {
  const response = await authApi.get("/admin/appointments/patients/lookup", {
    params: { phone_number: phoneNumber },
  });
  return response.data;
}

export async function normalizeLegacyRows(rows) {
  return normalizeOptionRows(rows, "id", "name");
}
