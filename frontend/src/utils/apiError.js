export function getApiErrorMessage(error, fallbackMessage) {
  if (error?.code === "ECONNABORTED") {
    return "Yeu cau qua han. Vui long thu lai.";
  }

  if (!error?.response) {
    return "Khong the ket noi den may chu. Vui long kiem tra mang.";
  }

  const data = error.response.data;

  if (typeof data?.error?.message === "string" && data.error.message.trim()) {
    return data.error.message;
  }

  if (typeof data?.message === "string" && data.message.trim()) {
    return data.message;
  }

  if (typeof data?.detail === "string" && data.detail.trim()) {
    return data.detail;
  }

  if (Array.isArray(data?.detail) && data.detail.length > 0) {
    return "Du lieu gui len khong hop le. Vui long kiem tra lai bieu mau.";
  }

  return fallbackMessage || "Da co loi xay ra. Vui long thu lai.";
}
