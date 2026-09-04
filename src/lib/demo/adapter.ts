import {
  AxiosError,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";
import { handleDemoRequest } from "@/lib/demo/handler";

export const demoAxiosAdapter: AxiosAdapter = async (config) => {
  if (typeof window !== "undefined") {
    await new Promise((resolve) => setTimeout(resolve, 80));
  }

  const result = await handleDemoRequest(config);
  const response = {
    data: result.data,
    status: result.status,
    statusText: result.status >= 400 ? "Error" : "OK",
    headers: { "content-type": "application/json" },
    config,
    request: {},
  } as AxiosResponse;

  if (result.status >= 400) {
    throw new AxiosError(
      "Demo request failed",
      String(result.status),
      config as InternalAxiosRequestConfig,
      {},
      response,
    );
  }

  return response;
};
