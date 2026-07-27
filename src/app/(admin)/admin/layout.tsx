"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { ArrowRight, LogOut, Menu } from "lucide-react";
import { ProtectedRoute } from "@/components/shared/protected-route";
import { AdminNav } from "@/components/admin/admin-nav";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useAuth } from "@/providers/auth-provider";

function AdminShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="sticky top-0 hidden h-screen flex-col bg-slate-900 lg:flex">
        <div className="flex h-16 shrink-0 items-center gap-2 border-b border-slate-800 px-6">
          <span className="text-lg font-black text-white">پنل مدیریت</span>
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-4">
          <AdminNav />
        </div>
        <div className="shrink-0 border-t border-slate-800 p-3">
          <Button
            variant="ghost"
            className="w-full justify-start text-slate-300 hover:bg-slate-800 hover:text-white"
            render={<Link href="/" />}
            nativeButton={false}
          >
            <ArrowRight className="size-4" />
            بازگشت به فروشگاه
          </Button>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-4 md:px-6">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="lg:hidden"
                  aria-label="باز کردن منو"
                />
              }
            >
              <Menu />
            </SheetTrigger>
            <SheetContent side="right" className="w-[280px] bg-slate-900 p-0">
              <SheetHeader className="border-b border-slate-800 p-4">
                <SheetTitle className="text-white">پنل مدیریت</SheetTitle>
              </SheetHeader>
              <div className="flex-1 overflow-y-auto px-3 py-4">
                <AdminNav onNavigate={() => setMobileOpen(false)} />
              </div>
            </SheetContent>
          </Sheet>

          <div className="flex-1">
            <p className="text-xs text-slate-400">خوش آمدید</p>
            <p className="text-sm font-semibold text-slate-800">
              {user?.Firstname} {user?.Lastname}
            </p>
          </div>

          <Button variant="outline" size="sm" onClick={logout}>
            <LogOut className="size-4" />
            خروج
          </Button>
        </header>

        <main className="flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <ProtectedRoute requireAdmin>
      <AdminShell>{children}</AdminShell>
    </ProtectedRoute>
  );
}
