"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Eye, EyeOff, LockKeyhole, LogIn, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/providers/auth-provider";
import { getErrorMessage } from "@/lib/api-client";

const loginSchema = z.object({
  UserName: z.string().trim().min(3, "نام کاربری را وارد کنید"),
  Password: z.string().min(4, "رمز عبور باید حداقل ۴ کاراکتر باشد"),
});

type LoginFormValues = z.infer<typeof loginSchema>;

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { UserName: "", Password: "" },
  });

  async function onSubmit(values: LoginFormValues) {
    setServerError(null);
    try {
      await login(values);
      toast.success("خوش آمدید!");
      router.push(searchParams.get("redirect") || "/");
    } catch (error) {
      const message = getErrorMessage(error, "ورود ناموفق بود");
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
              <LogIn className="size-6" />
            </div>
            <h1 className="text-xl font-bold text-slate-900">ورود به حساب کاربری</h1>
            <p className="mt-1 text-sm text-slate-500">
              خوشحالیم که دوباره برگشتید
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {serverError && (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-center text-sm text-red-600">
                {serverError}
              </p>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="UserName">نام کاربری</Label>
              <div className="relative">
                <UserRound className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="UserName"
                  className="h-11 rounded-xl pr-10"
                  placeholder="نام کاربری خود را وارد کنید"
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
                  type={showPassword ? "text" : "password"}
                  className="h-11 rounded-xl pr-10 pl-10"
                  placeholder="رمز عبور"
                  autoComplete="current-password"
                  {...register("Password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute top-1/2 left-3 -translate-y-1/2 rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                  aria-label={showPassword ? "مخفی کردن رمز عبور" : "نمایش رمز عبور"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
              {errors.Password && (
                <p className="text-xs text-red-600">{errors.Password.message}</p>
              )}
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full rounded-xl"
              disabled={isSubmitting}
            >
              {isSubmitting ? "در حال ورود..." : "ورود"}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            هنوز حساب کاربری ندارید؟{" "}
            <Link href="/register" className="font-semibold text-blue-600 hover:underline">
              ثبت‌نام کنید
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
