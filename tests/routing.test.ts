import { expect, it } from "vitest";
import { redirectTarget } from "@/lib/routing";

it("visitors reach the introduction without opening protected pages", () => {
  expect(redirectTarget("/", false)).toBe("/mulai");
  for (const path of ["/mulai", "/kalkulator", "/masuk", "/daftar", "/auth/callback", "/lupa-sandi"])
    expect(redirectTarget(path, false)).toBeNull();
  for (const path of ["/aset", "/pengaturan/ekspor", "/ubah-sandi", "/mulai/private"])
    expect(redirectTarget(path, false)).toBe("/masuk");
});
it("sign-in leads back to a stable dashboard and password recovery stays reachable", () => {
  for (const path of ["/masuk", "/daftar"]) expect(redirectTarget(path, true)).toBe("/");
  for (const path of ["/", "/ubah-sandi", "/auth/callback"]) expect(redirectTarget(path, true)).toBeNull();
});
