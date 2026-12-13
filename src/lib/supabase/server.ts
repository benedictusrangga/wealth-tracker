import "server-only";
import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { supabaseKey, supabaseUrl } from "./env";

export async function createClient() {
  const store = await cookies();
  // Supabase membaca jam saat memeriksa sesi, jadi jangan ikut prerender.
  await io();
  return createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(list) {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Server Component tidak bisa menulis cookie; proxy.ts yang memperbarui sesi.
        }
      },
    },
  });
}
