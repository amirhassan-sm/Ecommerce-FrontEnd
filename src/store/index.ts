import { configureStore } from "@reduxjs/toolkit";
import cartReducer, {
  createCartInitialState,
  loadCart,
} from "@/store/cart-slice";

export const makeStore = () => {
  const savedItems = typeof window !== "undefined" ? loadCart() : [];

  return configureStore({
    reducer: {
      cart: cartReducer,
    },
    preloadedState: {
      cart: {
        ...createCartInitialState(savedItems),
        hydrated: typeof window !== "undefined",
      },
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({
        serializableCheck: false,
      }),
  });
};

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore["getState"]>;
export type AppDispatch = AppStore["dispatch"];
