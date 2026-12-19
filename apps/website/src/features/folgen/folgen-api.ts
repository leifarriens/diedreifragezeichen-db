import { FolgenApi } from "@ddfdb/client/folgen";

/** Browser requests use the same origin as the website. */
export const folgenApi = new FolgenApi({ baseUrl: "" });
