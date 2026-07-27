"use client";

import type { ReactNode } from "react";
import { useMemo, useRef, useState, type DragEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Film,
  ImagePlus,
  Images,
  Loader2,
  Trash2,
  UploadCloud,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getErrorMessage } from "@/lib/api-client";
import { resolveMediaUrl, toPersianDigits } from "@/lib/format";
import { cn } from "@/lib/utils";
import { mediaService } from "@/services/media.service";

const IMAGE_MEDIA_TYPE_ID = 1;
const VIDEO_MEDIA_TYPE_ID = 2;

interface ProductMediaPanelProps {
  productId: number;
}

export function ProductMediaPanel({ productId }: ProductMediaPanelProps) {
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [mediaTypeId, setMediaTypeId] = useState(IMAGE_MEDIA_TYPE_ID);
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [galleryTab, setGalleryTab] = useState<"images" | "videos">("images");

  const mediaQuery = useQuery({
    queryKey: ["admin-product-media", productId],
    queryFn: async () => {
      const [imageRes, videoRes] = await Promise.all([
        mediaService.getImages(productId),
        mediaService.getVideos(productId),
      ]);
      return {
        images: imageRes.Item ?? [],
        videos: videoRes.Item ?? [],
      };
    },
  });

  const images = useMemo(
    () =>
      (mediaQuery.data?.images ?? [])
        .slice()
        .sort((a, b) => a.DisplayOrder - b.DisplayOrder),
    [mediaQuery.data?.images],
  );

  const videos = useMemo(
    () =>
      (mediaQuery.data?.videos ?? [])
        .slice()
        .sort((a, b) => a.DisplayOrder - b.DisplayOrder),
    [mediaQuery.data?.videos],
  );

  function clearSelection() {
    setFile(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  function selectFile(next: File | null) {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setFile(next);
    setPreviewUrl(next ? URL.createObjectURL(next) : null);
  }

  async function invalidateMedia() {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ["admin-product-media", productId],
      }),
      queryClient.invalidateQueries({
        queryKey: ["product", productId, "images"],
      }),
      queryClient.invalidateQueries({
        queryKey: ["product", productId, "videos"],
      }),
    ]);
  }

  const removeMutation = useMutation({
    mutationFn: (mediaId: number) => mediaService.remove(mediaId),
    onSuccess: async (res) => {
      if (!res.Success) throw new Error(res.Message ?? "حذف رسانه ناموفق بود");
      toast.success("رسانه حذف شد");
      await invalidateMedia();
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  async function handleUpload() {
    if (!file) {
      toast.error("ابتدا یک فایل انتخاب کنید");
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("ProductId", String(productId));
      formData.append("MediaTypeId", String(mediaTypeId));
      formData.append("IsConfirmed", "true");
      formData.append("FileStream", file);

      const res = await mediaService.upload(formData);
      if (!res.Success) throw new Error(res.Message ?? "بارگذاری ناموفق بود");
      toast.success(
        mediaTypeId === VIDEO_MEDIA_TYPE_ID
          ? "ویدیو با موفقیت بارگذاری شد"
          : "تصویر با موفقیت بارگذاری شد",
      );
      clearSelection();
      setGalleryTab(mediaTypeId === VIDEO_MEDIA_TYPE_ID ? "videos" : "images");
      await invalidateMedia();
    } catch (error) {
      toast.error(getErrorMessage(error, "بارگذاری ناموفق بود"));
    } finally {
      setUploading(false);
    }
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const dropped = event.dataTransfer.files?.[0];
    if (dropped) selectFile(dropped);
  }

  const isVideo = mediaTypeId === VIDEO_MEDIA_TYPE_ID;

  return (
    <div className="space-y-8">
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-b from-slate-50 to-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">بارگذاری رسانه جدید</h3>
            <p className="mt-0.5 text-sm text-slate-500">
              فایل را بکشید و رها کنید یا از دکمه انتخاب استفاده کنید.
            </p>
          </div>
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => {
                setMediaTypeId(IMAGE_MEDIA_TYPE_ID);
                clearSelection();
              }}
              className={cn(
                "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition",
                !isVideo
                  ? "bg-white text-blue-700 shadow-sm"
                  : "text-slate-500 hover:text-slate-800",
              )}
            >
              <Images className="size-4" />
              تصویر
            </button>
            <button
              type="button"
              onClick={() => {
                setMediaTypeId(VIDEO_MEDIA_TYPE_ID);
                clearSelection();
              }}
              className={cn(
                "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition",
                isVideo
                  ? "bg-white text-blue-700 shadow-sm"
                  : "text-slate-500 hover:text-slate-800",
              )}
            >
              <Film className="size-4" />
              ویدیو
            </button>
          </div>
        </div>

        <div className="grid gap-5 p-5 lg:grid-cols-[1.4fr_1fr]">
          <div
            role="button"
            tabIndex={0}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                inputRef.current?.click();
              }
            }}
            onClick={() => inputRef.current?.click()}
            onDragEnter={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={(event) => {
              event.preventDefault();
              setDragging(false);
            }}
            onDrop={onDrop}
            className={cn(
              "flex min-h-[220px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition",
              dragging
                ? "border-blue-500 bg-blue-50"
                : "border-slate-200 bg-white hover:border-blue-300 hover:bg-blue-50/40",
            )}
          >
            <div className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-blue-100 text-blue-600">
              <UploadCloud className="size-8" />
            </div>
            <p className="text-base font-semibold text-slate-800">
              {isVideo ? "ویدیو را اینجا رها کنید" : "تصویر را اینجا رها کنید"}
            </p>
            <p className="mt-2 max-w-sm text-sm text-slate-500">
              {isVideo
                ? "فرمت‌های مجاز: MP4، WebM، MOV"
                : "فرمت‌های مجاز: JPG، PNG، WEBP"}
            </p>
            <Button
              type="button"
              variant="outline"
              className="mt-5"
              onClick={(event) => {
                event.stopPropagation();
                inputRef.current?.click();
              }}
            >
              انتخاب فایل از سیستم
            </Button>
            <input
              ref={inputRef}
              type="file"
              className="hidden"
              accept={
                isVideo
                  ? "video/mp4,video/webm,video/quicktime"
                  : "image/jpeg,image/png,image/webp,image/jpg"
              }
              onChange={(event) => selectFile(event.target.files?.[0] ?? null)}
            />
          </div>

          <div className="flex min-h-[220px] flex-col rounded-2xl border border-slate-200 bg-white p-4">
            <p className="mb-3 text-sm font-semibold text-slate-700">پیش‌نمایش</p>
            {file && previewUrl ? (
              <div className="flex flex-1 flex-col">
                <div className="relative flex flex-1 items-center justify-center overflow-hidden rounded-xl bg-slate-100">
                  {isVideo ? (
                    <video
                      src={previewUrl}
                      controls
                      className="max-h-48 w-full object-contain"
                    />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={previewUrl}
                      alt="پیش‌نمایش"
                      className="max-h-48 w-full object-contain"
                    />
                  )}
                </div>
                <p className="mt-3 truncate text-xs text-slate-500" title={file.name}>
                  {file.name} · {(file.size / 1024 / 1024).toFixed(2)} MB
                </p>
                <div className="mt-4 flex gap-2">
                  <Button
                    type="button"
                    className="flex-1"
                    disabled={uploading}
                    onClick={handleUpload}
                  >
                    {uploading ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : isVideo ? (
                      <Film className="size-4" />
                    ) : (
                      <ImagePlus className="size-4" />
                    )}
                    بارگذاری {isVideo ? "ویدیو" : "تصویر"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={uploading}
                    onClick={clearSelection}
                  >
                    حذف
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center rounded-xl bg-slate-50 text-slate-400">
                {isVideo ? (
                  <Film className="mb-2 size-10 opacity-40" />
                ) : (
                  <Images className="mb-2 size-10 opacity-40" />
                )}
                <p className="text-sm">هنوز فایلی انتخاب نشده</p>
              </div>
            )}
          </div>
        </div>
      </section>

      <section>
        <Tabs
          value={galleryTab}
          onValueChange={(value) => setGalleryTab(value as "images" | "videos")}
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <TabsList className="h-11 rounded-xl p-1">
              <TabsTrigger value="images" className="gap-2 rounded-lg px-4">
                <Images className="size-4" />
                گالری تصاویر
                <Badge variant="secondary" className="rounded-full">
                  {toPersianDigits(images.length)}
                </Badge>
              </TabsTrigger>
              <TabsTrigger value="videos" className="gap-2 rounded-lg px-4">
                <Film className="size-4" />
                ویدیوها
                <Badge variant="secondary" className="rounded-full">
                  {toPersianDigits(videos.length)}
                </Badge>
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="images">
            {mediaQuery.isLoading ? (
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="aspect-square w-full rounded-2xl" />
                ))}
              </div>
            ) : images.length === 0 ? (
              <EmptyMediaState
                icon={<Images className="size-10" />}
                title="گالری خالی است"
                description="اولین تصویر محصول را بارگذاری کنید تا در فروشگاه نمایش داده شود."
              />
            ) : (
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
                {images.map((media, index) => (
                  <article
                    key={media.ProductMediaId}
                    className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={resolveMediaUrl(media.Url)}
                      alt={media.FileName ?? "تصویر محصول"}
                      className="aspect-square w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                    <div className="absolute inset-x-0 top-0 flex items-start justify-between p-2.5">
                      <Badge className="bg-black/55 text-white hover:bg-black/55">
                        #{toPersianDigits(index + 1)}
                      </Badge>
                      <Badge
                        variant={media.IsConfirmed ? "default" : "secondary"}
                        className="text-[10px]"
                      >
                        {media.IsConfirmed ? "تأیید شده" : "در انتظار"}
                      </Badge>
                    </div>
                    <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-gradient-to-t from-black/75 to-transparent px-3 pt-8 pb-3">
                      <p className="truncate text-xs text-white/90">
                        {media.FileName ?? "بدون نام"}
                      </p>
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="destructive"
                        disabled={removeMutation.isPending}
                        onClick={() => removeMutation.mutate(media.ProductMediaId)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="videos">
            {mediaQuery.isLoading ? (
              <div className="grid gap-4 md:grid-cols-2">
                <Skeleton className="aspect-video w-full rounded-2xl" />
                <Skeleton className="aspect-video w-full rounded-2xl" />
              </div>
            ) : videos.length === 0 ? (
              <EmptyMediaState
                icon={<Film className="size-10" />}
                title="ویدیویی ثبت نشده"
                description="ویدیوهای معرفی محصول اینجا نمایش داده می‌شوند."
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {videos.map((media, index) => (
                  <article
                    key={media.ProductMediaId}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 shadow-sm"
                  >
                    <video
                      controls
                      preload="metadata"
                      className="aspect-video w-full object-contain"
                      src={resolveMediaUrl(media.Url)}
                    />
                    <div className="flex items-center justify-between gap-3 border-t border-white/10 bg-slate-900 px-4 py-3">
                      <div className="min-w-0">
                        <p className="text-xs text-slate-400">
                          ویدیو {toPersianDigits(index + 1)}
                        </p>
                        <p className="truncate text-sm text-slate-200">
                          {media.FileName ?? `ویدیو #${media.ProductMediaId}`}
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="icon-sm"
                        variant="destructive"
                        disabled={removeMutation.isPending}
                        onClick={() => removeMutation.mutate(media.ProductMediaId)}
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </section>
    </div>
  );
}

function EmptyMediaState({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/80 px-6 py-16 text-center">
      <div className="mb-3 text-slate-300">{icon}</div>
      <p className="text-base font-semibold text-slate-700">{title}</p>
      <p className="mt-1 max-w-md text-sm text-slate-500">{description}</p>
    </div>
  );
}
