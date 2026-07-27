"use client";

import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ClipboardList, KeyRound, ShieldCheck, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { ProtectedRoute } from "@/components/shared/protected-route";
import { useAuth } from "@/providers/auth-provider";
import { userService } from "@/services/user.service";
import { getErrorMessage } from "@/lib/api-client";

const profileSchema = z
  .object({
    UserName: z.string().trim().min(3, "نام کاربری باید حداقل ۳ کاراکتر باشد"),
    Firstname: z.string().trim().min(2, "نام را وارد کنید"),
    Lastname: z.string().trim().min(2, "نام خانوادگی را وارد کنید"),
    CurrentPassword: z.string().optional(),
    NewPassword: z.string().optional(),
  })
  .refine(
    (data) => !data.NewPassword || data.NewPassword.length >= 6,
    { message: "رمز عبور جدید باید حداقل ۶ کاراکتر باشد", path: ["NewPassword"] },
  )
  .refine((data) => !data.NewPassword || Boolean(data.CurrentPassword), {
    message: "برای تغییر رمز عبور، رمز فعلی را وارد کنید",
    path: ["CurrentPassword"],
  });

type ProfileFormValues = z.infer<typeof profileSchema>;

function ProfileContent() {
  const { user, refreshProfile } = useAuth();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      UserName: user?.UserName ?? "",
      Firstname: user?.Firstname ?? "",
      Lastname: user?.Lastname ?? "",
      CurrentPassword: "",
      NewPassword: "",
    },
  });

  async function onSubmit(values: ProfileFormValues) {
    try {
      const result = await userService.updateProfile({
        UserName: values.UserName,
        Firstname: values.Firstname,
        Lastname: values.Lastname,
        CurrentPassword: values.CurrentPassword ?? "",
        NewPassword: values.NewPassword ?? "",
      });

      if (!result.Success) {
        toast.error(result.Message ?? "به‌روزرسانی پروفایل ناموفق بود");
        return;
      }

      await refreshProfile();
      toast.success("اطلاعات حساب شما به‌روزرسانی شد");
      reset((prev) => ({ ...prev, CurrentPassword: "", NewPassword: "" }));
    } catch (error) {
      toast.error(getErrorMessage(error, "به‌روزرسانی پروفایل ناموفق بود"));
    }
  }

  const initials = `${user?.Firstname?.[0] ?? ""}${user?.Lastname?.[0] ?? ""}` || "?";

  return (
    <div className="container-page py-10">
      <h1 className="mb-8 text-2xl font-black text-slate-900 md:text-3xl">
        پروفایل کاربری
      </h1>

      <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-100 bg-white p-6 text-center shadow-sm">
            <Avatar size="lg" className="mx-auto mb-4 size-20">
              <AvatarFallback className="bg-blue-50 text-lg font-bold text-blue-600">
                {initials}
              </AvatarFallback>
            </Avatar>
            <h2 className="font-bold text-slate-900">
              {user?.Firstname} {user?.Lastname}
            </h2>
            <p className="text-sm text-slate-500">@{user?.UserName}</p>
            <div className="mt-3 flex flex-wrap justify-center gap-1.5">
              {(user?.Roles ?? []).map((role) => (
                <Badge key={role} variant="secondary" className="gap-1">
                  <ShieldCheck className="size-3" />
                  {role}
                </Badge>
              ))}
            </div>
          </div>

          <Button
            variant="outline"
            className="w-full justify-start gap-2 rounded-xl"
            nativeButton={false}
            render={<Link href="/orders" />}
          >
            <ClipboardList className="size-4" />
            سفارش‌های من
          </Button>
        </div>

        <div className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm">
          <div className="mb-6 flex items-center gap-2">
            <UserRound className="size-5 text-blue-600" />
            <h2 className="font-bold text-slate-800">ویرایش اطلاعات حساب</h2>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="Firstname">نام</Label>
                <Input
                  id="Firstname"
                  className="h-11 rounded-xl"
                  {...register("Firstname")}
                />
                {errors.Firstname && (
                  <p className="text-xs text-red-600">{errors.Firstname.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="Lastname">نام خانوادگی</Label>
                <Input
                  id="Lastname"
                  className="h-11 rounded-xl"
                  {...register("Lastname")}
                />
                {errors.Lastname && (
                  <p className="text-xs text-red-600">{errors.Lastname.message}</p>
                )}
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="UserName">نام کاربری</Label>
                <Input
                  id="UserName"
                  className="h-11 rounded-xl"
                  {...register("UserName")}
                />
                {errors.UserName && (
                  <p className="text-xs text-red-600">{errors.UserName.message}</p>
                )}
              </div>
            </div>

            <Separator />

            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <KeyRound className="size-4 text-blue-600" />
              تغییر رمز عبور (اختیاری)
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="CurrentPassword">رمز عبور فعلی</Label>
                <Input
                  id="CurrentPassword"
                  type="password"
                  className="h-11 rounded-xl"
                  {...register("CurrentPassword")}
                />
                {errors.CurrentPassword && (
                  <p className="text-xs text-red-600">
                    {errors.CurrentPassword.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="NewPassword">رمز عبور جدید</Label>
                <Input
                  id="NewPassword"
                  type="password"
                  className="h-11 rounded-xl"
                  {...register("NewPassword")}
                />
                {errors.NewPassword && (
                  <p className="text-xs text-red-600">{errors.NewPassword.message}</p>
                )}
              </div>
            </div>

            <Button
              type="submit"
              size="lg"
              className="rounded-xl"
              disabled={isSubmitting}
            >
              {isSubmitting ? "در حال ذخیره..." : "ذخیره تغییرات"}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  return (
    <ProtectedRoute>
      <ProfileContent />
    </ProtectedRoute>
  );
}
