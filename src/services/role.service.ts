import { apiClient } from "@/lib/api-client";
import type {
  CreateRoleDto,
  GenericOperationResult,
  OperationResult,
  UpdateRoleDto,
  UserRoleDto,
} from "@/types/api";

export const roleService = {
  async getAll() {
    const { data } =
      await apiClient.get<GenericOperationResult<UpdateRoleDto[]>>(
        "/RoleManager/roles",
      );
    return data;
  },

  async create(payload: CreateRoleDto) {
    const { data } = await apiClient.post<OperationResult>(
      "/RoleManager/roles",
      payload,
    );
    return data;
  },

  async update(id: number, payload: CreateRoleDto) {
    const { data } = await apiClient.put<OperationResult>(
      `/RoleManager/roles/${id}`,
      payload,
    );
    return data;
  },

  async remove(id: number) {
    const { data } = await apiClient.delete<OperationResult>(
      `/RoleManager/roles/${id}`,
    );
    return data;
  },

  async assignUserRole(payload: UserRoleDto) {
    const { data } = await apiClient.post<OperationResult>(
      "/api/UserRoles",
      payload,
    );
    return data;
  },

  async removeUserRole(userId: number, roleId: number) {
    const { data } = await apiClient.delete<OperationResult>(
      `/api/UserRoles/${userId}/${roleId}`,
    );
    return data;
  },
};
