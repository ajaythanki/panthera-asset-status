import Box from "@mui/material/Box";
import CircularProgress from "@mui/material/CircularProgress";
import { useSelector } from "react-redux";
import { Navigate, Outlet } from "react-router-dom";
import { TRootState } from "../redux/store";
import NavBar from "./NavBar";

const ProtectedRoute = () => {
  const { user, isLoading } = useSelector((state: TRootState) => state.user);

  if (isLoading) {
    return (
      <Box sx={{ display: "flex", justifyContent: "center", mt: 12 }}>
        <CircularProgress aria-label="Loading" />
      </Box>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Outlet is the page of the current route
  return (
    <>
      <NavBar user={user} />
      <Box
        component="main"
        sx={{ maxWidth: 1200, mx: "auto", px: { xs: 2, md: 4 }, py: 4 }}
      >
        <Outlet />
      </Box>
    </>
  );
};

export default ProtectedRoute;
