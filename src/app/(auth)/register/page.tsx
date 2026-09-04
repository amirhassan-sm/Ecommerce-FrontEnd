"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { LockKeyhole, UserPlus, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/providers/auth-provider";
import { getErrorMessage } from "@/lib/api-client";
import { PageLoader } from "@/components/shared/page-loader";

const registerSchema = z
  .object({
    FirstName: z.string().trim().min(2, "نام را وارد کنید"),
    lastName: z.string().trim().min(2, "نام خانوادگی را وارد کنید"),
    UserName: z.string().trim().min(3, "نام کاربری باید حداقل ۳ کاراکتر باشد"),
    Password: z.string().min(6, "رمز عبور باید حداقل ۶ کاراکتر باشد"),
    confirmPassword: z.string().min(6, "تکرار رمز عبور را وارد کنید"),
  })
  .refine((data) => data.Password === data.confirmPassword, {
    message: "رمز عبور و تکرار آن یکسان نیستند",
    path: ["confirmPassword"],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { register: registerUser } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      FirstName: "",
      lastName: "",
      UserName: "",
      Password: "",
      confirmPassword: "",
    },
  });

  async function onSubmit(values: RegisterFormValues) {
    setServerError(null);
    try {
      await registerUser({
        FirstName: values.FirstName,
        lastName: values.lastName,
        UserName: values.UserName,
        Password: values.Password,
      });
      toast.success("ثبت‌نام با موفقیت انجام شد");
      router.push(searchParams.get("redirect") || "/");
    } catch (error) {
      const message = getErrorMessage(error, "ثبت‌نام ناموفق بود");
      setServerError(message);
      toast.error(message);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-slate-50 to-blue-50 px-4 py-16">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <Link href="/" className="text-2xl font-black text-blue-600">
            فروشگاه من
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-8 shadow-lg">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <UserPlus className="size-6" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">ساخت حساب کاربری</h1>
            <p className="mt-1 text-sm text-slate-500">
              چند لحظه‌ای بیشتر تا شروع خرید فاصله دارید
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {serverError && (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-center text-sm text-red-600">
                {serverError}
              </p>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="FirstName">نام</Label>
                <Input
                  id="FirstName"
                  className="h-11 rounded-xl"
                  placeholder="نام"
                  {...register("FirstName")}
                />
                {errors.FirstName && (
                  <p className="text-xs text-red-600">{errors.FirstName.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="lastName">نام خانوادگی</Label>
                <Input
                  id="lastName"
                  className="h-11 rounded-xl"
                  placeholder="نام خانوادگی"
                  {...register("lastName")}
                />
                {errors.lastName && (
                  <p className="text-xs text-red-600">{errors.lastName.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="UserName">نام کاربری</Label>
              <div className="relative">
                <UserRound className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="UserName"
                  className="h-11 rounded-xl pr-10"
                  placeholder="یک نام کاربری منحصربه‌فرد"
                  {...register("UserName")}
                />
              </div>
              {errors.UserName && (
                <p className="text-xs text-red-600">{errors.UserName.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="Password">رمز عبور</Label>
              <div className="relative">
                <LockKeyhole className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="Password"
                  type="password"
                  className="h-11 rounded-xl pr-10"
                  placeholder="حداقل ۶ کاراکتر"
                  {...register("Password")}
                />
              </div>
              {errors.Password && (
                <p className="text-xs text-red-600">{errors.Password.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirmPassword">تکرار رمز عبور</Label>
              <div className="relative">
                <LockKeyhole className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="confirmPassword"
                  type="password"
                  className="h-11 rounded-xl pr-10"
                  placeholder="تکرار رمز عبور"
                  {...register("confirmPassword")}
                />
              </div>
              {errors.confirmPassword && (
                <p className="text-xs text-red-600">
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full rounded-xl"
              disabled={isSubmitting}
            >
              {isSubmitting ? "در حال ثبت‌نام..." : "ثبت‌نام"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            قبلاً ثبت‌نام کرده‌اید؟{" "}
            <Link href="/login" className="font-semibold text-blue-600 hover:underline">
              وارد شوید
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<PageLoader fullScreen />}>
      <RegisterForm />
    </Suspense>
  );
}
