import {describe, expect, it} from "vitest";
import {
  createLocalJWKSet,
  exportJWK,
  generateKeyPair,
  SignJWT,
} from "jose";

import {
  readVzAccountsRuntimeConfig,
  vzAccountsUserInfo,
} from "@/server/auth/vz-accounts";
import {
  VZ_ACCOUNTS_CLIENT_ID,
  VZ_ACCOUNTS_ISSUER,
} from "@/shared/VzAccounts";

describe("VZ Accounts OIDC runtime", () => {
  it("disables the provider without an allowlist and rejects malformed config", () => {
    expect(readVzAccountsRuntimeConfig({})).toBeNull();
    expect(readVzAccountsRuntimeConfig({
      MICROFEED_VZ_ACCOUNTS_ADMIN_EMAILS: "[]",
    })).toBeNull();
    expect(() => readVzAccountsRuntimeConfig({
      MICROFEED_VZ_ACCOUNTS_ADMIN_EMAILS: "not-json",
    })).toThrow("JSON array");
  });

  it("verifies the signed ID token and only returns allowlisted verified users", async () => {
    const {privateKey, publicKey} = await generateKeyPair("ES256");
    const publicJwk = {...await exportJWK(publicKey), kid: "vz-test-key"};
    const keySet = createLocalJWKSet({keys: [publicJwk]});
    const config = {
      adminEmails: new Set(["writer@example.com"]),
      clientId: VZ_ACCOUNTS_CLIENT_ID,
    };
    const createToken = (claims: Record<string, unknown>) =>
      new SignJWT(claims)
        .setProtectedHeader({alg: "ES256", kid: "vz-test-key"})
        .setIssuer(VZ_ACCOUNTS_ISSUER)
        .setAudience(VZ_ACCOUNTS_CLIENT_ID)
        .setSubject("vzu_writer")
        .setIssuedAt()
        .setExpirationTime("5m")
        .sign(privateKey);

    const accepted = await vzAccountsUserInfo(
      {idToken: await createToken({
        email: "Writer@example.com",
        email_verified: true,
        name: "Writer",
      })},
      config,
      keySet,
    );
    expect(accepted).toEqual({
      email: "Writer@example.com",
      emailVerified: true,
      id: "vzu_writer",
      name: "Writer",
    });

    const unverified = await vzAccountsUserInfo(
      {idToken: await createToken({
        email: "writer@example.com",
        email_verified: false,
      })},
      config,
      keySet,
    );
    expect(unverified).toBeNull();

    const wrongAudience = await vzAccountsUserInfo(
      {idToken: await new SignJWT({
        email: "writer@example.com",
        email_verified: true,
      })
        .setProtectedHeader({alg: "ES256", kid: "vz-test-key"})
        .setIssuer(VZ_ACCOUNTS_ISSUER)
        .setAudience("another-client")
        .setSubject("vzu_writer")
        .setIssuedAt()
        .setExpirationTime("5m")
        .sign(privateKey)},
      config,
      keySet,
    );
    expect(wrongAudience).toBeNull();
  });
});