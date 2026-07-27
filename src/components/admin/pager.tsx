"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toPersianDigits } from "@/lib/format";

interface PagerProps {
  /** 0-based page index (matches ASP.NET Skip(PageIndex * pageSize)). */
  pageIndex: number;
  pageCount: number;
  onPageChange: (page: number) => void;
}

/** Simple prev/next pager for admin list pages (0-based index). */
export function Pager({ pageIndex, pageCount, onPageChange }: PagerProps) {
  if (pageCount <= 1) return null;

  const displayPage = pageIndex + 1;

  return (
    <div className="flex items-center justify-center gap-3 py-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={pageIndex <= 0}
        onClick={() => onPageChange(pageIndex - 1)}
      >
        <ChevronRight className="size-4" />
        قبلی
      </Button>
      <span className="text-sm text-slate-500">
        صفحه {toPersianDigits(displayPage)} از {toPersianDigits(pageCount)}
      </span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={pageIndex >= pageCount - 1}
        onClick={() => onPageChange(pageIndex + 1)}
      >
        بعدی
        <ChevronLeft className="size-4" />
      </Button>
    </div>
  );
}
