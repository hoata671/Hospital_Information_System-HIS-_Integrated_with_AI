import authApi from "./authApi";

export async function getPatientProfile() {
  const response = await authApi.get("/patient/profile");
  return response.data;
}

export async function updatePatientProfile(payload) {
  const response = await authApi.put("/patient/profile", payload);
  return response.data;
}
