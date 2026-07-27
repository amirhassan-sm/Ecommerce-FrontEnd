"use client";

import Link from "next/link";
import { useQuery, type UseQueryResult } from "@tanstack/react-query";
import { ArrowUpLeft, FolderTree, Package, Tags, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { productService } from "@/services/product.service";
import { categoryService } from "@/services/category.service";
import { featureService } from "@/services/feature.service";
import { userService } from "@/services/user.service";
import { toPersianDigits } from "@/lib/format";

const QUICK_LINKS = [
  { href: "/admin/products", label: "افزودن یا ویرایش محصولات" },
  { href: "/admin/categories", label: "مدیریت دسته‌بندی‌ها" },
  { href: "/admin/features", label: "مدیریت ویژگی‌ها" },
  { href: "/admin/roles", label: "مدیریت نقش‌ها" },
  { href: "/admin/users", label: "مدیریت کاربران" },
  { href: "/admin/orders", label: "پیگیری سفارش‌ها" },
] as const;

interface StatDefinition {
  title: string;
  href: string;
  icon: typeof Package;
  color: string;
  query: UseQueryResult<number>;
}

export default function AdminDashboardPage() {
  const productsCount = useQuery({
    queryKey: ["admin-stat", "products"],
    queryFn: async () => {
      const res = await productService.search({ PageIndex: 0, pageSize: 1 });
      return res.sm.RecordCount ?? res.ListItems.length;
    },
  });

  const categoriesCount = useQuery({
    queryKey: ["admin-stat", "categories"],
    queryFn: async () => {
      const res = await categoryService.search({ PageIndex: 0, pageSize: 1 });
      return res.sm.RecordCount ?? res.ListItems.length;
    },
  });

  const featuresCount = useQuery({
    queryKey: ["admin-stat", "features"],
    queryFn: async () => {
      const res = await featureService.search({ PageIndex: 0, pageSize: 1 });
      return res.sm.RecordCount ?? res.ListItems.length;
    },
  });

  const usersCount = useQuery({
    queryKey: ["admin-stat", "users"],
    queryFn: async () => {
      const res = await userService.getAll();
      return res.Item?.length ?? 0;
    },
  });

  const stats: StatDefinition[] = [
    {
      title: "محصولات",
      href: "/admin/products",
      icon: Package,
      color: "bg-blue-50 text-blue-600",
      query: productsCount,
    },
    {
      title: "دسته‌بندی‌ها",
      href: "/admin/categories",
      icon: FolderTree,
      color: "bg-emerald-50 text-emerald-600",
      query: categoriesCount,
    },
    {
      title: "ویژگی‌ها",
      href: "/admin/features",
      icon: Tags,
      color: "bg-amber-50 text-amber-600",
      query: featuresCount,
    },
    {
      title: "کاربران",
      href: "/admin/users",
      icon: Users,
      color: "bg-violet-50 text-violet-600",
      query: usersCount,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">داشبورد مدیریت</h1>
        <p className="mt-1 text-sm text-slate-500">
          نمای کلی از وضعیت فروشگاه و دسترسی سریع به بخش‌های مدیریتی
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Link key={stat.title} href={stat.href}>
            <Card className="transition hover:-translate-y-0.5 hover:shadow-md">
              <CardContent className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm text-slate-500">{stat.title}</p>
                  {stat.query.isLoading ? (
                    <Skeleton className="mt-2 h-7 w-16" />
                  ) : (
                    <p className="mt-1 text-2xl font-bold text-slate-900">
                      {toPersianDigits(stat.query.data ?? 0)}
                    </p>
                  )}
                </div>
                <div
                  className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${stat.color}`}
                >
                  <stat.icon className="size-5" />
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>دسترسی سریع</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {QUICK_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="flex items-center justify-between rounded-lg border border-slate-100 px-4 py-3 text-sm font-medium text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
            >
              {link.label}
              <ArrowUpLeft className="size-4 opacity-60" />
            </Link>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
