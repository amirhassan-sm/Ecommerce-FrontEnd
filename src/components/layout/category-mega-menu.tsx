"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, ChevronLeft, LayoutGrid, Loader2 } from "lucide-react";
import { categoryService } from "@/services/category.service";
import { cn } from "@/lib/utils";
import type { CategoryListItem, CategoryUpdateModel } from "@/types/api";

type Level2Node = CategoryListItem & { children: CategoryListItem[] };

function useLevel2Tree(level1Id: number | null) {
  return useQuery({
    queryKey: ["category-menu-tree", level1Id],
    queryFn: async (): Promise<Level2Node[]> => {
      if (!level1Id) return [];
      const level2 = await categoryService.getChildren(level1Id);
      const items = level2.ListItems ?? [];
      return Promise.all(
        items.map(async (l2) => {
          const level3 = await categoryService.getChildren(l2.CategoryID);
          return {
            ...l2,
            children: level3.ListItems ?? [],
          };
        }),
      );
    },
    enabled: level1Id !== null,
    staleTime: 5 * 60 * 1000,
  });
}

/** Digikala-style desktop mega menu: L1 → hover panel with L2 list + L3 on L2 hover. */
export function CategoryMegaMenu({ levels }: { levels: CategoryUpdateModel[] }) {
  const [openId, setOpenId] = useState<number | null>(null);
  const [activeL2Id, setActiveL2Id] = useState<number | null>(null);

  const treeQuery = useLevel2Tree(openId);
  const level2Items = treeQuery.data ?? [];

  useEffect(() => {
    if (!openId) {
      setActiveL2Id(null);
      return;
    }
    if (level2Items.length > 0) {
      setActiveL2Id((prev) =>
        prev && level2Items.some((item) => item.CategoryID === prev)
          ? prev
          : level2Items[0].CategoryID,
      );
    }
  }, [openId, level2Items]);

  const activeL2 = useMemo(
    () => level2Items.find((item) => item.CategoryID === activeL2Id) ?? null,
    [level2Items, activeL2Id],
  );

  if (!levels.length) return null;

  return (
    <nav
      className="relative hidden w-full min-w-0 items-center lg:flex"
      aria-label="دسته‌بندی‌ها"
      onMouseLeave={() => setOpenId(null)}
    >
      <div className="flex w-full items-center gap-0.5 overflow-x-auto py-1.5 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {levels.map((cat) => {
          const isOpen = openId === cat.CategoryId;
          return (
            <button
              key={cat.CategoryId}
              type="button"
              onMouseEnter={() => setOpenId(cat.CategoryId)}
              onFocus={() => setOpenId(cat.CategoryId)}
              className={cn(
                "inline-flex shrink-0 items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium transition",
                isOpen
                  ? "bg-blue-50 text-blue-700"
                  : "text-slate-700 hover:bg-slate-50 hover:text-blue-700",
              )}
            >
              {cat.CategoryName}
              <ChevronDown
                className={cn(
                  "size-3.5 opacity-50 transition",
                  isOpen && "rotate-180 opacity-80",
                )}
              />
            </button>
          );
        })}
      </div>

      {openId !== null && (
        <div className="absolute top-full right-0 left-0 z-50 pt-1">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-200/80 ring-1 ring-black/5">
            <div className="flex min-h-[320px] max-h-[min(70vh,520px)]">
              {/* Level 2 column */}
              <aside className="w-56 shrink-0 overflow-y-auto border-e border-slate-100 bg-slate-50/90">
                {treeQuery.isLoading ? (
                  <div className="flex h-40 items-center justify-center text-slate-400">
                    <Loader2 className="size-5 animate-spin" />
                  </div>
                ) : level2Items.length === 0 ? (
                  <div className="p-4 text-sm text-slate-500">
                    زیردسته‌ای ثبت نشده است.
                    <Link
                      href={`/products?Level1CategoryId=${openId}`}
                      className="mt-2 block font-medium text-blue-600 hover:underline"
                      onClick={() => setOpenId(null)}
                    >
                      مشاهده همه محصولات
                    </Link>
                  </div>
                ) : (
                  <ul className="py-2">
                    {level2Items.map((l2) => {
                      const isActive = activeL2Id === l2.CategoryID;
                      return (
                        <li key={l2.CategoryID}>
                          <button
                            type="button"
                            onMouseEnter={() => setActiveL2Id(l2.CategoryID)}
                            onFocus={() => setActiveL2Id(l2.CategoryID)}
                            className={cn(
                              "flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-start text-sm transition",
                              isActive
                                ? "bg-white font-semibold text-blue-700 shadow-[inset_-3px_0_0_0_#2A86FE]"
                                : "text-slate-700 hover:bg-white/70 hover:text-blue-700",
                            )}
                          >
                            <span className="line-clamp-1">{l2.CategoryName}</span>
                            <ChevronLeft
                              className={cn(
                                "size-4 shrink-0",
                                isActive ? "text-blue-600" : "text-slate-300",
                              )}
                            />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </aside>

              {/* Level 3 panel — appears for hovered L2 */}
              <div className="min-w-0 flex-1 overflow-y-auto bg-white p-5">
                {treeQuery.isLoading ? (
                  <div className="flex h-40 items-center justify-center gap-2 text-sm text-slate-400">
                    <Loader2 className="size-4 animate-spin" />
                    در حال بارگذاری...
                  </div>
                ) : activeL2 ? (
                  <div>
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                      <div className="flex items-center gap-2">
                        <span className="flex size-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                          <LayoutGrid className="size-4" />
                        </span>
                        <div>
                          <p className="text-sm font-bold text-slate-900">
                            {activeL2.CategoryName}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            دسته‌های سطح سه
                          </p>
                        </div>
                      </div>
                      <Link
                        href={`/products?Level2CategoryId=${activeL2.CategoryID}`}
                        className="text-xs font-medium text-blue-600 hover:underline"
                        onClick={() => setOpenId(null)}
                      >
                        همه محصولات این دسته
                      </Link>
                    </div>

                    {(activeL2.children ?? []).length > 0 ? (
                      <ul className="grid grid-cols-2 gap-x-6 gap-y-1 xl:grid-cols-3">
                        {activeL2.children.map((l3) => (
                          <li key={l3.CategoryID}>
                            <Link
                              href={`/products?Level3CategoryId=${l3.CategoryID}`}
                              className="block rounded-lg px-2.5 py-2 text-sm text-slate-600 transition hover:bg-blue-50 hover:text-blue-700"
                              onClick={() => setOpenId(null)}
                            >
                              {l3.CategoryName}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-10 text-center">
                        <p className="text-sm text-slate-500">
                          هنوز زیرمجموعه سطح سه‌ای برای این دسته نیست.
                        </p>
                        <Link
                          href={`/products?Level2CategoryId=${activeL2.CategoryID}`}
                          className="mt-3 inline-block text-sm font-medium text-blue-600 hover:underline"
                          onClick={() => setOpenId(null)}
                        >
                          مشاهده محصولات
                        </Link>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex h-40 items-center justify-center text-sm text-slate-400">
                    روی یک دسته از ستون راست بروید
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/80 px-4 py-2.5">
              <Link
                href={`/products?Level1CategoryId=${openId}`}
                className="text-xs font-medium text-blue-600 hover:underline"
                onClick={() => setOpenId(null)}
              >
                همه محصولات این گروه
              </Link>
              <span className="text-[11px] text-slate-400">
                با بردن نشانگر روی دسته‌های میانی، زیرمجموعه‌ها نمایش داده می‌شوند
              </span>
            </div>
          </div>
        </div>
      )}
    </nav>
  );
}

/** Mobile sheet: expandable 3-level categories. */
export function MobileCategoryMenu({
  levels,
}: {
  levels: CategoryUpdateModel[];
}) {
  const [openL1, setOpenL1] = useState<number | null>(null);
  const [openL2, setOpenL2] = useState<number | null>(null);
  const treeQuery = useLevel2Tree(openL1);

  return (
    <div className="mt-4 space-y-1">
      {(levels ?? []).map((cat) => {
        const isOpen = openL1 === cat.CategoryId;
        return (
          <div key={cat.CategoryId} className="rounded-xl border border-slate-100">
            <button
              type="button"
              className="flex w-full items-center justify-between px-3 py-2.5 text-sm font-semibold text-slate-800"
              onClick={() => {
                setOpenL1(isOpen ? null : cat.CategoryId);
                setOpenL2(null);
              }}
            >
              {cat.CategoryName}
              <ChevronDown
                className={cn("size-4 text-slate-400 transition", isOpen && "rotate-180")}
              />
            </button>

            {isOpen && (
              <div className="border-t border-slate-100 bg-slate-50/60 px-2 py-2">
                <Link
                  href={`/products?Level1CategoryId=${cat.CategoryId}`}
                  className="mb-2 block rounded-lg px-2 py-1.5 text-xs font-medium text-blue-600"
                >
                  همه محصولات این گروه
                </Link>

                {treeQuery.isLoading ? (
                  <div className="flex justify-center py-4 text-slate-400">
                    <Loader2 className="size-4 animate-spin" />
                  </div>
                ) : (
                  (treeQuery.data ?? []).map((l2) => {
                    const l2Open = openL2 === l2.CategoryID;
                    return (
                      <div key={l2.CategoryID} className="mb-1">
                        <button
                          type="button"
                          className="flex w-full items-center justify-between rounded-lg px-2 py-2 text-sm text-slate-700 hover:bg-white"
                          onClick={() =>
                            setOpenL2(l2Open ? null : l2.CategoryID)
                          }
                        >
                          {l2.CategoryName}
                          <ChevronDown
                            className={cn(
                              "size-3.5 text-slate-400 transition",
                              l2Open && "rotate-180",
                            )}
                          />
                        </button>
                        {l2Open && (
                          <ul className="ms-2 space-y-0.5 border-s border-slate-200 ps-2">
                            {(l2.children ?? []).map((l3) => (
                              <li key={l3.CategoryID}>
                                <Link
                                  href={`/products?Level3CategoryId=${l3.CategoryID}`}
                                  className="block rounded-md px-2 py-1.5 text-sm text-slate-600 hover:bg-white hover:text-blue-600"
                                >
                                  {l3.CategoryName}
                                </Link>
                              </li>
                            ))}
                            {!(l2.children ?? []).length && (
                              <li>
                                <Link
                                  href={`/products?Level2CategoryId=${l2.CategoryID}`}
                                  className="block rounded-md px-2 py-1.5 text-sm text-blue-600"
                                >
                                  مشاهده محصولات
                                </Link>
                              </li>
                            )}
                          </ul>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
