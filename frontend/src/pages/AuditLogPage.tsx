import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import LinearProgress from "@mui/material/LinearProgress";
import Paper from "@mui/material/Paper";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TablePagination from "@mui/material/TablePagination";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import ErrorMessage from "../components/ErrorMessage";
import { formatDate, formatLocation } from "../helper";
import { useAuditLogs } from "../hooks/useAsset";
import { IAuditLog, IReading } from "../types";

const labels: Record<string, string> = {
  type: "Type",
  location: "Location",
  fuelPercent: "Fuel",
  lastServiceDate: "Last service",
  faultCodes: "Fault codes",
  status: "Status",
  // fields of a rule
  field: "Checks",
  operator: "Condition",
  value: "Limit",
  message: "Message",
};

const formatValue = (field: string, value: unknown) => {
  if (field === "location") {
    return formatLocation(value as IReading["location"]);
  }
  if (field === "faultCodes") {
    return (value as string[]).join(", ") || "none";
  }
  if (field === "lastServiceDate") {
    return formatDate(String(value));
  }
  return field === "fuelPercent" ? `${value}%` : String(value);
};

const getChangeText = ({ field, oldValue, newValue }: IAuditLog["changes"][0]) => {
  const newText = formatValue(field, newValue);

  // new asset does not have old values
  if (oldValue === undefined) {
    return `${labels[field]}: ${newText}`;
  }
  return `${labels[field]}: ${formatValue(field, oldValue)} → ${newText}`;
};

const limit = 20;

const AuditLogPage = () => {
  const [searchParams] = useSearchParams();
  const assetId = searchParams.get("assetId") || undefined;
  const [page, setPage] = useState(1);

  const { data, error, isPending, refetch } = useAuditLogs({
    assetId,
    page,
    limit,
  });

  return (
    <>
      <Box sx={{ display: "flex", alignItems: "center", mb: 2, minHeight: 40 }}>
        <Typography variant="h1">
          {assetId ? `Audit log of ${assetId}` : "Audit log"}
        </Typography>
        {assetId && (
          <Button
            component={Link}
            to="/audit-log"
            sx={{ ml: "auto" }}
            onClick={() => setPage(1)}
          >
            Show all assets
          </Button>
        )}
      </Box>

      {error && <ErrorMessage error={error} onRetry={refetch} />}
      {isPending && <LinearProgress aria-label="Loading audit log" />}

      {data && (
        <Paper variant="outlined">
          {data.total === 0 ? (
            <Typography sx={{ p: 4, color: "text.secondary" }}>
              No changes yet. Every added or updated asset and rule will be
              shown here.
            </Typography>
          ) : (
            <>
              <TableContainer>
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableCell>When</TableCell>
                      <TableCell>Who</TableCell>
                      <TableCell>What changed</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {data.auditLogs.map((auditLog) => (
                      <TableRow key={auditLog.id} sx={{ verticalAlign: "top" }}>
                        <TableCell sx={{ whiteSpace: "nowrap" }}>
                          {new Date(auditLog.createdAt).toLocaleString("en-GB", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}
                        </TableCell>
                        <TableCell>{auditLog.changedBy}</TableCell>
                        <TableCell>
                          <Box sx={{ fontWeight: 500 }}>
                            {auditLog.action === "create" ? "Added" : "Updated"}{" "}
                            {auditLog.ruleId
                              ? `rule ${auditLog.ruleId}`
                              : auditLog.assetId}
                          </Box>
                          {auditLog.changes.map((change) => (
                            <Box
                              key={change.field}
                              sx={{ color: "text.secondary" }}
                            >
                              {getChangeText(change)}
                            </Box>
                          ))}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
              <TablePagination
                component="div"
                count={data.total}
                page={page - 1} // first page is 0 in MUI
                rowsPerPage={limit}
                rowsPerPageOptions={[limit]}
                onPageChange={(_, newPage) => setPage(newPage + 1)}
              />
            </>
          )}
        </Paper>
      )}
    </>
  );
};

export default AuditLogPage;
