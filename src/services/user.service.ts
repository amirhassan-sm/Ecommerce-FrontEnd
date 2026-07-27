import { apiClient } from "@/lib/api-client";
import type {
  GenericOperationResult,
  OperationResult,
  UpdateMeModel,
  UserProfileDto,
} from "@/types/api";

export const userService = {
  async getMe() {
    const { data } = await apiClient.get<UserProfileDto>("/UserManagement/me");
    return data;
  },

  async updateProfile(payload: UpdateMeModel) {
    const { data } = await apiClient.put<OperationResult>(
      "/UserManagement/UpdateMyProfile",
      payload,
    );
    return data;
  },

  async getAll() {
    const { data } =
      await apiClient.get<GenericOperationResult<UserProfileDto[]>>(
        "/UserManagement/getAll",
      );
    return data;
  },

  async deleteUser(id: number) {
    const { data } = await apiClient.delete<OperationResult>(
      `/UserManagement/${id}`,
    );
    return data;
  },
};
