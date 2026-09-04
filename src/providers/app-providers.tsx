"use client";

import { AuthProvider } from "@/providers/auth-provider";
import { QueryProvider } from "@/providers/query-provider";
import { ReduxProvider } from "@/providers/redux-provider";
import { Toaster } from "@/components/ui/sonner";
import { DemoBanner } from "@/components/shared/demo-banner";
import type { ReactNode } from "react";

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <QueryProvider>
      <ReduxProvider>
        <AuthProvider>
          <DemoBanner />
          {children}
          <Toaster richColors position="top-center" dir="rtl" />
        </AuthProvider>
      </ReduxProvider>
    </QueryProvider>
  );
}
