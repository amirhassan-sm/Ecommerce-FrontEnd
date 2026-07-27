"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ClipboardList, ChevronLeft } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProtectedRoute } from "@/components/shared/protected-route";
import { orderService } from "@/services/order.service";
import { formatDate, formatPrice, orderStatusLabel, toPersianDigits } from "@/lib/format";
import { cn } from "@/lib/utils";

function statusBadgeClass(status: string): string {
  const normalized = status.toLowerCase();
  if (normalized.includes("cancel")) return "bg-red-100 text-red-700 hover:bg-red-100";
  if (normalized.includes("confirm"))
    return "bg-emerald-100 text-emerald-700 hover:bg-emerald-100";
  return "bg-amber-100 text-amber-700 hover:bg-amber-100";
}

function OrdersList() {
  const ordersQuery = useQuery({
    queryKey: ["orders", "my"],
    queryFn: async () => {
      const res = await orderService.getMyOrders();
      if (!res.Success) throw new Error(res.Message ?? "دریافت سفارش‌ها ناموفق بود");
      return res.Item ?? [];
    },
  });

  return (
    <div className="container-page py-10">
      <h1 className="mb-8 text-2xl font-black text-slate-900 md:text-3xl">
        سفارش‌های من
      </h1>

      {ordersQuery.isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-2xl" />
          ))}
        </div>
      )}

      {ordersQuery.isError && (
        <div className="rounded-2xl border border-red-100 bg-red-50 p-6 text-center text-sm text-red-600">
          خطا در دریافت سفارش‌ها. لطفاً دوباره تلاش کنید.
        </div>
      )}

      {ordersQuery.data && !ordersQuery.data.length && (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-20 text-center">
          <ClipboardList className="mx-auto mb-4 size-12 text-slate-300" />
          <p className="text-slate-600">هنوز سفارشی ثبت نکرده‌اید.</p>
          <Button
            className="mt-5 rounded-xl"
            nativeButton={false}
            render={<Link href="/products" />}
          >
            مشاهده محصولات
          </Button>
        </div>
      )}

      <div className="space-y-3">
        {ordersQuery.data?.map((order) => (
          <Link
            key={order.OrderId}
            href={`/orders/${order.OrderId}`}
            className="flex flex-col gap-3 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:flex-row sm:items-center sm:justify-between"
          >
            <div>
              <p className="font-bold text-slate-900">
                سفارش #{toPersianDigits(order.OrderId)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {formatDate(order.OrderDate)}
              </p>
            </div>

            <div className="flex items-center gap-4">
              <Badge className={cn("shrink-0", statusBadgeClass(order.Status))}>
                {orderStatusLabel(order.Status)}
              </Badge>
              <p className="w-28 text-left font-bold text-blue-600">
                {formatPrice(order.TotalAmount)}
              </p>
              <ChevronLeft className="size-4 text-slate-300" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function OrdersPage() {
  return (
    <ProtectedRoute>
      <OrdersList />
    </ProtectedRoute>
  );
}
