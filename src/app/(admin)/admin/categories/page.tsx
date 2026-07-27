"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  ChevronLeft,
  FolderTree,
  Loader2,
  Pencil,
  Plus,
  Tags,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { categoryService } from "@/services/category.service";
import { featureService } from "@/services/feature.service";
import {
  fromOperationResult,
  getErrorMessage,
} from "@/lib/api-client";
import { toPersianDigits } from "@/lib/format";
import type { CategoryListItem, CategoryUpdateModel } from "@/types/api";

const categoryFormSchema = z.object({
  CategoryName: z.string().trim().min(2, "نام دسته‌بندی الزامی است"),
  CategoryDescription: z.string().trim().min(1, "توضیحات الزامی است"),
  Slug: z.string().trim().min(1, "اسلاگ الزامی است"),
});
type CategoryFormValues = z.infer<typeof categoryFormSchema>;

const EMPTY_VALUES: CategoryFormValues = {
  CategoryName: "",
  CategoryDescription: "",
  Slug: "",
};

function invalidateCategoryTree(queryClient: ReturnType<typeof useQueryClient>) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: ["admin-categories-l1"] }),
    queryClient.invalidateQueries({ queryKey: ["admin-categories-children"] }),
    queryClient.invalidateQueries({ queryKey: ["admin-category-options"] }),
    queryClient.invalidateQueries({ queryKey: ["admin-category-detail"] }),
  ]);
}

/* --------------------------------- Form --------------------------------- */

function CategoryFormFields({
  defaultValues,
  onSubmit,
  submitLabel = "ذخیره",
}: {
  defaultValues: CategoryFormValues;
  onSubmit: (values: CategoryFormValues) => Promise<void>;
  submitLabel?: string;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues,
  });

  return (
    <form
      onSubmit={handleSubmit(async (values) => {
        try {
          await onSubmit(values);
        } catch (error) {
          toast.error(getErrorMessage(error, "ذخیره دسته‌بندی ناموفق بود"));
        }
      })}
      className="grid gap-3"
    >
      <div className="grid gap-1.5">
        <Label htmlFor="CategoryName">نام دسته‌بندی</Label>
        <Input id="CategoryName" {...register("CategoryName")} />
        {errors.CategoryName && (
          <p className="text-xs text-destructive">{errors.CategoryName.message}</p>
        )}
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="Slug">اسلاگ (URL)</Label>
        <Input id="Slug" dir="ltr" className="text-left" {...register("Slug")} />
        {errors.Slug && (
          <p className="text-xs text-destructive">{errors.Slug.message}</p>
        )}
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="CategoryDescription">توضیحات</Label>
        <Textarea id="CategoryDescription" rows={3} {...register("CategoryDescription")} />
        {errors.CategoryDescription && (
          <p className="text-xs text-destructive">
            {errors.CategoryDescription.message}
          </p>
        )}
      </div>
      <DialogFooter>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="size-4 animate-spin" />}
          {submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}

