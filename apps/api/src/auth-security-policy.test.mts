import { describe, expect, it } from "vitest";
import { buildAuthSecurityPolicy } from "./auth-security-policy.mjs";

describe("WASLA Better Auth security policy", () => {
  it("pins a seven-day database session and daily refresh window", () => {
    expect(buildAuthSecurityPolicy("production").session).toEqual({
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
    });
  });

  it("pins secure, HttpOnly, same-site cookies in production and keeps CSRF/origin checks enabled", () => {
    const policy = buildAuthSecurityPolicy("production");
    expect(policy.advanced).toEqual({
      useSecureCookies: true,
      disableCSRFCheck: false,
      disableOriginCheck: false,
      defaultCookieAttributes: {
        httpOnly: true,
        secure: true,
        sameSite: "lax",
        path: "/",
      },
    });
  });

  it("keeps local development usable without Secure cookies", () => {
    const policy = buildAuthSecurityPolicy("development");
    expect(policy.advanced.defaultCookieAttributes).toEqual({
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      path: "/",
    });
  });
});
