import {
  normalizeAdminEmail,
  validateAdminEmail,
} from "./AdminCredentials";

export const VZ_ACCOUNTS_ISSUER = "https://accounts.vz.gay";
export const VZ_ACCOUNTS_CLIENT_ID = "vzmicrofeed";
export const VZ_ACCOUNTS_PROVIDER_ID = "vzaccounts";
export const VZ_ACCOUNTS_JWKS_URL =
  `${VZ_ACCOUNTS_ISSUER}/.well-known/jwks.json`;

export function normalizeVzAccountsAdminEmails(
  values: readonly string[],
): string[] {
  if (values.length === 0) {
    throw new Error("Add at least one VZ Accounts admin email address.");
  }
  const emails = values.map((value) => {
    const email = normalizeAdminEmail(value);
    const error = validateAdminEmail(email);
    if (error) {
      throw new Error(`Invalid VZ Accounts admin email: ${error}`);
    }
    return email;
  });
  if (new Set(emails).size !== emails.length) {
    throw new Error("VZ Accounts admin emails must not contain duplicates.");
  }
  return emails;
}

export function parseVzAccountsAdminEmails(value: string): string[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    throw new Error(
      "MICROFEED_VZ_ACCOUNTS_ADMIN_EMAILS must be a JSON array of email addresses.",
    );
  }
  if (!Array.isArray(parsed) || !parsed.every(entry => typeof entry === "string")) {
    throw new Error(
      "MICROFEED_VZ_ACCOUNTS_ADMIN_EMAILS must be a JSON array of email addresses.",
    );
  }
  return normalizeVzAccountsAdminEmails(parsed);
}

export function isAllowedVzAccountsAdmin(
  input: {email?: unknown; emailVerified?: unknown},
  allowedEmails: ReadonlySet<string>,
): boolean {
  if (input.emailVerified !== true || typeof input.email !== "string") {
    return false;
  }
  return allowedEmails.has(normalizeAdminEmail(input.email));
}