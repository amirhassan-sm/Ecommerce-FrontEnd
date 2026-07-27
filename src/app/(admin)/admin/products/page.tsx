"use client";

import {
  useMemo,
  useState,
  type FormEvent,
  type ReactElement,
} from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  Images,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { NumberSelect } from "@/components/admin/entity-select";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { Pager } from "@/components/admin/pager";
import { ProductFeaturesPanel } from "@/components/admin/product-features-panel";
import { ProductMediaPanel } from "@/components/admin/product-media-panel";
import { useCategoryOptions } from "@/hooks/use-category-options";
import { productService } from "@/services/product.service";
import { getErrorMessage } from "@/lib/api-client";
import { formatPrice, toPersianDigits } from "@/lib/format";
import type {
  ProductListItem,
  ProductModel,
} from "@/types/api";

const PAGE_SIZE = 10;

const productCreateSchema = z.object({
  ProductName: z.string().trim().min(2, "نام محصول الزامی است").max(200),
  ProductDescription: z.string().trim().min(1, "توضیحات محصول الزامی است"),
  CategoryId: z
    .number({ invalid_type_error: "دسته‌بندی را انتخاب کنید" })
    .int()
    .positive("دسته‌بندی را انتخاب کنید"),
  BasePrice: z
    .number({ invalid_type_error: "قیمت را وارد کنید" })
    .nonnegative("قیمت نمی‌تواند منفی باشد"),
  Introduction: z.string().trim().min(1, "معرفی کوتاه الزامی است"),
  AvailableProductCount: z
    .number({ invalid_type_error: "موجودی را وارد کنید" })
    .int()
    .nonnegative("موجودی نمی‌تواند منفی باشد"),
});
type ProductCreateValues = z.infer<typeof productCreateSchema>;

const productUpdateSchema = productCreateSchema.extend({
  ExtraData: z.string(),
  BodyExtraData: z.string(),
  Slug: z.string().trim().min(1, "اسلاگ الزامی است"),
  PageTitle: z.string(),
  MetaTag: z.string(),
  MetaDescription: z.string(),
});
type ProductUpdateValues = z.infer<typeof productUpdateSchema>;

const EMPTY_CREATE_VALUES: ProductCreateValues = {
  ProductName: "",
  ProductDescription: "",
  CategoryId: 0,
  BasePrice: 0,
  Introduction: "",
  AvailableProductCount: 0,
};

/* ------------------------------- Create ------------------------------- */

