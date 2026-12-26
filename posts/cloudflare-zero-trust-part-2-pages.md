---
title: Cloudflare Zero Trust Part 2 — Protecting a Cloudflare Pages Application with Access
date: 2026-12-24
category: tech
module: infra
summary: Deploy a real Cloudflare Pages demo under a custom domain and learn how Cloudflare Access policies, email authentication, and alternate URL protection can secure it.
---

In [Part 1 — Cloudflare Zero Trust fundamentals](/posts/cloudflare-zero-trust-fundamentals/), we looked at how Zero Trust changes the way we think about application security. We also covered the difference between Cloudflare Access, Tunnel, Gateway and WARP.

Now let's move from theory to implementation.

Imagine we have an internal documentation website, a QA dashboard or a small web application hosted on Cloudflare Pages. The application is reachable from the Internet, but we only want authorized users to see it.

How can we place an authentication layer in front of it without adding a login system to the application itself?

In this tutorial, I deploy a sample application on Cloudflare Pages and explain how Cloudflare Access can protect it. The deployment and custom domain have been verified; the Access configuration and authentication examples are based on official Cloudflare documentation and have not been tested in this lab.

## What are we going to build?

We will create a simple static web application, deploy it to Cloudflare Pages and associate a custom domain with it. Then we will walk through the configuration required to restrict access to authorized identities.

For this lab, I am using a separate subdomain of ReTechNotes:

