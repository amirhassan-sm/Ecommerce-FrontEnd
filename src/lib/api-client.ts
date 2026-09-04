import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from "axios";
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  setTokens,
} from "@/lib/auth-storage";
import { getApiBaseUrl } from "@/lib/format";
import { isDemoMode, isForcedDemoMode, markLiveApiUnreachable } from "@/lib/demo-mode";
import { demoAxiosAdapter } from "@/lib/demo/adapter";
import type { AuthTokenResult, GenericOperationResult } from "@/types/api";

type RetriableConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
  _demoRetry?: boolean;
};

function activateDemoAdapter() {
  markLiveApiUnreachable();
  apiClient.defaults.adapter = demoAxiosAdapter;
}

function isLiveApiUnreachable(error: AxiosError): boolean {
  if (!error.response) return true;
  const status = error.response.status;
  if (status === 502 || status === 503 || status === 504) return true;
  if (status === 500) {
    const data = error.response.data;
    if (typeof data === "string") {
      return (
        data.includes("ECONNREFUSED") ||
        data.includes("Failed to proxy") ||
        !data.trim().startsWith("{")
      );
    }
  }
  return false;
}

/** C# DTO fields that are intentionally camelCase / mixed and must stay as-is */
const PRESERVE_KEYS = new Set([
  "pageSize",
  "availbleCount",
  "lastName",
  "basketListItems",
  "totalProductQuantity",
  "fileSize",
  "basketItem",
  "sm",
]);

function toApiKey(key: string): string {
  if (PRESERVE_KEYS.has(key)) return key;
  return key.charAt(0).toUpperCase() + key.slice(1);
}

/** Normalize ASP.NET camelCase JSON into the PascalCase shapes used by our types. */
export function normalizeApiData<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => normalizeApiData(item)) as T;
  }

  if (value && typeof value === "object" && !(value instanceof Blob)) {
    const input = value as Record<string, unknown>;
    const output: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(input)) {
      output[toApiKey(key)] = normalizeApiData(nested);
    }
    return output as T;
  }

  return value;
}

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(client: AxiosInstance): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  try {
    const { data } = await client.post<GenericOperationResult<AuthTokenResult>>(
      "/api/Authentication/Refresh",
      { RefreshToken: refreshToken },
    );

    const access = data.Item?.AccessToken;
    const refresh = data.Item?.RefreshToken;
    if (!data.Success || !access || !refresh) {
      clearTokens();
      return null;
    }

    setTokens(access, refresh);
    return access;
  } catch {
    clearTokens();
    return null;
  }
}

export const apiClient: AxiosInstance = axios.create({
  baseURL: getApiBaseUrl(),
  headers: {
    Accept: "application/json",
  },
  timeout: 30000,
  ...(isDemoMode() ? { adapter: demoAxiosAdapter } : {}),
});

apiClient.interceptors.request.use((config) => {
  // Browser always goes through Next.js rewrite (no CORS)
  if (typeof window !== "undefined") {
    config.baseURL = "/backend";
  } else {
    config.baseURL = getApiBaseUrl();
  }

  const token = getAccessToken();
  if (token) {
    // Axios v1: set() is more reliable than direct assignment
    config.headers.set?.("Authorization", `Bearer ${token}`);
    if (!config.headers.Authorization && !config.headers.authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }

  if (config.data instanceof FormData) {
    config.headers.delete?.("Content-Type");
    delete config.headers["Content-Type"];
  } else if (config.data && !config.headers["Content-Type"]) {
    config.headers.set?.("Content-Type", "application/json");
    config.headers["Content-Type"] = "application/json";
  }

  return config;
});

apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    if (response.data && typeof response.data === "object") {
      response.data = normalizeApiData(response.data);
    }
    return response;
  },
  async (error: AxiosError) => {
    if (error.response?.data && typeof error.response.data === "object") {
      error.response.data = normalizeApiData(error.response.data);
    }

    const original = error.config as RetriableConfig | undefined;
    if (
      original &&
      !original._demoRetry &&
      !isForcedDemoMode() &&
      isLiveApiUnreachable(error)
    ) {
      activateDemoAdapter();
      original._demoRetry = true;
      original.adapter = demoAxiosAdapter;
      return apiClient(original);
    }

    if (!original || error.response?.status !== 401 || original._retry) {
      return Promise.reject(error);
    }

    if (original.url?.includes("/api/Authentication/")) {
      return Promise.reject(error);
    }

    if (isDemoMode() || getAccessToken()?.startsWith("demo-access-")) {
      return Promise.reject(error);
    }

    original._retry = true;

    refreshPromise ??= refreshAccessToken(apiClient).finally(() => {
      refreshPromise = null;
    });

    const newToken = await refreshPromise;
    if (!newToken) {
      if (typeof window !== "undefined") {
        window.dispatchEvent(new Event("auth:logout"));
      }
      return Promise.reject(error);
    }

    original.headers.Authorization = `Bearer ${newToken}`;
    return apiClient(original);
  },
);

