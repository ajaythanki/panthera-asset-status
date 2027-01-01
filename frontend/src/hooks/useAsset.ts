import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  createAsset,
  getAllAssets,
  getAuditLogs,
  updateAsset,
} from "../api/assetApi";
import { REFRESH_TIME } from "../constants";
import { IPage, TAssetType, TStatus } from "../types";

const useAssets = (params: IPage & { status?: TStatus; type?: TAssetType }) => {
  return useQuery({
    queryKey: ["assets", params],
    queryFn: () => getAllAssets(params),
    refetchInterval: REFRESH_TIME, // other users can also change the assets
    placeholderData: keepPreviousData, // old list stays until new one is loaded
  });
};

const useSaveAssetMutation = (isNew: boolean) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: isNew ? createAsset : updateAsset,
    onSuccess: () => {
      toast.success("Asset saved");
      queryClient.invalidateQueries({ queryKey: ["assets"] });
    },
  });
};

const useAuditLogs = (params: IPage & { assetId?: string }) => {
  return useQuery({
    queryKey: ["auditLogs", params],
    queryFn: () => getAuditLogs(params),
    placeholderData: keepPreviousData,
  });
};

export { useAssets, useAuditLogs, useSaveAssetMutation };
