import {
  AUTH0_PROVIDER_ID,
  isAllowedAuth0Admin,
  normalizeAuth0Domain,
  parseAuth0AdminEmails,
} from "@/shared/Auth0";

export {AUTH0_PROVIDER_ID, isAllowedAuth0Admin};

export class Auth0ConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "Auth0ConfigurationError";
  }
}

export interface Auth0RuntimeConfig {
  adminEmails: ReadonlySet<string>;
  clientId: string;
  clientSecret: string;
  domain: string;
}

type Auth0Environment = Pick<
  Env,
  | "MICROFEED_AUTH0_ADMIN_EMAILS"
  | "MICROFEED_AUTH0_CLIENT_ID"
  | "MICROFEED_AUTH0_CLIENT_SECRET"
  | "MICROFEED_AUTH0_DOMAIN"
>;

function configuredValue(value: string | undefined): string | undefined {
  const normalized = value?.trim();
  return normalized || undefined;
}

export function readAuth0RuntimeConfig(
  runtimeEnv: Auth0Environment,
): Auth0RuntimeConfig | null {
  const values = {
    adminEmails: configuredValue(runtimeEnv.MICROFEED_AUTH0_ADMIN_EMAILS) === "[]"
      ? undefined
      : configuredValue(runtimeEnv.MICROFEED_AUTH0_ADMIN_EMAILS),
    clientId: configuredValue(runtimeEnv.MICROFEED_AUTH0_CLIENT_ID),
    clientSecret: configuredValue(runtimeEnv.MICROFEED_AUTH0_CLIENT_SECRET),
    domain: configuredValue(runtimeEnv.MICROFEED_AUTH0_DOMAIN),
  };
  if (Object.values(values).every((value) => value === undefined)) {
    return null;
  }
  const missing = Object.entries(values)
    .filter(([, value]) => value === undefined)
    .map(([key]) => `MICROFEED_AUTH0_${key.replace(/[A-Z]/gu, letter => `_${letter}`).toUpperCase()}`);
  if (missing.length > 0) {
    throw new Auth0ConfigurationError(
      `Auth0 login is partially configured. Configure: ${missing.join(", ")}.`,
    );
  }
  let domain: string;
  let adminEmails: string[];
  try {
    domain = normalizeAuth0Domain(values.domain!);
    adminEmails = parseAuth0AdminEmails(values.adminEmails!);
  } catch (error) {
    if (error instanceof Error) {
      throw new Auth0ConfigurationError(error.message);
    }
    throw error;
  }
  return {
    adminEmails: new Set(adminEmails),
    clientId: values.clientId!,
    clientSecret: values.clientSecret!,
    domain,
  };
}

export function auth0RuntimeConfiguration(
  runtimeEnv: Auth0Environment,
): {config: Auth0RuntimeConfig | null; error?: string} {
  try {
    return {config: readAuth0RuntimeConfig(runtimeEnv)};
  } catch (error) {
    if (!(error instanceof Auth0ConfigurationError)) throw error;
    return {config: null, error: error.message};
  }
}
