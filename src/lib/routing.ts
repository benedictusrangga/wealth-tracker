const publicPages = new Set(["/mulai", "/masuk", "/daftar", "/lupa-sandi", "/auth/callback", "/kalkulator"]);

export function redirectTarget(path: string, signedIn: boolean) {
  if (signedIn) return path === "/masuk" || path === "/daftar" ? "/" : null;
  if (path === "/") return "/mulai";
  return publicPages.has(path) ? null : "/masuk";
}
