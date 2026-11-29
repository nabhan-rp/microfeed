import {describe, expect, it} from "vitest";

import {readAuth0RuntimeConfig} from "@/server/auth/auth0";

describe("readAuth0RuntimeConfig", () => {
  it("disables Auth0 when no provider settings are present", () => {
    expect(readAuth0RuntimeConfig({})).toBeNull();
    expect(readAuth0RuntimeConfig({
      MICROFEED_AUTH0_ADMIN_EMAILS: "[]",
    })).toBeNull();
  });

  it("requires complete settings once any provider setting is configured", () => {
    expect(() => readAuth0RuntimeConfig({
      MICROFEED_AUTH0_DOMAIN: "accounts.vz.gay",
    })).toThrow("partially configured");
  });

  it("returns normalized provider settings and an email allowlist", () => {
    expect(readAuth0RuntimeConfig({
      MICROFEED_AUTH0_ADMIN_EMAILS: '["Admin@example.com"]',
      MICROFEED_AUTH0_CLIENT_ID: "client-id",
      MICROFEED_AUTH0_CLIENT_SECRET: "client-secret",
      MICROFEED_AUTH0_DOMAIN: "Accounts.VZ.GAY",
    })).toEqual({
      adminEmails: new Set(["admin@example.com"]),
      clientId: "client-id",
      clientSecret: "client-secret",
      domain: "accounts.vz.gay",
    });
  });
});
