---
title: Cloudflare Zero Trust Part 3 — Securing Applications Beyond Cloudflare Pages
date: 2026-12-25
category: tech
module: infra
summary: Learn how Cloudflare Access and Cloudflare Tunnel protect applications hosted on local machines, virtual servers, cloud platforms and Kubernetes, with a practical email-protected Quick Tunnel lab.
---

In [Part 1 — Cloudflare Zero Trust fundamentals](/posts/cloudflare-zero-trust-fundamentals/), we explored the main components of Cloudflare Zero Trust. In [Part 2 — Protecting a Cloudflare Pages application](/posts/cloudflare-zero-trust-part-2-pages/), we deployed a Cloudflare Pages demo and walked through how an Access policy could protect it.

But what if the application is not hosted on Cloudflare?

Imagine a small web application running on a laptop, an internal dashboard running on a virtual machine, or a service deployed inside a Kubernetes cluster. We might want to give a colleague access to that application without making the underlying server publicly reachable.

Cloudflare offers two different capabilities that help solve this problem: Access and Tunnel.

## Access and Tunnel solve different problems

Cloudflare Access controls **who** can reach an application. Cloudflare Tunnel provides a connection between the application and Cloudflare's network.

| Component | Responsibility |
| --- | --- |
| DNS | Maps a hostname to the intended destination |
| Cloudflare Access | Authenticates visitors and evaluates access policies |
| Cloudflare Tunnel | Connects Cloudflare to a service through an outbound connection |
| cloudflared | Connector process that runs where it can reach the service |
| Application | Serves content and enforces its own business-level permissions |

Access and Tunnel can be used together, but they are not interchangeable. A Tunnel published to a public hostname is not automatically restricted to authenticated users.

## Option 1 — Protect an existing public application

Suppose we already have an application running on a server or behind a cloud load balancer. Its hostname is proxied by Cloudflare.

We can configure a Cloudflare Access application for that hostname, define the users or groups that can enter, and choose an authentication method.

```mermaid
flowchart LR
    A[Visitor] --> B[Cloudflare Access]
    B --> C{Authorized?}
    C -->|Yes| D[Public origin or load balancer]
    C -->|No| E[Access denied]
    D --> F[Application]
```

For example, an application available at `app.example.com` could be protected without migrating its hosting to Cloudflare.

There is an important security consideration. If visitors can reach the origin directly through its IP address, cloud load balancer hostname or another DNS name, they may bypass the Access policy.

Restrict direct origin access and validate Access tokens at the origin or through a suitable validating proxy. A firewall that allows Cloudflare IP addresses alone is not proof that a request passed the intended Access policy.

## Option 2 — Connect a private application using Cloudflare Tunnel

Now imagine the application is not exposed to the Internet at all.

Instead of creating a public listener on the origin, we can run the `cloudflared` connector on a machine that can reach the application. The connector initiates outbound connections to Cloudflare.

Cloudflare can route requests through those connections to the private service.

```mermaid
flowchart LR
    A[Visitor] --> B[Cloudflare Access]
    B --> C{Authorized?}
    C -->|No| D[Access denied]
    C -->|Yes| E[Cloudflare edge]
    F[cloudflared connector] -->|Outbound tunnel connection| E
    F --> G[Private web application]
```

The connector must be able to reach the origin and make the necessary outbound connections. Public inbound access to the origin should remain closed.

This design works independently of the hosting environment. The application could run on a physical server, a laptop, a virtual machine, a container or a Kubernetes cluster.

## Hands-on lab — Protect a local application without a Cloudflare account

A useful feature introduced in 2026 is email authentication for Cloudflare Quick Tunnels. A Quick Tunnel provides a temporary public hostname for a local service, and the optional `--allowed-mail` flag restricts visitors to approved email identities.

This is a convenient way to understand the difference between exposing a service and protecting it.

> **Lab scope:** The following exercise is a reproducible guide based on Cloudflare's documentation. The remote tunnel and email authentication results are expected outcomes, not results from a completed test. This lab uses only a temporary directory with harmless demo content.

