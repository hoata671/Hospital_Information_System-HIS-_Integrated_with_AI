import authApi from "./authApi";

export async function sendChatbotQuery(query) {
  const response = await authApi.post("/chatbot/query", { query });
  return response.data;
}
