# Tech Notes modules

The `/topics/tech/` page displays populated modules (no catch-all Other Tech). Empty modules are hidden until they have a published article:

- **Kubernetes** — `/topics/tech/eks-kubernetes/` (`module: eks-kubernetes`)
- **RabbitMQ** — `/topics/tech/rabbitmq/` (`module: rabbitmq`)
- **DNS** — `/topics/tech/dns/` (`module: dns`)
- **AWS** — `/topics/tech/aws/` (`module: aws`)
- **Infrastructure** — `/topics/tech/infra/` (`module: infra`)

## Add an article

Create a Markdown file under `posts/` and use `category: tech` and one of the `module` keys above in its YAML metadata. Every tech article must have a module so nothing is hidden under a generic catch-all.

Example:

```markdown
---
title: What is RabbitMQ?
date: 2026-11-22
category: tech
module: rabbitmq
summary: A simple introduction to message brokers.
---

RabbitMQ helps applications communicate using messages.
```

Existing `module: networking` metadata maps to `aws`. The keys `cicd`, `cloudflare`, `terraform`, `docker`, `monitoring`, `security` and `linux` map to `infra`. Use `infra` for new infrastructure articles, including Cloudflare Zero Trust, Linux troubleshooting, security and TLS. Old module URLs redirect to the consolidated module on Cloudflare. Article URLs do not change.

Run `node build.mjs`. In Cloudflare Pages use build command `node build.mjs` and output directory `dist`.
