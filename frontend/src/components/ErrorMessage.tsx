import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import { getErrorMessage } from "../helper";

interface IErrorMessageProps {
  error: unknown;
  onRetry: () => void;
}

const ErrorMessage = ({ error, onRetry }: IErrorMessageProps) => {
  return (
    <Alert
      severity="error"
      sx={{ mb: 2 }}
      action={
        <Button color="inherit" size="small" onClick={onRetry}>
          Try again
        </Button>
      }
    >
      {getErrorMessage(error)}
    </Alert>
  );
};

export default ErrorMessage;
