"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Info, Loader2, Search, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { orderService } from "@/services/order.service";
import { getErrorMessage } from "@/lib/api-client";
import { formatDate, formatPrice, orderStatusLabel, toPersianDigits } from "@/lib/format";
import { isDemoMode } from "@/lib/demo-mode";

export default function AdminOrdersPage() {
  const [orderIdInput, setOrderIdInput] = useState("");
  const [activeOrderId, setActiveOrderId] = useState<number | null>(null);
  const queryClient = useQueryClient();

  const orderQuery = useQuery({
    queryKey: ["admin-order", activeOrderId],
    queryFn: async () => {
      const res = await orderService.getById(activeOrderId as number);
      if (!res.Success || !res.Item) {
        throw new Error(res.Message ?? "سفارش یافت نشد");
      }
      return res.Item;
    },
    enabled: activeOrderId != null,
    retry: false,
  });

  const cancelMutation = useMutation({
    mutationFn: (orderId: number) => orderService.cancel(orderId),
    onSuccess: async (res) => {
      if (!res.Success) throw new Error(res.Message ?? "لغو سفارش ناموفق بود");
      toast.success("سفارش با موفقیت لغو شد");
      await queryClient.invalidateQueries({ queryKey: ["admin-order", activeOrderId] });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  function handleLookup(event: FormEvent) {
    event.preventDefault();
    const id = Number(orderIdInput);
    if (!Number.isInteger(id) || id <= 0) {
      toast.error("شناسه سفارش نامعتبر است");
      return;
    }
    setActiveOrderId(id);
  }

  const order = orderQuery.data;
  const isCancelled = order?.Status?.toLowerCase() === "cancelled";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">سفارش‌ها</h1>
        <p className="mt-1 text-sm text-slate-500">
          پیگیری و مدیریت سفارش‌های ثبت‌شده در فروشگاه
        </p>
      </div>

      <Alert>
        <Info />
        <AlertTitle>نکته مدیریتی</AlertTitle>
        <AlertDescription>
          فهرست «سفارش‌های من» مخصوص هر کاربر است و برای ادمین در دسترس نیست. برای
          بررسی یک سفارش خاص، شناسه سفارش را در کادر زیر وارد کنید.
          {isDemoMode() ? " در حالت دمو سفارش‌های نمونه ۱۰۰۱ و ۱۰۰۲ وجود دارند." : ""}
        </AlertDescription>
      </Alert>

      <form
        onSubmit={handleLookup}
        className="flex flex-col gap-3 rounded-xl border border-slate-100 bg-white p-4 sm:flex-row sm:items-end"
      >
        <div className="flex-1">
          <Label htmlFor="orderId" className="mb-1.5">
            شناسه سفارش
          </Label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              id="orderId"
              type="number"
              value={orderIdInput}
              onChange={(event) => setOrderIdInput(event.target.value)}
              placeholder="مثلاً ۱۰۲۵"
              className="pr-8"
            />
          </div>
        </div>
        <Button type="submit" disabled={orderQuery.isFetching}>
          {orderQuery.isFetching && <Loader2 className="size-4 animate-spin" />}
          جستجوی سفارش
        </Button>
      </form>

      {activeOrderId != null && (
        <>
          {orderQuery.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-40 w-full" />
            </div>
          ) : orderQuery.isError || !order ? (
            <Alert variant="destructive">
              <XCircle />
              <AlertTitle>یافت نشد</AlertTitle>
              <AlertDescription>
                {getErrorMessage(orderQuery.error, "سفارشی با این شناسه یافت نشد")}
              </AlertDescription>
            </Alert>
          ) : (
            <Card>
              <CardHeader className="flex-row items-center justify-between">
                <div>
                  <CardTitle>سفارش شماره {toPersianDigits(order.OrderId)}</CardTitle>
                  <p className="mt-1 text-sm text-slate-500">
                    ثبت‌شده در {formatDate(order.OrderDate)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={isCancelled ? "destructive" : "default"}>
                    {orderStatusLabel(order.Status)}
                  </Badge>
                  {!isCancelled && (
                    <ConfirmDialog
                      trigger={
                        <Button variant="destructive" size="sm">
                          <XCircle className="size-4" />
                          لغو سفارش
                        </Button>
                      }
                      title="لغو سفارش"
                      description="آیا از لغو این سفارش مطمئن هستید؟"
                      onConfirm={async () => {
                        await cancelMutation.mutateAsync(order.OrderId);
                      }}
                    />
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>محصول</TableHead>
                      <TableHead>قیمت واحد</TableHead>
                      <TableHead>تعداد</TableHead>
                      <TableHead>جمع</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {order.Items.map((item) => (
                      <TableRow key={item.ProductId}>
                        <TableCell className="font-medium text-slate-800">
                          {item.ProductName}
                        </TableCell>
                        <TableCell className="text-slate-600">
                          {formatPrice(item.UnitPrice)}
                        </TableCell>
                        <TableCell className="text-slate-600">
                          {toPersianDigits(item.Quantity)}
                        </TableCell>
                        <TableCell className="text-slate-600">
                          {formatPrice(item.LineTotal)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <div className="flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="text-sm text-slate-500">
                    تعداد کل: {toPersianDigits(order.Summery.totalProductQuantity)}
                  </span>
                  <span className="text-lg font-bold text-slate-900">
                    مبلغ کل: {formatPrice(order.Summery.TotalPrice)}
                  </span>
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
