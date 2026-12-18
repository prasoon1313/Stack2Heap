import type {
  ProgressSnapshot,
  ProgressSyncAdapter,
} from "@/lib/stores/progressStore";

/**
 * Optional Supabase persistence seam.
 * Stack2Heap runs 100% in guest mode via localStorage when Supabase env vars are unset.
 */
export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function createOptionalSupabaseAdapter(
  accessToken?: string
): ProgressSyncAdapter | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey || !accessToken) return null;

  const endpoint = `${url.replace(/\/$/, "")}/rest/v1/user_progress`;
  const headers = {
    apikey: anonKey,
    Authorization: `Bearer ${accessToken}`,
    "Content-Type": "application/json",
  };

  return {
    async loadRemote(): Promise<Partial<ProgressSnapshot> | null> {
      const res = await fetch(`${endpoint}?select=snapshot&limit=1`, {
        headers,
      });
      if (!res.ok) return null;
      const rows = (await res.json()) as { snapshot?: Partial<ProgressSnapshot> }[];
      return rows[0]?.snapshot ?? null;
    },
    async saveRemote(snapshot: ProgressSnapshot): Promise<void> {
      await fetch(endpoint, {
        method: "POST",
        headers: { ...headers, Prefer: "resolution=merge-duplicates" },
        body: JSON.stringify({ snapshot }),
      });
    },
  };
}
