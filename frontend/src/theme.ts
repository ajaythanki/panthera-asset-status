import { createTheme } from "@mui/material/styles";

const theme = createTheme({
  palette: {
    primary: { main: "#0F4C5C" },
    success: { main: "#2E7D5B" }, // OK
    warning: { main: "#9A5B00", contrastText: "#FFFFFF" }, // Warning
    error: { main: "#B3261E" }, // Critical
    background: { default: "#F1F4F5", paper: "#FFFFFF" },
    text: { primary: "#1B2A33", secondary: "#53636D" },
  },
  shape: { borderRadius: 6 },
  typography: {
    fontFamily: "Barlow, Arial, sans-serif",
    h1: { fontSize: "1.75rem", fontWeight: 600 },
    h2: { fontSize: "1.25rem", fontWeight: 600 },
    button: { textTransform: "none", fontWeight: 500 },
  },
});

export default theme;
