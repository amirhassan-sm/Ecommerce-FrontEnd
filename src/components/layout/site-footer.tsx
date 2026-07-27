import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-slate-100 bg-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 md:grid-cols-4 md:px-6">
        <div className="space-y-3 md:col-span-2">
          <h2 className="text-2xl font-black text-blue-600">فروشگاه من</h2>
          <p className="max-w-md text-sm leading-7 text-slate-500">
            تجربه خریدی مدرن، سریع و قابل اعتماد. بهترین محصولات با گارانتی اصالت
            و پشتیبانی واقعی.
          </p>
        </div>

        <div>
          <h3 className="mb-4 font-semibold text-slate-800">دسترسی سریع</h3>
          <ul className="space-y-2 text-sm text-slate-500">
            <li>
              <Link href="/products" className="hover:text-blue-600">
                همه محصولات
              </Link>
            </li>
            <li>
              <Link href="/cart" className="hover:text-blue-600">
                سبد خرید
              </Link>
            </li>
            <li>
              <Link href="/orders" className="hover:text-blue-600">
                سفارش‌های من
              </Link>
            </li>
            <li>
              <Link href="/profile" className="hover:text-blue-600">
                پروفایل
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="mb-4 font-semibold text-slate-800">خبرنامه</h3>
          <p className="mb-3 text-sm text-slate-500">
            از تخفیف‌ها و محصولات جدید باخبر شوید.
          </p>
          <form className="flex gap-2">
            <Input
              type="email"
              placeholder="ایمیل شما"
              className="rounded-xl"
              aria-label="ایمیل خبرنامه"
            />
            <Button type="button" className="rounded-xl">
              عضویت
            </Button>
          </form>
        </div>
      </div>
      <div className="border-t border-slate-100 py-4 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} فروشگاه من — تمامی حقوق محفوظ است.
      </div>
    </footer>
  );
}
