export function buildAuthSecurityPolicy(nodeEnvironment: string | undefined) {
  const production = nodeEnvironment === "production";
  return {
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
    },
    advanced: {
      useSecureCookies: production,
      disableCSRFCheck: false,
      disableOriginCheck: false,
      defaultCookieAttributes: {
        httpOnly: true,
        secure: production,
        sameSite: "lax" as const,
        path: "/",
      },
    },
  };
}