function CreateProductDialog() {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const categoryOptions = useCategoryOptions();

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ProductCreateValues>({
    resolver: zodResolver(productCreateSchema),
    defaultValues: EMPTY_CREATE_VALUES,
  });

  async function onSubmit(values: ProductCreateValues) {
    try {
      const res = await productService.create(values);
      if (!res.Success) throw new Error(res.Message ?? "ثبت محصول ناموفق بود");
      toast.success(
        "محصول ثبت شد. برای افزودن تصویر/ویدیو روی دکمه رسانه در لیست محصولات کلیک کنید.",
      );
      await queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      reset(EMPTY_CREATE_VALUES);
      setOpen(false);
    } catch (error) {
      toast.error(getErrorMessage(error, "ثبت محصول ناموفق بود"));
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset(EMPTY_CREATE_VALUES);
      }}
    >
      <DialogTrigger render={<Button />}>
        <Plus className="size-4" />
        افزودن محصول
      </DialogTrigger>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>افزودن محصول جدید</DialogTitle>
          <DialogDescription>اطلاعات محصول را وارد کنید.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-3">
          <div className="grid gap-1.5">
            <Label htmlFor="ProductName">نام محصول</Label>
            <Input id="ProductName" {...register("ProductName")} />
            {errors.ProductName && (
              <p className="text-xs text-destructive">
                {errors.ProductName.message}
              </p>
            )}
          </div>

          <div className="grid gap-1.5">
            <Label>دسته‌بندی سطح سه</Label>
            <Controller
              control={control}
              name="CategoryId"
              render={({ field }) => (
                <NumberSelect
                  value={field.value || null}
                  onValueChange={(value) => field.onChange(value ?? 0)}
                  options={categoryOptions.data?.level3 ?? []}
                  placeholder={
                    categoryOptions.isLoading
                      ? "در حال بارگذاری..."
                      : "فقط دسته‌های سطح سه"
                  }
                  disabled={categoryOptions.isLoading}
                />
              )}
            />
            <p className="text-[11px] text-slate-400">
              محصول فقط به دسته‌بندی سطح سه (برگ درخت) وصل می‌شود.
            </p>
            {errors.CategoryId && (
              <p className="text-xs text-destructive">
                {errors.CategoryId.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label htmlFor="BasePrice">قیمت پایه (تومان)</Label>
              <Input
                id="BasePrice"
                type="number"
                step="1"
                {...register("BasePrice", { valueAsNumber: true })}
              />
              {errors.BasePrice && (
                <p className="text-xs text-destructive">
                  {errors.BasePrice.message}
                </p>
              )}
            </div>
            <div className="grid gap-1.5">
              <Label htmlFor="AvailableProductCount">موجودی</Label>
              <Input
                id="AvailableProductCount"
                type="number"
                step="1"
                {...register("AvailableProductCount", { valueAsNumber: true })}
              />
              {errors.AvailableProductCount && (
                <p className="text-xs text-destructive">
                  {errors.AvailableProductCount.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="Introduction">معرفی کوتاه</Label>
            <Textarea id="Introduction" rows={2} {...register("Introduction")} />
            {errors.Introduction && (
              <p className="text-xs text-destructive">
                {errors.Introduction.message}
              </p>
            )}
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="ProductDescription">توضیحات کامل</Label>
            <Textarea
              id="ProductDescription"
              rows={4}
              {...register("ProductDescription")}
            />
            {errors.ProductDescription && (
              <p className="text-xs text-destructive">
                {errors.ProductDescription.message}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              انصراف
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="size-4 animate-spin" />}
              ثبت محصول
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}


/* ------------------------------- Edit form ------------------------------- */

function ProductInfoForm({
  product,
  onSaved,
}: {
  product: ProductModel;
  onSaved: () => void;
}) {
  const queryClient = useQueryClient();
  const categoryOptions = useCategoryOptions();

  const {
    control,
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProductUpdateValues>({
    resolver: zodResolver(productUpdateSchema),
    defaultValues: {
      ProductName: product.ProductName,
      ProductDescription: product.ProductDescription,
      CategoryId: product.CategoryId,
      BasePrice: product.BasePrice,
      Introduction: product.Introduction,
      AvailableProductCount: product.AvailableProductCount,
      ExtraData: product.ExtraData ?? "",
      BodyExtraData: product.BodyExtraData ?? "",
      Slug: product.Slug ?? "",
      PageTitle: product.PageTitle ?? "",
      MetaTag: product.MetaTag ?? "",
      MetaDescription: product.MetaDescription ?? "",
    },
  });

  async function onSubmit(values: ProductUpdateValues) {
    try {
      const res = await productService.update({
        ProductId: product.ProductId,
        ...values,
      });
      if (!res.Success) throw new Error(res.Message ?? "ذخیره تغییرات ناموفق بود");
      toast.success("تغییرات محصول ذخیره شد");
      await queryClient.invalidateQueries({ queryKey: ["admin-products"] });
      await queryClient.invalidateQueries({
        queryKey: ["admin-product", product.ProductId],
      });
      onSaved();
    } catch (error) {
      toast.error(getErrorMessage(error, "ذخیره تغییرات ناموفق بود"));
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="mb-4 text-base font-bold text-slate-900">اطلاعات اصلی</h3>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="grid gap-1.5 md:col-span-2">
            <Label htmlFor="edit-ProductName">نام محصول</Label>
            <Input
              id="edit-ProductName"
              className="h-11"
              {...register("ProductName")}
            />
            {errors.ProductName && (
              <p className="text-xs text-destructive">
                {errors.ProductName.message}
              </p>
            )}
          </div>

          <div className="grid gap-1.5 md:col-span-2">
            <Label>دسته‌بندی سطح سه</Label>
            <Controller
              control={control}
              name="CategoryId"
              render={({ field }) => (
                <NumberSelect
                  value={field.value || null}
                  onValueChange={(value) => field.onChange(value ?? 0)}
                  options={categoryOptions.data?.level3 ?? []}
                  placeholder="فقط دسته‌های سطح سه"
                  disabled={categoryOptions.isLoading}
                />
              )}
            />
            <p className="text-[11px] text-slate-400">
              محصول فقط به دسته‌بندی سطح سه وصل می‌شود.
            </p>
            {errors.CategoryId && (
              <p className="text-xs text-destructive">
                {errors.CategoryId.message}
              </p>
            )}
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="edit-BasePrice">قیمت پایه (تومان)</Label>
            <Input
              id="edit-BasePrice"
              type="number"
              step="1"
              className="h-11"
              {...register("BasePrice", { valueAsNumber: true })}
            />
            {errors.BasePrice && (
              <p className="text-xs text-destructive">
                {errors.BasePrice.message}
              </p>
            )}
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="edit-AvailableProductCount">موجودی</Label>
            <Input
              id="edit-AvailableProductCount"
              type="number"
              step="1"
              className="h-11"
              {...register("AvailableProductCount", { valueAsNumber: true })}
            />
            {errors.AvailableProductCount && (
              <p className="text-xs text-destructive">
                {errors.AvailableProductCount.message}
              </p>
            )}
          </div>

          <div className="grid gap-1.5 md:col-span-2">
            <Label htmlFor="edit-Introduction">معرفی کوتاه</Label>
            <Textarea
              id="edit-Introduction"
              rows={3}
              {...register("Introduction")}
            />
            {errors.Introduction && (
              <p className="text-xs text-destructive">
                {errors.Introduction.message}
              </p>
            )}
          </div>

          <div className="grid gap-1.5 md:col-span-2">
            <Label htmlFor="edit-ProductDescription">توضیحات کامل</Label>
            <Textarea
              id="edit-ProductDescription"
              rows={6}
              {...register("ProductDescription")}
            />
            {errors.ProductDescription && (
              <p className="text-xs text-destructive">
                {errors.ProductDescription.message}
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="mb-4 text-base font-bold text-slate-900">سئو و آدرس</h3>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="grid gap-1.5 md:col-span-2">
            <Label htmlFor="edit-Slug">اسلاگ (URL)</Label>
            <Input id="edit-Slug" className="h-11" {...register("Slug")} />
            {errors.Slug && (
              <p className="text-xs text-destructive">{errors.Slug.message}</p>
            )}
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="edit-PageTitle">عنوان صفحه (سئو)</Label>
            <Input
              id="edit-PageTitle"
              className="h-11"
              {...register("PageTitle")}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="edit-MetaTag">متا تگ</Label>
            <Input id="edit-MetaTag" className="h-11" {...register("MetaTag")} />
          </div>
          <div className="grid gap-1.5 md:col-span-2">
            <Label htmlFor="edit-MetaDescription">توضیحات متا</Label>
            <Textarea
              id="edit-MetaDescription"
              rows={3}
              {...register("MetaDescription")}
            />
          </div>
        </div>
      </section>

      <div className="sticky bottom-0 -mx-6 flex justify-end gap-2 border-t border-slate-100 bg-white/95 px-6 py-4 backdrop-blur">
        <Button type="submit" size="lg" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="size-4 animate-spin" />}
          ذخیره تغییرات
        </Button>
      </div>
    </form>
  );
}

function EditProductDialog({
  productId,
  trigger,
  defaultTab = "info",
}: {
  productId: number;
  trigger: ReactElement;
  defaultTab?: "info" | "features" | "media";
}) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState(defaultTab);

  const productQuery = useQuery({
    queryKey: ["admin-product", productId],
    queryFn: async () => {
      const res = await productService.getById(productId);
      if (!res.Success || !res.Item) {
        throw new Error(res.Message ?? "دریافت اطلاعات محصول ناموفق بود");
      }
      return res.Item;
    },
    enabled: open,
  });

  const productName = productQuery.data?.ProductName;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setTab(defaultTab);
      }}
    >
      <DialogTrigger render={trigger} />
      <DialogContent
        className="flex h-[min(92vh,920px)] w-[calc(100%-1.5rem)] max-w-6xl flex-col gap-0 overflow-hidden p-0 sm:max-w-6xl"
        showCloseButton
      >
        <div className="shrink-0 border-b border-slate-100 bg-gradient-to-l from-blue-50/80 to-white px-6 py-5 pe-14">
          <DialogHeader className="gap-1.5">
            <DialogTitle className="text-xl font-bold text-slate-900">
              مدیریت محصول
            </DialogTitle>
            <DialogDescription className="text-sm text-slate-500">
              {productName
                ? `در حال ویرایش «${productName}» — اطلاعات، ویژگی‌ها و رسانه را از تب‌ها مدیریت کنید.`
                : "اطلاعات، ویژگی‌ها و رسانه‌های محصول را مدیریت کنید."}
            </DialogDescription>
          </DialogHeader>
        </div>

        {productQuery.isLoading ? (
          <div className="space-y-4 px-6 py-8">
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-12 w-full rounded-xl" />
            <Skeleton className="h-40 w-full rounded-xl" />
          </div>
        ) : productQuery.isError || !productQuery.data ? (
          <p className="px-6 py-16 text-center text-sm text-destructive">
            {getErrorMessage(
              productQuery.error,
              "دریافت اطلاعات محصول ناموفق بود",
            )}
          </p>
        ) : (
          <Tabs
            value={tab}
            onValueChange={(value) => setTab(value as typeof tab)}
            className="flex min-h-0 flex-1 flex-col gap-0"
          >
            <div className="shrink-0 border-b border-slate-100 bg-white px-6 py-3">
              <TabsList className="h-12 w-full max-w-xl rounded-xl p-1">
                <TabsTrigger value="info" className="rounded-lg px-4 text-sm">
                  اطلاعات محصول
                </TabsTrigger>
                <TabsTrigger value="features" className="rounded-lg px-4 text-sm">
                  ویژگی‌ها
                </TabsTrigger>
                <TabsTrigger value="media" className="rounded-lg px-4 text-sm">
                  رسانه و گالری
                </TabsTrigger>
              </TabsList>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
              <TabsContent value="info" className="mt-0 outline-none">
                <ProductInfoForm
                  product={productQuery.data}
                  onSaved={() => setOpen(false)}
                />
              </TabsContent>
              <TabsContent value="features" className="mt-0 outline-none">
                <ProductFeaturesPanel productId={productId} />
              </TabsContent>
              <TabsContent value="media" className="mt-0 outline-none">
                <ProductMediaPanel productId={productId} />
              </TabsContent>
            </div>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}

/* --------------------------------- Page --------------------------------- */

export default function AdminProductsPage() {
  const [phrase, setPhrase] = useState("");
  const [searchPhrase, setSearchPhrase] = useState("");
  const [level1CategoryId, setLevel1CategoryId] = useState<number | null>(null);
  const [pageIndex, setPageIndex] = useState(0);
  const queryClient = useQueryClient();
  const categoryOptions = useCategoryOptions();

  const level1Options = useMemo(
    () => categoryOptions.data?.level1 ?? [],
    [categoryOptions.data],
  );

  const productsQuery = useQuery({
    queryKey: [
      "admin-products",
      searchPhrase,
      level1CategoryId,
      pageIndex,
    ],
    queryFn: () =>
      productService.search({
        Phrase: searchPhrase || undefined,
        Level1CategoryId: level1CategoryId ?? undefined,
        PageIndex: pageIndex,
        pageSize: PAGE_SIZE,
      }),
  });

  const removeMutation = useMutation({
    mutationFn: (productId: number) => productService.remove(productId),
    onSuccess: async (res) => {
      if (!res.Success) throw new Error(res.Message ?? "حذف محصول ناموفق بود");
      toast.success("محصول حذف شد");
      await queryClient.invalidateQueries({ queryKey: ["admin-products"] });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  function handleSearchSubmit(event: FormEvent) {
    event.preventDefault();
    setPageIndex(0);
    setSearchPhrase(phrase.trim());
  }

  const items = productsQuery.data?.ListItems ?? [];
  const pageCount = productsQuery.data?.sm.PageCount ?? 1;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">محصولات</h1>
          <p className="mt-1 text-sm text-slate-500">
            مدیریت محصولات، ویژگی‌ها و رسانه‌های فروشگاه
          </p>
        </div>
        <CreateProductDialog />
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
              placeholder="نام محصول..."
              className="pr-8"
            />
          </div>
        </div>
        <div className="w-full sm:w-56">
          <Label className="mb-1.5">دسته‌بندی سطح یک</Label>
          <NumberSelect
            value={level1CategoryId}
            onValueChange={(value) => {
              setLevel1CategoryId(value);
              setPageIndex(0);
            }}
            options={level1Options}
            placeholder="همه دسته‌بندی‌ها"
          />
        </div>
        <Button type="submit">جستجو</Button>
      </form>

      <div className="rounded-xl border border-slate-100 bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>نام محصول</TableHead>
              <TableHead>دسته‌بندی</TableHead>
              <TableHead>قیمت</TableHead>
              <TableHead>موجودی</TableHead>
              <TableHead className="text-left">عملیات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {productsQuery.isLoading ? (
              Array.from({ length: 5 }).map((_, index) => (
                <TableRow key={index}>
                  <TableCell colSpan={5}>
                    <Skeleton className="h-8 w-full" />
                  </TableCell>
                </TableRow>
              ))
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-10 text-center text-slate-500">
                  محصولی یافت نشد.
                </TableCell>
              </TableRow>
            ) : (
              items.map((product: ProductListItem) => (
                <TableRow key={product.ProducId}>
                  <TableCell className="font-medium text-slate-800">
                    {product.ProductName}
                  </TableCell>
                  <TableCell className="text-slate-500">
                    {product.CategoryName}
                  </TableCell>
                  <TableCell className="text-slate-600">
                    {formatPrice(product.UnitePrice)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={product.availbleCount > 0 ? "outline" : "destructive"}>
                      {toPersianDigits(product.availbleCount)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1.5">
                      <EditProductDialog
                        productId={product.ProducId}
                        defaultTab="media"
                        trigger={
                          <Button
                            variant="outline"
                            size="icon-sm"
                            aria-label="رسانه محصول"
                            title="افزودن / مدیریت رسانه"
                          >
                            <Images className="size-3.5" />
                          </Button>
                        }
                      />
                      <EditProductDialog
                        productId={product.ProducId}
                        trigger={
                          <Button variant="outline" size="icon-sm" aria-label="ویرایش">
                            <Pencil className="size-3.5" />
                          </Button>
                        }
                      />
                      <ConfirmDialog
                        trigger={
                          <Button variant="destructive" size="icon-sm" aria-label="حذف">
                            <Trash2 className="size-3.5" />
                          </Button>
                        }
                        title="حذف محصول"
                        description={`آیا از حذف «${product.ProductName}» مطمئن هستید؟`}
                        onConfirm={async () => {
                          await removeMutation.mutateAsync(product.ProducId);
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
