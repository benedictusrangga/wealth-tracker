import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/supabase/env";

const emailTypes = ["email", "recovery", "email_change"] as const;

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  // Daftar tetap: mencegah pengalihan ke situs lain.
  const asked = request.nextUrl.searchParams.get("next");
  const next = asked === "/ubah-sandi" || asked === "/pengaturan" ? asked : "/";
  // Tautan token_hash dari templat email bisa dibuka di perangkat mana pun, tidak seperti code (PKCE).
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const type = emailTypes.find((item) => item === request.nextUrl.searchParams.get("type"));
  if (tokenHash && type) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (!error) return NextResponse.redirect(new URL(type === "recovery" ? "/ubah-sandi" : next, siteUrl));
  } else if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, siteUrl));
  }
  return NextResponse.redirect(new URL("/masuk?info=tautan", siteUrl));
}
