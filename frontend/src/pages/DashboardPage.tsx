import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import LinearProgress from "@mui/material/LinearProgress";
import Paper from "@mui/material/Paper";
import TableContainer from "@mui/material/TableContainer";
import TablePagination from "@mui/material/TablePagination";
import Typography from "@mui/material/Typography";
import { useState } from "react";
import { useSelector } from "react-redux";
import AssetDialog from "../components/AssetDialog";
import AssetTable from "../components/AssetTable";
import AssetTypeFilter from "../components/AssetTypeFilter";
import ErrorMessage from "../components/ErrorMessage";
import StatusFilter from "../components/StatusFilter";
import { useAssets } from "../hooks/useAsset";
import { TRootState } from "../redux/store";
import { IAsset, TAssetType, TStatus } from "../types";

const DashboardPage = () => {
  const user = useSelector((state: TRootState) => state.user.user);
  const canEdit = user?.role === "operator" || user?.role === "admin";

  const [status, setStatus] = useState<TStatus>();
  const [assetType, setAssetType] = useState<TAssetType>();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [assetToEdit, setAssetToEdit] = useState<IAsset>();

  const { data, error, isPending, refetch } = useAssets({
    status,
    type: assetType,
    page,
    limit,
  });

  const openDialog = (asset?: IAsset) => {
    setAssetToEdit(asset);
    setIsDialogOpen(true);
  };

  const handleStatusChange = (newStatus?: TStatus) => {
    setStatus(newStatus);
    setPage(1); // new list can have fewer pages
  };

  const handleAssetTypeChange = (newAssetType?: TAssetType) => {
    setAssetType(newAssetType);
    setPage(1); // new list can have fewer pages
  };

  return (
    <>
      <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 2 }}>
        <Typography variant="h1">Assets</Typography>
        <AssetTypeFilter
          selected={assetType}
          onChange={handleAssetTypeChange}
        />
        {canEdit && (
          <Button
            variant="contained"
            sx={{ ml: "auto", flexShrink: 0 }}
            onClick={() => openDialog()}
          >
            Add asset
          </Button>
        )}
      </Box>

      {error && <ErrorMessage error={error} onRetry={refetch} />}
      {isPending && <LinearProgress aria-label="Loading assets" />}

      {data && (
        <>
          <StatusFilter
            counts={data.counts}
            selected={status}
            onChange={handleStatusChange}
          />

          <Paper variant="outlined" sx={{ mt: 2 }}>
            {data.total === 0 ? (
              <Typography sx={{ p: 4, color: "text.secondary" }}>
                {status || assetType
                  ? "No assets match these filters."
                  : "No assets yet. They will be shown here after an operator adds them."}
              </Typography>
            ) : (
              <>
                <TableContainer>
                  <AssetTable
                    assets={data.assets}
                    onEdit={canEdit ? openDialog : undefined}
                  />
                </TableContainer>
                <TablePagination
                  component="div"
                  count={data.total}
                  page={page - 1} // first page is 0 in MUI
                  rowsPerPage={limit}
                  rowsPerPageOptions={[20, 50, 100]}
                  onPageChange={(_, newPage) => setPage(newPage + 1)}
                  onRowsPerPageChange={(event) => {
                    setLimit(Number(event.target.value));
                    setPage(1);
                  }}
                />
              </>
            )}
          </Paper>
        </>
      )}

      {isDialogOpen && (
        <AssetDialog
          asset={assetToEdit}
          onClose={() => setIsDialogOpen(false)}
        />
      )}
    </>
  );
};

export default DashboardPage;
