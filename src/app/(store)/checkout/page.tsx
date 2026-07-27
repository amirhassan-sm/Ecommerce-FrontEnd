"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { AlertTriangle, ArrowLeft, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Skeleton } from "@/components/ui/skeleton";
import { ProtectedRoute } from "@/components/shared/protected-route";
import { useAppDispatch, useAppSelector } from "@/hooks/use-store";
import { cartLinesToBasketItems, clearCart, enrichCart } from "@/store/cart-slice";
import { useAuth } from "@/providers/auth-provider";
import { orderService } from "@/services/order.service";
import { getErrorMessage } from "@/lib/api-client";
import { formatPrice, toPersianDigits } from "@/lib/format";

const checkoutSchema = z.object({
  CustomerName: z
    .string()
    .trim()
    .min(3, "نام و نام خانوادگی را کامل وارد کنید"),
  Phone: z
    .string()
    .trim()
    .regex(/^09\d{9}$/, "شماره موبایل باید به‌صورت ۰۹xxxxxxxxx باشد"),
  Province: z.string().trim().min(2, "استان را وارد کنید"),
  City: z.string().trim().min(2, "شهر را وارد کنید"),
  Street: z.string().trim().optional(),
});

type CheckoutFormValues = z.infer<typeof checkoutSchema>;

