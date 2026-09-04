/** Demo mode serves a local fixture API so the Vercel frontend works without a live backend. */

export const DEMO_GUEST_KEY = "shopping_demo_guest";
export const DEMO_ADMIN_USER = "admin";
export const DEMO_USER_NAME = "user";
export const DEMO_PASSWORD = "demo";

let liveApiUnreachable = false;

export function markLiveApiUnreachable(): void {
  liveApiUnreachable = true;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("demo:enabled"));
  }
}

export function isForcedDemoMode(): boolean {
  const flag = process.env.NEXT_PUBLIC_DEMO_MODE;
  return flag === "true" || flag === "1";
}

export function isDemoMode(): boolean {
  if (isForcedDemoMode() || liveApiUnreachable) return true;
  const flag = process.env.NEXT_PUBLIC_DEMO_MODE;
  if (flag === "false" || flag === "0") return false;
  return false;
}

export function demoAccessToken(userId: number): string {
  return `demo-access-${userId}`;
}

export function demoRefreshToken(userId: number): string {
  return `demo-refresh-${userId}`;
}

export function userIdFromDemoToken(token: string | null | undefined): number | null {
  if (!token) return null;
  const value = token.replace(/^Bearer\s+/i, "").trim();
  const match = /^demo-access-(\d+)$/.exec(value);
  if (!match) return null;
  const id = Number(match[1]);
  return Number.isFinite(id) && id > 0 ? id : null;
}
