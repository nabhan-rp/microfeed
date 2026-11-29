import {
  normalizeAdminEmail,
  validateAdminEmail,
} from "./AdminCredentials";

export const AUTH0_PROVIDER_ID = "auth0";

export function normalizeAuth0Domain(value: string): string {
  const domain = value.trim().toLowerCase();
  let url: URL;
  try {
    url = new URL(`https://${domain}`);
  } catch {
    throw new Error(
      "Use an Auth0 hostname without a protocol, path, or port.",
    );
  }
  if (
    url.hostname !== domain ||
    url.pathname !== "/" ||
    url.port ||
    url.username ||
    url.password
  ) {
    throw new Error(
      "Use an Auth0 hostname without a protocol, path, or port.",
    );
  }
  return domain;
}

export function normalizeAuth0AdminEmails(
  values: readonly string[],
): string[] {
  if (values.length === 0) {
    throw new Error("Add at least one Auth0 admin email address.");
  }
  const emails = values.map((value) => {
    const email = normalizeAdminEmail(value);
    const error = validateAdminEmail(email);
    if (error) {
      throw new Error(`Invalid Auth0 admin email: ${error}`);
    }
    return email;
  });
  if (new Set(emails).size !== emails.length) {
    throw new Error("Auth0 admin emails must not contain duplicates.");
  }
  return emails;
}

export function parseAuth0AdminEmails(value: string): string[] {
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    throw new Error(
      "MICROFEED_AUTH0_ADMIN_EMAILS must be a JSON array of email addresses.",
    );
  }
  if (!Array.isArray(parsed) || !parsed.every(entry => typeof entry === "string")) {
    throw new Error(
      "MICROFEED_AUTH0_ADMIN_EMAILS must be a JSON array of email addresses.",
    );
  }
  return normalizeAuth0AdminEmails(parsed);
}

export function isAllowedAuth0Admin(
  input: {
    email?: unknown;
    emailVerified?: unknown;
    profile?: unknown;
  },
  allowedEmails: ReadonlySet<string>,
): boolean {
  if (input.emailVerified !== true || typeof input.email !== "string") {
    return false;
  }
  const profile = input.profile;
  if (
    !profile ||
    typeof profile !== "object" ||
    !("email_verified" in profile) ||
    profile.email_verified !== true
  ) {
    return false;
  }
  return allowedEmails.has(normalizeAdminEmail(input.email));
}
