import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import { ASSET_TYPES } from "../constants";
import { TAssetType } from "../types";

interface IAssetTypeFilterProps {
  selected?: TAssetType;
  onChange: (type?: TAssetType) => void;
}

const AssetTypeFilter = ({ selected, onChange }: IAssetTypeFilterProps) => {
  return (
    <TextField
      select
      size="small"
      label="Type"
      value={selected || "all"}
      onChange={(event) => {
        const { value } = event.target;
        onChange(value === "all" ? undefined : (value as TAssetType));
      }}
      sx={{ minWidth: 130, textTransform: "capitalize" }}
    >
      <MenuItem value="all">All</MenuItem>
      {ASSET_TYPES.map((type) => (
        <MenuItem key={type} value={type} sx={{ textTransform: "capitalize" }}>
          {type}
        </MenuItem>
      ))}
    </TextField>
  );
};

export default AssetTypeFilter;
