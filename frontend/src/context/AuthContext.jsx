import React from "react";
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";

import {
  loginPatient,
  logoutPatient,
  registerPatient,
  TOKEN_STORAGE_KEY,
} from "../api/authApi";
import { getApiErrorMessage } from "../utils/apiError";

const USER_STORAGE_KEY = "his_patient_user";

const AuthContext = createContext(null);

function readStoredUser() {
  const storedUser = sessionStorage.getItem(USER_STORAGE_KEY);

  if (!storedUser) {
    return null;
  }

  try {
    return JSON.parse(storedUser);
  } catch {
    sessionStorage.removeItem(USER_STORAGE_KEY);
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() =>
    sessionStorage.getItem(TOKEN_STORAGE_KEY),
  );
  const [user, setUser] = useState(readStoredUser);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const persistAuth = useCallback((authData) => {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, authData.access_token);
    sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(authData.user));
    setToken(authData.access_token);
    setUser(authData.user);
  }, []);

  const login = useCallback(
    async ({ usernameOrEmail, password }) => {
      setLoading(true);
      setError("");

      try {
        const authData = await loginPatient({
          username_or_email: usernameOrEmail,
          password,
        });
        persistAuth(authData);
        return authData;
      } catch (err) {
        const message = getApiErrorMessage(
          err,
          "Không thể đăng nhập. Vui lòng thử lại.",
        );
        setError(message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [persistAuth],
  );

  const register = useCallback(
    async ({ username, email, password, description }) => {
      setLoading(true);
      setError("");

      try {
        const authData = await registerPatient({
          username,
          email,
          password,
          description,
        });
        persistAuth(authData);
        return authData;
      } catch (err) {
        const message = getApiErrorMessage(
          err,
          "Không thể đăng ký. Vui lòng thử lại.",
        );
        setError(message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [persistAuth],
  );

  const logout = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      await logoutPatient();
    } finally {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
      sessionStorage.removeItem(USER_STORAGE_KEY);
      setToken(null);
      setUser(null);
      setLoading(false);
    }
  }, []);

  const value = useMemo(
    () => ({
      token,
      user,
      loading,
      error,
      isAuthenticated: Boolean(token && user),
      login,
      logout,
      register,
      clearError: () => setError(""),
    }),
    [error, loading, login, logout, register, token, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider.");
  }

  return context;
}
