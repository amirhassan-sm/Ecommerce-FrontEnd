import {
  createAsyncThunk,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";
import { getErrorMessage } from "@/lib/api-client";
import { orderService } from "@/services/order.service";
import type { BasketListItemDto, BasketSummeryDto, CartLine } from "@/types/api";

const CART_STORAGE_KEY = "shopping_cart_v1";

function isCartLine(value: unknown): value is CartLine {
  if (!value || typeof value !== "object") return false;
  const row = value as CartLine;
  return (
    typeof row.productId === "number" &&
    row.productId > 0 &&
    typeof row.quantity === "number" &&
    row.quantity > 0
  );
}

export function loadCart(): CartLine[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isCartLine).map((item) => ({
      productId: item.productId,
      quantity: item.quantity,
      productName: item.productName,
      unitPrice: item.unitPrice,
      imageUrl: item.imageUrl,
      availableProductCount: item.availableProductCount,
    }));
  } catch {
    return [];
  }
}

function persistCart(items: CartLine[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore quota / private mode errors
  }
}

export interface CartState {
  items: CartLine[];
  enrichedItems: BasketListItemDto[];
  summary: BasketSummeryDto | null;
  status: "idle" | "loading" | "succeeded" | "failed";
  error: string | null;
  lastCheckedAt: string | null;
  /** True after cart was restored from localStorage (client). */
  hydrated: boolean;
}

export function createCartInitialState(items: CartLine[] = []): CartState {
  return {
    items,
    enrichedItems: [],
    summary: null,
    status: "idle",
    error: null,
    lastCheckedAt: null,
    hydrated: false,
  };
}

const initialState: CartState = createCartInitialState();

export const checkAndAddToCart = createAsyncThunk(
  "cart/checkAndAdd",
  async (
    payload: {
      productId: number;
      quantity: number;
      productName?: string;
      unitPrice?: number;
      imageUrl?: string | null;
      availableProductCount?: number;
    },
    { getState, rejectWithValue },
  ) => {
    const state = getState() as { cart: CartState };
    const existing = state.cart.items.find(
      (item) => item.productId === payload.productId,
    );
    const nextQty = (existing?.quantity ?? 0) + payload.quantity;
    const maxStock =
      payload.availableProductCount ?? existing?.availableProductCount;

    if (payload.quantity <= 0) {
      return rejectWithValue("تعداد باید بیشتر از صفر باشد");
    }

    if (typeof maxStock === "number" && nextQty > maxStock) {
      return rejectWithValue(
        maxStock <= 0
          ? "این محصول موجود نیست"
          : `حداکثر ${maxStock} عدد از این محصول قابل افزودن است`,
      );
    }

    try {
      const result = await orderService.checkQuantity(
        payload.productId,
        nextQty,
      );
      if (!result.Success) {
        return rejectWithValue(
          result.Errors?.[0] ?? result.Message ?? "موجودی کافی نیست",
        );
      }

      return {
        productId: payload.productId,
        quantity: nextQty,
        productName: payload.productName ?? existing?.productName,
        unitPrice: payload.unitPrice ?? existing?.unitPrice,
        imageUrl: payload.imageUrl ?? existing?.imageUrl,
        availableProductCount: maxStock ?? existing?.availableProductCount,
      } satisfies CartLine;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "بررسی موجودی ناموفق بود"));
    }
  },
);

export const updateCartQuantity = createAsyncThunk(
  "cart/updateQuantity",
  async (
    payload: { productId: number; quantity: number },
    { getState, rejectWithValue },
  ) => {
    if (payload.quantity <= 0) {
      return { productId: payload.productId, quantity: 0 };
    }

    const state = getState() as { cart: CartState };
    const existing = state.cart.items.find(
      (item) => item.productId === payload.productId,
    );
    const maxStock = existing?.availableProductCount;

    if (typeof maxStock === "number" && payload.quantity > maxStock) {
      return rejectWithValue(
        `حداکثر ${maxStock} عدد از این محصول قابل سفارش است`,
      );
    }

    try {
      const result = await orderService.checkQuantity(
        payload.productId,
        payload.quantity,
      );
      if (!result.Success) {
        return rejectWithValue(
          result.Errors?.[0] ?? result.Message ?? "موجودی کافی نیست",
        );
      }
      return payload;
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "بررسی موجودی ناموفق بود"));
    }
  },
);