Unlike a managed Zero Trust Access configuration, the email-protected Quick Tunnel does not require creating a Cloudflare organization, registering a domain or entering billing information.

Quick Tunnels are for development and testing. They should not be used as a replacement for managed Access policies or production-grade Cloudflare Tunnels.

### Step 1 — Create a dedicated demo application

We will serve a single HTML file from a newly created temporary directory. This avoids accidentally exposing an existing development directory or other files on our machine.

```bash
LAB_DIR="$(mktemp -d)"
cat > "$LAB_DIR/index.html" <<'HTML'
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Cloudflare Tunnel Lab</title>
</head>
<body>
  <h1>Cloudflare Tunnel Lab</h1>
  <p>This application is running on my local machine.</p>
  <p>No production data is stored here.</p>
</body>
</html>
HTML

python3 -m http.server 8091 --bind 127.0.0.1 --directory "$LAB_DIR"
```

Keep the terminal running. We bind the HTTP server to loopback so it is only reachable from the same machine under normal conditions.

Open another terminal and verify the application:

```bash
curl -I http://127.0.0.1:8091/
```

The expected response is HTTP 200. You can also open the address in a browser.

At this point, the application is local. It is not available from a public Internet hostname.

### Step 2 — Install cloudflared

Install the connector using the [official Cloudflare download instructions](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/downloads/).

For macOS users who use Homebrew:

```bash
brew install cloudflared
cloudflared --version
```

If you already have an older Homebrew installation:

```bash
brew upgrade cloudflared
cloudflared --version
```

Email-protected Quick Tunnels require cloudflared version 2026.9.2 or later. Check the version rather than assuming your installed binary supports the flag.

### Step 3 — Start an email-protected Quick Tunnel

Leave the Python HTTP server running. In a second terminal, run the following command, replacing the illustrative email address with your own:

```bash
cloudflared tunnel --url http://127.0.0.1:8091 \
  --allowed-mail 'you@example.com'
```

Cloudflare should print a temporary hostname ending in `.trycloudflare.com`. Open the exact URL shown in the terminal.

The expected traffic path is:

```mermaid
flowchart TD
    A[Visitor opens temporary URL] --> B[Email authentication]
    B --> C{Approved identity?}
    C -->|No| D[No access]
    C -->|Yes| E[Cloudflare Tunnel]
    E --> F[cloudflared]
    F --> G["127.0.0.1:8091"]
```

A bare Quick Tunnel command without the email restriction would make the demo accessible to anyone who obtains the generated URL. For this exercise, we start with the restriction enabled rather than temporarily exposing an unprotected service.

### Step 4 — Test the authentication flow

Open the generated hostname in an incognito browser window.

1. Confirm an authentication prompt is shown instead of the application content.
2. Enter the allowed email address.
3. Check the inbox for a one-time PIN and complete authentication.
4. Confirm the authorized visitor can see the Cloudflare Tunnel Lab page.
5. Open a fresh private browser session and try an email address that is not on the allowlist, using an address you control.

The expected outcomes are:

| Test | Expected result |
| --- | --- |
| Local loopback URL | Application loads directly on the same machine |
| Temporary hostname without an authenticated session | Authentication required |
| Allowed email and valid PIN | Demo application is displayed |
| Email not on allowlist | No access to the demo |
| Stop cloudflared | Temporary public URL stops working |

The direct loopback test is deliberately different from remote access. The email protection is applied at the public tunnel endpoint; it does not add authentication to the Python origin itself.

Email login for protected Quick Tunnels requires an interactive browser. Do not expect a plain curl request to complete an email login. When testing with curl, inspect the unauthenticated response instead of trying to automate the PIN.

### Step 5 — Clean up

Stop the cloudflared process with Ctrl+C. Then stop the Python server in its terminal.

The public Quick Tunnel URL is temporary. A new tunnel receives a different URL. Do not publish the temporary URL as a permanent demo link in your blog.

## How would we use this in a real environment?

