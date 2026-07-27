"use client";

import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useProductPrimaryImage } from "@/hooks/use-product-media";
import { formatPrice, toPersianDigits } from "@/lib/format";
import type { ProductListItem } from "@/types/api";

interface ProductCardProps {
  product: ProductListItem;
}

export function ProductCard({ product }: ProductCardProps) {
  const inStock = product.availbleCount > 0;
  const { imageUrl, isLoading } = useProductPrimaryImage(product.ProducId);

  return (
    <Link
      href={`/products/${product.ProducId}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg"
    >
      <div className="relative aspect-square overflow-hidden bg-gradient-to-br from-slate-50 to-slate-100">
        {isLoading ? (
          <Skeleton className="h-full w-full rounded-none" />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt={product.ProductName}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            onError={(e) => {
              e.currentTarget.src = "/placeholder-product.svg";
            }}
          />
        )}
        {!inStock && (
          <Badge className="absolute top-3 right-3 bg-slate-800/90">ناموجود</Badge>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="text-xs text-slate-500">{product.CategoryName}</p>
        <h3 className="line-clamp-2 text-sm font-semibold text-slate-800 transition group-hover:text-blue-600 md:text-base">
          {product.ProductName}
        </h3>
        <p className="mt-auto text-base font-bold text-blue-600 md:text-lg">
          {formatPrice(product.UnitePrice)}
        </p>
        <p className="text-xs text-slate-400">
          موجودی: {toPersianDigits(product.availbleCount)}
        </p>
      </div>
    </Link>
  );
}

export function ProductCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
      <Skeleton className="aspect-square w-full rounded-none" />
      <div className="space-y-3 p-4">
        <Skeleton className="h-3 w-20" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-6 w-28" />
      </div>
    </div>
  );
}
