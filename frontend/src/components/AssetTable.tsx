import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import { Link } from "react-router-dom";
import { formatDate, formatLocation } from "../helper";
import { IAsset } from "../types";
import StatusLabel from "./StatusLabel";

interface IAssetTableProps {
  assets: IAsset[];
  onEdit?: (asset: IAsset) => void; // only for the operator
}

const AssetTable = ({ assets, onEdit }: IAssetTableProps) => {
  return (
    <Table>
      <TableHead>
        <TableRow>
          <TableCell>Asset</TableCell>
          <TableCell>Status</TableCell>
          <TableCell align="right">Fuel</TableCell>
          <TableCell>Last service</TableCell>
          <TableCell>Fault codes</TableCell>
          <TableCell>Location</TableCell>
          <TableCell />
        </TableRow>
      </TableHead>
      <TableBody>
        {assets.map((asset) => (
          <TableRow key={asset.assetId} sx={{ verticalAlign: "top" }}>
            <TableCell>
              <Box sx={{ fontWeight: 500, whiteSpace: "nowrap" }}>
                {asset.assetId}
              </Box>
              <Box sx={{ color: "text.secondary" }}>{asset.type}</Box>
            </TableCell>
            <TableCell sx={{ minWidth: 220 }}>
              <StatusLabel status={asset.status} />
              {asset.reasons.map((reason) => (
                <Box key={reason.ruleId} sx={{ color: "text.secondary" }}>
                  {reason.message}
                </Box>
              ))}
            </TableCell>
            <TableCell align="right">{asset.fuelPercent}%</TableCell>
            <TableCell sx={{ whiteSpace: "nowrap" }}>
              {formatDate(asset.lastServiceDate)}
            </TableCell>
            <TableCell>{asset.faultCodes.join(", ") || "None"}</TableCell>
            <TableCell sx={{ whiteSpace: "nowrap" }}>
              {formatLocation(asset.location)}
            </TableCell>
            <TableCell align="right" sx={{ whiteSpace: "nowrap", py: 1.25 }}>
              {onEdit && (
                <Button
                  size="small"
                  aria-label={`Edit ${asset.assetId}`}
                  onClick={() => onEdit(asset)}
                >
                  Edit
                </Button>
              )}
              <Button
                size="small"
                component={Link}
                to={`/audit-log?assetId=${encodeURIComponent(asset.assetId)}`}
                aria-label={`History of ${asset.assetId}`}
              >
                History
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};

export default AssetTable;
