# Tech Notes modules

The `/topics/tech/` page displays these dedicated modules (no catch-all Other Tech):

- **EKS / Kubernetes** — `/topics/tech/eks-kubernetes/` (`module: eks-kubernetes`)
- **RabbitMQ** — `/topics/tech/rabbitmq/` (`module: rabbitmq`)
- **DNS & Domains** — `/topics/tech/dns/` (`module: dns`)
- **AWS Cloud** — `/topics/tech/aws/` (`module: aws`)
- **Networking & Load Balancers** — `/topics/tech/networking/` (`module: networking`)
- **Cloudflare** — `/topics/tech/cloudflare/` (`module: cloudflare`)
- **Terraform** — `/topics/tech/terraform/` (`module: terraform`)
- **Docker & Containers** — `/topics/tech/docker/` (`module: docker`)
- **CI/CD & GitHub** — `/topics/tech/cicd/` (`module: cicd`)
- **Monitoring & Observability** — `/topics/tech/monitoring/` (`module: monitoring`)
- **Security & TLS** — `/topics/tech/security/` (`module: security`)
- **Linux & Troubleshooting** — `/topics/tech/linux/` (`module: linux`)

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

Existing Kubernetes articles remain in EKS / Kubernetes. The sample troubleshooting article is in Linux & Troubleshooting. Empty modules are shown and ready for posts.

Run `node build.mjs`. In Cloudflare Pages use build command `node build.mjs` and output directory `dist`.