function CreateCategoryDialog({
  level,
  parentId,
  parentName,
  disabled,
}: {
  level: 1 | 2 | 3;
  parentId: number | null;
  parentName?: string | null;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();

  const titles: Record<1 | 2 | 3, string> = {
    1: "افزودن دسته‌بندی سطح یک",
    2: "افزودن زیردسته سطح دو",
    3: "افزودن زیردسته سطح سه",
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant="outline" size="sm" disabled={disabled} />
        }
      >
        <Plus className="size-3.5" />
        افزودن
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{titles[level]}</DialogTitle>
          <DialogDescription>
            {level === 1
              ? "دسته‌بندی اصلی بدون والد ثبت می‌شود و در منوی اصلی فروشگاه نمایش داده می‌شود."
              : `این دسته با والد «${parentName}» ثبت می‌شود (ParentId = ${toPersianDigits(parentId ?? 0)}).`}
          </DialogDescription>
        </DialogHeader>
        <CategoryFormFields
          defaultValues={EMPTY_VALUES}
          submitLabel="ثبت دسته‌بندی"
          onSubmit={async (values) => {
            const res = await categoryService.create({
              ...values,
              ParentId: level === 1 ? null : parentId,
            });
            if (!res.Success) {
              throw new Error(fromOperationResult(res, "ثبت دسته‌بندی ناموفق بود"));
            }
            toast.success("دسته‌بندی ثبت شد");
            await invalidateCategoryTree(queryClient);
            setOpen(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

function EditCategoryDialog({
  categoryId,
  currentParentId,
}: {
  categoryId: number;
  currentParentId: number | null;
}) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();

  const detailQuery = useQuery({
    queryKey: ["admin-category-detail", categoryId],
    queryFn: async () => {
      const res = await categoryService.getById(categoryId);
      const item = res.Item?.[0];
      if (!res.Success || !item) {
        throw new Error(fromOperationResult(res, "دریافت دسته‌بندی ناموفق بود"));
      }
      return item;
    },
    enabled: open,
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<Button variant="outline" size="icon-sm" aria-label="ویرایش" />}
      >
        <Pencil className="size-3.5" />
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>ویرایش دسته‌بندی</DialogTitle>
        </DialogHeader>
        {detailQuery.isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : detailQuery.data ? (
          <CategoryFormFields
            defaultValues={{
              CategoryName: detailQuery.data.CategoryName,
              CategoryDescription: detailQuery.data.CategoryDescription,
              Slug: detailQuery.data.Slug,
            }}
            onSubmit={async (values) => {
              const res = await categoryService.update({
                CategoryId: categoryId,
                ParentId: detailQuery.data.ParentId ?? currentParentId,
                ...values,
              });
              if (!res.Success) {
                throw new Error(fromOperationResult(res, "ذخیره ناموفق بود"));
              }
              toast.success("دسته‌بندی به‌روزرسانی شد");
              await invalidateCategoryTree(queryClient);
              setOpen(false);
            }}
          />
        ) : (
          <p className="py-4 text-center text-sm text-destructive">
            خطا در دریافت اطلاعات
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}

function AssignFeatureDialog({
  categoryId,
  categoryName,
}: {
  categoryId: number;
  categoryName: string;
}) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();

  const allFeaturesQuery = useQuery({
    queryKey: ["admin-all-features"],
    queryFn: async () => {
      const res = await featureService.search({ PageIndex: 0, pageSize: 500 });
      return res.ListItems ?? [];
    },
    enabled: open,
  });

  const assignedQuery = useQuery({
    queryKey: ["admin-category-features", categoryId],
    queryFn: async () => {
      const res = await categoryService.getFeatures(categoryId);
      return res.Item ?? [];
    },
    enabled: open,
  });

  const toggleMutation = useMutation({
    mutationFn: async ({
      featureId,
      assign,
    }: {
      featureId: number;
      assign: boolean;
    }) => {
      const res = assign
        ? await categoryService.assignFeature(categoryId, featureId)
        : await categoryService.removeFeature(featureId, categoryId);
      if (!res.Success) {
        throw new Error(fromOperationResult(res, "بروزرسانی ویژگی ناموفق بود"));
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ["admin-category-features", categoryId],
      });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const assignedIds = new Set(
    (assignedQuery.data ?? []).map((item) => item.FeatureId),
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<Button variant="outline" size="icon-sm" aria-label="ویژگی‌ها" />}
      >
        <Tags className="size-3.5" />
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>ویژگی‌های «{categoryName}»</DialogTitle>
          <DialogDescription>
            ویژگی‌های قابل استفاده برای این دسته‌بندی را مشخص کنید.
          </DialogDescription>
        </DialogHeader>
        {allFeaturesQuery.isLoading || assignedQuery.isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </div>
        ) : (allFeaturesQuery.data ?? []).length === 0 ? (
          <p className="py-4 text-center text-sm text-slate-500">
            هنوز ویژگی‌ای ثبت نشده است.
          </p>
        ) : (
          <div className="max-h-72 space-y-1 overflow-y-auto">
            {(allFeaturesQuery.data ?? []).map((feature) => {
              const checked = assignedIds.has(feature.FeatureId);
              return (
                <label
                  key={feature.FeatureId}
                  className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 hover:bg-slate-50"
                >
                  <Checkbox
                    checked={checked}
                    disabled={toggleMutation.isPending}
                    onCheckedChange={(next) =>
                      toggleMutation.mutate({
                        featureId: feature.FeatureId,
                        assign: next === true,
                      })
                    }
                  />
                  <span className="text-sm text-slate-700">{feature.FeatureName}</span>
                </label>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/* -------------------------------- Column -------------------------------- */

interface ColumnItem {
  id: number;
  name: string;
  count?: number | null;
  parentId: number | null;
}

function CategoryColumn({
  title,
  subtitle,
  items,
  selectedId,
  onSelect,
  isLoading,
  emptyLabel,
  lockedLabel,
  locked,
  headerAction,
  onDeleted,
}: {
  title: string;
  subtitle?: string;
  items: ColumnItem[];
  selectedId?: number | null;
  onSelect?: (item: ColumnItem) => void;
  isLoading?: boolean;
  emptyLabel: string;
  lockedLabel: string;
  locked?: boolean;
  headerAction?: ReactNode;
  onDeleted?: (id: number) => void;
}) {
  const queryClient = useQueryClient();

  return (
    <section className="flex min-h-[460px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <header className="border-b border-slate-100 bg-slate-50/80 px-4 py-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-800">{title}</h3>
            {subtitle && (
              <p className="mt-0.5 truncate text-xs text-slate-500">{subtitle}</p>
            )}
          </div>
          {headerAction}
        </div>
      </header>

      <div className="flex-1 space-y-1 overflow-y-auto p-2">
        {locked ? (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-4 py-16 text-center">
            <FolderTree className="size-8 text-slate-300" />
            <p className="text-xs leading-6 text-slate-400">{lockedLabel}</p>
          </div>
        ) : isLoading ? (
          <div className="space-y-2 p-1">
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
            <Skeleton className="h-11 w-full" />
          </div>
        ) : items.length === 0 ? (
          <p className="px-3 py-12 text-center text-xs text-slate-400">{emptyLabel}</p>
        ) : (
          items.map((item) => {
            const active = selectedId === item.id;
            return (
              <div
                key={item.id}
                className={`flex items-center gap-1 rounded-xl border p-1.5 transition ${
                  active
                    ? "border-blue-200 bg-blue-50"
                    : "border-transparent hover:bg-slate-50"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelect?.(item)}
                  className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-lg px-2 py-2 text-right"
                >
                  <span className="truncate text-sm font-medium text-slate-700">
                    {item.name}
                  </span>
                  <span className="flex shrink-0 items-center gap-1">
                    {item.count != null && (
                      <Badge variant="secondary">{toPersianDigits(item.count)}</Badge>
                    )}
                    {onSelect && (
                      <ChevronLeft
                        className={`size-4 ${active ? "text-blue-600" : "text-slate-300"}`}
                      />
                    )}
                  </span>
                </button>
                <div className="flex shrink-0 items-center gap-0.5 pe-1">
                  <AssignFeatureDialog
                    categoryId={item.id}
                    categoryName={item.name}
                  />
                  <EditCategoryDialog
                    categoryId={item.id}
                    currentParentId={item.parentId}
                  />
                  <ConfirmDialog
                    trigger={
                      <Button
                        variant="destructive"
                        size="icon-sm"
                        aria-label="حذف"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    }
                    title="حذف دسته‌بندی"
                    description={`آیا از حذف «${item.name}» مطمئن هستید؟ دسته‌هایی که زیردسته یا محصول دارند قابل حذف نیستند.`}
                    onConfirm={async () => {
                      try {
                        await categoryService.remove(item.id);
                        toast.success("دسته‌بندی حذف شد");
                        onDeleted?.(item.id);
                        await invalidateCategoryTree(queryClient);
                      } catch (error) {
                        toast.error(
                          getErrorMessage(error, "حذف دسته‌بندی ناموفق بود"),
                        );
                        throw error;
                      }
                    }}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}

/* --------------------------------- Page --------------------------------- */

function toLevel1Items(list: CategoryUpdateModel[]): ColumnItem[] {
  return list.map((item) => ({
    id: item.CategoryId,
    name: item.CategoryName,
    parentId: null,
  }));
}

function toChildItems(
  list: CategoryListItem[],
  parentId: number,
): ColumnItem[] {
  return list.map((item) => ({
    id: item.CategoryID,
    name: item.CategoryName,
    count: item.ProductCount,
    parentId,
  }));
}

export default function AdminCategoriesPage() {
  const [selectedLevel1, setSelectedLevel1] = useState<ColumnItem | null>(null);
  const [selectedLevel2, setSelectedLevel2] = useState<ColumnItem | null>(null);

  const level1Query = useQuery({
    queryKey: ["admin-categories-l1"],
    queryFn: async () => {
      const res = await categoryService.getLevel1();
      return res.Item ?? [];
    },
  });

  const level2Query = useQuery({
    queryKey: ["admin-categories-children", "l2", selectedLevel1?.id],
    queryFn: async () => {
      const res = await categoryService.getChildren(selectedLevel1!.id);
      return res.ListItems ?? [];
    },
    enabled: selectedLevel1 != null,
  });

  const level3Query = useQuery({
    queryKey: ["admin-categories-children", "l3", selectedLevel2?.id],
    queryFn: async () => {
      const res = await categoryService.getChildren(selectedLevel2!.id);
      return res.ListItems ?? [];
    },
    enabled: selectedLevel2 != null,
  });

  const level1Items = useMemo(
    () => toLevel1Items(level1Query.data ?? []),
    [level1Query.data],
  );
  const level2Items = useMemo(
    () =>
      selectedLevel1
        ? toChildItems(level2Query.data ?? [], selectedLevel1.id)
        : [],
    [level2Query.data, selectedLevel1],
  );
  const level3Items = useMemo(
    () =>
      selectedLevel2
        ? toChildItems(level3Query.data ?? [], selectedLevel2.id)
        : [],
    [level3Query.data, selectedLevel2],
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">دسته‌بندی‌ها</h1>
        <p className="mt-1 max-w-3xl text-sm leading-7 text-slate-500">
          ساختار سه‌سطحی: ابتدا سطح یک را انتخاب کنید تا زیردسته‌های سطح دو
          نمایش داده شوند؛ سپس با انتخاب سطح دو، سطح سه مربوط به همان والد را
          ببینید و اضافه کنید. فقط سطح یک بدون ParentId است.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
        <span className="font-medium text-slate-800">مسیر انتخاب:</span>
        <Badge variant="secondary">سطح یک</Badge>
        {selectedLevel1 ? (
          <>
            <ChevronLeft className="size-4 text-slate-300" />
            <span className="font-semibold text-blue-700">{selectedLevel1.name}</span>
          </>
        ) : (
          <span className="text-slate-400">هنوز انتخاب نشده</span>
        )}
        {selectedLevel2 && (
          <>
            <ChevronLeft className="size-4 text-slate-300" />
            <span className="font-semibold text-blue-700">{selectedLevel2.name}</span>
          </>
        )}
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <CategoryColumn
          title="سطح یک — منوی اصلی"
          subtitle="بدون والد (ParentId خالی)"
          items={level1Items}
          selectedId={selectedLevel1?.id}
          onSelect={(item) => {
            setSelectedLevel1(item);
            setSelectedLevel2(null);
          }}
          isLoading={level1Query.isLoading}
          emptyLabel="هنوز دسته‌بندی سطح یکی ثبت نشده است."
          lockedLabel=""
          headerAction={<CreateCategoryDialog level={1} parentId={null} />}
          onDeleted={(id) => {
            if (selectedLevel1?.id === id) {
              setSelectedLevel1(null);
              setSelectedLevel2(null);
            }
          }}
        />

        <CategoryColumn
          title="سطح دو"
          subtitle={
            selectedLevel1
              ? `فرزندان «${selectedLevel1.name}»`
              : "وابسته به انتخاب سطح یک"
          }
          items={level2Items}
          selectedId={selectedLevel2?.id}
          onSelect={(item) => setSelectedLevel2(item)}
          isLoading={level2Query.isFetching}
          locked={selectedLevel1 == null}
          lockedLabel="برای دیدن و افزودن سطح دو، ابتدا یک دسته‌بندی سطح یک را انتخاب کنید."
          emptyLabel="برای این والد هنوز زیردسته‌ای ثبت نشده است."
          headerAction={
            <CreateCategoryDialog
              level={2}
              parentId={selectedLevel1?.id ?? null}
              parentName={selectedLevel1?.name}
              disabled={selectedLevel1 == null}
            />
          }
          onDeleted={(id) => {
            if (selectedLevel2?.id === id) setSelectedLevel2(null);
          }}
        />

        <CategoryColumn
          title="سطح سه"
          subtitle={
            selectedLevel2
              ? `فرزندان «${selectedLevel2.name}»`
              : "وابسته به انتخاب سطح دو"
          }
          items={level3Items}
          isLoading={level3Query.isFetching}
          locked={selectedLevel2 == null}
          lockedLabel="برای دیدن و افزودن سطح سه، ابتدا یک دسته‌بندی سطح دو را انتخاب کنید."
          emptyLabel="برای این والد هنوز زیردسته‌ای ثبت نشده است."
          headerAction={
            <CreateCategoryDialog
              level={3}
              parentId={selectedLevel2?.id ?? null}
              parentName={selectedLevel2?.name}
              disabled={selectedLevel2 == null}
            />
          }
        />
      </div>
    </div>
  );
}
