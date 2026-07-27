"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Film,
  Play,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { resolveMediaUrl, toPersianDigits } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { ProductMediaModel } from "@/types/api";

interface ProductVideosProps {
  videos: ProductMediaModel[];
  productName: string;
  isLoading?: boolean;
}

export function ProductVideos({
  videos,
  productName,
  isLoading,
}: ProductVideosProps) {
  const items = useMemo(
    () =>
      videos
        .slice()
        .sort((a, b) => a.DisplayOrder - b.DisplayOrder)
        .map((video, index) => ({
          ...video,
          src: resolveMediaUrl(video.Url),
          title:
            video.FileName?.trim() ||
            `${productName} · ویدیو ${toPersianDigits(index + 1)}`,
        })),
    [videos, productName],
  );

  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setActive(0);
  }, [videos]);

  useEffect(() => {
    if (!open) return;

    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
      if (event.key === "ArrowRight") {
        setActive((prev) => (prev <= 0 ? items.length - 1 : prev - 1));
      }
      if (event.key === "ArrowLeft") {
        setActive((prev) => (prev >= items.length - 1 ? 0 : prev + 1));
      }
    }

    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, items.length]);

  const openAt = useCallback((index: number) => {
    setActive(index);
    setOpen(true);
  }, []);

  const goPrev = useCallback(() => {
    setActive((prev) => (prev <= 0 ? items.length - 1 : prev - 1));
  }, [items.length]);

  const goNext = useCallback(() => {
    setActive((prev) => (prev >= items.length - 1 ? 0 : prev + 1));
  }, [items.length]);

  if (isLoading) {
    return (
      <section className="mt-10">
        <Skeleton className="mb-4 h-6 w-36" />
        <div className="flex gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-40 shrink-0 rounded-2xl" />
          ))}
        </div>
      </section>
    );
  }

  if (!items.length) return null;

  const current = items[active] ?? items[0];
  const hasMultiple = items.length > 1;

  return (
    <section className="mt-10">
      <div className="mb-4 flex items-center gap-2.5">
        <span className="flex size-8 items-center justify-center rounded-full bg-blue-50 text-blue-600">
          <Film className="size-4" />
        </span>
        <h2 className="text-lg font-bold text-slate-900">ویدیوهای محصول</h2>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
          {toPersianDigits(items.length)}
        </span>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.map((item, index) => (
          <button
            key={item.ProductMediaId}
            type="button"
            onClick={() => openAt(index)}
            className="group relative h-28 w-44 shrink-0 overflow-hidden rounded-2xl bg-gradient-to-br from-slate-800 via-slate-900 to-slate-950 text-start shadow-sm ring-1 ring-black/5 transition duration-300 hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(42,134,254,0.35),transparent_55%)]" />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="flex size-11 items-center justify-center rounded-full bg-white/95 text-blue-600 shadow-md transition duration-300 group-hover:scale-110">
                <Play className="size-5 fill-current ps-0.5" />
              </span>
            </div>
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-3 pt-8 pb-2.5">
              <p className="truncate text-xs font-medium text-white">
                {item.title}
              </p>
              <p className="text-[10px] text-white/65">
                ویدیو {toPersianDigits(index + 1)}
              </p>
            </div>
          </button>
        ))}
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="پخش ویدیو"
          onClick={() => setOpen(false)}
        >
          <div
            className="relative w-full max-w-3xl overflow-hidden rounded-3xl bg-slate-950 shadow-2xl ring-1 ring-white/10"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">
                  {current.title}
                </p>
                {hasMultiple && (
                  <p className="text-[11px] text-slate-400">
                    {toPersianDigits(active + 1)} از{" "}
                    {toPersianDigits(items.length)}
                  </p>
                )}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="shrink-0 text-white hover:bg-white/10"
                onClick={() => setOpen(false)}
                aria-label="بستن"
              >
                <X className="size-5" />
              </Button>
            </div>

            <div className="relative bg-black">
              <div className="mx-auto aspect-video max-h-[70vh]">
                <video
                  key={current.ProductMediaId}
                  controls
                  autoPlay
                  preload="metadata"
                  className="h-full w-full object-contain"
                  src={current.src}
                >
                  مرورگر شما از پخش ویدیو پشتیبانی نمی‌کند.
                </video>
              </div>

              {hasMultiple && (
                <>
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full bg-white/90 shadow"
                    onClick={goPrev}
                    aria-label="ویدیو قبلی"
                  >
                    <ChevronRight className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="icon"
                    className="absolute top-1/2 left-3 -translate-y-1/2 rounded-full bg-white/90 shadow"
                    onClick={goNext}
                    aria-label="ویدیو بعدی"
                  >
                    <ChevronLeft className="size-4" />
                  </Button>
                </>
              )}
            </div>

            {hasMultiple && (
              <div className="flex gap-2 overflow-x-auto border-t border-white/10 bg-slate-900/80 px-4 py-3">
                {items.map((item, index) => {
                  const isActive = index === active;
                  return (
                    <button
                      key={item.ProductMediaId}
                      type="button"
                      onClick={() => setActive(index)}
                      className={cn(
                        "flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition",
                        isActive
                          ? "bg-blue-600 text-white"
                          : "bg-white/10 text-slate-300 hover:bg-white/15",
                      )}
                    >
                      <Play className="size-3 fill-current" />
                      {toPersianDigits(index + 1)}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
