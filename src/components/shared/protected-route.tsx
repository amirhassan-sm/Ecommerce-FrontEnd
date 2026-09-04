"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/providers/auth-provider";
import { PageLoader } from "@/components/shared/page-loader";
import { isDemoMode } from "@/lib/demo-mode";

interface Props {
  children: ReactNode;
  requireAdmin?: boolean;
}

export function ProtectedRoute({ children, requireAdmin = false }: Props) {
  const { isAuthenticated, isAdmin, isLoading, enterDemoAdmin } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;
    if (requireAdmin && isDemoMode() && !isAdmin) {
      enterDemoAdmin();
      return;
    }
    if (!isAuthenticated) {
      router.replace("/login");
      return;
    }
    if (requireAdmin && !isAdmin) {
      router.replace("/");
    }
  }, [isAuthenticated, isAdmin, isLoading, requireAdmin, router, enterDemoAdmin]);

  if (isLoading) {
    return (
      <PageLoader
        fullScreen={requireAdmin}
        title={requireAdmin ? "پنل مدیریت" : "فروشگاه من"}
        description="در حال بررسی دسترسی شما..."
      />
    );
  }

  if (!isAuthenticated || (requireAdmin && !isAdmin)) return null;

  return <>{children}</>;
}
