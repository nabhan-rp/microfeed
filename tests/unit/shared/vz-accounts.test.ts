import {describe, expect, it} from "vitest";

import {
  isAllowedVzAccountsAdmin,
  normalizeVzAccountsAdminEmails,
  parseVzAccountsAdminEmails,
} from "@/shared/VzAccounts";

describe("VZ Accounts configuration helpers", () => {
  it("normalizes and parses the admin email allowlist", () => {
    expect(normalizeVzAccountsAdminEmails([
      " Writer@example.com ",
      "OWNER@example.com",
    ])).toEqual(["writer@example.com", "owner@example.com"]);
    expect(parseVzAccountsAdminEmails('["WRITER@example.com"]')).toEqual([
      "writer@example.com",
    ]);
  });

  it("rejects malformed, empty, or duplicate admin emails", () => {
    expect(() => normalizeVzAccountsAdminEmails([])).toThrow("at least one");
    expect(() => normalizeVzAccountsAdminEmails([
      "writer@example.com",
      "WRITER@example.com",
    ])).toThrow("duplicates");
    expect(() => parseVzAccountsAdminEmails("writer@example.com"))
      .toThrow("JSON array");
  });

  it("requires a verified email that exactly matches the allowlist", () => {
    const allowed = new Set(["writer@example.com"]);
    expect(isAllowedVzAccountsAdmin({
      email: "WRITER@example.com",
      emailVerified: true,
    }, allowed)).toBe(true);
    expect(isAllowedVzAccountsAdmin({
      email: "writer@example.com",
      emailVerified: false,
    }, allowed)).toBe(false);
    expect(isAllowedVzAccountsAdmin({
      email: "other@example.com",
      emailVerified: true,
    }, allowed)).toBe(false);
  });
});