import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

export type ApiUser = {
  id: string;
  email?: string;
  [key: string]: unknown;
};

export type ApiSession = {
  access_token: string;
  refresh_token?: string;
  token_type: string;
  expires_in?: number;
  user: ApiUser;
};

type ApiResult<T> = { data: T; error: Error | null };
type AuthListener = (event: string, session: ApiSession | null) => void;

const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? "http://127.0.0.1:8000").replace(/\/+$/, "");
const SESSION_KEY = "morrow.api.session";
/** Local-only marker so route guards treat the user as signed in without a real JWT. */
export const AUTH_BYPASS_TOKEN = "bypass-test";
export const AUTH_BYPASS_USER_ID = "bypass-test-user";

export function isAuthBypassSession(value: ApiSession | null | undefined): boolean {
  return value?.access_token === AUTH_BYPASS_TOKEN;
}

let session: ApiSession | null = null;
const listeners = new Set<AuthListener>();

const storage = {
  async get() {
    const raw = Platform.OS === "web"
      ? (typeof localStorage === "undefined" ? null : localStorage.getItem(SESSION_KEY))
      : await SecureStore.getItemAsync(SESSION_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as ApiSession;
    } catch {
      return null;
    }
  },
  async set(value: ApiSession | null) {
    if (Platform.OS === "web") {
      if (typeof localStorage !== "undefined") {
        value ? localStorage.setItem(SESSION_KEY, JSON.stringify(value)) : localStorage.removeItem(SESSION_KEY);
      }
      return;
    }
    if (value) await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(value));
    else await SecureStore.deleteItemAsync(SESSION_KEY);
  },
};

async function setSession(next: ApiSession | null, event: string) {
  session = next;
  await storage.set(next);
  listeners.forEach((listener) => listener(event, next));
}

