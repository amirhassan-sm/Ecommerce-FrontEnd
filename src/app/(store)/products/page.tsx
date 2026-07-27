"use client";

import { Suspense, useCallback, useMemo, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Search as SearchIcon,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  ProductCard,
  ProductCardSkeleton,
} from "@/components/products/product-card";
import { categoryService } from "@/services/category.service";
import { productService } from "@/services/product.service";
import { toPersianDigits } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { CategoryUpdateModel, ProductListItem } from "@/types/api";

const PAGE_SIZE = 12;

type SortOption = "newest" | "price-asc" | "price-desc" | "name";

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "newest", label: "جدیدترین" },
  { value: "price-asc", label: "ارزان‌ترین" },
  { value: "price-desc", label: "گران‌ترین" },
  { value: "name", label: "بر اساس نام" },
];

interface Filters {
  phrase: string;
  level1CategoryId?: number;
  level2CategoryId?: number;
  level3CategoryId?: number;
  fromPrice?: number;
  toPrice?: number;
  pageIndex: number;
  sort: SortOption;
}

function readNumber(sp: URLSearchParams, key: string): number | undefined {
  const raw = sp.get(key);
  if (!raw) return undefined;
  const value = Number(raw);
  return Number.isFinite(value) && value > 0 ? value : undefined;
}

function parseFilters(sp: URLSearchParams): Filters {
  const sortParam = sp.get("sort");
  const sort: SortOption =
    sortParam === "price-asc" || sortParam === "price-desc" || sortParam === "name"
      ? sortParam
      : "newest";

  return {
    phrase: sp.get("Phrase") ?? "",
    level1CategoryId: readNumber(sp, "Level1CategoryId"),
    level2CategoryId: readNumber(sp, "Level2CategoryId"),
    level3CategoryId: readNumber(sp, "Level3CategoryId"),
    fromPrice: readNumber(sp, "FromUnitePrice"),
    toPrice: readNumber(sp, "ToUnitePrice"),
    pageIndex: readNumber(sp, "PageIndex") ?? 0,
    sort,
  };
}

function sortItems(items: ProductListItem[], sort: SortOption): ProductListItem[] {
  if (sort === "newest") return items;
  const copy = [...items];
  if (sort === "price-asc") copy.sort((a, b) => a.UnitePrice - b.UnitePrice);
  else if (sort === "price-desc") copy.sort((a, b) => b.UnitePrice - a.UnitePrice);
  else copy.sort((a, b) => a.ProductName.localeCompare(b.ProductName, "fa"));
  return copy;
}

function buildUrl(pathname: string, params: URLSearchParams): string {
  const qs = params.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

function CategoryFilterList({
  categories,
  activeId,
  onSelect,
}: {
  categories: CategoryUpdateModel[];
  activeId?: number;
  onSelect: (id?: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <button
        type="button"
        onClick={() => onSelect(undefined)}
        className={cn(
          "flex w-full items-center rounded-xl px-3 py-2 text-right text-sm font-medium transition",
          !activeId
            ? "bg-blue-600 text-white shadow-sm"
            : "text-slate-600 hover:bg-slate-100",
        )}
      >
        همه دسته‌بندی‌ها
      </button>
      {categories.map((cat) => (
        <button
          key={cat.CategoryId}
          type="button"
          onClick={() => onSelect(cat.CategoryId)}
          className={cn(
            "flex w-full items-center rounded-xl px-3 py-2 text-right text-sm font-medium transition",
            activeId === cat.CategoryId
              ? "bg-blue-600 text-white shadow-sm"
              : "text-slate-600 hover:bg-slate-100",
          )}
        >
          {cat.CategoryName}
        </button>
      ))}
      {!categories.length && (
        <p className="px-3 py-2 text-xs text-slate-400">دسته‌بندی‌ای یافت نشد.</p>
      )}
    </div>
  );
}

function PriceFilterForm({
  fromPrice,
  toPrice,
  onApply,
}: {
  fromPrice?: number;
  toPrice?: number;
  onApply: (from?: number, to?: number) => void;
}) {
  const [from, setFrom] = useState(fromPrice ? String(fromPrice) : "");
  const [to, setTo] = useState(toPrice ? String(toPrice) : "");

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    onApply(from ? Number(from) : undefined, to ? Number(to) : undefined);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <Label htmlFor="fromPrice" className="text-xs text-slate-500">
            حداقل قیمت
          </Label>
          <Input
            id="fromPrice"
            type="number"
            inputMode="numeric"
            min={0}
            placeholder="۰"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="h-10 rounded-xl"
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor="toPrice" className="text-xs text-slate-500">
            حداکثر قیمت
          </Label>
          <Input
            id="toPrice"
            type="number"
            inputMode="numeric"
            min={0}
            placeholder="بدون سقف"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="h-10 rounded-xl"
          />
        </div>
      </div>
      <Button type="submit" size="sm" className="w-full rounded-xl">
        اعمال فیلتر قیمت
      </Button>
    </form>
  );
}

function FiltersPanel({
  categories,
  filters,
  onSelectCategory,
  onApplyPrice,
  onReset,
  hasActiveFilters,
}: {
  categories: CategoryUpdateModel[];
  filters: Filters;
  onSelectCategory: (id?: number) => void;
  onApplyPrice: (from?: number, to?: number) => void;
  onReset: () => void;
  hasActiveFilters: boolean;
}) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-slate-800">فیلترها</h2>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline"
          >
            <X className="size-3.5" />
            پاک کردن همه
          </button>
        )}
      </div>

      <div>
        <h3 className="mb-3 text-xs font-semibold text-slate-500">دسته‌بندی</h3>
        <CategoryFilterList
          categories={categories}
          activeId={filters.level1CategoryId}
          onSelect={onSelectCategory}
        />
      </div>

      <div className="border-t border-slate-100 pt-5">
        <h3 className="mb-3 text-xs font-semibold text-slate-500">محدوده قیمت</h3>
        <PriceFilterForm
          key={`${filters.fromPrice ?? ""}-${filters.toPrice ?? ""}`}
          fromPrice={filters.fromPrice}
          toPrice={filters.toPrice}
          onApply={onApplyPrice}
        />
      </div>
    </div>
  );
}

