"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Check,
  ListChecks,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Trash2,
} from "lucide-react";

import { NumberSelect } from "@/components/admin/entity-select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { getErrorMessage } from "@/lib/api-client";
import { toPersianDigits } from "@/lib/format";
import { featureService } from "@/services/feature.service";
import { productService } from "@/services/product.service";
import type { ProductFeaturesModel } from "@/types/api";

interface ProductFeaturesPanelProps {
  productId: number;
}

export function ProductFeaturesPanel({ productId }: ProductFeaturesPanelProps) {
  const queryClient = useQueryClient();
  const [selectedFeatureId, setSelectedFeatureId] = useState<number | null>(
    null,
  );

  const featuresQuery = useQuery({
    queryKey: ["admin-product-features", productId],
    queryFn: async () => {
      const res = await productService.getFeatures(productId);
      return res.Item ?? [];
    },
  });

  const allFeaturesQuery = useQuery({
    queryKey: ["admin-all-features"],
    queryFn: async () => {
      const res = await featureService.search({ PageIndex: 0, pageSize: 500 });
      return res.ListItems ?? [];
    },
  });

  const assignedIds = useMemo(
    () => new Set((featuresQuery.data ?? []).map((item) => item.FeatureId)),
    [featuresQuery.data],
  );

  const availableOptions = useMemo(
    () =>
      (allFeaturesQuery.data ?? [])
        .filter((feature) => !assignedIds.has(feature.FeatureId))
        .map((feature) => ({
          value: feature.FeatureId,
          label: feature.FeatureName,
        })),
    [allFeaturesQuery.data, assignedIds],
  );

  const assigned = featuresQuery.data ?? [];
  const filledCount = assigned.filter((item) => Boolean(item.Value?.trim()))
    .length;

  const assignMutation = useMutation({
    mutationFn: (featureId: number) =>
      productService.assignFeature(productId, featureId),
    onSuccess: async (res) => {
      if (!res.Success) throw new Error(res.Message ?? "افزودن ویژگی ناموفق بود");
      toast.success("ویژگی به محصول اضافه شد");
      setSelectedFeatureId(null);
      await queryClient.invalidateQueries({
        queryKey: ["admin-product-features", productId],
      });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const removeMutation = useMutation({
    mutationFn: (featureId: number) =>
      productService.removeFeature(productId, featureId),
    onSuccess: async (res) => {
      if (!res.Success) throw new Error(res.Message ?? "حذف ویژگی ناموفق بود");
      toast.success("ویژگی حذف شد");
      await queryClient.invalidateQueries({
        queryKey: ["admin-product-features", productId],
      });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const setValueMutation = useMutation({
    mutationFn: (payload: { FeatureId: number; FeaureValue: string }) =>
      productService.setFeatureValue({ ProductId: productId, ...payload }),
    onSuccess: async (res) => {
      if (!res.Success) throw new Error(res.Message ?? "ثبت مقدار ناموفق بود");
      toast.success("مقدار ویژگی ذخیره شد");
      await queryClient.invalidateQueries({
        queryKey: ["admin-product-features", productId],
      });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="ویژگی‌های اختصاص‌یافته"
          value={toPersianDigits(assigned.length)}
          icon={<ListChecks className="size-5" />}
        />
        <StatCard
          label="دارای مقدار"
          value={toPersianDigits(filledCount)}
          icon={<Check className="size-5" />}
        />
        <StatCard
          label="قابل افزودن"
          value={toPersianDigits(availableOptions.length)}
          icon={<Sparkles className="size-5" />}
        />
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-b from-blue-50/70 to-white">
        <div className="border-b border-blue-100/80 px-5 py-4">
          <h3 className="text-base font-bold text-slate-900">افزودن ویژگی به محصول</h3>
          <p className="mt-0.5 text-sm text-slate-500">
            ویژگی را انتخاب کنید، سپس مقدار آن را در لیست پایین وارد و ذخیره کنید.
          </p>
        </div>
        <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-end">
          <div className="flex-1 space-y-2">
            <Label className="text-sm font-medium">ویژگی موجود</Label>
            <NumberSelect
              value={selectedFeatureId}
              onValueChange={setSelectedFeatureId}
              options={availableOptions}
              placeholder={
                availableOptions.length === 0
                  ? "همه ویژگی‌ها اختصاص داده شده‌اند"
                  : "یک ویژگی انتخاب کنید..."
              }
              disabled={allFeaturesQuery.isLoading || availableOptions.length === 0}
            />
          </div>
          <Button
            type="button"
            size="lg"
            className="min-w-36 shrink-0"
            disabled={!selectedFeatureId || assignMutation.isPending}
            onClick={() =>
              selectedFeatureId && assignMutation.mutate(selectedFeatureId)
            }
          >
            {assignMutation.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Plus className="size-4" />
            )}
            افزودن ویژگی
          </Button>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              ویژگی‌های این محصول
            </h3>
            <p className="mt-0.5 text-sm text-slate-500">
              مقدار هر ویژگی را ویرایش کنید و ذخیره بزنید.
            </p>
          </div>
          <Badge variant="secondary" className="rounded-full px-3 py-1">
            {toPersianDigits(assigned.length)} مورد
          </Badge>
        </div>

        <div className="p-5">
          {featuresQuery.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-20 w-full rounded-xl" />
              <Skeleton className="h-20 w-full rounded-xl" />
              <Skeleton className="h-20 w-full rounded-xl" />
            </div>
          ) : assigned.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/80 px-6 py-16 text-center">
              <ListChecks className="mb-3 size-10 text-slate-300" />
              <p className="text-base font-semibold text-slate-700">
                هنوز ویژگی‌ای اختصاص نیافته
              </p>
              <p className="mt-1 max-w-md text-sm text-slate-500">
                از بخش بالا یک ویژگی انتخاب و اضافه کنید تا اینجا ظاهر شود.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {assigned.map((item) => (
                <FeatureValueRow
                  key={item.ProductFeatureId}
                  item={item}
                  isSaving={setValueMutation.isPending}
                  isRemoving={removeMutation.isPending}
                  onSave={(value) =>
                    setValueMutation.mutate({
                      FeatureId: item.FeatureId,
                      FeaureValue: value,
                    })
                  }
                  onRemove={() => removeMutation.mutate(item.FeatureId)}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: string;
  icon: ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 shadow-sm">
      <div className="flex size-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
        {icon}
      </div>
      <div>
        <p className="text-xs text-slate-500">{label}</p>
        <p className="text-xl font-bold text-slate-900">{value}</p>
      </div>
    </div>
  );
}

function FeatureValueRow({
  item,
  onSave,
  onRemove,
  isSaving,
  isRemoving,
}: {
  item: ProductFeaturesModel;
  onSave: (value: string) => void;
  onRemove: () => void;
  isSaving: boolean;
  isRemoving: boolean;
}) {
  const [value, setValue] = useState(item.Value ?? "");
  const dirty = value !== (item.Value ?? "");
  const hasValue = Boolean(value.trim());

  useEffect(() => {
    setValue(item.Value ?? "");
  }, [item.Value]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 transition hover:border-slate-300 hover:bg-white">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h4 className="text-sm font-bold text-slate-800">{item.FeatureName}</h4>
          <Badge
            variant={hasValue ? "default" : "secondary"}
            className="text-[10px]"
          >
            {hasValue ? "دارای مقدار" : "بدون مقدار"}
          </Badge>
        </div>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="text-red-600 hover:bg-red-50 hover:text-red-700"
          disabled={isRemoving}
          onClick={onRemove}
        >
          <Trash2 className="size-3.5" />
          حذف ویژگی
        </Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder={`مقدار «${item.FeatureName}» را وارد کنید...`}
          className="h-11 flex-1 rounded-xl bg-white text-base"
        />
        <Button
          type="button"
          size="lg"
          className="min-w-32 shrink-0"
          disabled={isSaving || !dirty}
          onClick={() => onSave(value)}
        >
          {isSaving ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Save className="size-4" />
          )}
          ذخیره
        </Button>
      </div>
    </div>
  );
}