export const enrichCart = createAsyncThunk(
  "cart/enrich",
  async (_, { getState, rejectWithValue }) => {
    const state = getState() as { cart: CartState };
    const sourceItems = state.cart.items;

    if (!sourceItems.length) {
      return {
        Summery: { TotalPrice: 0, totalProductQuantity: 0 },
        basketListItems: [] as BasketListItemDto[],
        requestedCount: 0,
      };
    }

    try {
      const result = await orderService.getBasket(
        sourceItems.map((item) => ({
          ProductId: item.productId,
          Quantity: item.quantity,
        })),
      );

      if (!result.Success || !result.Item) {
        return rejectWithValue(result.Message ?? "سبد خرید به‌روز نشد");
      }

      return {
        ...result.Item,
        requestedCount: sourceItems.length,
      };
    } catch (error) {
      return rejectWithValue(getErrorMessage(error, "سبد خرید به‌روز نشد"));
    }
  },
);

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    hydrateCart(state) {
      state.items = loadCart();
      state.hydrated = true;
    },
    removeFromCart(state, action: PayloadAction<number>) {
      state.items = state.items.filter(
        (item) => item.productId !== action.payload,
      );
      state.enrichedItems = state.enrichedItems.filter(
        (item) => item.ProductId !== action.payload,
      );
      if (state.summary) {
        state.summary.totalProductQuantity = state.items.reduce(
          (sum, item) => sum + item.quantity,
          0,
        );
        state.summary.TotalPrice = state.enrichedItems.reduce(
          (sum, item) => sum + item.LineTotal,
          0,
        );
      }
      persistCart(state.items);
    },
    clearCart(state) {
      state.items = [];
      state.enrichedItems = [];
      state.summary = null;
      persistCart([]);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(checkAndAddToCart.pending, (state) => {
        state.status = "loading";
        state.error = null;
      })
      .addCase(checkAndAddToCart.fulfilled, (state, action) => {
        state.status = "succeeded";
        const idx = state.items.findIndex(
          (item) => item.productId === action.payload.productId,
        );
        if (idx >= 0) state.items[idx] = action.payload;
        else state.items.push(action.payload);
        persistCart(state.items);
      })
      .addCase(checkAndAddToCart.rejected, (state, action) => {
        state.status = "failed";
        state.error = (action.payload as string) ?? "خطا در افزودن به سبد";
      })
      .addCase(updateCartQuantity.fulfilled, (state, action) => {
        if (action.payload.quantity <= 0) {
          state.items = state.items.filter(
            (item) => item.productId !== action.payload.productId,
          );
          state.enrichedItems = state.enrichedItems.filter(
            (item) => item.ProductId !== action.payload.productId,
          );
        } else {
          const item = state.items.find(
            (line) => line.productId === action.payload.productId,
          );
          if (item) item.quantity = action.payload.quantity;

          const enriched = state.enrichedItems.find(
            (line) => line.ProductId === action.payload.productId,
          );
          if (enriched) {
            enriched.Quantity = action.payload.quantity;
            enriched.LineTotal = enriched.UnitPrice * action.payload.quantity;
            enriched.IsAvailable =
              enriched.AvailableProductCount >= action.payload.quantity;
          }
        }
        persistCart(state.items);
      })
      .addCase(updateCartQuantity.rejected, (state, action) => {
        state.error = (action.payload as string) ?? "موجودی کافی نیست";
      })
      .addCase(enrichCart.pending, (state) => {
        state.status = "loading";
      })
      .addCase(enrichCart.fulfilled, (state, action) => {
        state.status = "succeeded";
        const list = action.payload.basketListItems ?? [];
        state.enrichedItems = list;
        state.summary = action.payload.Summery;
        state.lastCheckedAt = new Date().toISOString();

        // Avoid wiping a restored cart when enrich raced before hydration
        // (requestedCount === 0 while local items already exist).
        if (list.length > 0 || action.payload.requestedCount > 0) {
          state.items = list.map((item) => ({
            productId: item.ProductId,
            quantity: item.Quantity,
            productName: item.ProductName,
            unitPrice: item.UnitPrice,
            imageUrl: item.ImageUrl,
            availableProductCount: item.AvailableProductCount,
          }));
          persistCart(state.items);
        }
      })
      .addCase(enrichCart.rejected, (state, action) => {
        state.status = "failed";
        state.error = (action.payload as string) ?? "خطا در به‌روزرسانی سبد";
      });
  },
});

export const { hydrateCart, removeFromCart, clearCart } = cartSlice.actions;
export default cartSlice.reducer;

export const selectCartItemCount = (state: { cart: CartState }) =>
  state.cart.items.reduce((sum, item) => sum + item.quantity, 0);

export function cartLinesToBasketItems(items: CartLine[]): BasketListItemDto[] {
  return items.map((item) => ({
    ProductId: item.productId,
    ProductName: item.productName ?? "محصول",
    UnitPrice: item.unitPrice ?? 0,
    Quantity: item.quantity,
    LineTotal: (item.unitPrice ?? 0) * item.quantity,
    AvailableProductCount: item.availableProductCount ?? 0,
    ImageUrl: item.imageUrl,
    IsAvailable: (item.availableProductCount ?? 0) >= item.quantity,
  }));
}
