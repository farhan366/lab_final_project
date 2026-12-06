import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:4000/api",
});

// Attach JWT token (Member 1) or fallback dev user ID
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  } else {
    config.headers["x-user-id"] = getDevUserId();
  }
  return config;
});

// Redirect to login if session/JWT expires (401)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem("token");
      if (window.location.pathname !== "/auth" && window.location.pathname !== "/login") {
        window.location.href = "/auth";
      }
    }
    return Promise.reject(error);
  }
);

export const getDevUserId = () => localStorage.getItem("devUserId") || "1";
export const setDevUserId = (id) => localStorage.setItem("devUserId", String(id));

export default api;
