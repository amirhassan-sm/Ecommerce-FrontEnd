"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ArrowRight, Ban, PackageSearch } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ProtectedRoute } from "@/components/shared/protected-route";
import { orderService } from "@/services/order.service";
import { getErrorMessage } from "@/lib/api-client";
import {
  formatDate,
  formatPrice,
  orderStatusLabel,
  resolveMediaUrl,
  toPersianDigits,
} from "@/lib/format";
import { cn } from "@/lib/utils";

function statusBadgeClass(status: string): string {
  const normalized = status.toLowerCase();
  if (normalized.includes("cancel")) return "bg-red-100 text-red-700 hover:bg-red-100";
  if (normalized.includes("confirm"))
    return "bg-emerald-100 text-emerald-700 hover:bg-emerald-100";
  return "bg-amber-100 text-amber-700 hover:bg-amber-100";
}

interface OrderDetailPageProps {
  params: Promise<{ id: string }>;
}

function OrderDetailContent({ orderId }: { orderId: number }) {
  const queryClient = useQueryClient();
  const [isCancelling, setIsCancelling] = useState(false);

  const orderQuery = useQuery({
    queryKey: ["order", orderId],
    queryFn: async () => {
      const res = await orderService.getById(orderId);
      if (!res.Success || !res.Item) {
        throw new Error(res.Message ?? "سفارش یافت نشد");
      }
      return res.Item;
    },
    enabled: Number.isFinite(orderId) && orderId > 0,
  });

  async function handleCancel() {
    setIsCancelling(true);
    try {
      const res = await orderService.cancel(orderId);
      if (!res.Success) {
        toast.error(res.Message ?? "لغو سفارش ناموفق بود");
        return;
      }
      toast.success("سفارش با موفقیت لغو شد");
      await queryClient.invalidateQueries({ queryKey: ["order", orderId] });
      await queryClient.invalidateQueries({ queryKey: ["orders", "my"] });
    } catch (error) {
      toast.error(getErrorMessage(error, "لغو سفارش ناموفق بود"));
    } finally {
      setIsCancelling(false);
    }
  }

  if (!Number.isFinite(orderId) || orderId <= 0) {
    return (
      <div className="container-page py-16 text-center">
        <p className="text-slate-600">شناسه سفارش نامعتبر است.</p>
        <Button
          variant="link"
          className="mt-2"
          nativeButton={false}
          render={<Link href="/orders" />}
        >
          بازگشت به سفارش‌ها
        </Button>
      </div>
    );
  }

  if (orderQuery.isLoading) {
    return (
      <div className="container-page py-10">
        <Skeleton className="mb-8 h-8 w-56" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  }

  if (orderQuery.isError || !orderQuery.data) {
    return (
      <div className="container-page py-16 text-center">
        <PackageSearch className="mx-auto mb-4 size-12 text-slate-300" />
        <p className="text-slate-600">این سفارش یافت نشد یا متعلق به شما نیست.</p>
        <Button
          variant="link"
          className="mt-2"
          nativeButton={false}
          render={<Link href="/orders" />}
        >
          بازگشت به سفارش‌ها
        </Button>
      </div>
    );
  }

  const order = orderQuery.data;
  const canCancel = !order.Status.toLowerCase().includes("cancel");

  return (
    <div className="container-page py-10">
      <Button
        variant="ghost"
        className="mb-4 gap-2"
        nativeButton={false}
        render={<Link href="/orders" />}
      >
        <ArrowRight className="size-4" />
        بازگشت به سفارش‌ها
      </Button>

      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 md:text-3xl">
            سفارش #{toPersianDigits(order.OrderId)}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            ثبت‌شده در {formatDate(order.OrderDate)}
          </p>
        </div>
        <Badge className={cn("px-3 py-1.5 text-sm", statusBadgeClass(order.Status))}>
          {orderStatusLabel(order.Status)}
        </Badge>
      </div>

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        <div className="space-y-4">
          {order.Items.map((item) => (
            <div
              key={item.ProductId}
              className="flex items-center gap-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm"
            >
              <Link
                href={`/products/${item.ProductId}`}
                className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-slate-50"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={resolveMediaUrl(item.ImageUrl)}
                  alt={item.ProductName}
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    e.currentTarget.src = "/placeholder-product.svg";
                  }}
                />
              </Link>
              <div className="min-w-0 flex-1">
                <Link
                  href={`/products/${item.ProductId}`}
                  className="line-clamp-1 font-semibold text-slate-800 hover:text-blue-600"
                >
                  {item.ProductName}
                </Link>
                <p className="mt-1 text-sm text-slate-500">
                  {formatPrice(item.UnitPrice)} × {toPersianDigits(item.Quantity)}
                </p>
              </div>
              <p className="font-bold text-slate-800">{formatPrice(item.LineTotal)}</p>
            </div>
          ))}
        </div>

        <div className="h-fit space-y-5 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <h2 className="font-bold text-slate-800">خلاصه سفارش</h2>
          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between text-slate-500">
              <span>تعداد کالاها</span>
              <span className="font-medium text-slate-700">
                {toPersianDigits(order.Summery.totalProductQuantity)}
              </span>
            </div>
            <Separator />
            <div className="flex items-center justify-between text-base font-bold text-slate-900">
              <span>مبلغ کل</span>
              <span className="text-blue-600">
                {formatPrice(order.Summery.TotalPrice)}
              </span>
            </div>
          </div>

          {canCancel && (
            <Button
              variant="destructive"
              className="w-full gap-2 rounded-xl"
              disabled={isCancelling}
              onClick={handleCancel}
            >
              <Ban className="size-4" />
              {isCancelling ? "در حال لغو..." : "لغو سفارش"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function OrderDetailPage({ params }: OrderDetailPageProps) {
  const { id } = use(params);
  const orderId = Number(id);

  return (
    <ProtectedRoute>
      <OrderDetailContent orderId={orderId} />
    </ProtectedRoute>
  );
}
