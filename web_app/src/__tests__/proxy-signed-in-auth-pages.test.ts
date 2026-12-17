/** @jest-environment node */
import { NextRequest } from "next/server";
import proxy from "@/proxy";

function signedInToken() {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const exp = Math.floor(Date.now() / 1000) + 3600;
  return `${encode({ alg: "HS256" })}.${encode({ sub: "1", exp })}.signature`;
}

function request(pathname: string, token?: string) {
  return new NextRequest(`http://localhost:3000${pathname}`, {
    headers: token ? { cookie: `token=${token}` } : {},
  });
}

describe("auth pages for a signed-in visitor", () => {
  it.each(["/login", "/register", "/forgot-password", "/fr/login", "/ar/register"])(
    "sends %s to the dashboard",
    async (pathname) => {
      const response = await proxy(request(pathname, signedInToken()));

      expect(response.status).toBe(307);
      expect(response.headers.get("location")).toContain("/dashboard");
    },
  );

  it.each(["/reset-password?token=abc", "/fr/reset-password?token=abc", "/ar/reset-password?token=abc"])(
    "keeps the reset link %s on the reset page",
    async (pathname) => {
      const response = await proxy(request(pathname, signedInToken()));

      expect(response.headers.get("location") ?? "").not.toContain("/dashboard");
    },
  );
});
