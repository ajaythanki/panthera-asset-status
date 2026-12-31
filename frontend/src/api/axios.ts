import axios from "axios";
import { clearUser } from "../redux/features/auth/userSlice";
import store from "../redux/store";

// Login cookie is sent by the browser on its own, so no token is needed here
const api = axios.create({ baseURL: "/api" });

api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Login is expired, so ProtectedRoute will show the login page
    if (error.response?.status === 401) {
      store.dispatch(clearUser());
    }
    return Promise.reject(error);
  }
);

export default api;
