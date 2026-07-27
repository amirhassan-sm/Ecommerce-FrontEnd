import { apiClient } from "@/lib/api-client";
import type {
  AuthTokenResult,
  GenericOperationResult,
  LoginDto,
  OperationResult,
  RefreshTokenDto,
  RegisterDto,
} from "@/types/api";

export const authService = {
  async login(payload: LoginDto) {
    const { data } = await apiClient.post<GenericOperationResult<AuthTokenResult>>(
      "/api/Authentication/Login",
      payload,
    );
    return data;
  },

  async register(payload: RegisterDto) {
    const { data } = await apiClient.post<GenericOperationResult<AuthTokenResult>>(
      "/api/Authentication/signUp",
      payload,
    );
    return data;
  },

  async refresh(payload: RefreshTokenDto) {
    const { data } = await apiClient.post<GenericOperationResult<AuthTokenResult>>(
      "/api/Authentication/Refresh",
      payload,
    );
    return data;
  },
};

export type { OperationResult };
