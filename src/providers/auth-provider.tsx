"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { clearTokens, getAccessToken, setTokens } from "@/lib/auth-storage";
import { getErrorMessage } from "@/lib/api-client";
import { isAdminRole } from "@/lib/format";
import { profileFromAccessToken } from "@/lib/jwt-profile";
import { authService } from "@/services/auth.service";
import { userService } from "@/services/user.service";
import type { LoginDto, RegisterDto, UserProfileDto } from "@/types/api";
import {
  DEMO_GUEST_KEY,
  demoAccessToken,
  demoRefreshToken,
  isDemoMode,
  userIdFromDemoToken,
} from "@/lib/demo-mode";
import { getDemoUserProfile } from "@/lib/demo/store";

interface AuthContextValue {
  user: UserProfileDto | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (payload: LoginDto) => Promise<void>;
  register: (payload: RegisterDto) => Promise<void>;
  logout: () => void;
  refreshProfile: () => Promise<void>;
  enterDemoAdmin: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfileDto | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const logout = useCallback(() => {
    clearTokens();
    setUser(null);
    if (isDemoMode() && typeof window !== "undefined") {
      localStorage.setItem(DEMO_GUEST_KEY, "1");
    }
  }, []);

  const profileFromDemoToken = useCallback((token: string | null) => {
    const userId = userIdFromDemoToken(token);
    return userId ? getDemoUserProfile(userId) : getDemoUserProfile(1);
  }, []);

  const enterDemoAdmin = useCallback(() => {
    if (!isDemoMode()) return;
    if (typeof window !== "undefined") {
      localStorage.removeItem(DEMO_GUEST_KEY);
    }
    setTokens(demoAccessToken(1), demoRefreshToken(1));
    const profile = getDemoUserProfile(1);
    if (profile) setUser(profile);
  }, []);

  const refreshProfile = useCallback(async () => {
    const token = getAccessToken();
    if (!token) {
      setUser(null);
      return;
    }

    try {
      const profile = await userService.getMe();
      setUser(profile);
    } catch {
      const fallback = isDemoMode()
        ? profileFromDemoToken(token)
        : profileFromAccessToken(token);
      if (fallback) setUser(fallback);
      else {
        clearTokens();
        setUser(null);
      }
    }
  }, [profileFromDemoToken]);

  useEffect(() => {
    let mounted = true;

    async function bootstrap() {
      try {
        if (isDemoMode() && typeof window !== "undefined") {
          const guest = localStorage.getItem(DEMO_GUEST_KEY) === "1";
          if (!getAccessToken() && !guest) {
            setTokens(demoAccessToken(1), demoRefreshToken(1));
          }
        }

        const token = getAccessToken();
        if (!token) return;

        try {
          const profile = await userService.getMe();
          if (mounted) setUser(profile);
        } catch {
          const fallback = isDemoMode()
            ? profileFromDemoToken(token)
            : profileFromAccessToken(token);
          if (mounted) setUser(fallback);
          if (!fallback) clearTokens();
        }
      } finally {
        if (mounted) setIsLoading(false);
      }
    }

    void bootstrap();

    const onLogout = () => logout();
    window.addEventListener("auth:logout", onLogout);
    return () => {
      mounted = false;
      window.removeEventListener("auth:logout", onLogout);
    };
  }, [logout]);

  const login = useCallback(async (payload: LoginDto) => {
    const demoAdminNames = new Set(["admin", "amirhassan"]);
    if (isDemoMode() && demoAdminNames.has(payload.UserName.trim().toLowerCase())) {
      enterDemoAdmin();
      return;
    }

    try {
      const result = await authService.login(payload);
      const accessToken = result.Item?.AccessToken;
      const refreshToken = result.Item?.RefreshToken;

      if (!result.Success || !accessToken || !refreshToken) {
        const details = result.Errors?.filter(Boolean).join("، ");
        throw new Error(details || result.Message || "ورود ناموفق بود");
      }

      setTokens(accessToken, refreshToken);
      if (isDemoMode() && typeof window !== "undefined") {
        localStorage.removeItem(DEMO_GUEST_KEY);
      }

      try {
        const profile = await userService.getMe();
        setUser(profile);
      } catch {
        const fallback = isDemoMode()
          ? profileFromDemoToken(accessToken)
          : profileFromAccessToken(accessToken);
        if (!fallback) {
          throw new Error(
            "ورود موفق بود ولی پروفایل کاربر دریافت نشد. API را از Visual Studio ری‌استارت کنید.",
          );
        }
        setUser(fallback);
      }
    } catch (error) {
      throw new Error(getErrorMessage(error, "ورود ناموفق بود"));
    }
  }, [enterDemoAdmin, profileFromDemoToken]);

  const register = useCallback(async (payload: RegisterDto) => {
    try {
      const result = await authService.register(payload);
      const accessToken = result.Item?.AccessToken;
      const refreshToken = result.Item?.RefreshToken;

      if (!result.Success || !accessToken || !refreshToken) {
        const details = result.Errors?.filter(Boolean).join("، ");
        throw new Error(details || result.Message || "ثبت‌نام ناموفق بود");
      }

      setTokens(accessToken, refreshToken);
      if (isDemoMode() && typeof window !== "undefined") {
        localStorage.removeItem(DEMO_GUEST_KEY);
      }

      try {
        const profile = await userService.getMe();
        setUser(profile);
      } catch {
        const fallback = isDemoMode()
          ? profileFromDemoToken(accessToken)
          : profileFromAccessToken(accessToken);
        if (!fallback) {
          throw new Error(
            "ثبت‌نام موفق بود ولی پروفایل کاربر دریافت نشد. API را ری‌استارت کنید.",
          );
        }
        setUser(fallback);
      }
    } catch (error) {
      throw new Error(getErrorMessage(error, "ثبت‌نام ناموفق بود"));
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      isAdmin: isAdminRole(user?.Roles),
      login,
      register,
      logout,
      refreshProfile,
      enterDemoAdmin,
    }),
    [user, isLoading, login, register, logout, refreshProfile, enterDemoAdmin],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth باید داخل AuthProvider استفاده شود");
  return ctx;
}
