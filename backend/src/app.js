import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:4000/api",
});

export const getToken = () => localStorage.getItem("token");

export const setToken = (token) => {
  if (token) {
    localStorage.setItem("token", token);
  } else {
    localStorage.removeItem("token");
  }
};

export const clearToken = () => localStorage.removeItem("token");

export const getDevUserId = () => localStorage.getItem("devUserId") || "1";

export const setDevUserId = (id) => {
  localStorage.setItem("devUserId", String(id));
};

// Attach JWT token (Member 1) or fallback dev user ID
api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  } else {
    config.headers["x-user-id"] = getDevUserId();
  }
  return config;
});

// Redirect to /login if session/JWT expires (401)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      clearToken();
      if (window.location.pathname !== "/login") {
        window.location.href = "/login";
      }
    }
    return Promise.reject(error);
  }
);

export default api;
