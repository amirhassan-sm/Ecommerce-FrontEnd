import Link from "next/link";
import { CompassIcon, HomeIcon, SearchIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-b from-slate-50 to-blue-50 px-4 py-16">
      <div className="w-full max-w-lg text-center">
        <div className="relative mx-auto mb-8 flex size-28 items-center justify-center rounded-[2rem] bg-white shadow-lg ring-1 ring-slate-100">
          <div className="absolute inset-0 rounded-[2rem] bg-blue-50/60 blur-xl" />
          <CompassIcon className="relative size-12 text-blue-600" strokeWidth={1.5} />
        </div>

        <p className="mb-2 text-7xl font-black tracking-tight text-blue-600 md:text-8xl">
          ۴۰۴
        </p>
        <h1 className="mb-3 text-2xl font-bold text-slate-900 md:text-3xl">
          صفحه‌ای که دنبالش بودید پیدا نشد
        </h1>
        <p className="mx-auto mb-10 max-w-md leading-7 text-slate-500">
          ممکن است آدرس اشتباه وارد شده باشد یا این صفحه جابه‌جا و حذف شده باشد. نگران
          نباشید؛ می‌توانید از مسیرهای زیر ادامه دهید.
        </p>

        <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button
            size="lg"
            className="w-full gap-2 rounded-xl sm:w-auto"
            nativeButton={false}
            render={<Link href="/" />}
          >
            <HomeIcon className="size-4" />
            بازگشت به صفحه اصلی
          </Button>
          <Button
            size="lg"
            variant="outline"
            className="w-full gap-2 rounded-xl sm:w-auto"
            nativeButton={false}
            render={<Link href="/products" />}
          >
            <SearchIcon className="size-4" />
            مشاهده محصولات
          </Button>
        </div>
      </div>
    </div>
  );
}
