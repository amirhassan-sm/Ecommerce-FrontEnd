"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { resolveMediaUrl, toPersianDigits } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ProductMediaModel } from "@/types/api";

interface ProductGalleryProps {
  images: ProductMediaModel[];
  productName: string;
  isLoading?: boolean;
}

export function ProductGallery({
  images,
  productName,
  isLoading,
}: ProductGalleryProps) {
  const sources = useMemo(() => {
    if (!images.length) return ["/placeholder-product.svg"];
    return images.map((item) => resolveMediaUrl(item.Url));
  }, [images]);

  const [active, setActive] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    setActive(0);
  }, [images]);

  const goPrev = useCallback(() => {
    setActive((prev) => (prev <= 0 ? sources.length - 1 : prev - 1));
  }, [sources.length]);

  const goNext = useCallback(() => {
    setActive((prev) => (prev >= sources.length - 1 ? 0 : prev + 1));
  }, [sources.length]);

  useEffect(() => {
    if (!lightboxOpen) return;

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setLightboxOpen(false);
      if (event.key === "ArrowRight") goPrev();
      if (event.key === "ArrowLeft") goNext();
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxOpen, goPrev, goNext]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="aspect-square w-full rounded-3xl" />
        <div className="flex gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-20 shrink-0 rounded-xl" />
          ))}
        </div>
      </div>
    );
  }

  const hasMultiple = sources.length > 1;

  return (
    <div className="space-y-4">
      <div className="relative aspect-square overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={sources[active]}
          alt={`${productName} — تصویر ${toPersianDigits(active + 1)}`}
          className="h-full w-full object-contain p-4 transition duration-300"
          onError={(e) => {
            e.currentTarget.src = "/placeholder-product.svg";
          }}
        />

        {hasMultiple && (
          <>
            <Button
              type="button"
              variant="secondary"
              size="icon"
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full bg-white/90 shadow"
              onClick={goPrev}
              aria-label="تصویر قبلی"
            >
              <ChevronRight className="size-4" />
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="icon"
              className="absolute top-1/2 left-3 -translate-y-1/2 rounded-full bg-white/90 shadow"
              onClick={goNext}
              aria-label="تصویر بعدی"
            >
              <ChevronLeft className="size-4" />
            </Button>
          </>
        )}

        <Button
          type="button"
          variant="secondary"
          size="icon"
          className="absolute top-3 left-3 rounded-full bg-white/90 shadow"
          onClick={() => setLightboxOpen(true)}
          aria-label="بزرگ‌نمایی گالری"
        >
          <Expand className="size-4" />
        </Button>

        {hasMultiple && (
          <span className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/55 px-3 py-1 text-xs text-white">
            {toPersianDigits(active + 1)} / {toPersianDigits(sources.length)}
          </span>
        )}
      </div>

      {hasMultiple && (
        <div className="flex gap-3 overflow-x-auto pb-1">
          {sources.map((src, index) => (
            <button
              key={`${src}-${index}`}
              type="button"
              aria-label={`تصویر ${toPersianDigits(index + 1)}`}
              aria-current={index === active}
              onClick={() => setActive(index)}
              className={cn(
                "h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 bg-white transition",
                index === active
                  ? "border-blue-600 shadow-md"
                  : "border-transparent hover:border-slate-200",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="گالری تمام‌صفحه"
          onClick={() => setLightboxOpen(false)}
        >
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="absolute top-4 left-4 text-white hover:bg-white/10"
            onClick={() => setLightboxOpen(false)}
            aria-label="بستن"
          >
            <X className="size-6" />
          </Button>

          {hasMultiple && (
            <>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute top-1/2 right-4 -translate-y-1/2 text-white hover:bg-white/10"
                onClick={(e) => {
                  e.stopPropagation();
                  goPrev();
                }}
                aria-label="تصویر قبلی"
              >
                <ChevronRight className="size-8" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute top-1/2 left-4 -translate-y-1/2 text-white hover:bg-white/10"
                onClick={(e) => {
                  e.stopPropagation();
                  goNext();
                }}
                aria-label="تصویر بعدی"
              >
                <ChevronLeft className="size-8" />
              </Button>
            </>
          )}

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={sources[active]}
            alt={productName}
            className="max-h-[90vh] max-w-[90vw] object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
