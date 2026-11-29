import {describe, expect, it} from "vitest";

import {
  isAllowedAuth0Admin,
  normalizeAuth0AdminEmails,
  normalizeAuth0Domain,
  parseAuth0AdminEmails,
} from "@/shared/Auth0";

describe("Auth0 configuration helpers", () => {
  it("normalizes the provider hostname and admin email list", () => {
    expect(normalizeAuth0Domain(" Accounts.VZ.GAY ")).toBe("accounts.vz.gay");
    expect(normalizeAuth0AdminEmails([
      " Admin@example.com ",
      "OWNER@example.com",
    ])).toEqual(["admin@example.com", "owner@example.com"]);
    expect(parseAuth0AdminEmails('["ADMIN@example.com"]')).toEqual([
      "admin@example.com",
    ]);
  });

  it("rejects malformed or duplicate provider configuration", () => {
    expect(() => normalizeAuth0Domain("https://accounts.vz.gay/path"))
      .toThrow("hostname");
    expect(() => normalizeAuth0AdminEmails([]))
      .toThrow("at least one");
    expect(() => normalizeAuth0AdminEmails([
      "admin@example.com",
      "ADMIN@example.com",
    ])).toThrow("duplicates");
    expect(() => parseAuth0AdminEmails("admin@example.com"))
      .toThrow("JSON array");
  });

  it("requires a verified email that exactly matches the admin allowlist", () => {
    const allowed = new Set(["admin@example.com"]);
    const verifiedProfile = {email_verified: true};

    expect(isAllowedAuth0Admin({
      email: "ADMIN@example.com",
      emailVerified: true,
      profile: verifiedProfile,
    }, allowed)).toBe(true);
    expect(isAllowedAuth0Admin({
      email: "admin@example.com",
      emailVerified: false,
      profile: verifiedProfile,
    }, allowed)).toBe(false);
    expect(isAllowedAuth0Admin({
      email: "admin@example.com",
      emailVerified: true,
      profile: {email_verified: false},
    }, allowed)).toBe(false);
    expect(isAllowedAuth0Admin({
      email: "other@example.com",
      emailVerified: true,
      profile: verifiedProfile,
    }, allowed)).toBe(false);
  });
});
