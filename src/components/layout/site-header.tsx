"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Menu, Search, ShoppingBag, UserRound } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  CategoryMegaMenu,
  MobileCategoryMenu,
} from "@/components/layout/category-mega-menu";
import { categoryService } from "@/services/category.service";
import { useAuth } from "@/providers/auth-provider";
import { useAppSelector } from "@/hooks/use-store";
import { selectCartItemCount } from "@/store/cart-slice";
import { toPersianDigits } from "@/lib/format";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";

function SearchForm({
  value,
  className,
  onChange,
  onSubmit,
}: {
  value: string;
  className?: string;
  onChange: (value: string) => void;
  onSubmit: (e: FormEvent) => void;
}) {
  return (
    <form onSubmit={onSubmit} className={cn("min-w-0", className)}>
      <div className="relative w-full">
        <Search className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-slate-400" />
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="جستجوی محصول..."
          className="h-11 rounded-xl border-slate-200 bg-slate-50 pr-10"
          aria-label="جستجو"
        />
      </div>
    </form>
  );
}

export function SiteHeader() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const cartCount = useAppSelector(selectCartItemCount);
  const router = useRouter();
  const [q, setQ] = useState("");

  const level1Query = useQuery({
    queryKey: ["categories", "level1"],
    queryFn: async () => {
      const res = await categoryService.getLevel1();
      return res.Item ?? [];
    },
  });

  function onSearch(e: FormEvent) {
    e.preventDefault();
    const phrase = q.trim();
    router.push(phrase ? `/search?q=${encodeURIComponent(phrase)}` : "/products");
  }

  const levels = level1Query.data ?? [];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-100/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto max-w-7xl px-4 md:px-6">
        <div className="flex items-center gap-3 py-3">
          <Sheet>
            <SheetTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="lg:hidden"
                  aria-label="منو"
                />
              }
            >
              <Menu />
            </SheetTrigger>
            <SheetContent side="right" className="w-[320px] overflow-y-auto">
              <SheetHeader>
                <SheetTitle>دسته‌بندی‌ها</SheetTitle>
              </SheetHeader>
              <MobileCategoryMenu levels={levels} />
            </SheetContent>
          </Sheet>

          <Link
            href="/"
            className="shrink-0 text-xl font-black tracking-tight text-blue-600"
          >
            فروشگاه من
          </Link>

          <SearchForm
            value={q}
            onChange={setQ}
            onSubmit={onSearch}
            className="hidden flex-1 sm:block"
          />

          <div className="ms-auto flex shrink-0 items-center gap-1 md:gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              aria-label="سبد خرید"
              render={<Link href="/cart" />}
              nativeButton={false}
            >
              <ShoppingBag />
              {cartCount > 0 && (
                <span className="absolute -top-1 -left-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white">
                  {toPersianDigits(cartCount)}
                </span>
              )}
            </Button>

            {isAuthenticated ? (
              <div className="flex items-center gap-1">
                {isAdmin && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="hidden sm:inline-flex"
                    render={<Link href="/admin" />}
                    nativeButton={false}
                  >
                    پنل ادمین
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  render={<Link href="/profile" />}
                  nativeButton={false}
                >
                  <UserRound className="ms-1 size-4" />
                  {user?.Firstname || "حساب من"}
                </Button>
                <Button variant="ghost" size="sm" onClick={logout}>
                  خروج
                </Button>
              </div>
            ) : (
              <Button
                size="sm"
                className="rounded-xl"
                render={<Link href="/login" />}
                nativeButton={false}
              >
                ورود
              </Button>
            )}
          </div>
        </div>

        <SearchForm
          value={q}
          onChange={setQ}
          onSubmit={onSearch}
          className="pb-3 sm:hidden"
        />

        <div className="hidden border-t border-slate-100 lg:block">
          <CategoryMegaMenu levels={levels} />
        </div>
      </div>
    </header>
  );
}
