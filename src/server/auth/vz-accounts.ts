import {
  createRemoteJWKSet,
  jwtVerify,
  type JWTVerifyGetKey,
} from "jose";
import type {OAuth2Tokens, OAuth2UserInfo} from "@better-auth/core/oauth2";

import {
  VZ_ACCOUNTS_CLIENT_ID,
  VZ_ACCOUNTS_ISSUER,
  VZ_ACCOUNTS_JWKS_URL,
  isAllowedVzAccountsAdmin,
  parseVzAccountsAdminEmails,
} from "@/shared/VzAccounts";

export {
  VZ_ACCOUNTS_CLIENT_ID,
  VZ_ACCOUNTS_ISSUER,
  VZ_ACCOUNTS_PROVIDER_ID,
} from "@/shared/VzAccounts";

export class VzAccountsConfigurationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "VzAccountsConfigurationError";
  }
}

export interface VzAccountsRuntimeConfig {
  adminEmails: ReadonlySet<string>;
  clientId: string;
}

type VzAccountsEnvironment = Pick<
  Env,
  "MICROFEED_VZ_ACCOUNTS_ADMIN_EMAILS"
>;

const remoteJwks = createRemoteJWKSet(new URL(VZ_ACCOUNTS_JWKS_URL));

function configuredValue(value: string | undefined): string | undefined {
  const normalized = value?.trim();
  return normalized || undefined;
}

export function readVzAccountsRuntimeConfig(
  runtimeEnv: VzAccountsEnvironment,
): VzAccountsRuntimeConfig | null {
  const emails = configuredValue(runtimeEnv.MICROFEED_VZ_ACCOUNTS_ADMIN_EMAILS);
  if (!emails || emails === "[]") return null;
  try {
    return {
      adminEmails: new Set(parseVzAccountsAdminEmails(emails)),
      clientId: VZ_ACCOUNTS_CLIENT_ID,
    };
  } catch (error) {
    if (error instanceof Error) {
      throw new VzAccountsConfigurationError(error.message);
    }
    throw error;
  }
}

export function vzAccountsRuntimeConfiguration(
  runtimeEnv: VzAccountsEnvironment,
): {config: VzAccountsRuntimeConfig | null; error?: string} {
  try {
    return {config: readVzAccountsRuntimeConfig(runtimeEnv)};
  } catch (error) {
    if (!(error instanceof VzAccountsConfigurationError)) throw error;
    return {config: null, error: error.message};
  }
}

export async function vzAccountsUserInfo(
  tokens: OAuth2Tokens,
  config: VzAccountsRuntimeConfig,
  keySet: JWTVerifyGetKey = remoteJwks,
): Promise<OAuth2UserInfo | null> {
  if (!tokens.idToken) return null;
  try {
    const {payload} = await jwtVerify(tokens.idToken, keySet, {
      algorithms: ["ES256"],
      audience: config.clientId,
      issuer: VZ_ACCOUNTS_ISSUER,
    });
    const email = payload.email;
    if (
      typeof payload.sub !== "string" ||
      typeof email !== "string" ||
      !isAllowedVzAccountsAdmin(
        {email, emailVerified: payload.email_verified},
        config.adminEmails,
      )
    ) {
      return null;
    }
    return {
      id: payload.sub,
      email,
      emailVerified: true,
      name: typeof payload.name === "string"
        ? payload.name
        : typeof payload.preferred_username === "string"
          ? payload.preferred_username
          : email,
    };
  } catch {
    return null;
  }
}