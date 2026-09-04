import Link from "next/link";
import type { Metadata } from "next";
import {
  Package,
  RefreshCcw,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ProductCard,
  ProductCardSkeleton,
} from "@/components/products/product-card";
import { categoryService } from "@/services/category.service";
import { productService } from "@/services/product.service";
import { getDemoHomeData } from "@/lib/demo/catalog";

export const metadata: Metadata = {
  title: "خانه",
  description: "جدیدترین و پرفروش‌ترین محصولات فروشگاه من",
};

async function getHomeData() {
  try {
    const [categories, newest, products] = await Promise.race([
      Promise.all([
        categoryService.getLevel1(),
        productService.search({ PageIndex: 0, pageSize: 8 }),
        productService.search({ PageIndex: 0, pageSize: 8 }),
      ]),
      new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error("api-timeout")), 2500);
      }),
    ]);

    const data = {
      categories: categories.Item ?? [],
      newest: newest.ListItems ?? [],
      bestselling: products.ListItems ?? [],
    };
    if (data.categories.length || data.newest.length) return data;
  } catch {
    // live API is down — use the last captured snapshot
  }

  return getDemoHomeData();
}

export default async function HomePage() {
  const { categories, newest, bestselling } = await getHomeData();

  return (
    <div>
      <section className="relative overflow-hidden bg-gradient-to-l from-blue-600 via-blue-500 to-sky-400 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.18),transparent_45%)]" />
        <div className="container-page relative grid items-center gap-10 py-20 md:grid-cols-2 md:py-28">
          <div className="space-y-6">
            <p className="text-sm font-medium text-blue-100">تجربه خرید نسل جدید</p>
            <h1 className="text-4xl font-black leading-tight md:text-5xl">
              خریدی سریع،
              <br />
              مطمئن و لذت‌بخش
            </h1>
            <p className="max-w-lg text-base leading-8 text-blue-50 md:text-lg">
              از جدیدترین محصولات روز تا دسته‌بندی‌های متنوع؛ همه چیز برای یک خرید
              حرفه‌ای در یک فروشگاه آماده شده است.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button
                size="lg"
                variant="secondary"
                className="rounded-xl text-blue-700"
                render={<Link href="/products" />}
                nativeButton={false}
              >
                مشاهده محصولات
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="rounded-xl border-white/40 bg-transparent text-white hover:bg-white/10"
                render={<Link href="/search" />}
                nativeButton={false}
              >
                جستجو
              </Button>
            </div>
          </div>
          <div className="relative hidden md:block">
            <div className="absolute -inset-6 rounded-[2rem] bg-white/10 blur-2xl" />
            <div className="relative rounded-[2rem] border border-white/20 bg-white/10 p-8 backdrop-blur">
              <div className="grid grid-cols-2 gap-4">
                {["ارسال سریع", "ضمانت اصالت", "پشتیبانی", "بازگشت آسان"].map(
                  (item) => (
                    <div
                      key={item}
                      className="rounded-2xl bg-white/15 px-4 py-6 text-center text-sm font-semibold"
                    >
                      {item}
                    </div>
                  ),
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page py-16">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">دسته‌بندی‌های ویژه</h2>
            <p className="mt-2 text-sm text-slate-500">
              از منوی اصلی سطح یک وارد زیردسته‌ها شوید
            </p>
          </div>
          <Button variant="ghost" render={<Link href="/products" />} nativeButton={false}>
            همه محصولات
          </Button>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((cat) => (
            <Link
              key={cat.CategoryId}
              href={`/products?Level1CategoryId=${cat.CategoryId}`}
              className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <Package className="mb-4 size-8 text-blue-600" />
              <h3 className="font-semibold text-slate-800">{cat.CategoryName}</h3>
              <p className="mt-2 line-clamp-2 text-sm text-slate-500">
                {cat.CategoryDescription}
              </p>
            </Link>
          ))}
          {!categories.length && (
            <p className="col-span-full text-sm text-slate-500">
              هنوز دسته‌بندی‌ای ثبت نشده است.
            </p>
          )}
        </div>
      </section>

      <section className="bg-white py-16">
        <div className="container-page">
          <h2 className="mb-8 text-2xl font-bold text-slate-900">جدیدترین محصولات</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {newest.length
              ? newest.map((product) => (
                  <ProductCard key={product.ProducId} product={product} />
                ))
              : Array.from({ length: 4 }).map((_, i) => (
                  <ProductCardSkeleton key={i} />
                ))}
          </div>
        </div>
      </section>

      <section className="container-page py-16">
        <h2 className="mb-8 text-2xl font-bold text-slate-900">پرفروش‌ترین‌ها</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {bestselling.map((product) => (
            <ProductCard key={product.ProducId} product={product} />
          ))}
        </div>
      </section>

      <section className="border-y border-slate-100 bg-gradient-to-l from-slate-50 to-sky-50 py-16">
        <div className="container-page grid gap-6 md:grid-cols-4">
          {[
            { icon: Truck, title: "ارسال سریع", desc: "تحویل به‌موقع در سراسر کشور" },
            { icon: ShieldCheck, title: "خرید امن", desc: "پرداخت و ثبت سفارش مطمئن" },
            { icon: RefreshCcw, title: "ضمانت بازگشت", desc: "امکان لغو سفارش طبق قوانین" },
            { icon: Package, title: "تنوع محصول", desc: "دسته‌بندی چندسطحی و ویژگی‌محور" },
          ].map((item) => (
            <div key={item.title} className="rounded-2xl bg-white p-6 shadow-sm">
              <item.icon className="mb-4 size-7 text-sky-500" />
              <h3 className="font-semibold text-slate-800">{item.title}</h3>
              <p className="mt-2 text-sm text-slate-500">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
