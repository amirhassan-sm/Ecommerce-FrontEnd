import { apiClient } from "@/lib/api-client";
import type {
  BasketItemDto,
  BasketResultDto,
  GenericOperationResult,
  OperationResult,
  OrderDto,
  OrderListItemDto,
  OrderResultDto,
} from "@/types/api";

export const orderService = {
  async getBasket(items: BasketItemDto[]) {
    const { data } = await apiClient.post<
      GenericOperationResult<BasketResultDto>
    >("/api/Order/basket", items);
    return data;
  },

  async checkQuantity(productId: number, quantity: number) {
    const { data } = await apiClient.get<OperationResult>(
      "/api/Order/check-quantity",
      { params: { productId, quantity } },
    );
    return data;
  },

  async register(payload: OrderDto) {
    const { data } = await apiClient.post<
      GenericOperationResult<OrderResultDto>
    >("/api/Order/register", payload);
    return data;
  },

  async getMyOrders() {
    const { data } = await apiClient.get<
      GenericOperationResult<OrderListItemDto[]>
    >("/api/Order/my-orders");
    return data;
  },

  async getById(orderId: number) {
    const { data } = await apiClient.get<
      GenericOperationResult<OrderResultDto>
    >(`/api/Order/${orderId}`);
    return data;
  },

  async cancel(orderId: number) {
    const { data } = await apiClient.post<OperationResult>(
      `/api/Order/${orderId}/cancel`,
    );
    return data;
  },
};
