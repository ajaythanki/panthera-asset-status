import { useEffect } from "react";
import { useDispatch } from "react-redux";
import { Navigate, Route, Routes } from "react-router-dom";
import { getMe } from "./api/authApi";
import ProtectedRoute from "./components/ProtectedRoute";
import AuditLogPage from "./pages/AuditLogPage";
import DashboardPage from "./pages/DashboardPage";
import LoginPage from "./pages/LoginPage";
import { clearUser, setUser } from "./redux/features/auth/userSlice";

const App = () => {
  const dispatch = useDispatch();

  // Token can not be read from the cookie, so ask the server who is logged in
  useEffect(() => {
    getMe()
      .then((data) => dispatch(setUser(data.user)))
      .catch(() => dispatch(clearUser()));
  }, [dispatch]);

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/audit-log" element={<AuditLogPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default App;
