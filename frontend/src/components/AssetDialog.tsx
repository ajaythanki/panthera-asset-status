import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import MenuItem from "@mui/material/MenuItem";
import TextField from "@mui/material/TextField";
import { isAxiosError } from "axios";
import { getIn, useFormik } from "formik";
import * as yup from "yup";
import { getErrorMessage } from "../helper";
import { useSaveAssetMutation } from "../hooks/useAsset";
import { IAsset, TAssetType } from "../types";

interface IAssetDialogProps {
  asset?: IAsset; // empty for a new asset
  onClose: () => void;
}

const getNumberRule = (min: number, max: number, message: string) => {
  return yup
    .number()
    .typeError(message)
    .required(message)
    .min(min, message)
    .max(max, message);
};

// Server also checks all of these, this is only to show the errors early
const validationSchema = yup.object({
  assetId: yup.string().trim().required("Asset ID is required"),
  location: yup.object({
    latitude: getNumberRule(-90, 90, "Latitude must be between -90 and 90"),
    longitude: getNumberRule(-180, 180, "Longitude must be between -180 and 180"),
  }),
  fuelPercent: getNumberRule(0, 100, "Fuel must be between 0 and 100"),
  lastServiceDate: yup.string().required("Last service date is required"),
});

const AssetDialog = ({ asset, onClose }: IAssetDialogProps) => {
  const { mutate: saveAsset, isPending, error } = useSaveAssetMutation(!asset);

  const formik = useFormik({
    initialValues: {
      assetId: asset?.assetId ?? "",
      type: asset?.type ?? ("vehicle" as TAssetType),
      location: {
        latitude: asset?.location.latitude ?? "",
        longitude: asset?.location.longitude ?? "",
      },
      fuelPercent: asset?.fuelPercent ?? "",
      lastServiceDate: asset?.lastServiceDate ?? "",
      faultCodes: asset?.faultCodes.join(", ") ?? "",
    },
    validationSchema,
    onSubmit: (values) => {
      const reading = {
        ...values,
        assetId: values.assetId.trim(),
        location: {
          latitude: Number(values.location.latitude),
          longitude: Number(values.location.longitude),
        },
        fuelPercent: Number(values.fuelPercent),
        // "E12, P0420" to ["E12", "P0420"]
        faultCodes: values.faultCodes
          .split(",")
          .map((code) => code.trim())
          .filter((code) => code !== ""),
      };

      saveAsset(reading, {
        onSuccess: onClose,
        onError: (saveError) => {
          // Show errors of the server under the inputs
          const errors = isAxiosError(saveError)
            ? saveError.response?.data?.errors
            : undefined;
          Object.entries(errors ?? {}).forEach(([field, message]) => {
            formik.setFieldError(field, String(message));
          });
        },
      });
    },
  });

  // Same props are needed for every input
  const getInputProps = (name: string, label: string) => {
    const errorMessage = getIn(formik.touched, name) && getIn(formik.errors, name);

    return {
      id: name,
      name,
      label,
      fullWidth: true,
      value: getIn(formik.values, name),
      onChange: formik.handleChange,
      error: Boolean(errorMessage),
      helperText: errorMessage,
    };
  };

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{asset ? `Edit ${asset.assetId}` : "Add asset"}</DialogTitle>
      <form onSubmit={formik.handleSubmit} noValidate>
        <DialogContent
          sx={{ pt: 1, display: "grid", gap: 2.5, overflow: "visible" }}
        >
          {error && <Alert severity="error">{getErrorMessage(error)}</Alert>}

          <TextField
            {...getInputProps("assetId", "Asset ID")}
            placeholder="VEH-001"
            disabled={Boolean(asset)}
          />
          <TextField {...getInputProps("type", "Type")} select>
            <MenuItem value="vehicle">Vehicle</MenuItem>
            <MenuItem value="generator">Generator</MenuItem>
            <MenuItem value="radio">Radio</MenuItem>
          </TextField>
          <Box sx={{ display: "flex", gap: 2 }}>
            <TextField
              {...getInputProps("location.latitude", "Latitude")}
              type="number"
            />
            <TextField
              {...getInputProps("location.longitude", "Longitude")}
              type="number"
            />
          </Box>
          <Box sx={{ display: "flex", gap: 2 }}>
            <TextField
              {...getInputProps("fuelPercent", "Fuel %")}
              type="number"
            />
            <TextField
              {...getInputProps("lastServiceDate", "Last service")}
              type="date"
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </Box>
          <TextField
            {...getInputProps("faultCodes", "Fault codes")}
            helperText={
              formik.errors.faultCodes ||
              "Separate with a comma, or leave empty if there are none"
            }
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={isPending}>
            Save asset
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default AssetDialog;
