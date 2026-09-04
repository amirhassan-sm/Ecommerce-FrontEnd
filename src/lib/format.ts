export function getApiBaseUrl(): string {
  // Browser: same-origin Next.js rewrite → avoids CORS / mixed network issues
  if (typeof window !== "undefined") {
    return "/backend";
  }

  return process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5250";
}

export function getMediaBaseUrl(): string {
  if (typeof window !== "undefined") {
    return "/backend";
  }

  return process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5250";
}

const PERSIAN_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"] as const;

export function toPersianDigits(value: string | number): string {
  return String(value).replace(/\d/g, (digit) => PERSIAN_DIGITS[Number(digit)]);
}

export function formatPrice(amount: number): string {
  const formatted = new Intl.NumberFormat("fa-IR").format(Math.round(amount));
  return `${formatted} تومان`;
}

export function formatDate(value: string): string {
  try {
    return new Intl.DateTimeFormat("fa-IR", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(value));
  } catch {
    return toPersianDigits(value);
  }
}

export function resolveMediaUrl(path?: string | null): string {
  if (!path) return "/placeholder-product.svg";
  if (
    path.startsWith("http://") ||
    path.startsWith("https://") ||
    path.startsWith("data:") ||
    path.startsWith("/demo/") ||
    path.startsWith("/placeholder")
  ) {
    return path;
  }
  const base = getMediaBaseUrl().replace(/\/$/, "");
  return `${base}${path.startsWith("/") ? path : `/${path}`}`;
}

export function orderStatusLabel(status: string): string {
  const map: Record<string, string> = {
    Confirmed: "تأیید شده",
    Cancelled: "لغو شده",
  };
  return map[status] ?? status;
}

export function isAdminRole(roles?: Array<string | null | undefined> | string | null): boolean {
  const list = Array.isArray(roles) ? roles : roles ? [roles] : [];
  return list.some(
    (role) => typeof role === "string" && role.toLowerCase().includes("admin"),
  );
}
