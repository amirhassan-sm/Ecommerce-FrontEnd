import { apiClient } from "@/lib/api-client";
import type {
  FeatureAddModel,
  FeatureListItem,
  FeatureModel,
  FeatureSearchModel,
  GenericComplexResult,
  GenericOperationResult,
  OperationResult,
} from "@/types/api";

export const featureService = {
  async getById(id: number) {
    const { data } = await apiClient.get<GenericOperationResult<FeatureModel>>(
      `/api/Feature/${id}`,
    );
    return data;
  },

  async search(params: Partial<FeatureSearchModel>) {
    const { data } = await apiClient.get<
      GenericComplexResult<FeatureSearchModel, FeatureListItem>
    >("/api/Feature/Search", { params });
    return data;
  },

  async create(payload: FeatureAddModel) {
    const { data } = await apiClient.post<OperationResult>(
      "/api/Feature/add",
      payload,
    );
    return data;
  },

  async update(payload: FeatureModel) {
    const { data } = await apiClient.put<OperationResult>(
      "/api/Feature/UpdateFeature",
      payload,
    );
    return data;
  },

  async remove(id: number) {
    const { data } = await apiClient.delete<OperationResult>(
      `/api/Feature/${id}`,
    );
    return data;
  },
};
