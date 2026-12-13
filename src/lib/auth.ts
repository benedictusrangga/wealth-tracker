import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "./supabase/server";

export const getUser = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) return null;
  const meta = (claims.user_metadata ?? {}) as { display_name?: unknown };
  return { id: claims.sub, email: claims.email ?? "", name: typeof meta.display_name === "string" ? meta.display_name : "" };
});

export async function requireUser() {
  return (await getUser()) ?? redirect("/masuk");
}
