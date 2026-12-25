---
title: What Is Cloudflare Zero Trust? Understanding Access, Tunnel, Gateway and WARP
date: 2026-12-24
category: tech
module: infra
summary: Understand the fundamentals of Cloudflare Zero Trust, how identity-based application access works, and why managing DNS in Cloudflare alone does not protect an application.
---

Imagine we have an internal application running in AWS. It could be a monitoring dashboard, an ArgoCD dashboard, an internal documentation site, or a QA application.

The application is accessible through a URL. However, we do not want everyone on the Internet to access it. Only the people who need it should be allowed in.

How can we protect the application without relying entirely on its own login system or giving every user access to an entire private network?

This is where Zero Trust and Cloudflare Access come into the picture.

## Traditional network-based security vs Zero Trust

In a traditional network-based approach, organizations often place internal applications behind a private network. Employees connect to that network through a VPN before accessing the applications.

A VPN is a useful security tool. However, access to the network does not necessarily mean a person should have access to every application on that network. Additional application-level permissions are still important.

Zero Trust takes a different approach. It does not automatically trust a request simply because it comes from inside a company's network.

Instead, we ask questions such as:

- Who is making the request?
- Which application are they trying to access?
- Are they authorized to use that application?
- Does their device meet the organization's security requirements, if configured?

The idea is to grant access to the specific resource that someone needs, based on identity and applicable security policies.

For example, a developer may be allowed to access a QA application but not a production administration dashboard. Both applications may run in the same EKS cluster, yet have different access requirements.

> [!NOTE]
> Zero Trust is a security approach, not a single product. A VPN can still be part of a Zero Trust design. The important difference is that network location alone is not sufficient to establish trust.

## What is Cloudflare Zero Trust?

Cloudflare Zero Trust is part of the Cloudflare One platform. It provides capabilities for controlling application access, connecting infrastructure, and inspecting or filtering network traffic.

Let's understand some of its main components.

| Component | Purpose |
| --- | --- |
| Cloudflare Access | Determines who or what can reach a protected application |
| Cloudflare Tunnel | Connects applications or private infrastructure to Cloudflare using outbound connections |
| Cloudflare Gateway | Filters and secures network traffic routed through the organization's Gateway |
| Cloudflare One Client (WARP) | Connects enrolled devices to Zero Trust services and can provide device context |
| Identity Provider | Authenticates users and can provide identity or group information |

An identity provider might be Microsoft Entra ID, Okta, Google Workspace or another supported service configured for the organization.

These components solve different problems. We do not necessarily need all of them for every application.

For example, a web application protected by Cloudflare Access can authenticate browser users without installing WARP, unless the organization's policies require it.

## What is Cloudflare Access?

Cloudflare Access is an identity-aware security layer that can sit in front of an application.

Suppose we have an application available at:

```text
dashboard.example.com
```

Instead of allowing every visitor to reach the dashboard, we create a Cloudflare Access application for that hostname and define an access policy.

When someone visits the URL:

1. The request reaches Cloudflare.
2. Cloudflare Access determines whether the application requires authentication.
3. If necessary, the user is sent to the configured identity provider to sign in.
4. Cloudflare Access evaluates the user's identity and the application's policies.
5. If access is authorized, the request is forwarded to the application. Otherwise, access is denied.

Authentication and authorization are two different things:

- **Authentication:** verifying who the user is.
- **Authorization:** deciding whether that user is allowed to perform an action or access a resource.

A user may successfully authenticate with the company's identity provider but still be denied access to a particular application.

Cloudflare Access can control entry to an application, while the application itself should still enforce its own permissions for sensitive operations. For example, being allowed to open a dashboard should not automatically make somebody a Kubernetes administrator.

## How do Access policies work?

Let's consider two applications hosted in the same environment.

| Application | Intended users |
| --- | --- |
| qa.example.com | Developers and testers |
| admin.example.com | Authorized administrators |

We can configure separate Access applications and policies for these two hostnames, even if they are served by the same load balancer.

An example policy for the QA application could include a developer identity-provider group and require an additional device or authentication condition where supported.

Cloudflare Access policies use rules such as:

- **Include:** identifies eligible users or service identities.
- **Require:** adds conditions that eligible users must satisfy.
- **Exclude:** removes users from eligibility under that particular policy.

Review the full policy set because a user excluded by one policy may still qualify under another applicable policy. Access applications deny requests by default unless a policy authorizes them.

The key benefit is that access is defined per application rather than simply granting everyone the same network access.

## Does the application need to be hosted on Cloudflare?

No. Cloudflare Access can protect many HTTP and HTTPS applications hosted in different environments.

For example:

- A static website hosted on Cloudflare Pages.
- An application running in Amazon EKS.
- An application running on an EC2 instance.
- A web application hosted in Azure or Google Cloud.
- An internal web application running on a private server.

