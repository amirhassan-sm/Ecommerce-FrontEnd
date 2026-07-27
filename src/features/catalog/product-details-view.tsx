"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { Minus, PackageCheck, PackageX, Plus, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { ProductGallery } from "@/components/products/product-gallery";
import { ProductVideos } from "@/components/products/product-videos";
import {
  ProductCard,
  ProductCardSkeleton,
} from "@/components/products/product-card";
import { productService } from "@/services/product.service";
import {
  useProductImages,
  useProductPrimaryImage,
  useProductVideos,
} from "@/hooks/use-product-media";
import { useAppDispatch, useAppSelector } from "@/hooks/use-store";
import { checkAndAddToCart, updateCartQuantity } from "@/store/cart-slice";
import { formatPrice, toPersianDigits } from "@/lib/format";
import { getErrorMessage } from "@/lib/api-client";

interface ProductDetailsViewProps {
  productId: number;
}

export function ProductDetailsView({ productId }: ProductDetailsViewProps) {
  const dispatch = useAppDispatch();
  const [isUpdating, setIsUpdating] = useState(false);

  const cartItem = useAppSelector((state) =>
    state.cart.items.find((item) => item.productId === productId),
  );
  const cartQty = cartItem?.quantity ?? 0;
  const inCart = cartQty > 0;

  const productQuery = useQuery({
    queryKey: ["product", productId],
    queryFn: async () => {
      const res = await productService.getById(productId);
      if (!res.Success || !res.Item) {
        throw new Error(res.Message ?? "محصول یافت نشد");
      }
      return res.Item;
    },
  });

  const featuresQuery = useQuery({
    queryKey: ["product", productId, "features"],
    queryFn: async () => {
      const res = await productService.getFeatures(productId);
      return res.Item ?? [];
    },
  });

  const imagesQuery = useProductImages(productId);
  const videosQuery = useProductVideos(productId);
  const { imageUrl: primaryImageUrl } = useProductPrimaryImage(productId);

  const product = productQuery.data;

  const relatedQuery = useQuery({
    queryKey: ["product", productId, "related", product?.CategoryId],
    queryFn: async () => {
      if (!product) return [];
      const res = await productService.search({
        Level1CategoryId: product.CategoryId,
        PageIndex: 0,
        pageSize: 8,
      });
      return (res.ListItems ?? [])
        .filter((item) => item.ProducId !== productId)
        .slice(0, 4);
    },
    enabled: Boolean(product),
  });

  const maxQuantity =
    cartItem?.availableProductCount ?? product?.AvailableProductCount ?? 0;
  const inStock = maxQuantity > 0;

  async function handleAddToCart() {
    if (!product) return;
    if (maxQuantity <= 0) {
      toast.error("این محصول موجود نیست");
      return;
    }

    setIsUpdating(true);
    try {
      await dispatch(
        checkAndAddToCart({
          productId: product.ProductId,
          quantity: 1,
          productName: product.ProductName,
          unitPrice: product.BasePrice,
          imageUrl:
            primaryImageUrl === "/placeholder-product.svg"
              ? null
              : primaryImageUrl,
          availableProductCount: product.AvailableProductCount,
        }),
      ).unwrap();
      toast.success("محصول به سبد خرید افزوده شد");
    } catch (error) {
      toast.error(
        typeof error === "string"
          ? error
          : getErrorMessage(error, "افزودن به سبد خرید ناموفق بود"),
      );
    } finally {
      setIsUpdating(false);
    }
  }

  async function handleCartQuantityChange(nextQuantity: number) {
    if (nextQuantity > maxQuantity) {
      toast.error(
        `حداکثر ${toPersianDigits(maxQuantity)} عدد از این محصول موجود است`,
      );
      return;
    }

    setIsUpdating(true);
    try {
      await dispatch(
        updateCartQuantity({ productId, quantity: nextQuantity }),
      ).unwrap();
      if (nextQuantity <= 0) {
        toast.success("محصول از سبد حذف شد");
      }
    } catch (error) {
      toast.error(
        typeof error === "string"
          ? error
          : getErrorMessage(error, "موجودی کافی نیست"),
      );
    } finally {
      setIsUpdating(false);
    }
  }

  if (productQuery.isLoading) {
    return <ProductDetailsSkeleton />;
  }

  if (productQuery.isError || !product) {
    return (
      <div className="container-page py-16 text-center">
        <p className="text-slate-600">متأسفانه اطلاعات این محصول در دسترس نیست.</p>
        <Button
          variant="link"
          className="mt-2"
          nativeButton={false}
          render={<Link href="/products" />}
        >
          بازگشت به محصولات
        </Button>
      </div>
    );
  }

  return (
    <div className="container-page py-10">
      <nav className="mb-6 flex items-center text-sm text-slate-500">
        <Link href="/" className="hover:text-blue-600">
          خانه
        </Link>
        <span className="mx-2">/</span>
        <Link href="/products" className="hover:text-blue-600">
          محصولات
        </Link>
        <span className="mx-2">/</span>
        <span className="line-clamp-1 text-slate-800">{product.ProductName}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        <ProductGallery
          images={imagesQuery.data ?? []}
          productName={product.ProductName}
          isLoading={imagesQuery.isLoading}
        />

        <div className="space-y-6">
          <div>
            <h1 className="text-2xl font-black text-slate-900 md:text-3xl">
              {product.ProductName}
            </h1>
            {product.Introduction && (
              <p className="mt-3 leading-7 text-slate-500">{product.Introduction}</p>
            )}
          </div>

          <div className="flex items-center gap-3">
            {inStock ? (
              <Badge className="gap-1.5 bg-emerald-100 text-emerald-700 hover:bg-emerald-100">
                <PackageCheck className="size-3.5" />
                موجود در انبار ({toPersianDigits(maxQuantity)} عدد)
              </Badge>
            ) : (
              <Badge className="gap-1.5 bg-red-100 text-red-700 hover:bg-red-100">
                <PackageX className="size-3.5" />
                ناموجود
              </Badge>
            )}
          </div>

          <p className="text-3xl font-black text-blue-600">
            {formatPrice(product.BasePrice)}
          </p>

          <Separator />

          {inStock && (
            <div className="flex flex-wrap items-center gap-4">
              {inCart ? (
                <div className="flex items-center rounded-xl border border-slate-200 bg-white shadow-sm">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-11"
                    disabled={isUpdating || cartQty >= maxQuantity}
                    onClick={() => handleCartQuantityChange(cartQty + 1)}
                    aria-label="افزایش تعداد"
                  >
                    <Plus className="size-4" />
                  </Button>
                  <span className="min-w-12 px-2 text-center text-base font-bold tabular-nums">
                    {toPersianDigits(cartQty)}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-11"
                    disabled={isUpdating}
                    onClick={() => handleCartQuantityChange(cartQty - 1)}
                    aria-label="کاهش تعداد"
                  >
                    <Minus className="size-4" />
                  </Button>
                </div>
              ) : (
                <Button
                  size="lg"
                  className="gap-2 rounded-xl px-10"
                  onClick={handleAddToCart}
                  disabled={isUpdating}
                >
                  <ShoppingCart className="size-4" />
                  {isUpdating ? "در حال افزودن..." : "افزودن به سبد خرید"}
                </Button>
              )}

              {inCart && cartQty >= maxQuantity && (
                <p className="text-xs text-amber-600">
                  به سقف موجودی رسیده‌اید
                </p>
              )}
            </div>
          )}

          {product.ProductDescription && (
            <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
              <h2 className="mb-3 font-bold text-slate-800">توضیحات محصول</h2>
              <p className="leading-8 whitespace-pre-line text-slate-600">
                {product.ProductDescription}
              </p>
            </div>
          )}

          {Boolean(featuresQuery.data?.length) && (
            <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
              <h2 className="mb-3 font-bold text-slate-800">ویژگی‌های محصول</h2>
              <Table>
                <TableBody>
                  {featuresQuery.data!.map((feature) => (
                    <TableRow key={feature.ProductFeatureId}>
                      <TableCell className="w-1/3 font-medium text-slate-500">
                        {feature.FeatureName}
                      </TableCell>
                      <TableCell className="text-slate-800">
                        {feature.Value || "—"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </div>

      <ProductVideos
        videos={videosQuery.data ?? []}
        productName={product.ProductName}
        isLoading={videosQuery.isLoading}
      />

      {Boolean(relatedQuery.data?.length) && (
        <section className="mt-16">
          <h2 className="mb-6 text-xl font-bold text-slate-900">محصولات مرتبط</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {relatedQuery.data!.map((item) => (
              <ProductCard key={item.ProducId} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function ProductDetailsSkeleton() {
  return (
    <div className="container-page py-10">
      <div className="grid gap-10 lg:grid-cols-2">
        <Skeleton className="aspect-square w-full rounded-3xl" />
        <div className="space-y-4">
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-10 w-40" />
          <Skeleton className="h-12 w-full" />
        </div>
      </div>
      <div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
