"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Search, Trash2, UserRound } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { userService } from "@/services/user.service";
import { getErrorMessage } from "@/lib/api-client";
import { isAdminRole } from "@/lib/format";

export default function AdminUsersPage() {
  const [phrase, setPhrase] = useState("");
  const queryClient = useQueryClient();

  const usersQuery = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => {
      const res = await userService.getAll();
      return res.Item ?? [];
    },
  });

  const removeMutation = useMutation({
    mutationFn: (userId: number) => userService.deleteUser(userId),
    onSuccess: async (res) => {
      if (!res.Success) throw new Error(res.Message ?? "حذف کاربر ناموفق بود");
      toast.success("کاربر حذف شد");
      await queryClient.invalidateQueries({ queryKey: ["admin-users"] });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });

  const filteredUsers = useMemo(() => {
    const list = usersQuery.data ?? [];
    const term = phrase.trim().toLowerCase();
    if (!term) return list;
    return list.filter((user) =>
      [user.UserName, user.Firstname, user.Lastname]
        .join(" ")
        .toLowerCase()
        .includes(term),
    );
  }, [usersQuery.data, phrase]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">کاربران</h1>
        <p className="mt-1 text-sm text-slate-500">
          مشاهده و مدیریت کاربران ثبت‌نام‌شده در فروشگاه
        </p>
      </div>

      <div className="rounded-xl border border-slate-100 bg-white p-4">
        <Label className="mb-1.5">جستجوی کاربر</Label>
        <div className="relative max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={phrase}
            onChange={(event) => setPhrase(event.target.value)}
            placeholder="نام کاربری یا نام..."
            className="pr-8"
          />
        </div>
      </div>

      <div className="rounded-xl border border-slate-100 bg-white">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>شناسه</TableHead>
              <TableHead>نام کاربری</TableHead>
              <TableHead>نام و نام‌خانوادگی</TableHead>
              <TableHead>نقش‌ها</TableHead>
              <TableHead className="text-left">عملیات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {usersQuery.isLoading ? (
              Array.from({ length: 6 }).map((_, index) => (
                <TableRow key={index}>
                  <TableCell colSpan={5}>
                    <Skeleton className="h-8 w-full" />
                  </TableCell>
                </TableRow>
              ))
            ) : filteredUsers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-10 text-center text-slate-500">
                  کاربری یافت نشد.
                </TableCell>
              </TableRow>
            ) : (
              filteredUsers.map((user) => (
                <TableRow key={user.UserId}>
                  <TableCell className="text-slate-500">{user.UserId}</TableCell>
                  <TableCell className="font-medium text-slate-800">
                    <div className="flex items-center gap-2">
                      <UserRound className="size-4 text-slate-400" />
                      {user.UserName}
                    </div>
                  </TableCell>
                  <TableCell className="text-slate-600">
                    {user.Firstname} {user.Lastname}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {user.Roles.length === 0 ? (
                        <span className="text-xs text-slate-400">بدون نقش</span>
                      ) : (
                        user.Roles.map((role) => (
                          <Badge
                            key={role}
                            variant={isAdminRole([role]) ? "default" : "secondary"}
                          >
                            {role}
                          </Badge>
                        ))
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end">
                      <ConfirmDialog
                        trigger={
                          <Button variant="destructive" size="icon-sm" aria-label="حذف">
                            <Trash2 className="size-3.5" />
                          </Button>
                        }
                        title="حذف کاربر"
                        description={`آیا از حذف کاربر «${user.UserName}» مطمئن هستید؟`}
                        onConfirm={async () => {
                          await removeMutation.mutateAsync(user.UserId);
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
    </div>
  );
}
