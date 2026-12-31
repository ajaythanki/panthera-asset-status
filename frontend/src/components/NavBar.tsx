import AppBar from "@mui/material/AppBar";
import Button from "@mui/material/Button";
import Toolbar from "@mui/material/Toolbar";
import Typography from "@mui/material/Typography";
import { NavLink } from "react-router-dom";
import { useLogoutMutation } from "../redux/features/auth/hooks/useAuth";
import { IUser } from "../types";

const links = [
  { to: "/", label: "Assets" },
  { to: "/audit-log", label: "Audit log" },
];

const NavBar = ({ user }: { user: IUser }) => {
  const { mutate: logout, isPending } = useLogoutMutation();

  return (
    <AppBar position="static" elevation={0}>
      <Toolbar sx={{ gap: 1, flexWrap: "wrap", px: { xs: 2, md: 4 }, py: 1 }}>
        <Typography sx={{ fontWeight: 600, fontSize: "1.125rem", mr: 2 }}>
          Asset status
        </Typography>

        {links.map((link) => (
          <Button
            key={link.to}
            component={NavLink}
            to={link.to}
            color="inherit"
            sx={{ "&.active": { bgcolor: "rgba(255, 255, 255, 0.16)" } }}
          >
            {link.label}
          </Button>
        ))}

        <Typography variant="body2" sx={{ ml: "auto", mr: 1 }}>
          Logged in as {user.username}
        </Typography>
        <Button
          color="inherit"
          variant="outlined"
          size="small"
          disabled={isPending}
          onClick={() => logout()}
        >
          Log out
        </Button>
      </Toolbar>
    </AppBar>
  );
};

export default NavBar;
