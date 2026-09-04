import { createDemoSeed, type DemoState } from "@/lib/demo/seed";
import snapshot from "@/lib/demo/snapshot.json";

const STORAGE_KEY = `shopping_demo_store_${
  "capturedAt" in snapshot && snapshot.capturedAt
    ? String(snapshot.capturedAt)
    : "fallback"
}`;

let memory: DemoState | null = null;

function cloneSeed(): DemoState {
  return structuredClone(createDemoSeed());
}

export function getDemoState(): DemoState {
  if (memory) return memory;

  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        memory = JSON.parse(raw) as DemoState;
        return memory;
      }
    } catch {
      // corrupted local cache — fall through to seed
    }
  }

  memory = cloneSeed();
  return memory;
}

export function saveDemoState(): void {
  if (!memory || typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(memory));
  } catch {
    // quota / private mode
  }
}

export function mutateDemo(mutator: (state: DemoState) => void): DemoState {
  const state = getDemoState();
  mutator(state);
  saveDemoState();
  return state;
}

export function nextId(state: DemoState, key: keyof DemoState["nextIds"]): number {
  const value = state.nextIds[key];
  state.nextIds[key] = value + 1;
  return value;
}

export function getDemoUserProfile(userId: number) {
  const user =
    getDemoState().users.find((item) => item.UserId === userId) ??
    getDemoState().users.find((item) => item.Roles.some((role) => role.toLowerCase() === "admin"));
  if (!user) return null;
  return {
    UserId: user.UserId,
    UserName: user.UserName,
    Firstname: user.Firstname,
    Lastname: user.Lastname,
    Roles: [...user.Roles],
  };
}
