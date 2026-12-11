---
title: Use VZ Accounts to sign in to the dashboard
description: Configure VZ Accounts as the verified, allowlisted sign-in for microfeed administrators.
---

Use the VZ Accounts identity at `accounts.vz.gay` to sign in to the microfeed
dashboard. Each site still restricts administration to its own verified email
allowlist. Public articles and RSS feeds do not require an account.

## Register the microfeed client

In the VZ Accounts source configuration, register the public client ID
`vzmicrofeed` and add this exact callback URL for the blog site:

```text
https://blog.vz.gay/api/auth/oauth2/callback/vzaccounts
```

For local development, also register the callback for the origin printed by
`yarn manage dev`, commonly:

```text
http://localhost:4321/api/auth/oauth2/callback/vzaccounts
```

The sign-in uses OpenID Connect authorization code flow with PKCE S256. The
Worker verifies the ID token signature against the VZ Accounts JWKS and checks
the issuer, audience, expiry, verified email, and per-instance allowlist.

## Configure a site

From the microfeed source repository, save the verified administrator emails:

```console
yarn manage auth configure-vz-accounts --instance <instance-name>
```

Enter the comma-separated email addresses allowed to administer this site. To
apply the setting to a Cloudflare instance, deploy it through the normal
management workflow:

```console
yarn manage deploy --instance <instance-name>
```

For the manual GitHub Actions workflow, configure the optional
`MICROFEED_VZ_ACCOUNTS_ADMIN_EMAILS` Actions secret. Keep it configured on
future updates to retain VZ Accounts sign-in. Removing it deploys without the
provider.

After VZ Accounts is configured, the dashboard login accepts only VZ Accounts;
local password and passkey sign-in endpoints are disabled. The public blog,
articles, and RSS feed remain readable without signing in.