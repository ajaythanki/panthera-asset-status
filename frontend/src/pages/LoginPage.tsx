import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import Paper from "@mui/material/Paper";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useFormik } from "formik";
import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";
import * as yup from "yup";
import { getErrorMessage } from "../helper";
import { useLoginMutation } from "../redux/features/auth/hooks/useAuth";
import { TRootState } from "../redux/store";

const validationSchema = yup.object({
  username: yup.string().trim().required("Username is required"),
  password: yup.string().required("Password is required"),
});

const LoginPage = () => {
  const user = useSelector((state: TRootState) => state.user.user);
  const { mutate: login, isPending, error } = useLoginMutation();

  const formik = useFormik({
    initialValues: { username: "", password: "" },
    validationSchema,
    onSubmit: (values) => login(values),
  });

  if (user) {
    return <Navigate to="/" replace />;
  }

  return (
    <Container component="main" maxWidth="xs" sx={{ pt: { xs: 6, md: 14 } }}>
      <Paper variant="outlined" sx={{ p: 4 }}>
        <Typography variant="h1">Asset status</Typography>
        <Typography sx={{ color: "text.secondary", mt: 0.5, mb: 2 }}>
          Log in to see which vehicles, generators and radios need attention.
        </Typography>

        {error && <Alert severity="error">{getErrorMessage(error)}</Alert>}

        <form onSubmit={formik.handleSubmit} noValidate>
          <TextField
            margin="normal"
            fullWidth
            autoFocus
            id="username"
            name="username"
            label="Username"
            autoComplete="username"
            value={formik.values.username}
            onChange={formik.handleChange}
            error={formik.touched.username && Boolean(formik.errors.username)}
            helperText={formik.touched.username && formik.errors.username}
          />
          <TextField
            margin="normal"
            fullWidth
            id="password"
            name="password"
            label="Password"
            type="password"
            autoComplete="current-password"
            value={formik.values.password}
            onChange={formik.handleChange}
            error={formik.touched.password && Boolean(formik.errors.password)}
            helperText={formik.touched.password && formik.errors.password}
          />
          <Button
            type="submit"
            fullWidth
            size="large"
            variant="contained"
            disabled={isPending}
            sx={{ mt: 2 }}
          >
            Log in
          </Button>
        </form>
      </Paper>
    </Container>
  );
};

export default LoginPage;
