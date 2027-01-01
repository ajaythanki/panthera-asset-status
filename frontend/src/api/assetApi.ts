import {
  IAssetList,
  IAuditLogList,
  IPage,
  IReading,
  TAssetType,
  TStatus,
} from "../types";
import api from "./axios";

const getAllAssets = async (
  params: IPage & { status?: TStatus; type?: TAssetType }
) => {
  const { data } = await api.get<IAssetList>("/assets", { params });
  return data;
};

const createAsset = async (reading: IReading) => {
  const { data } = await api.post("/assets", reading);
  return data;
};

const updateAsset = async (reading: IReading) => {
  const assetId = encodeURIComponent(reading.assetId);
  const { data } = await api.put(`/assets/${assetId}`, reading);
  return data;
};

const getAuditLogs = async (params: IPage & { assetId?: string }) => {
  const { data } = await api.get<IAuditLogList>("/audit-logs", { params });
  return data;
};

export { createAsset, getAllAssets, getAuditLogs, updateAsset };
