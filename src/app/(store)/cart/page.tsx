"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowLeft,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { useAppDispatch, useAppSelector } from "@/hooks/use-store";
import {
  cartLinesToBasketItems,
  enrichCart,
  removeFromCart,
  updateCartQuantity,
} from "@/store/cart-slice";
import { formatPrice, resolveMediaUrl, toPersianDigits } from "@/lib/format";
import type { BasketListItemDto } from "@/types/api";

function CartLineRow({ item }: { item: BasketListItemDto }) {
  const dispatch = useAppDispatch();
  const [pending, setPending] = useState(false);

  async function changeQuantity(nextQuantity: number) {
    setPending(true);
    try {
      await dispatch(
        updateCartQuantity({ productId: item.ProductId, quantity: nextQuantity }),
      ).unwrap();
    } catch (error) {
      toast.error(typeof error === "string" ? error : "موجودی کافی نیست");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
      <Link
        href={`/products/${item.ProductId}`}
        className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-50"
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
        <p className="mt-1 text-sm text-slate-500">{formatPrice(item.UnitPrice)}</p>
        {!item.IsAvailable && (
          <p className="mt-1 flex items-center gap-1 text-xs font-medium text-red-600">
            <AlertTriangle className="size-3.5" />
            این کالا در حال حاضر ناموجود است
          </p>
        )}
      </div>

      <div className="flex items-center gap-3">
        <div className="flex items-center rounded-xl border border-slate-200">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={pending || item.Quantity >= item.AvailableProductCount}
            onClick={() => changeQuantity(item.Quantity + 1)}
            aria-label="افزایش تعداد"
          >
            <Plus className="size-4" />
          </Button>
          <span className="w-10 text-center text-sm font-bold">
            {toPersianDigits(item.Quantity)}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            disabled={pending}
            onClick={() => changeQuantity(item.Quantity - 1)}
            aria-label="کاهش تعداد"
          >
            <Minus className="size-4" />
          </Button>
        </div>

        <p className="w-28 text-left font-bold text-slate-800">
          {formatPrice(item.LineTotal)}
        </p>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="text-red-500 hover:bg-red-50 hover:text-red-600"
          onClick={() => dispatch(removeFromCart(item.ProductId))}
          aria-label="حذف از سبد خرید"
        >
          <Trash2 className="size-4" />
        </Button>
      </div>
    </div>
  );
}

function CartRowSkeleton() {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
      <Skeleton className="h-20 w-20 rounded-xl" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-3 w-1/4" />
      </div>
      <Skeleton className="h-10 w-24 rounded-xl" />
    </div>
  );
}

export default function CartPage() {
  const dispatch = useAppDispatch();
  const { items, enrichedItems, summary, status, hydrated } = useAppSelector(
    (s) => s.cart,
  );

  useEffect(() => {
    if (!hydrated) return;
    void dispatch(enrichCart());
  }, [dispatch, hydrated, items.length]);

  const displayItems =
    enrichedItems.length > 0 ? enrichedItems : cartLinesToBasketItems(items);

  const displaySummary = summary ?? {
    TotalPrice: displayItems.reduce((sum, item) => sum + item.LineTotal, 0),
    totalProductQuantity: displayItems.reduce(
      (sum, item) => sum + item.Quantity,
      0,
    ),
  };

  const isLoading = !hydrated || (status === "loading" && !displayItems.length);
  const hasItems = displayItems.length > 0;
  const unavailableItems = displayItems.filter((item) => !item.IsAvailable);

  return (
    <div className="container-page py-10">
      <h1 className="mb-8 text-2xl font-black text-slate-900 md:text-3xl">
        سبد خرید
      </h1>

      {isLoading ? (
        <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <CartRowSkeleton key={i} />
            ))}
          </div>
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      ) : !hasItems ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-20 text-center">
          <ShoppingBag className="mx-auto mb-4 size-12 text-slate-300" />
          <p className="text-slate-600">سبد خرید شما خالی است.</p>
          <Button
            className="mt-5 rounded-xl"
            nativeButton={false}
            render={<Link href="/products" />}
          >
            مشاهده محصولات
          </Button>
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
          <div className="space-y-4">
            {unavailableItems.length > 0 && (
              <Alert variant="destructive" className="rounded-2xl">
                <AlertTriangle />
                <AlertTitle>برخی از کالاهای سبد شما ناموجود شده‌اند</AlertTitle>
                <AlertDescription>
                  برای تکمیل خرید، لطفاً این کالاها را از سبد حذف کنید یا تعداد آن‌ها
                  را اصلاح نمایید.
                </AlertDescription>
              </Alert>
            )}

            {displayItems.map((item) => (
              <CartLineRow key={item.ProductId} item={item} />
            ))}

            <Button
              variant="ghost"
              className="gap-2"
              nativeButton={false}
              render={<Link href="/products" />}
            >
              <ArrowLeft className="size-4" />
              ادامه خرید
            </Button>
          </div>

          <div className="h-fit rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
            <h2 className="mb-5 font-bold text-slate-800">خلاصه سفارش</h2>
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between text-slate-500">
                <span>تعداد کالاها</span>
                <span className="font-medium text-slate-700">
                  {toPersianDigits(displaySummary.totalProductQuantity ?? 0)}
                </span>
              </div>
              <Separator />
              <div className="flex items-center justify-between text-base font-bold text-slate-900">
                <span>مبلغ قابل پرداخت</span>
                <span className="text-blue-600">
                  {formatPrice(displaySummary.TotalPrice ?? 0)}
                </span>
              </div>
            </div>

            {unavailableItems.length === displayItems.length ? (
              <Button size="lg" className="mt-6 w-full rounded-xl" disabled>
                ادامه فرآیند خرید
              </Button>
            ) : (
              <Button
                size="lg"
                className="mt-6 w-full rounded-xl"
                nativeButton={false}
                render={<Link href="/checkout" />}
              >
                ادامه فرآیند خرید
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
