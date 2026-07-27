import { apiClient } from "@/lib/api-client";
import type {
  GenericComplexResult,
  GenericOperationResult,
  OperationResult,
  ProductAddModel,
  ProductFeaturesModel,
  ProductListItem,
  ProductModel,
  ProductSearchModel,
  ProductSeoModel,
  ProductUpdateModel,
  SetProductFeatureModel,
} from "@/types/api";

export const productService = {
  async search(params: Partial<ProductSearchModel>) {
    const { data } = await apiClient.get<
      GenericComplexResult<ProductSearchModel, ProductListItem>
    >("/api/Product/SearchProduct", { params });
    return data;
  },

  async getById(id: number) {
    const { data } = await apiClient.get<GenericOperationResult<ProductModel>>(
      `/api/Product/${id}`,
    );
    return data;
  },

  async getFeatures(id: number) {
    const { data } = await apiClient.get<
      GenericOperationResult<ProductFeaturesModel[]>
    >("/api/Product/GetProductFeatures", { params: { id } });
    return data;
  },

  async create(payload: ProductAddModel) {
    const { data } = await apiClient.post<OperationResult>(
      "/api/Product/AddProduct",
      payload,
    );
    return data;
  },

  async update(payload: ProductUpdateModel) {
    const { data } = await apiClient.put<OperationResult>(
      "/api/Product/Update",
      payload,
    );
    return data;
  },

  async remove(id: number) {
    const { data } = await apiClient.delete<OperationResult>(
      `/api/Product/${id}`,
    );
    return data;
  },

  async setSeo(payload: ProductSeoModel) {
    const { data } = await apiClient.put<OperationResult>(
      "/api/Product/SetSeoModel",
      payload,
    );
    return data;
  },

  async assignFeature(productId: number, featureId: number) {
    const { data } = await apiClient.post<OperationResult>(
      `/api/Product/assigneFeatureToProduct/${productId}/${featureId}`,
    );
    return data;
  },

  async removeFeature(productId: number, featureId: number) {
    const { data } = await apiClient.delete<OperationResult>(
      `/api/Product/RemoveFeatureFromProduct/${productId}/${featureId}`,
    );
    return data;
  },

  async setFeatureValue(payload: SetProductFeatureModel) {
    const { data } = await apiClient.put<OperationResult>(
      "/api/Product/SetFeaturesValue",
      payload,
    );
    return data;
  },
};