For an application that needs a stable hostname, use a managed Cloudflare Tunnel together with Cloudflare Access.

For example, a future ReTechNotes lab could use `private-lab.retechnotes.online`. This hostname is an illustration; it has not been configured as part of this tutorial.

The following is a recommended configuration sequence based on Cloudflare's documentation:

1. Complete Zero Trust onboarding and choose an appropriate plan.
2. Create a self-hosted Access application for the exact intended public hostname.
3. Add restrictive allow policies and select the required identity provider.
4. Create a Cloudflare Tunnel in the dashboard.
5. Install and run the cloudflared connector using the provided installation instructions on a machine that can reach the origin.
6. Create a published application route for the protected hostname that points to the reachable internal service.
7. Enable **Protect with Access** in the route's additional application settings, using the intended team and Access application audience identifier (AUD) so the connector validates the Access JWT.
8. Verify the application, access policies, connector validation and alternative routes before making any sensitive content available.

Do not include the tunnel token in screenshots, source control or public documentation. Treat it as a credential.

For this example, if cloudflared and the web server run on the same host, a published route might have the following values:

| Setting | Example |
| --- | --- |
| Public hostname | private-lab.retechnotes.online |
| Service type | HTTP |
| Origin address | 127.0.0.1:8091 |
| Connector | cloudflared on the same host |
| Access policy | Allow selected identities |

A stable custom hostname needs an appropriate domain configuration. Cloudflare can create the DNS record for the published route pointing to the tunnel's assigned hostname.

For a different origin host or a Kubernetes Service, the target must be an address that the connector can reach. Loopback refers to the connector's own network environment, not an arbitrary remote machine or another container.

For production, use appropriate TLS between the connector and a remote origin, retain certificate verification, restrict private network access, and plan connector redundancy. Keep authorization inside the application for operations that require finer-grained permissions.

## Where can the application run?

| Hosting environment | Example origin reachable by the connector |
| --- | --- |
| Local machine | http://127.0.0.1:8091 |
| Virtual machine | Private application address |
| Container platform | Internal service or container network address |
| Kubernetes | Internal Service DNS name and port |
| On-premises server | Private internal hostname |

The basic model is the same: the connector must be able to reach the application, and the identity layer must enforce the intended policy.

## Quick Tunnel vs managed Tunnel with Access

| Feature | Email-protected Quick Tunnel | Managed Tunnel with Access |
| --- | --- | --- |
| Hostname | Temporary and random | Stable custom hostname |
| Cloudflare account | Not required for Quick Tunnel | Required |
| Authentication | Approved email list and temporary PIN | Configurable identity providers and Access policies |
| Configuration | Command-line options | Managed tunnel routes and policies |
| Best use | Short-lived development and learning | Persistent applications and planned production access |

Quick Tunnels do not offer an uptime guarantee, have request concurrency limits, and do not support Server-Sent Events. A managed tunnel is the appropriate path for persistent or production traffic.

## Conclusion

Cloudflare Pages is just one place where an application can run. Cloudflare Access can help enforce identity-based access for compatible web applications, while Cloudflare Tunnel can connect private origins without requiring public inbound connectivity.

The most important distinction is between connectivity and authorization. Making an application reachable does not automatically make it protected.

For a simple learning exercise, an email-protected Quick Tunnel lets us explore both concepts without creating a Cloudflare organization. For real infrastructure, use managed configuration, restrictive policies, origin protection and deliberate verification.

## References

- [Cloudflare Quick Tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/)
- [Protected Quick Tunnels announcement](https://developers.cloudflare.com/changelog/post/2026-10-02-protected-quick-tunnels/)
- [Set up Cloudflare Tunnel](https://developers.cloudflare.com/tunnel/get-started/)
- [Cloudflare Tunnel routing](https://developers.cloudflare.com/tunnel/concepts/routing/)
- [Self-hosted public applications](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/self-hosted-public-app/)
- [Design an identity-gated edge](https://developers.cloudflare.com/reference-architecture/design-guides/identity-gated-edge/)
