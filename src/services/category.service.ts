import { apiClient } from "@/lib/api-client";
import type {
  CategoryAddModel,
  CategoryFeatureModel,
  CategoryListItem,
  CategorySearchModel,
  CategoryUpdateEntryDto,
  CategoryUpdateModel,
  GenericComplexResult,
  GenericOperationResult,
  OperationResult,
} from "@/types/api";

const BASE = "/api/admin/CategoryAdminManagement";

export const categoryService = {
  async getLevel1() {
    const { data } =
      await apiClient.get<GenericOperationResult<CategoryUpdateModel[]>>(
        `${BASE}/GetLevel1Category`,
      );
    return data;
  },

  async getById(categoryId: number) {
    const { data } = await apiClient.get<
      GenericOperationResult<CategoryUpdateModel[]>
    >(`${BASE}/GetCategory/${categoryId}`);
    return data;
  },

  async search(params: Partial<CategorySearchModel>) {
    const { data } = await apiClient.get<
      GenericComplexResult<CategorySearchModel, CategoryListItem>
    >(`${BASE}/SearchCategory`, { params });
    return data;
  },

  async getChildren(parentId: number, pageSize = 200) {
    // Backend pagination is 0-based: Skip(PageIndex * pageSize)
    return categoryService.search({
      ParentID: parentId,
      PageIndex: 0,
      pageSize,
    });
  },

  async getFeatures(categoryId: number) {
    const { data } = await apiClient.get<
      GenericOperationResult<CategoryFeatureModel[]>
    >(`${BASE}/GetFeatures/${categoryId}`);
    return data;
  },

  async create(payload: CategoryAddModel) {
    const { data } = await apiClient.post<OperationResult>(
      `${BASE}/AddNewCategory`,
      payload,
    );
    return data;
  },

  async update(payload: CategoryUpdateEntryDto) {
    const { data } = await apiClient.put<OperationResult>(
      `${BASE}/UpdateCategory`,
      payload,
    );
    return data;
  },

  async remove(categoryId: number) {
    const { data } = await apiClient.delete<OperationResult>(
      `${BASE}/RemoveCategory`,
      { params: { CategoryId: categoryId } },
    );
    return data;
  },

  async assignFeature(categoryId: number, featureId: number) {
    const { data } = await apiClient.post<OperationResult>(
      `${BASE}/AssignFeatureToCategory`,
      null,
      { params: { CategoryId: categoryId, FeatureId: featureId } },
    );
    return data;
  },

  async removeFeature(featureId: number, categoryId: number) {
    const { data } = await apiClient.delete<OperationResult>(
      `${BASE}/RemoveFeatureFromCategory/${featureId}/${categoryId}`,
    );
    return data;
  },
};
