import { apiClient } from "@/lib/api-client";
import type {
  GenericOperationResult,
  OperationResult,
  ProductMediaModel,
} from "@/types/api";

export const mediaService = {
  async getByProductId(productId: number) {
    const { data } = await apiClient.get<
      GenericOperationResult<ProductMediaModel[]>
    >(`/api/ProductMedia/GetAllProductMediaByproductId/${productId}`);
    return data;
  },

  async getImages(productId: number) {
    const { data } = await apiClient.get<
      GenericOperationResult<ProductMediaModel[]>
    >(`/api/ProductMedia/GetImagesByProductId/${productId}`);
    return data;
  },

  async getVideos(productId: number) {
    const { data } = await apiClient.get<
      GenericOperationResult<ProductMediaModel[]>
    >(`/api/ProductMedia/GetVideosByProductId/${productId}`);
    return data;
  },

  async upload(formData: FormData) {
    const { data } = await apiClient.post<OperationResult>(
      "/api/ProductMedia/AddNewMedia",
      formData,
    );
    return data;
  },

  async remove(productMediaId: number) {
    const { data } = await apiClient.delete<OperationResult>(
      `/api/ProductMedia/${productMediaId}`,
    );
    return data;
  },
};