- Main website: `retechnotes.online` (remains public)
- Test application: [lab.retechnotes.online](https://lab.retechnotes.online/) (public demo; intended Access hostname)

Using a separate application lets us experiment without affecting visitors to the main website. The demo contains no sensitive information. It is intentionally public because Cloudflare Access has not been enabled in this lab.

### Before Zero Trust

```mermaid
flowchart LR
    A[Visitor] --> B["lab.retechnotes.online"]
    B --> C["Cloudflare Pages"]
```

Before Access is configured, anyone who can reach the URL can view the demo application.

### After Zero Trust (target architecture)

```mermaid
flowchart TD
    A[Visitor] --> B["lab.retechnotes.online"]
    B --> C["Cloudflare Access"]
    C --> D{Identity authenticated and policy satisfied?}
    D -->|Yes| E["Cloudflare Pages"]
    D -->|No| F["Access denied"]
```

**Important:** This diagram shows the target architecture, not the current state of the demo. Alternative Pages URLs must also be protected or redirected.

## Prerequisites

- A Cloudflare account with access to Pages and Cloudflare Zero Trust.
- A domain managed by Cloudflare for the custom hostname used in this lab.
- A basic understanding of DNS and CNAME records.
- A browser and terminal for testing.

No Kubernetes cluster, AWS account or Cloudflare Tunnel is needed for this Pages example.

## Step 1 — Create a sample application

Rather than starting with an existing production application, let's create a minimal HTML page.

From your terminal, create a new folder:

```bash
mkdir zero-trust-lab
cd zero-trust-lab
```

Create a file named `index.html`:

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <title>Zero Trust Lab</title>
</head>
<body>
    <h1>Cloudflare Zero Trust Lab</h1>
    <p>Welcome to the demo application.</p>
    <p>This application will be protected by Cloudflare Access.</p>
</body>
</html>
```

This deliberately simple page has no authentication code. Our goal is to demonstrate that Cloudflare Access can enforce a policy before an authorized visitor reaches the application.

The folder structure is:

```text
zero-trust-lab/
└── index.html
```

## Step 2 — Deploy the application to Cloudflare Pages

Cloudflare Pages supports Direct Upload for deploying static website assets. For this lab we do not need to connect a GitHub repository or configure a CI/CD pipeline.

1. Sign in to the Cloudflare dashboard.
2. Open **Workers & Pages**.
3. Create a Pages project using the direct upload option.
4. Choose a project name, such as `zero-trust-lab`.
5. Upload the folder containing `index.html`.
6. Deploy the site.

Cloudflare assigns a default URL ending in `.pages.dev`. Note the exact hostname displayed in your deployment dashboard; it may differ from the example if the project name is unavailable.

![Pages project creation](/assets/img/01-pages-deployment.png)

![Pages deployment details](/assets/img/02-pages-deployment.png)

Open the default Pages URL and confirm the HTML page is displayed.

![Sample application on the default Pages URL](/assets/img/02-pages-default-url.png)

## Step 3 — Configure a custom domain

Next, we want our application to use the subdomain `lab.retechnotes.online`.

In the Cloudflare dashboard:

1. Open **Workers & Pages** and select the lab project.
2. Go to **Custom domains**.
3. Choose **Set up a custom domain**.
4. Enter `lab.retechnotes.online`.
5. Follow the activation steps and wait for the custom domain to become active.

When the domain's DNS is managed in Cloudflare, Pages can automatically configure the required CNAME record as part of this process.

### What happens in DNS?

The expected DNS record looks like this:

| Record type | Name | Target |
| --- | --- | --- |
| CNAME | lab | The actual `.pages.dev` hostname assigned to the lab project |

The target should match your project. Cloudflare's proxy and CNAME flattening can affect what public DNS lookups display, so the definitive configured record is the one shown in the Cloudflare DNS dashboard.

## Step 4 — Verify the application is publicly accessible

Before enabling Access, we need a baseline. Open the [demo at lab.retechnotes.online](https://lab.retechnotes.online/) in a private or incognito browser window:

The deployed demo was successfully opened at this URL without a Cloudflare Access login prompt. It displayed the heading **Cloudflare Zero Trust Lab** and the welcome message.

You can also inspect the HTTP response from your terminal:

```bash
curl -I https://lab.retechnotes.online/
```

For this public static demo, the expected response is a successful HTTP status such as `200 OK`. A successful response confirms the hostname is reachable; it does not itself establish that Access is enabled.

![Deployed sample application before Access](/assets/img/01-pages-default-url.png)

### What have we learned so far?

We have deployed a sample application and made it available under a custom domain. However, configuring DNS and hosting an application on Cloudflare Pages does not automatically enforce an identity-based access policy.

At this stage, our lab application is public. We have not yet restricted who can access it.

## Step 5 — Configure Cloudflare Zero Trust Access

Now that our application is publicly accessible, let's
understand how Cloudflare Access can protect it.

Before creating an Access application, we need to set
up a Cloudflare Zero Trust organization.

The Zero Trust Free plan is sufficient for this example.

Follow the official documentation to complete the setup:

[Getting started with Cloudflare Zero Trust](https://developers.cloudflare.com/cloudflare-one/setup/)

> **Note:** The remaining configuration steps are based
> on Cloudflare's official documentation and have not
> been tested in this lab.

### 5.1 Create an Access application

1. Open the Cloudflare Zero Trust dashboard.
2. Navigate to Access controls > Applications.
3. Select Create new application.
4. Select Self-hosted and private.
5. Select Add public hostname.

Configure the application as follows:

| Setting | Value |
| --- | --- |
| Application name | Zero Trust Lab |
| Session duration | 24 hours |
| Subdomain | lab |
| Domain | retechnotes.online |
| Path | Leave empty |

Leaving the path empty makes the application policy apply to the entire hostname. Select the lab subdomain only, not the main website or a wildcard covering it. Ensure the lab DNS record is proxied through Cloudflare.

### 5.2 Configure authentication

Cloudflare Access supports several authentication
methods, including:

- One-time PIN (OTP)
- Cloudflare identity provider
- Google Workspace
- Microsoft Entra ID
- Okta

For the documented configuration, use email-based One-time PIN authentication. New Zero Trust organizations may default to the Cloudflare identity provider, so enable One-time PIN explicitly if needed.

Navigate to:

Zero Trust > Integrations > Identity providers

Select Add new identity provider and choose
One-time PIN.

Unlike a traditional username and password system,
this method allows approved users to authenticate
using a temporary code sent to their email address.

### 5.3 Create an Access policy

An Access policy determines who can access the
application.

Configure the following policy:

| Setting | Value |
| --- | --- |
| Policy name | Allow authorized users |
| Action | Allow |
| Include | Emails |
| Value | Your authorized email address |

Select One-time PIN as an available authentication
method for the application and save the configuration.

Cloudflare Access follows a deny-by-default approach.
Users must satisfy an applicable Allow policy to
access the application.

## Step 6 — Understand the authentication flow

Once the configuration is complete, open the
application in an incognito browser window:

https://lab.retechnotes.online/

After Access has been configured, an unauthenticated visitor should be prompted to authenticate rather than immediately seeing the application. The following screenshots are reference images from Cloudflare, not screenshots captured from the ReTechNotes lab.

### 6.1 Enter your email address

The visitor enters their email address on the
Cloudflare Access login page.

![Cloudflare Access email login](/assets/img/cloudflare-access-login.webp)

*Reference image: Cloudflare Developer Documentation,
[One-time PIN login](https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/one-time-pin/).
Licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Unmodified.*

If the email address is permitted by an Access
policy, Cloudflare sends a temporary login code.

### 6.2 Verify the one-time PIN

The authorized visitor enters the code received
by email.

![Cloudflare Access PIN verification](/assets/img/cloudflare-access-otp.webp)

*Reference image: Cloudflare Developer Documentation,
[One-time PIN login](https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/one-time-pin/).
Licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
Unmodified.*

If authentication succeeds and the applicable
Access policy is satisfied, the visitor is
redirected to the application.

### Authentication flow

```mermaid
flowchart TD
    A[Visitor] --> B[Cloudflare Access]
    B --> C[Enter email address]
    C --> D{Email allowed?}
    D -->|Yes| E[Receive one-time PIN]
    E --> F[Verify PIN]
    F --> G[Cloudflare Pages application]
    D -->|No| H[No login code sent]
```

### 6.3 Expected test results

| Scenario | Expected result |
| --- | --- |
| Authorized email | Login code received |
| Unauthorized email | Login code not sent |
| Unauthenticated visitor | Authentication required |
| Valid authenticated session | Application accessible |

Cloudflare may display a message indicating that a
code was sent even for an unauthorized email address.
This prevents the login page from revealing which
email addresses are permitted.

## Step 7 — Prevent access through alternative URLs

An important security consideration when protecting
Cloudflare Pages is that the application may have
multiple URLs.

For example:

| URL | Purpose |
| --- | --- |
| lab.retechnotes.online | Custom domain |
| `<project>.pages.dev` | Default Pages URL (use your actual project hostname) |
| Preview deployment URLs | Development previews |

Protecting the custom domain does not automatically
protect every alternative URL.

### Protect the default Pages URL

Cloudflare supports Bulk Redirects to redirect the
default pages.dev hostname to the protected custom domain. Create a Bulk Redirect list for the actual project hostname and add a redirect rule using that list. Enable subpath matching and preserve the path and query string when appropriate. Decide whether preview subdomains should also redirect or have their own Access policy.

Follow the official documentation:

[Redirect Pages to a custom domain](https://developers.cloudflare.com/pages/how-to/redirect-to-custom-domain/)

### Protect preview deployments

Cloudflare Pages also provides an Access policy option for preview deployments. Enabling that option alone does not protect the production pages.dev hostname or the custom domain.

[Secure preview deployments](https://developers.cloudflare.com/pages/configuration/preview-deployments/)

Before hosting sensitive information, test each known production and preview hostname in a private browser session and verify that no alternate URL returns the protected application without authentication. Check nested paths as well as the homepage. A redirect or login prompt is the expected unauthenticated outcome, not proof of a successful authenticated session.

## What have we learned?

- Cloudflare Pages provides static application hosting.
- Cloudflare DNS connects a custom domain to the application.
- Cloudflare Access provides an authentication layer.
- Identity providers authenticate users.
- Access policies determine who is authorized.
- Alternative application URLs must also be considered.
- Cloudflare Tunnel is not required for this Pages example.

## Conclusion

Cloudflare Access allows us to introduce identity-based
security in front of a web application without building
a separate authentication system into the application.

In this lab, the deployment and custom domain were verified. The Access setup remains a documented configuration example rather than a completed security test.

Although this example uses Cloudflare Pages, the same concept can be extended to applications hosted outside
Cloudflare.

In Part 3, we will explore how Cloudflare Zero Trust
can be used to securely access applications hosted
outside Cloudflare, including cloud environments,
virtual machines, Kubernetes clusters, and
on-premises infrastructure.

## References

- [Cloudflare Pages](https://developers.cloudflare.com/pages/)
- [Cloudflare Zero Trust setup](https://developers.cloudflare.com/cloudflare-one/setup/)
- [Self-hosted applications](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/)
- [One-time PIN authentication](https://developers.cloudflare.com/cloudflare-one/integrations/identity-providers/one-time-pin/)
- [Pages custom domain redirects](https://developers.cloudflare.com/pages/how-to/redirect-to-custom-domain/)
- [Pages preview deployments](https://developers.cloudflare.com/pages/configuration/preview-deployments/)