function CheckoutForm() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { user } = useAuth();
  const { items, enrichedItems, summary, status, hydrated } = useAppSelector(
    (s) => s.cart,
  );

  useEffect(() => {
    if (!hydrated) return;
    void dispatch(enrichCart());
  }, [dispatch, hydrated]);

  const displayItems =
    enrichedItems.length > 0 ? enrichedItems : cartLinesToBasketItems(items);
  const displaySummary = summary ?? {
    TotalPrice: displayItems.reduce((sum, item) => sum + item.LineTotal, 0),
    totalProductQuantity: displayItems.reduce(
      (sum, item) => sum + item.Quantity,
      0,
    ),
  };

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutFormValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: {
      CustomerName:
        [user?.Firstname, user?.Lastname].filter(Boolean).join(" ") || "",
      Phone: "",
      Province: "",
      City: "",
      Street: "",
    },
  });

  const isLoading = !hydrated || (status === "loading" && !displayItems.length);
  const unavailableItems = displayItems.filter((item) => !item.IsAvailable);
  const canSubmit = displayItems.length > 0 && unavailableItems.length === 0;

  async function onSubmit(values: CheckoutFormValues) {
    if (!canSubmit) return;

    try {
      const result = await orderService.register({
        UserId: user?.UserId ?? null,
        CustomerName: values.CustomerName,
        Phone: values.Phone,
        Province: values.Province,
        City: values.City,
        Street: values.Street || null,
        basketItem: displayItems.map((item) => ({
          ProductId: item.ProductId,
          Quantity: item.Quantity,
        })),
      });

      if (!result.Success || !result.Item) {
        toast.error(result.Message ?? "ثبت سفارش ناموفق بود");
        return;
      }

      dispatch(clearCart());
      toast.success("سفارش شما با موفقیت ثبت شد");
      router.push(`/orders/${result.Item.OrderId}`);
    } catch (error) {
      toast.error(getErrorMessage(error, "ثبت سفارش ناموفق بود"));
    }
  }

  if (isLoading) {
    return (
      <div className="container-page py-10">
        <Skeleton className="mb-8 h-8 w-48" />
        <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
          <Skeleton className="h-96 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (!displayItems.length) {
    return (
      <div className="container-page py-16 text-center">
        <p className="text-slate-600">سبد خرید شما خالی است.</p>
        <Button
          className="mt-5 rounded-xl"
          nativeButton={false}
          render={<Link href="/products" />}
        >
          مشاهده محصولات
        </Button>
      </div>
    );
  }

  return (
    <div className="container-page py-10">
      <h1 className="mb-2 text-2xl font-black text-slate-900 md:text-3xl">
        تکمیل خرید
      </h1>
      <p className="mb-8 text-sm text-slate-500">
        اطلاعات ارسال سفارش را با دقت تکمیل کنید.
      </p>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="grid gap-8 lg:grid-cols-[1fr_340px]"
      >
        <div className="space-y-6 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 text-slate-800">
            <MapPin className="size-5 text-blue-600" />
            <h2 className="font-bold">آدرس گیرنده</h2>
          </div>

          {unavailableItems.length > 0 && (
            <Alert variant="destructive" className="rounded-2xl">
              <AlertTriangle />
              <AlertTitle>امکان ثبت سفارش وجود ندارد</AlertTitle>
              <AlertDescription>
                برخی از کالاهای سبد خرید ناموجود هستند. لطفاً قبل از ادامه، به{" "}
                <Link href="/cart" className="underline">
                  سبد خرید
                </Link>{" "}
                بازگردید و آن‌ها را اصلاح کنید.
              </AlertDescription>
            </Alert>
          )}

          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="CustomerName">نام و نام خانوادگی</Label>
              <Input
                id="CustomerName"
                className="h-11 rounded-xl"
                placeholder="مثلاً علی محمدی"
                {...register("CustomerName")}
              />
              {errors.CustomerName && (
                <p className="text-xs text-red-600">
                  {errors.CustomerName.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="Phone">شماره موبایل</Label>
              <Input
                id="Phone"
                dir="ltr"
                className="h-11 rounded-xl text-right"
                placeholder="09xxxxxxxxx"
                {...register("Phone")}
              />
              {errors.Phone && (
                <p className="text-xs text-red-600">{errors.Phone.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="Province">استان</Label>
              <Input
                id="Province"
                className="h-11 rounded-xl"
                placeholder="مثلاً تهران"
                {...register("Province")}
              />
              {errors.Province && (
                <p className="text-xs text-red-600">{errors.Province.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="City">شهر</Label>
              <Input
                id="City"
                className="h-11 rounded-xl"
                placeholder="مثلاً تهران"
                {...register("City")}
              />
              {errors.City && (
                <p className="text-xs text-red-600">{errors.City.message}</p>
              )}
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="Street">آدرس کامل (خیابان، پلاک، واحد)</Label>
              <Textarea
                id="Street"
                className="min-h-24 rounded-xl"
                placeholder="آدرس دقیق برای تحویل سفارش..."
                {...register("Street")}
              />
            </div>
          </div>
        </div>

        <div className="h-fit space-y-5 rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <h2 className="font-bold text-slate-800">خلاصه سفارش</h2>

          <div className="max-h-64 space-y-3 overflow-y-auto pl-1">
            {displayItems.map((item) => (
              <div key={item.ProductId} className="flex items-center gap-3 text-sm">
                <span className="line-clamp-1 flex-1 text-slate-600">
                  {item.ProductName}
                  <span className="text-slate-400"> × {toPersianDigits(item.Quantity)}</span>
                </span>
                <span className="font-semibold text-slate-800">
                  {formatPrice(item.LineTotal)}
                </span>
              </div>
            ))}
          </div>

          <Separator />

          <div className="flex items-center justify-between text-base font-bold text-slate-900">
            <span>مبلغ قابل پرداخت</span>
            <span className="text-blue-600">
              {formatPrice(displaySummary.TotalPrice ?? 0)}
            </span>
          </div>

          <Button
            type="submit"
            size="lg"
            className="w-full rounded-xl"
            disabled={!canSubmit || isSubmitting}
          >
            {isSubmitting ? "در حال ثبت سفارش..." : "ثبت نهایی سفارش"}
          </Button>

          <Button
            variant="ghost"
            className="w-full gap-2"
            nativeButton={false}
            render={<Link href="/cart" />}
          >
            <ArrowLeft className="size-4" />
            بازگشت به سبد خرید
          </Button>
        </div>
      </form>
    </div>
  );
}

export default function CheckoutPage() {
  return (
    <ProtectedRoute>
      <CheckoutForm />
    </ProtectedRoute>
  );
}
