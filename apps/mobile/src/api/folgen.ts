import { FolgenApi } from "@ddfdb/client/folgen";
import { fetch } from "expo/fetch";

const baseUrl: unknown = process.env.EXPO_PUBLIC_DDFDB_API_URL;

if (typeof baseUrl !== "string" || !baseUrl) {
  throw new Error("EXPO_PUBLIC_DDFDB_API_URL must be configured");
}

export const folgenApi = new FolgenApi({ baseUrl, fetch });
