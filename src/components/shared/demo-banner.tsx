"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Info } from "lucide-react";
import { useAuth } from "@/providers/auth-provider";
import {
  DEMO_ADMIN_USER,
  DEMO_PASSWORD,
  isDemoMode,
} from "@/lib/demo-mode";
import { Button } from "@/components/ui/button";

export function DemoBanner() {
  const { isAdmin, enterDemoAdmin } = useAuth();
  const router = useRouter();
  const [visible, setVisible] = useState(isDemoMode());

  useEffect(() => {
    const show = () => setVisible(true);
    if (isDemoMode()) show();
    window.addEventListener("demo:enabled", show);
    return () => window.removeEventListener("demo:enabled", show);
  }, []);

  if (!visible) return null;

  function enterAdmin() {
    if (!isAdmin) enterDemoAdmin();
    router.push("/admin");
  }

  return (
    <div className="relative z-50 border-b border-amber-200 bg-amber-50 text-amber-950">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-xs md:px-6 md:text-sm">
        <p className="flex min-w-0 items-start gap-2">
          <Info className="mt-0.5 size-4 shrink-0 text-amber-600" />
          <span>
            <strong className="font-semibold">حالت دمو</strong> — بک‌اند روی سرور
            نیست؛ داده‌ها نمونه هستند و در همین مرورگر می‌مانند. ورود ادمین:{" "}
            <span dir="ltr" className="font-mono">
              {DEMO_ADMIN_USER} / {DEMO_PASSWORD}
            </span>
          </span>
        </p>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            className="h-7 border-amber-300 bg-white text-amber-900 hover:bg-amber-100"
            onClick={enterAdmin}
          >
            پنل ادمین
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="h-7 text-amber-900 hover:bg-amber-100"
            nativeButton={false}
            render={<Link href="/" />}
          >
            فروشگاه
          </Button>
        </div>
      </div>
    </div>
  );
}
