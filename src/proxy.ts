import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseKey, supabaseUrl } from "@/lib/supabase/env";

const PUBLIC_PATHS = ["/masuk", "/daftar", "/lupa-sandi", "/auth/callback", "/kalkulator"];

/** Memperbarui sesi dan pengalihan awal. Izin tetap diperiksa di lapisan data dan RLS. */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list, headers) {
        list.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });
  // Jangan sisipkan kode di antara pembuatan client dan getClaims.
  const { data } = await supabase.auth.getClaims();

  const path = request.nextUrl.pathname;
  const isPublic = PUBLIC_PATHS.includes(path);
  const target =
    !data?.claims && !isPublic
      ? "/masuk"
      : data?.claims && (path === "/masuk" || path === "/daftar")
        ? "/"
        : null;
  if (!target) return response;

  const redirect = NextResponse.redirect(new URL(target, request.url));
  redirect.headers.set("Cache-Control", "private, no-store");
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon.png|icon-512.png|manifest.webmanifest).*)"],
};