type ApiErrorBody = {
  Message?: string;
  message?: string;
  Errors?: string[];
  errors?: string[];
  ErrorCode?: string | null;
  errorCode?: string | null;
  Success?: boolean;
  success?: boolean;
};

const KNOWN_ERROR_MESSAGES: Record<string, string> = {
  Category_Has_Child:
    "این دسته‌بندی زیردسته دارد و تا وقتی زیردسته‌ها حذف نشوند قابل حذف نیست.",
  Category_Has_Product:
    "این دسته‌بندی محصول دارد و تا وقتی محصولات جابه‌جا/حذف نشوند قابل حذف نیست.",
  Category_DoesNot_Exist: "دسته‌بندی یافت نشد.",
  "Category Has Child":
    "این دسته‌بندی زیردسته دارد و تا وقتی زیردسته‌ها حذف نشوند قابل حذف نیست.",
  "Category Has Product":
    "این دسته‌بندی محصول دارد و تا وقتی محصولات جابه‌جا/حذف نشوند قابل حذف نیست.",
  "Category dose not exist": "دسته‌بندی یافت نشد.",
  "not enough stock": "موجودی کافی نیست.",
  "product not found": "محصول یافت نشد.",
  "invalid quantity": "تعداد نامعتبر است.",
  Exception_Occured: "خطای داخلی هنگام ثبت سفارش رخ داد. دوباره تلاش کنید.",
  "An unexpected error occurred.":
    "خطای داخلی هنگام ثبت سفارش رخ داد. دوباره تلاش کنید.",
  "An unexpected error occurred while saving the order.":
    "خطای داخلی هنگام ثبت سفارش رخ داد. دوباره تلاش کنید.",
};

function translateKnownError(value?: string | null): string | null {
  if (!value) return null;
  return KNOWN_ERROR_MESSAGES[value] ?? null;
}

/**
 * Maps backend OperationResult / GenericOperationResult failure payload to a UI message.
 * Priority: ErrorCode → Errors[] → Message
 */
export function fromOperationResult(
  result:
    | {
        Success?: boolean;
        Message?: string | null;
        Errors?: string[] | null;
        ErrorCode?: string | null;
      }
    | null
    | undefined,
  fallback = "عملیات ناموفق بود",
): string {
  if (!result) return fallback;

  const fromCode = translateKnownError(result.ErrorCode);
  if (fromCode && result.ErrorCode !== "Exception_Occured") return fromCode;

  if (result.Errors?.length) {
    return result.Errors.map((item) => translateKnownError(item) ?? item).join("، ");
  }

  if (fromCode) return fromCode;

  const fromMessage = translateKnownError(result.Message);
  if (fromMessage) return fromMessage;

  if (
    result.Message &&
    result.Message !== "failed" &&
    result.Message !== "remove failed"
  ) {
    return result.Message;
  }

  return fallback;
}

export function getErrorMessage(error: unknown, fallback = "خطایی رخ داد"): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      if (error.code === "ECONNABORTED") {
        return "زمان پاسخ‌دهی سرور به پایان رسید. دوباره تلاش کنید.";
      }
      return "ارتباط با سرور برقرار نشد. مطمئن شوید API روی پورت ۵۲۵۰ در حال اجرا است.";
    }

    const data = error.response.data as ApiErrorBody | string | undefined;

    if (typeof data === "string" && data.trim()) {
      return translateKnownError(data) ?? data;
    }

    // Backend pattern: BadRequest(OperationResult) / BadRequest(GenericOperationResult)
    if (data && typeof data === "object") {
      const normalized = {
        Success: data.Success ?? data.success,
        Message: data.Message ?? data.message,
        Errors: data.Errors ?? data.errors,
        ErrorCode: data.ErrorCode ?? data.errorCode,
      };

      if (
        normalized.Success === false ||
        normalized.Errors?.length ||
        normalized.ErrorCode ||
        normalized.Message
      ) {
        return fromOperationResult(normalized, fallback);
      }
    }

    if (error.response.status === 401) {
      const url = error.config?.url ?? "";
      if (
        url.includes("/Authentication/Login") ||
        url.includes("/Authentication/signUp")
      ) {
        return "نام کاربری یا رمز عبور نادرست است.";
      }
      return "نشست شما معتبر نیست. دوباره وارد شوید.";
    }
    if (error.response.status >= 500) {
      return "خطای داخلی سرور. لطفاً بعداً تلاش کنید.";
    }

    return fallback;
  }

  if (error instanceof Error) return error.message;
  return fallback;
}
