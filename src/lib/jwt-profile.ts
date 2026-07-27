import { decodeJwt } from "jose";
import type { UserProfileDto } from "@/types/api";

const NAME_ID =
  "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier";
const ROLE =
  "http://schemas.microsoft.com/ws/2008/06/identity/claims/role";

function asString(value: unknown): string | undefined {
  if (typeof value === "string" && value.trim()) return value;
  if (typeof value === "number") return String(value);
  return undefined;
}

function asStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map(asString).filter((item): item is string => Boolean(item));
  }
  const single = asString(value);
  return single ? [single] : [];
}

/** Build a minimal profile from JWT when /UserManagement/me is unavailable. */
export function profileFromAccessToken(token: string): UserProfileDto | null {
  try {
    const payload = decodeJwt(token);
    const idRaw =
      asString(payload[NAME_ID]) ??
      asString(payload.nameid) ??
      asString(payload.sub);

    const userId = Number(idRaw);
    if (!Number.isFinite(userId) || userId <= 0) return null;

    const roles = [
      ...asStringArray(payload[ROLE]),
      ...asStringArray(payload.role),
      ...asStringArray(payload.roles),
    ];

    return {
      UserId: userId,
      UserName: asString(payload.userName) ?? asString(payload.unique_name) ?? "",
      Firstname: asString(payload.firstName) ?? "",
      Lastname: asString(payload.lastName) ?? "",
      Roles: [...new Set(roles)],
    };
  } catch {
    return null;
  }
}
