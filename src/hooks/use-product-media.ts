"use client";

import { useQuery } from "@tanstack/react-query";
import { resolveMediaUrl } from "@/lib/format";
import { mediaService } from "@/services/media.service";
import type { ProductMediaModel } from "@/types/api";

export const productImagesKey = (productId: number) =>
  ["product", productId, "images"] as const;

export const productVideosKey = (productId: number) =>
  ["product", productId, "videos"] as const;

function sortByDisplayOrder(items: ProductMediaModel[]) {
  return items.slice().sort((a, b) => a.DisplayOrder - b.DisplayOrder);
}

export function useProductImages(productId: number, enabled = true) {
  return useQuery({
    queryKey: productImagesKey(productId),
    queryFn: async () => {
      const res = await mediaService.getImages(productId);
      return sortByDisplayOrder(res.Item ?? []);
    },
    enabled: enabled && productId > 0,
    staleTime: 5 * 60 * 1000,
  });
}

export function useProductVideos(productId: number, enabled = true) {
  return useQuery({
    queryKey: productVideosKey(productId),
    queryFn: async () => {
      const res = await mediaService.getVideos(productId);
      return sortByDisplayOrder(res.Item ?? []);
    },
    enabled: enabled && productId > 0,
    staleTime: 5 * 60 * 1000,
  });
}

/** First product image URL from media API (for cards / thumbnails). */
export function useProductPrimaryImage(productId: number) {
  const query = useProductImages(productId);
  const first = query.data?.[0];
  return {
    ...query,
    imageUrl: first ? resolveMediaUrl(first.Url) : "/placeholder-product.svg",
  };
}
