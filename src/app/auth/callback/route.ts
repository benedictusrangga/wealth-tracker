import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/supabase/env";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  // Daftar tetap: mencegah pengalihan ke situs lain.
  const asked = request.nextUrl.searchParams.get("next");
  const next = asked === "/ubah-sandi" || asked === "/pengaturan" ? asked : "/";
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, siteUrl));
  }
  return NextResponse.redirect(new URL("/masuk?info=tautan", siteUrl));
}