function PaginationBar({
  pageIndex,
  pageCount,
  onChange,
}: {
  /** 0-based page index */
  pageIndex: number;
  pageCount: number;
  onChange: (page: number) => void;
}) {
  const displayPage = pageIndex + 1;

  const pages = useMemo(() => {
    const list: number[] = [];
    const start = Math.max(1, displayPage - 2);
    const end = Math.min(pageCount, displayPage + 2);
    for (let i = start; i <= end; i += 1) list.push(i);
    return list;
  }, [displayPage, pageCount]);

  if (pageCount <= 1) return null;

  return (
    <nav
      aria-label="صفحه‌بندی"
      className="mt-10 flex flex-wrap items-center justify-center gap-1.5"
    >
      <Button
        variant="outline"
        size="icon"
        className="rounded-xl"
        disabled={pageIndex <= 0}
        onClick={() => onChange(pageIndex - 1)}
        aria-label="صفحه قبل"
      >
        <ChevronRight className="size-4" />
      </Button>

      {pages[0] > 1 && (
        <>
          <Button
            variant="ghost"
            size="icon"
            className="rounded-xl"
            onClick={() => onChange(0)}
          >
            {toPersianDigits(1)}
          </Button>
          {pages[0] > 2 && <span className="px-1 text-slate-400">...</span>}
        </>
      )}

      {pages.map((page) => (
        <Button
          key={page}
          variant={page === displayPage ? "default" : "ghost"}
          size="icon"
          className="rounded-xl"
          onClick={() => onChange(page - 1)}
        >
          {toPersianDigits(page)}
        </Button>
      ))}

      {pages[pages.length - 1] < pageCount && (
        <>
          {pages[pages.length - 1] < pageCount - 1 && (
            <span className="px-1 text-slate-400">...</span>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="rounded-xl"
            onClick={() => onChange(pageCount - 1)}
          >
            {toPersianDigits(pageCount)}
          </Button>
        </>
      )}

      <Button
        variant="outline"
        size="icon"
        className="rounded-xl"
        disabled={pageIndex >= pageCount - 1}
        onClick={() => onChange(pageIndex + 1)}
        aria-label="صفحه بعد"
      >
        <ChevronLeft className="size-4" />
      </Button>
    </nav>
  );
}

function ProductsPageContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const filters = useMemo(
    () => parseFilters(new URLSearchParams(searchParams.toString())),
    [searchParams],
  );

  const [phraseInput, setPhraseInput] = useState(filters.phrase);
  const [lastSyncedPhrase, setLastSyncedPhrase] = useState(filters.phrase);
  if (filters.phrase !== lastSyncedPhrase) {
    setLastSyncedPhrase(filters.phrase);
    setPhraseInput(filters.phrase);
  }

  const updateParams = useCallback(
    (
      patch: Record<string, string | number | undefined>,
      resetPage = true,
    ) => {
      const params = new URLSearchParams(searchParams.toString());
      Object.entries(patch).forEach(([key, value]) => {
        if (value === undefined || value === "") params.delete(key);
        else params.set(key, String(value));
      });
      if (resetPage) params.set("PageIndex", "0");
      router.push(buildUrl(pathname, params), { scroll: false });
    },
    [searchParams, pathname, router],
  );

  const categoriesQuery = useQuery({
    queryKey: ["categories", "level1"],
    queryFn: async () => {
      const res = await categoryService.getLevel1();
      return res.Item ?? [];
    },
    staleTime: 5 * 60_000,
  });

  const productsQuery = useQuery({
    queryKey: [
      "products",
      "search",
      filters.phrase,
      filters.level1CategoryId,
      filters.level2CategoryId,
      filters.level3CategoryId,
      filters.fromPrice,
      filters.toPrice,
      filters.pageIndex,
    ],
    queryFn: () =>
      productService.search({
        Phrase: filters.phrase || undefined,
        Level1CategoryId: filters.level1CategoryId,
        Level2CategoryId: filters.level2CategoryId,
        Level3CategoryId: filters.level3CategoryId,
        FromUnitePrice: filters.fromPrice,
        ToUnitePrice: filters.toPrice,
        PageIndex: filters.pageIndex,
        pageSize: PAGE_SIZE,
      }),
    placeholderData: keepPreviousData,
  });

  const sortedItems = useMemo(
    () => sortItems(productsQuery.data?.ListItems ?? [], filters.sort),
    [productsQuery.data, filters.sort],
  );
  const recordCount = productsQuery.data?.sm.RecordCount ?? 0;
  const pageCount = productsQuery.data?.sm.PageCount ?? 1;

  const hasActiveFilters = Boolean(
    filters.phrase ||
      filters.level1CategoryId ||
      filters.level2CategoryId ||
      filters.level3CategoryId ||
      filters.fromPrice ||
      filters.toPrice,
  );

  function onSearchSubmit(e: FormEvent) {
    e.preventDefault();
    updateParams({ Phrase: phraseInput.trim() || undefined });
  }

  const filtersPanelProps = {
    categories: categoriesQuery.data ?? [],
    filters,
    onSelectCategory: (id?: number) =>
      updateParams({
        Level1CategoryId: id,
        Level2CategoryId: undefined,
        Level3CategoryId: undefined,
      }),
    onApplyPrice: (from?: number, to?: number) =>
      updateParams({ FromUnitePrice: from, ToUnitePrice: to }),
    onReset: () => router.push(pathname),
    hasActiveFilters,
  };

  return (
    <div className="container-page py-10">
      <div className="mb-8 flex flex-col gap-2">
        <h1 className="text-2xl font-black text-slate-900 md:text-3xl">
          محصولات فروشگاه
        </h1>
        <p className="text-sm text-slate-500">
          {productsQuery.isLoading
            ? "در حال بارگذاری محصولات..."
            : `نمایش ${toPersianDigits(sortedItems.length)} از ${toPersianDigits(recordCount)} محصول`}
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block">
          <div className="sticky top-24 rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
            <FiltersPanel {...filtersPanelProps} />
          </div>
        </aside>

        <div>
          <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:flex-row sm:items-center">
            <form onSubmit={onSearchSubmit} className="relative flex-1">
              <SearchIcon className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={phraseInput}
                onChange={(e) => setPhraseInput(e.target.value)}
                placeholder="جستجو در محصولات..."
                className="h-11 rounded-xl border-slate-200 bg-slate-50 pr-10"
                aria-label="جستجوی محصول"
              />
            </form>

            <div className="flex items-center gap-2">
              <Sheet>
                <SheetTrigger
                  render={
                    <Button
                      variant="outline"
                      className="h-11 gap-2 rounded-xl lg:hidden"
                    >
                      <SlidersHorizontal className="size-4" />
                      فیلترها
                    </Button>
                  }
                />
                <SheetContent side="right" className="w-[300px] overflow-y-auto">
                  <SheetHeader>
                    <SheetTitle>فیلترها</SheetTitle>
                  </SheetHeader>
                  <div className="px-4 pb-6">
                    <FiltersPanel {...filtersPanelProps} />
                  </div>
                </SheetContent>
              </Sheet>

              <Select
                value={filters.sort}
                onValueChange={(value) =>
                  updateParams({ sort: value as SortOption }, false)
                }
              >
                <SelectTrigger className="h-11 w-40 rounded-xl">
                  <SelectValue placeholder="مرتب‌سازی" />
                </SelectTrigger>
                <SelectContent>
                  {SORT_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {productsQuery.isError && (
            <div className="rounded-2xl border border-red-100 bg-red-50 p-6 text-center text-sm text-red-600">
              خطا در دریافت محصولات. لطفاً دوباره تلاش کنید.
            </div>
          )}

          {!productsQuery.isError && (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {productsQuery.isLoading
                ? Array.from({ length: PAGE_SIZE }).map((_, i) => (
                    <ProductCardSkeleton key={i} />
                  ))
                : sortedItems.map((product) => (
                    <ProductCard key={product.ProducId} product={product} />
                  ))}
            </div>
          )}

          {!productsQuery.isLoading && !sortedItems.length && !productsQuery.isError && (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-16 text-center">
              <p className="text-sm font-medium text-slate-600">
                محصولی مطابق با جستجوی شما یافت نشد.
              </p>
              <Button
                variant="link"
                className="mt-2"
                nativeButton={false}
                render={<Link href="/products" />}
              >
                مشاهده همه محصولات
              </Button>
            </div>
          )}

          <PaginationBar
            pageIndex={filters.pageIndex}
            pageCount={pageCount}
            onChange={(page) => updateParams({ PageIndex: page }, false)}
          />
        </div>
      </div>
    </div>
  );
}

function ProductsPageSkeleton() {
  return (
    <div className="container-page py-10">
      <div className="mb-8 h-16 animate-pulse rounded-2xl bg-slate-100" />
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: PAGE_SIZE }).map((_, i) => (
          <ProductCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<ProductsPageSkeleton />}>
      <ProductsPageContent />
    </Suspense>
  );
}
