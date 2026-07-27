"use client";

import { Suspense, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";

function SearchRedirect() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const q = searchParams.get("q")?.trim() ?? "";
  const target = q ? `/products?Phrase=${encodeURIComponent(q)}` : "/products";

  useEffect(() => {
    router.replace(target);
  }, [router, target]);

  return (
    <div className="container-page flex min-h-[60vh] items-center justify-center py-16">
      <div className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-10 text-center shadow-sm">
        <div className="mx-auto mb-5 flex size-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          <Search className="size-6 animate-pulse" />
        </div>
        <h1 className="text-lg font-bold text-slate-800">
          {q ? `در حال جستجوی «${q}»...` : "در حال انتقال به صفحه محصولات..."}
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          چند لحظه صبر کنید تا نتایج جستجو نمایش داده شود.
        </p>
        <Link
          href={target}
          className="mt-6 inline-flex items-center justify-center rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
        >
          اگر منتقل نشدید، اینجا کلیک کنید
        </Link>
      </div>
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="container-page flex min-h-[60vh] items-center justify-center py-16">
          <div className="size-10 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
        </div>
      }
    >
      <SearchRedirect />
    </Suspense>
  );
}
