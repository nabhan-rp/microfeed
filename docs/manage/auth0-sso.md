---
title: Use Auth0 to sign in to the dashboard
description: Configure Auth0 as a verified, allowlisted sign-in option for microfeed administrators.
---

Use the same Auth0 account across services while keeping each microfeed
dashboard restricted to its own approved administrator email addresses.
Auth0 tenant signup can remain open; signing up for Auth0 does not grant access
to a microfeed dashboard.

microfeed runs Astro on Cloudflare Workers and uses Better Auth to create its
server-side admin session. It does not use the Auth0 React SPA SDK quickstart.
If the Auth0 dashboard requires a technology selection for a Regular Web
Application, choose **Hono** as the closest Cloudflare/edge option, but do not
copy its sample code into microfeed.

## Create an Auth0 application for microfeed

Keep any existing Auth0 SPA application for the services that use it. Create a
separate **Regular Web Application** in the same Auth0 tenant for microfeed.
This server-side application uses a client secret; do not use the SPA
application's client ID for this setup.

For a microfeed site at `https://forum.example.com`, add this exact URL to
**Allowed Callback URLs**:

```text
https://forum.example.com/api/auth/callback/auth0
```

For local development, also add the callback URL for the local origin printed
by `yarn manage dev`, commonly:

```text
http://localhost:4321/api/auth/callback/auth0
```

Set the application's **Allowed Logout URLs** to the site's origin if required
by the Auth0 dashboard. The microfeed login flow itself is a server-side
redirect; the React SPA's Web Origin and silent-renew settings are not used by
this integration.

Keep the Auth0 tenant's existing sign-up policy and connections as you intend
for your other services. Do not configure a domain-wide restriction just to
protect microfeed. Instead, microfeed checks the verified Auth0 email against
its own per-instance administrator allowlist.

## Save the Auth0 settings

### When deploying with the manual GitHub Actions workflow

Add these four optional repository secrets under **Settings → Secrets and
variables → Actions**:

| Secret | Value |
| --- | --- |
| `MICROFEED_AUTH0_DOMAIN` | Auth0 hostname, without `https://` or a path. |
| `MICROFEED_AUTH0_CLIENT_ID` | Client ID for the Auth0 Regular Web Application. |
| `MICROFEED_AUTH0_CLIENT_SECRET` | Client secret for that application. |
| `MICROFEED_AUTH0_ADMIN_EMAILS` | Comma-separated list of verified email addresses allowed to administer this microfeed site. |

Set all four secrets or leave all four unset. A partial set stops the workflow
before deployment. The workflow applies these settings on both **create** and
**update** runs. On a new site, the workflow first creates the site with its
built-in login, then deploys again to enable Auth0. Keep all four secrets in
place for later updates where Auth0 should remain enabled; the workflow only
has temporary state for each run. An update with all four secrets unset
deploys without the Auth0 provider, so existing Auth0 sign-in will no longer
be available.

The configured branch can read these secrets, so only run a branch whose code
and workflow you trust. GitHub masks secret values in logs; never print them or
put them in command arguments. To set up the Auth0 callback, use the public
site address from the workflow summary and add:

```text
https://<site-address>/api/auth/callback/auth0
```

### When deploying from a local clone

From the microfeed source repository, run:

```console
yarn manage auth configure-auth0 --instance <instance-name>
```

Enter the Auth0 hostname, the new Regular Web Application's client ID, and the
comma-separated email addresses allowed to administer this instance. Enter
the application client secret at the hidden prompt; do not put it in a command
argument, source file, or chat. Each allowed email must be verified by Auth0.

The command saves non-secret settings in local instance state and the client
secret in that instance's ignored `.dev.vars` file with private permissions.
For local development, restart the server after configuring Auth0. To update a
Cloudflare instance, deploy the settings using the management workflow:

```console
yarn manage deploy --instance <instance-name>
```

The deploy passes the client secret to Wrangler through a temporary secrets
file and removes that file afterward. Keep the local `.dev.vars` file safe:
future deploys of an Auth0-enabled instance need the secret available there.
Do not commit `.microfeed/` or `.dev.vars`. These local settings are not
automatically available to a GitHub Actions run; configure the four Actions
secrets above when using that workflow.

## Verify sign-in

Open the microfeed dashboard login page and select **Continue with Auth0**.
Sign in using an allowlisted Auth0 account whose email is verified. That
identity receives admin access to this instance; other Auth0 accounts can
still sign up to the tenant but cannot administer this microfeed site.

Email/password and passkey login remain available as recovery options. If
Auth0 setup is incomplete, the login page reports the missing configuration
instead of silently enabling an incomplete provider.

If sign-in fails, verify that the callback URL exactly matches the current
site origin, the Auth0 hostname and client ID match the new Regular Web
Application, the client secret is current, and the identity's verified email
is present in the selected instance's allowlist. Correct the settings with
`yarn manage auth configure-auth0` and redeploy.
