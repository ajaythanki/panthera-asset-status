import Box from "@mui/material/Box";
import { STATUSES } from "../constants";
import { TStatus } from "../types";

const StatusLabel = ({ status }: { status: TStatus }) => {
  const color = STATUSES.find((item) => item.status === status)?.color;

  return (
    <Box
      sx={{
        display: "inline-flex",
        alignItems: "center",
        gap: 1,
        fontWeight: 500,
        color,
        "&::before": {
          content: '""',
          width: 10,
          height: 10,
          borderRadius: "2px",
          bgcolor: color,
        },
      }}
    >
      {status}
    </Box>
  );
};

export default StatusLabel;
