import Box from "@mui/material/Box";
import ButtonBase from "@mui/material/ButtonBase";
import { STATUSES } from "../constants";
import { TStatus } from "../types";

interface IStatusFilterProps {
  counts: Record<TStatus, number>;
  selected?: TStatus;
  onChange: (status?: TStatus) => void;
}

// Width of every part shows how many assets have that status
const StatusFilter = ({ counts, selected, onChange }: IStatusFilterProps) => {
  return (
    <Box
      role="group"
      aria-label="Filter by status"
      sx={{ display: "flex", gap: "3px", borderRadius: 1, overflow: "hidden" }}
    >
      {STATUSES.map(({ status, color }) => {
        const isSelected = selected === status;

        return (
          <ButtonBase
            key={status}
            aria-label={`${counts[status]} ${status}`}
            aria-pressed={isSelected}
            // click on the selected status removes the filter
            onClick={() => onChange(isSelected ? undefined : status)}
            sx={{
              flex: `${counts[status]} 1 0`,
              minWidth: 96,
              flexDirection: "column",
              alignItems: "flex-start",
              p: 2,
              fontFamily: "inherit",
              color: "common.white",
              bgcolor: color,
              filter: selected && !isSelected ? "grayscale(0.85)" : "none",
              transition: "flex-grow 0.3s, filter 0.2s",
              "@media (prefers-reduced-motion: reduce)": { transition: "none" },
              "&:focus-visible": {
                outline: "3px solid #FFFFFF",
                outlineOffset: "-6px",
              },
            }}
          >
            <Box sx={{ fontSize: "2rem", fontWeight: 600, lineHeight: 1.1 }}>
              {counts[status]}
            </Box>
            <Box sx={{ fontWeight: 500 }}>{status}</Box>
          </ButtonBase>
        );
      })}
    </Box>
  );
};

export default StatusFilter;