There are two common ways Cloudflare may reach such an application:

1. Through a Cloudflare-proxied hostname that routes to an existing origin, such as an internet-facing AWS ALB.
2. Through Cloudflare Tunnel, which lets Cloudflare connect to otherwise private infrastructure.

The appropriate setup depends on the application, hosting environment and access requirements. Non-HTTP services such as SSH, remote desktops and databases may need additional configuration or a different connectivity method.

## Is managing DNS in Cloudflare enough?

This is an important distinction.

Cloudflare DNS helps clients discover where an application is hosted. Managing a domain's DNS in Cloudflare does not automatically enable Zero Trust or Cloudflare Access.

Cloudflare allows supported DNS records to use two modes.

| DNS mode | What happens |
| --- | --- |
| DNS Only (gray cloud) | Cloudflare answers DNS queries, but clients connect directly to the origin |
| Proxied (orange cloud) | Supported application traffic passes through Cloudflare before reaching the origin |

For an existing public HTTP application, Cloudflare can enforce Access when the request travels through a Cloudflare-proxied hostname covered by an Access application and its policies.

For example:

```text
User -> Cloudflare Proxy + Access -> AWS ALB -> EKS application
```

If the DNS record is DNS Only, that connection does not pass through Cloudflare's HTTP proxy, so Access cannot protect that path.

Even with proxying enabled, create the appropriate Access application and policies explicitly.

> [!IMPORTANT] : 
> Protecting a hostname through Cloudflare does not necessarily secure the origin. If someone can reach an internet-facing ALB or another origin URL directly, they may bypass Access. Restrict direct origin connectivity and validate the appropriate Access application token where required.

## What is Cloudflare Tunnel?

Cloudflare Tunnel solves the connectivity part of the problem.

Imagine an application that runs inside EKS and is reachable only through a private Kubernetes Service. We may not want to expose that application through a public-facing load balancer.

A connector called cloudflared can run inside the environment and establish outbound connections to Cloudflare. Cloudflare can then use that established tunnel to reach the application.

```text
User -> Cloudflare Access -> Cloudflare Tunnel
     -> cloudflared in EKS -> Private Service -> Application Pods
```

For a browser-based private HTTP application, this design can avoid needing an internet-facing ALB solely for access to that application.

It still needs appropriate outbound connectivity, network restrictions, application security and a configured Access policy. Publishing a Tunnel hostname by itself does not automatically restrict who can use it.

## Cloudflare Access vs Cloudflare Tunnel

These two services are often used together, but they have different responsibilities.

| Cloudflare Access | Cloudflare Tunnel |
| --- | --- |
| Determines who is allowed to access the application | Provides a connection from Cloudflare to the origin |
| Uses identity and access policies | Uses a connector such as cloudflared |
| Can protect an existing Cloudflare-proxied public origin | Can connect an otherwise private origin |
| Does not automatically block direct-origin bypass | Does not automatically authenticate visitors |

A simple way to remember it:

**Access is about authorization. Tunnel is about connectivity.**

## Real-world examples

Suppose a team manages several different applications.

| Application | Hosting | Access requirement |
| --- | --- | --- |
| Public blog | Cloudflare Pages | Public |
| Blog preview | Cloudflare Pages | Content team |
| QA dashboard | Amazon EKS | Developers and testers |
| ArgoCD | Amazon EKS | Authorized operations team |
| Internal monitoring dashboard | Private infrastructure | Engineering team |

Each application can have different access requirements. A public website should remain public, while its internal preview deployment may be protected. The internal dashboard may require organizational authentication and a more restrictive policy.

For private applications, test every alternate hostname and route to make sure they do not expose the same content without the intended protection.

## What we learned

- Zero Trust does not automatically trust requests based on network location.
- Cloudflare Access applies identity-aware policies to protected applications.
- Cloudflare Tunnel provides connectivity to applications and private infrastructure.
- Cloudflare Gateway and WARP address other parts of the Zero Trust architecture.
- Managing DNS alone does not enable Cloudflare Access.
- Access can be used with applications hosted outside Cloudflare.
- Origin and application security still matter.

In Part 2, we will use a small Cloudflare Pages application to understand how Access works in practice. We will configure access rules, test authorized and unauthorized requests, and explore the differences between protecting preview deployments and production hostnames.

## References

- [Cloudflare Access application types](https://developers.cloudflare.com/cloudflare-one/access-controls/applications/choose-application-type/)
- [Cloudflare Access policies](https://developers.cloudflare.com/cloudflare-one/access-controls/policies/)
- [Cloudflare connectivity options](https://developers.cloudflare.com/cloudflare-one/networks/connectivity-options/)
- [Cloudflare private web applications](https://developers.cloudflare.com/cloudflare-one/setup/secure-private-apps/private-web-app/)
- [Cloudflare DNS proxy status](https://developers.cloudflare.com/dns/proxy-status/)

