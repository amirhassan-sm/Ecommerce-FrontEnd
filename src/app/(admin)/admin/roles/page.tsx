"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Loader2, Pencil, Plus, Trash2, UserPlus, UserMinus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { NumberSelect } from "@/components/admin/entity-select";
import { roleService } from "@/services/role.service";
import { getErrorMessage } from "@/lib/api-client";
import type { UpdateRoleDto } from "@/types/api";

const roleFormSchema = z.object({
  RoleName: z.string().trim().min(2, "نام نقش الزامی است").max(100),
  Description: z.string().trim().min(1, "توضیحات الزامی است"),
});
type RoleFormValues = z.infer<typeof roleFormSchema>;

const EMPTY_ROLE_VALUES: RoleFormValues = { RoleName: "", Description: "" };

function RoleForm({
  defaultValues,
  onSubmit,
}: {
  defaultValues: RoleFormValues;
  onSubmit: (values: RoleFormValues) => Promise<void>;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RoleFormValues>({
    resolver: zodResolver(roleFormSchema),
    defaultValues,
  });

  async function handleFormSubmit(values: RoleFormValues) {
    try {
      await onSubmit(values);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="grid gap-3">
      <div className="grid gap-1.5">
        <Label htmlFor="RoleName">نام نقش</Label>
        <Input id="RoleName" {...register("RoleName")} />
        {errors.RoleName && (
          <p className="text-xs text-destructive">{errors.RoleName.message}</p>
        )}
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="Description">توضیحات</Label>
        <Textarea id="Description" rows={3} {...register("Description")} />
        {errors.Description && (
          <p className="text-xs text-destructive">
            {errors.Description.message}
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

function CreateRoleDialog() {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>
        <Plus className="size-4" />
        افزودن نقش
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>افزودن نقش جدید</DialogTitle>
        </DialogHeader>
        <RoleForm
          defaultValues={EMPTY_ROLE_VALUES}
          onSubmit={async (values) => {
            const res = await roleService.create(values);
            if (!res.Success) throw new Error(res.Message ?? "ثبت نقش ناموفق بود");
            toast.success("نقش با موفقیت ثبت شد");
            await queryClient.invalidateQueries({ queryKey: ["admin-roles"] });
            setOpen(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

function EditRoleDialog({ role }: { role: UpdateRoleDto }) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<Button variant="outline" size="icon-sm" aria-label="ویرایش" />}
      >
        <Pencil className="size-3.5" />
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>ویرایش نقش</DialogTitle>
        </DialogHeader>
        <RoleForm
          defaultValues={{ RoleName: role.RoleName, Description: role.Description }}
          onSubmit={async (values) => {
            const res = await roleService.update(role.RoleId, values);
            if (!res.Success) {
              throw new Error(res.Message ?? "ذخیره تغییرات ناموفق بود");
            }
            toast.success("نقش به‌روزرسانی شد");
            await queryClient.invalidateQueries({ queryKey: ["admin-roles"] });
            setOpen(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

/* ---------------------------- User role assign ---------------------------- */

const userRoleFormSchema = z.object({
  UserId: z
    .number({ invalid_type_error: "شناسه کاربر را وارد کنید" })
    .int()
    .positive("شناسه کاربر نامعتبر است"),
  RoleId: z
    .number({ invalid_type_error: "نقش را انتخاب کنید" })
    .int()
    .positive("نقش را انتخاب کنید"),
});
type UserRoleFormValues = z.infer<typeof userRoleFormSchema>;

function AssignUserRoleCard({ roles }: { roles: UpdateRoleDto[] }) {
  const roleOptions = roles.map((role) => ({
    value: role.RoleId,
    label: role.RoleName,
  }));

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UserRoleFormValues>({
    resolver: zodResolver(userRoleFormSchema),
    defaultValues: { UserId: 0, RoleId: 0 },
  });

  const assignMutation = useMutation({
    mutationFn: (values: UserRoleFormValues) =>
      roleService.assignUserRole({ UserId: values.UserId, RoleId: values.RoleId }),
    onSuccess: (res) => {
      if (!res.Success) throw new Error(res.Message ?? "اختصاص نقش ناموفق بود");
      toast.success("نقش به کاربر اختصاص یافت");
      reset({ UserId: 0, RoleId: 0 });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const removeMutation = useMutation({
    mutationFn: (values: UserRoleFormValues) =>
      roleService.removeUserRole(values.UserId, values.RoleId),
    onSuccess: (res) => {
      if (!res.Success) throw new Error(res.Message ?? "حذف نقش ناموفق بود");
      toast.success("نقش از کاربر حذف شد");
      reset({ UserId: 0, RoleId: 0 });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle>اختصاص نقش به کاربر</CardTitle>
      </CardHeader>
      <CardContent>
        <form className="grid gap-3 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-end">
          <div className="grid gap-1.5">
            <Label htmlFor="UserId">شناسه کاربر</Label>
            <Input
              id="UserId"
              type="number"
              step="1"
              {...register("UserId", { valueAsNumber: true })}
            />
            {errors.UserId && (
              <p className="text-xs text-destructive">{errors.UserId.message}</p>
            )}
          </div>
          <div className="grid gap-1.5">
            <Label>نقش</Label>
            <Controller
              control={control}
              name="RoleId"
              render={({ field }) => (
                <NumberSelect
                  value={field.value || null}
                  onValueChange={(value) => field.onChange(value ?? 0)}
                  options={roleOptions}
                  placeholder="انتخاب نقش"
                />
              )}
            />
            {errors.RoleId && (
              <p className="text-xs text-destructive">{errors.RoleId.message}</p>
            )}
          </div>
          <Button
            type="button"
            disabled={assignMutation.isPending}
            onClick={handleSubmit((values) => assignMutation.mutate(values))}
          >
            {assignMutation.isPending && (
              <Loader2 className="size-4 animate-spin" />
            )}
            <UserPlus className="size-4" />
            اختصاص
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={removeMutation.isPending}
            onClick={handleSubmit((values) => removeMutation.mutate(values))}
          >
            {removeMutation.isPending && (
              <Loader2 className="size-4 animate-spin" />
            )}
            <UserMinus className="size-4" />
            حذف
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

/* --------------------------------- Page --------------------------------- */

export default function AdminRolesPage() {
  const queryClient = useQueryClient();

  const rolesQuery = useQuery({
    queryKey: ["admin-roles"],
    queryFn: async () => {
      const res = await roleService.getAll();
      return res.Item ?? [];
    },
  });

  const removeMutation = useMutation({
    mutationFn: (roleId: number) => roleService.remove(roleId),
    onSuccess: async (res) => {
      if (!res.Success) throw new Error(res.Message ?? "حذف نقش ناموفق بود");
      toast.success("نقش حذف شد");
      await queryClient.invalidateQueries({ queryKey: ["admin-roles"] });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const roles = rolesQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">نقش‌ها</h1>
          <p className="mt-1 text-sm text-slate-500">
            مدیریت نقش‌های سیستم و اختصاص آن‌ها به کاربران
          </p>
        </div>
        <CreateRoleDialog />
      </div>

      <div className="rounded-xl border border-slate-100 bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>شناسه</TableHead>
              <TableHead>نام نقش</TableHead>
              <TableHead>توضیحات</TableHead>
              <TableHead className="text-left">عملیات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rolesQuery.isLoading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <TableRow key={index}>
                  <TableCell colSpan={4}>
                    <Skeleton className="h-8 w-full" />
                  </TableCell>
                </TableRow>
              ))
            ) : roles.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="py-10 text-center text-slate-500">
                  نقشی یافت نشد.
                </TableCell>
              </TableRow>
            ) : (
              roles.map((role) => (
                <TableRow key={role.RoleId}>
                  <TableCell className="text-slate-500">{role.RoleId}</TableCell>
                  <TableCell className="font-medium text-slate-800">
                    {role.RoleName}
                  </TableCell>
                  <TableCell className="max-w-md truncate text-slate-500">
                    {role.Description}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1.5">
                      <EditRoleDialog role={role} />
                      <ConfirmDialog
                        trigger={
                          <Button variant="destructive" size="icon-sm" aria-label="حذف">
                            <Trash2 className="size-3.5" />
                          </Button>
                        }
                        title="حذف نقش"
                        description={`آیا از حذف نقش «${role.RoleName}» مطمئن هستید؟`}
                        onConfirm={async () => {
                          await removeMutation.mutateAsync(role.RoleId);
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

      <AssignUserRoleCard roles={roles} />
    </div>
  );
}
