"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { Pager } from "@/components/admin/pager";
import { featureService } from "@/services/feature.service";
import { getErrorMessage } from "@/lib/api-client";
import type { FeatureListItem } from "@/types/api";

const PAGE_SIZE = 10;

const featureFormSchema = z.object({
  FeatureName: z.string().trim().min(2, "نام ویژگی الزامی است").max(150),
  FeatureDescription: z.string().trim().min(1, "توضیحات ویژگی الزامی است"),
});
type FeatureFormValues = z.infer<typeof featureFormSchema>;

const EMPTY_FEATURE_VALUES: FeatureFormValues = {
  FeatureName: "",
  FeatureDescription: "",
};

function FeatureForm({
  defaultValues,
  onSubmit,
}: {
  defaultValues: FeatureFormValues;
  onSubmit: (values: FeatureFormValues) => Promise<void>;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FeatureFormValues>({
    resolver: zodResolver(featureFormSchema),
    defaultValues,
  });

  async function handleFormSubmit(values: FeatureFormValues) {
    try {
      await onSubmit(values);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="grid gap-3">
      <div className="grid gap-1.5">
        <Label htmlFor="FeatureName">نام ویژگی</Label>
        <Input id="FeatureName" {...register("FeatureName")} />
        {errors.FeatureName && (
          <p className="text-xs text-destructive">
            {errors.FeatureName.message}
          </p>
        )}
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="FeatureDescription">توضیحات</Label>
        <Textarea
          id="FeatureDescription"
          rows={3}
          {...register("FeatureDescription")}
        />
        {errors.FeatureDescription && (
          <p className="text-xs text-destructive">
            {errors.FeatureDescription.message}
          </p>
        )}
      </div>
      <div className="flex justify-end">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="size-4 animate-spin" />}
          ذخیره
        </Button>
      </div>
    </form>
  );
}

function CreateFeatureDialog() {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>
        <Plus className="size-4" />
        افزودن ویژگی
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>افزودن ویژگی جدید</DialogTitle>
        </DialogHeader>
        <FeatureForm
          defaultValues={EMPTY_FEATURE_VALUES}
          onSubmit={async (values) => {
            const res = await featureService.create(values);
            if (!res.Success) {
              throw new Error(res.Message ?? "ثبت ویژگی ناموفق بود");
            }
            toast.success("ویژگی با موفقیت ثبت شد");
            await queryClient.invalidateQueries({ queryKey: ["admin-features"] });
            setOpen(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

function EditFeatureDialog({ featureId }: { featureId: number }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();

  const detailQuery = useQuery({
    queryKey: ["admin-feature-detail", featureId],
    queryFn: async () => {
      const res = await featureService.getById(featureId);
      if (!res.Success || !res.Item) {
        throw new Error(res.Message ?? "دریافت اطلاعات ویژگی ناموفق بود");
      }
      return res.Item;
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
          <DialogTitle>ویرایش ویژگی</DialogTitle>
        </DialogHeader>
        {detailQuery.isLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-9 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : detailQuery.data ? (
          <FeatureForm
            defaultValues={{
              FeatureName: detailQuery.data.FeatureName,
              FeatureDescription: detailQuery.data.FeatureDescription,
            }}
            onSubmit={async (values) => {
              const res = await featureService.update({
                FeatureId: featureId,
                ...values,
              });
              if (!res.Success) {
                throw new Error(res.Message ?? "ذخیره تغییرات ناموفق بود");
              }
              toast.success("ویژگی به‌روزرسانی شد");
              await queryClient.invalidateQueries({
                queryKey: ["admin-features"],
              });
              setOpen(false);
            }}
          />
        ) : (
          <p className="py-4 text-center text-sm text-destructive">
            خطا در دریافت اطلاعات ویژگی
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}

export default function AdminFeaturesPage() {
  const [phrase, setPhrase] = useState("");
  const [searchPhrase, setSearchPhrase] = useState("");
  const [pageIndex, setPageIndex] = useState(0);
  const queryClient = useQueryClient();

  const featuresQuery = useQuery({
    queryKey: ["admin-features", searchPhrase, pageIndex],
    queryFn: () =>
      featureService.search({
        SearchPhrase: searchPhrase || undefined,
        PageIndex: pageIndex,
        pageSize: PAGE_SIZE,
      }),
  });

  const removeMutation = useMutation({
    mutationFn: (featureId: number) => featureService.remove(featureId),
    onSuccess: async (res) => {
      if (!res.Success) throw new Error(res.Message ?? "حذف ویژگی ناموفق بود");
      toast.success("ویژگی حذف شد");
      await queryClient.invalidateQueries({ queryKey: ["admin-features"] });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  function handleSearchSubmit(event: FormEvent) {
    event.preventDefault();
    setPageIndex(0);
    setSearchPhrase(phrase.trim());
  }

  const items = featuresQuery.data?.ListItems ?? [];
  const pageCount = featuresQuery.data?.sm.PageCount ?? 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">ویژگی‌ها</h1>
          <p className="mt-1 text-sm text-slate-500">
            مدیریت ویژگی‌های قابل تخصیص به محصولات و دسته‌بندی‌ها
          </p>
        </div>
        <CreateFeatureDialog />
      </div>

      <form
        onSubmit={handleSearchSubmit}
        className="flex flex-col gap-3 rounded-xl border border-slate-100 bg-white p-4 sm:flex-row sm:items-end"
      >
        <div className="flex-1">
          <Label className="mb-1.5">جستجو</Label>
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={phrase}
              onChange={(event) => setPhrase(event.target.value)}
              placeholder="نام ویژگی..."
              className="pr-8"
            />
          </div>
        </div>
        <Button type="submit">جستجو</Button>
      </form>

      <div className="rounded-xl border border-slate-100 bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>نام ویژگی</TableHead>
              <TableHead>توضیحات</TableHead>
              <TableHead className="text-left">عملیات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {featuresQuery.isLoading ? (
              Array.from({ length: 5 }).map((_, index) => (
                <TableRow key={index}>
                  <TableCell colSpan={3}>
                    <Skeleton className="h-8 w-full" />
                  </TableCell>
                </TableRow>
              ))
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} className="py-10 text-center text-slate-500">
                  ویژگی‌ای یافت نشد.
                </TableCell>
              </TableRow>
            ) : (
              items.map((feature: FeatureListItem) => (
                <TableRow key={feature.FeatureId}>
                  <TableCell className="font-medium text-slate-800">
                    {feature.FeatureName}
                  </TableCell>
                  <TableCell className="max-w-md truncate text-slate-500">
                    {feature.Description}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1.5">
                      <EditFeatureDialog featureId={feature.FeatureId} />
                      <ConfirmDialog
                        trigger={
                          <Button variant="destructive" size="icon-sm" aria-label="حذف">
                            <Trash2 className="size-3.5" />
                          </Button>
                        }
                        title="حذف ویژگی"
                        description={`آیا از حذف «${feature.FeatureName}» مطمئن هستید؟`}
                        onConfirm={async () => {
                          await removeMutation.mutateAsync(feature.FeatureId);
                        }}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Pager pageIndex={pageIndex} pageCount={pageCount} onPageChange={setPageIndex} />
    </div>
  );
}
