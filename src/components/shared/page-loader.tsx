import { ShoppingBag } from "lucide-react";
import { cn } from "@/lib/utils";

interface PageLoaderProps {
  fullScreen?: boolean;
  title?: string;
  description?: string;
}

export function PageLoader({
  fullScreen = false,
  title = "فروشگاه من",
  description = "در حال بارگذاری صفحه...",
}: PageLoaderProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={cn(
        "flex w-full items-center justify-center bg-linear-to-b from-slate-50 to-blue-50 px-4",
        fullScreen ? "min-h-screen" : "min-h-[70vh] flex-1 py-16",
      )}
    >
      <div className="w-full max-w-sm text-center">
        <div className="relative mx-auto mb-8 size-32">
          <div className="absolute inset-0 rounded-full bg-blue-200/50 blur-2xl" />
          <div className="page-loader-ring absolute inset-0 rounded-full border-[3px] border-blue-100 border-t-blue-600" />
          <div className="page-loader-pulse absolute inset-3 rounded-full bg-blue-50/80" />
          <div className="absolute inset-5 flex items-center justify-center rounded-[1.35rem] bg-white shadow-lg ring-1 ring-slate-100">
            <ShoppingBag
              className="size-10 text-blue-600"
              strokeWidth={1.6}
            />
          </div>
        </div>

        <p className="text-2xl font-black tracking-tight text-blue-600">
          {title}
        </p>
        <p className="mt-2 text-sm text-slate-500">{description}</p>

        <div className="mt-6 flex items-center justify-center gap-1.5" aria-hidden>
          <span className="page-loader-dot size-2 rounded-full bg-blue-600" />
          <span className="page-loader-dot size-2 rounded-full bg-blue-600 [animation-delay:160ms]" />
          <span className="page-loader-dot size-2 rounded-full bg-blue-600 [animation-delay:320ms]" />
        </div>

        <span className="sr-only">لطفاً صبر کنید</span>
      </div>
    </div>
  );
}
