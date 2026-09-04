import { createDemoSeed } from "@/lib/demo/seed";
import type { CategoryUpdateModel, ProductListItem, ProductModel } from "@/types/api";

function categoryName(product: ProductModel) {
  const seed = createDemoSeed();
  return (
    seed.categories.find((item) => item.CategoryId === product.CategoryId)?.CategoryName ??
    "دسته‌بندی"
  );
}

export function toDemoListItem(product: ProductModel): ProductListItem {
  return {
    ProducId: product.ProductId,
    CategoryId: product.CategoryId,
    CategoryName: categoryName(product),
    ProductName: product.ProductName,
    ProductDescription: product.ProductDescription,
    UnitePrice: product.BasePrice,
    availbleCount: product.AvailableProductCount,
    SuplierName: null,
  };
}

export function hasCapturedCatalog(): boolean {
  return createDemoSeed().products.length > 0;
}

export function getDemoHomeData(): {
  categories: CategoryUpdateModel[];
  newest: ProductListItem[];
  bestselling: ProductListItem[];
} {
  const seed = createDemoSeed();
  const categories = seed.categories.filter((item) => item.ParentId == null);
  const newest = seed.products.slice(0, 8).map(toDemoListItem);
  return {
    categories,
    newest,
    bestselling: newest,
  };
}