function errorMessage(payload: unknown, status: number) {
  if (payload && typeof payload === "object") {
    const detail = (payload as { detail?: unknown; error?: unknown }).detail
      ?? (payload as { error?: unknown }).error;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) return detail.map((item) => JSON.stringify(item)).join(", ");
  }
  return `Request failed (${status})`;
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit & { auth?: boolean } = {},
): Promise<T> {
  if (!API_URL) throw new Error("EXPO_PUBLIC_API_URL is not configured");
  if (!session) session = await storage.get();

  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  const bypass = isAuthBypassSession(session);
  if (init.auth !== false && session?.access_token && !bypass) {
    headers.set("Authorization", `Bearer ${session.access_token}`);
  }

  let response = await fetch(`${API_URL}${path}`, { ...init, headers });
  if (
    response.status === 401
    && init.auth !== false
    && !bypass
    && session?.refresh_token
    && path !== "/api/auth/refresh"
  ) {
    const refreshResponse = await fetch(`${API_URL}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ refresh_token: session.refresh_token }),
    });
    if (refreshResponse.ok) {
      const tokens = await refreshResponse.json() as Pick<ApiSession, "access_token" | "refresh_token" | "token_type">;
      await setSession({ ...session, ...tokens }, "TOKEN_REFRESHED");
      headers.set("Authorization", `Bearer ${tokens.access_token}`);
      response = await fetch(`${API_URL}${path}`, { ...init, headers });
    } else {
      await setSession(null, "SIGNED_OUT");
    }
  }
  const payload = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) throw new Error(errorMessage(payload, response.status));
  return payload as T;
}

export const http = {
  get: <T>(path: string) => apiFetch<T>(path),
  post: <T>(path: string, body?: unknown) =>
    apiFetch<T>(path, { method: "POST", body: body === undefined ? undefined : JSON.stringify(body) }),
  patch: <T>(path: string, body: unknown) =>
    apiFetch<T>(path, { method: "PATCH", body: JSON.stringify(body) }),
  put: <T>(path: string, body: unknown) =>
    apiFetch<T>(path, { method: "PUT", body: JSON.stringify(body) }),
  delete: <T = void>(path: string) => apiFetch<T>(path, { method: "DELETE" }),
};

const resourceRoutes: Record<string, string> = {
  habits: "/api/habits",
  goals: "/api/goals",
  focus_sessions: "/api/focus/active",
  shop_items: "/api/shop/items",
  inventory: "/api/shop/inventory",
  profiles: "/api/auth/me",
  companion_profiles: "/api/auth/me",
  player_progress: "/api/auth/me",
  companion_characters: "/api/companion/characters",
  companion_memories: "/api/companion/memories",
  conversations: "/api/companion/conversations",
  messages: "/api/companion/messages",
  user_achievements: "/api/achievements/mine",
  user_challenge_progress: "/api/challenges/progress",
  user_world_unlocks: "/api/world/unlocks",
  user_location_unlocks: "/api/world/location-unlocks",
  user_world_state: "/api/world/state",
  home_placements: "/api/world/placements",
  study_group_members: "/api/groups/members",
  study_group_tasks: "/api/groups/tasks",
  seasonal_events: "/api/seasonal/events",
  event_challenges: "/api/seasonal/challenges",
  user_event_progress: "/api/seasonal/progress",
  wellbeing_entries: "/api/wellness/check-ins",
  journal_entries: "/api/wellness/journal",
  task_subtasks: "/api/tasks/subtasks",
  subjects: "/api/subjects",
  tasks: "/api/tasks",
};

type Filter = { op: string; column: string; value: unknown };

class RestQuery implements PromiseLike<ApiResult<any>> {
  private action: "select" | "insert" | "update" | "upsert" | "delete" = "select";
  private payload: unknown;
  private filters: Filter[] = [];
  private ordering?: { column: string; ascending?: boolean; nullsFirst?: boolean };
  private rowLimit?: number;
  private cardinality: "many" | "single" | "maybeSingle" = "many";

  constructor(private table: string) {}
  select(_columns = "*") { return this; }
  insert(value: unknown) { this.action = "insert"; this.payload = value; return this; }
  update(value: unknown) { this.action = "update"; this.payload = value; return this; }
  upsert(value: unknown, _options?: unknown) { this.action = "upsert"; this.payload = value; return this; }
  delete() { this.action = "delete"; return this; }
  eq(column: string, value: unknown) { this.filters.push({ op: "eq", column, value }); return this; }
  in(column: string, value: unknown[]) { this.filters.push({ op: "in", column, value }); return this; }
  gte(column: string, value: unknown) { this.filters.push({ op: "gte", column, value }); return this; }
  lte(column: string, value: unknown) { this.filters.push({ op: "lte", column, value }); return this; }
  order(column: string, options?: { ascending?: boolean; nullsFirst?: boolean }) {
    this.ordering = { column, ...options }; return this;
  }
  limit(value: number) { this.rowLimit = value; return this; }
  single() { this.cardinality = "single"; return this; }
  maybeSingle() { this.cardinality = "maybeSingle"; return this; }

  private async execute(): Promise<ApiResult<any>> {
    try {
      const base = resourceRoutes[this.table] ?? `/api/${this.table.replaceAll("_", "-")}`;
      const idFilter = this.filters.find((filter) => filter.op === "eq" && filter.column === "id");
      const itemPath = idFilter ? `${base}/${encodeURIComponent(String(idFilter.value))}` : base;
      const remaining = this.filters.filter((filter) => filter !== idFilter);
      const params = new URLSearchParams();
      remaining.forEach(({ op, column, value }) => {
        params.append(op === "eq" ? column : `${column}__${op}`, Array.isArray(value) ? value.join(",") : String(value));
      });
      if (this.ordering) {
        params.set("order_by", this.ordering.column);
        params.set("order", this.ordering.ascending === false ? "desc" : "asc");
      }
      if (this.rowLimit !== undefined) params.set("limit", String(this.rowLimit));
      const path = `${itemPath}${params.size ? `?${params}` : ""}`;

      let data: any;
      if (this.action === "select") data = await http.get(path);
      else if (this.action === "insert") data = await http.post(path, this.payload);
      else if (this.action === "update") data = await http.patch(path, this.payload);
      else if (this.action === "upsert") data = await http.put(path, this.payload);
      else data = await http.delete(path);

      if (this.action === "select" && this.table === "profiles") data = data?.profile ?? null;
      if (this.action === "select" && this.table === "companion_profiles") data = data?.companion ?? null;
      if (this.action === "select" && this.table === "player_progress") data = data?.progress ?? null;
      if (this.cardinality !== "many" && Array.isArray(data)) data = data[0] ?? null;
      return { data, error: null };
    } catch (error) {
      return { data: null, error: error instanceof Error ? error : new Error(String(error)) };
    }
  }

  then<TResult1 = ApiResult<any>, TResult2 = never>(
    onfulfilled?: ((value: ApiResult<any>) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): PromiseLike<TResult1 | TResult2> {
    return this.execute().then(onfulfilled, onrejected);
  }
}

const rpcRoutes: Record<string, { method?: "GET" | "POST" | "DELETE"; path: (body: any) => string; body?: (body: any) => unknown }> = {
  complete_habit: { path: (b) => `/api/habits/${b.p_habit_id}/complete`, body: (b) => ({ completion_date: b.p_completion_date, idempotency_key: b.p_idempotency_key }) },
  complete_goal: { path: (b) => `/api/goals/${b.p_goal_id}/complete`, body: (b) => ({ idempotency_key: b.p_idempotency_key }) },
  start_focus_session: { path: () => "/api/focus/start", body: (b) => ({ planned_seconds: b.p_planned_seconds, subject_id: b.p_subject_id, idempotency_key: b.p_idempotency_key }) },
  pause_focus_session: { path: (b) => `/api/focus/${b.p_session_id}/pause` },
  resume_focus_session: { path: (b) => `/api/focus/${b.p_session_id}/resume` },
  finish_focus_session: { path: (b) => `/api/focus/${b.p_session_id}/finish`, body: (b) => ({ idempotency_key: b.p_idempotency_key }) },
  cancel_focus_session: { path: (b) => `/api/focus/${b.p_session_id}/cancel` },
  award_activity_reward: {
    path: () => "/api/rewards/award",
    body: (b) => ({
      activity_type: b.p_activity_type,
      activity_id: b.p_activity_id,
      xp: b.p_xp,
      coins: b.p_coins,
      idempotency_key: b.p_idempotency_key,
      metadata: b.p_metadata,
    }),
  },
  purchase_shop_item: { path: () => "/api/shop/purchase", body: (b) => ({ item_id: b.p_item_id }) },
  equip_item: { path: () => "/api/shop/equip", body: (b) => ({ item_id: b.p_item_id }) },
  unequip_slot: { path: (b) => `/api/shop/unequip/${b.p_slot}` },
  set_current_location: { path: () => "/api/world/location", body: (b) => ({ location_id: b.p_location_id }) },
  set_current_world: { path: () => "/api/world/current", body: (b) => ({ world_id: b.p_world_id }) },
  approve_companion_memory: { path: (b) => `/api/companion/memories/${b.p_memory_id}/approve` },
  delete_companion_memory: { path: (b) => `/api/companion/memories/${b.p_memory_id}`, method: "DELETE" },
  create_companion_memory: { path: () => "/api/companion/memories", body: (b) => ({ content: b.p_content }) },
  list_my_study_groups: { method: "GET", path: () => "/api/groups" },
  create_study_group: { path: () => "/api/groups", body: (b) => ({ name: b.p_name }) },
  join_study_group: { path: () => "/api/groups/join", body: (b) => ({ invite_code: b.p_invite_code }) },
  complete_event_challenge: { path: (b) => `/api/seasonal/challenges/${b.p_challenge_id}/complete` },
  complete_onboarding: {
    path: () => "/api/auth/onboarding",
    body: (b) => ({
      display_name: b.p_display_name,
      academic_goals: b.p_academic_goals,
      wellbeing_goals: b.p_wellbeing_goals,
      preferred_routine: b.p_preferred_routine,
      notification_preferences: b.p_notification_preferences,
      timezone: b.p_timezone,
    }),
  },
  approve_study_plan: { path: () => "/api/study-plans/approve" },
  export_own_data: { method: "GET", path: () => "/api/account/export" },
  delete_own_app_data: { method: "DELETE", path: () => "/api/auth/account" },
};

const functionRoutes: Record<string, string> = {
  "companion-chat": "/api/ai/companion-chat",
  "generate-study-plan": "/api/ai/study-plan",
  "generate-habit-suggestions": "/api/ai/habit-suggestions",
  "generate-reflection-prompt": "/api/ai/reflection-prompt",
  "delete-account": "/api/auth/account",
};

async function wrapped<T>(fn: () => Promise<T>): Promise<ApiResult<T>> {
  try { return { data: await fn(), error: null }; }
  catch (error) {
    return {
      data: null as T,
      error: error instanceof Error ? error : new Error(String(error)),
    };
  }
}

export const api = {
  from: (table: string) => new RestQuery(table),
  rpc: <T = unknown>(name: string, body: any = {}) => wrapped<T>(async () => {
    const route = rpcRoutes[name];
    if (!route) return http.post<T>(`/api/${name.replaceAll("_", "-")}`, body);
    const method = route.method ?? "POST";
    const payload = route.body ? route.body(body) : undefined;
    if (method === "GET") return http.get<T>(route.path(body));
    if (method === "DELETE") return http.delete<T>(route.path(body));
    return http.post<T>(route.path(body), payload);
  }),
  functions: {
    invoke: <T = unknown>(name: string, options?: { body?: unknown }) => wrapped(() => {
      return name === "delete-account"
        ? http.delete<T>(functionRoutes[name])
        : http.post<T>(functionRoutes[name] ?? `/api/ai/${name}`, options?.body ?? {});
    }),
  },
  auth: {
    async getSession() {
      if (!session) session = await storage.get();
      return { data: { session }, error: null };
    },
    async getUser() {
      if (!session) session = await storage.get();
      return { data: { user: session?.user ?? null }, error: null };
    },
    onAuthStateChange(listener: AuthListener) {
      listeners.add(listener);
      return { data: { subscription: { unsubscribe: () => listeners.delete(listener) } } };
    },
    signUp: ({ email, password }: { email: string; password: string }) =>
      wrapped(async () => {
        const tokens = await apiFetch<Omit<ApiSession, "user">>("/api/auth/register", {
          method: "POST", auth: false, headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        const provisional: ApiSession = { ...tokens, user: { id: "", email } };
        await setSession(provisional, "SIGNED_IN");
        const user = await http.get<ApiUser>("/api/auth/me");
        const data = { ...provisional, user };
        await setSession(data, "USER_UPDATED");
        return { session: data, user };
      }),
    signInWithPassword: ({ email, password }: { email: string; password: string }) =>
      wrapped(async () => {
        const tokens = await apiFetch<Omit<ApiSession, "user">>("/api/auth/login", {
          method: "POST", auth: false, headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });
        const provisional: ApiSession = { ...tokens, user: { id: "", email } };
        await setSession(provisional, "SIGNED_IN");
        const user = await http.get<ApiUser>("/api/auth/me");
        const data = { ...provisional, user };
        await setSession(data, "USER_UPDATED");
        return { session: data, user };
      }),
    async signOut(): Promise<{ error: Error | null }> {
      await setSession(null, "SIGNED_OUT");
      return { error: null };
    },
    /** Dev/test only: enter the app without calling the backend. */
    async enterBypass(): Promise<{ session: ApiSession; user: ApiUser }> {
      const data: ApiSession = {
        access_token: AUTH_BYPASS_TOKEN,
        token_type: "bearer",
        user: {
          id: AUTH_BYPASS_USER_ID,
          email: "bypass@test.local",
        },
      };
      await setSession(data, "SIGNED_IN");
      return { session: data, user: data.user };
    },
    resetPasswordForEmail: (email: string, _options?: unknown) =>
      wrapped(() => apiFetch("/api/auth/password/forgot", {
        method: "POST", auth: false, headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      })),
    updateUser: ({ password }: { password: string }) =>
      wrapped(() => http.post("/api/auth/password/reset", { password })),
    resend: ({ email }: { type: string; email: string }) =>
      wrapped(() => apiFetch("/api/auth/verify/resend", {
        method: "POST", auth: false, headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      })),
  },
};
