---
title: Moving DNS to Cloudflare Without Breaking Email
date: 2026-12-23
category: tech
module: dns
summary: Learn the difference between changing nameservers and transferring a domain, then use a pre-cutover DNS inventory and verification checklist to protect website and email services.
---

Suppose a business already receives email at its own domain and wants to move its website behind Cloudflare. The website team receives the new nameservers and asks the domain owner to update them.

The website starts working. The next morning, however, employees report that their email is not arriving.

The problem may not be with the mail server. Changing the authoritative DNS provider without preserving its mail records can be enough to interrupt delivery. This walkthrough explains how to investigate that risk before a migration.

## A domain has different responsibilities

Domain registration, DNS hosting, website hosting and email hosting do not need to be with the same company.

```mermaid
flowchart TD
    A["Domain registrar"] -->|"Delegates DNS"| B["Authoritative nameservers"]
    B -->|"A / AAAA / CNAME"| C["Website host"]
    B -->|"MX and mail-related TXT / CNAME"| D["Email provider"]
```

Changing nameservers in a Cloudflare full setup changes which DNS servers provide authoritative answers for the domain. It does not transfer ownership of the domain, relocate website files or move mailboxes.

If you switch the delegation but forget records that existed at the previous provider, requests may no longer find the right destinations.

## Understand which records matter

| Record | What it does | Example use |
| --- | --- | --- |
| A / AAAA | Maps a name to an IPv4 / IPv6 address | Website origin or other host |
| CNAME | Points one DNS name to another | www hostname, vendor verification or DKIM |
| MX | Identifies where mail for a domain should be delivered | Mail provider servers |
| TXT | Publishes text used by protocols and verification services | SPF, DKIM, DMARC and vendor ownership checks |
| NS | Identifies authoritative nameservers or a child zone delegation | DNS provider or delegated subdomain |
| CAA | Limits which certificate authorities may issue certificates for a name | Certificate issuance controls |

SPF describes which systems are authorized to send mail using a domain in the appropriate mail identity. DKIM lets receivers verify a signature added to a message. DMARC evaluates alignment with the visible From domain and publishes handling preferences. These records have different jobs; one is not a replacement for another.

## Step 1: inventory existing records before changing anything

Ask the domain administrator for a DNS zone export or a complete list of records from their current DNS provider. Ask which email service is in use and confirm the exact mail configuration with that provider.

A public DNS lookup cannot enumerate every hostname in a zone. An unusual DKIM selector, a service verification record or an obscure subdomain may not be discovered by a scanner.

The following commands are read-only. The examples use the reserved domain example.com; substitute the domain you are authorized to manage.

```sh
DOMAIN=example.com

dig "$DOMAIN" NS
dig "$DOMAIN" SOA
dig "$DOMAIN" MX
dig "$DOMAIN" TXT
dig "_dmarc.$DOMAIN" TXT
dig "www.$DOMAIN" A
dig "www.$DOMAIN" CNAME
dig "$DOMAIN" DS
```

For DKIM, use the selector names supplied by the mail provider. For example, if the selector really is selector1:

```sh
dig selector1._domainkey.example.com TXT
dig selector1._domainkey.example.com CNAME
```

Do not assume selector1 exists for every mail service.

Save the inventory somewhere controlled by the domain owner. Record type, name, value, priority and TTL where applicable. Preserve provider verification CNAMEs and TXT records even if they do not look related to the website or email.

## Step 2: stage records at the new DNS provider

Add the domain to Cloudflare using the intended full setup, then review the imported zone against the inventory. Cloudflare's scan is helpful, but it does not guarantee discovery of all records.

For example, a fictional business could have the following arrangement. These values are illustrative, not actual provider settings.

| Name | Type | Value |
| --- | --- | --- |
| example.com | A | 192.0.2.10 |
| www | CNAME | example.com |
| example.com | MX | 10 mail1.example.net |
| example.com | TXT | Provider-supplied SPF policy |
| selector1._domainkey | CNAME | Provider-supplied DKIM target |
| _dmarc | TXT | Existing DMARC policy |
| verification | TXT | Existing third-party verification token |

Preserve the exact settings supplied by the real provider. Do not create multiple independent SPF policies for the same name; if multiple sending services need authorization, the domain owner should combine their requirements into a valid SPF policy.

Cloudflare can proxy supported website traffic. MX records remain DNS-only, and hostnames used directly by SMTP, IMAP or similar mail protocols should not be put behind the standard HTTP proxy. Keep provider verification and DKIM CNAMEs DNS-only as appropriate.

## Step 3: compare old and new authoritative answers

If the new nameservers are serving the staged zone, query them directly before changing the delegation. Replace the placeholder nameservers with those assigned to your domain.

```sh
OLD_NS=ns1.old-provider.example
NEW_NS=assigned.ns.cloudflare.com

dig @"$OLD_NS" example.com MX
dig @"$NEW_NS" example.com MX
dig @"$OLD_NS" example.com TXT
dig @"$NEW_NS" example.com TXT
dig @"$OLD_NS" _dmarc.example.com TXT
dig @"$NEW_NS" _dmarc.example.com TXT
```

Compare every relevant name, including DKIM and third-party services. Expected differences in website records should match the migration plan; email records should not change merely because DNS hosting changes.

If the new nameserver does not yet answer, resolve that setup issue before proceeding rather than assuming the staged configuration works.

## Step 4: coordinate the nameserver change

Check whether DNSSEC is enabled. For the standard Cloudflare full-setup migration, follow its DNSSEC sequence: remove or disable the old DNSSEC delegation through the registrar before switching nameservers, verify the old DS record is no longer published, and re-enable DNSSEC for Cloudflare once its zone is active. Do not leave an old DS record pointing to unrelated keys.

Schedule the change with the domain owner, confirm their rollback plan and preserve the old DNS zone while cached delegations expire. Update the registrar to the exact nameservers assigned by Cloudflare.

Avoid deleting the old zone immediately. Different recursive resolvers may continue using cached information. Changing an ordinary DNS record TTL does not necessarily shorten the parent zone's cached nameserver delegation.

## Step 5: verify more than the homepage

Use both an authoritative lookup and public recursive resolver queries. For troubleshooting delegation, a trace can help reveal where the nameservers are being learned.

```sh
dig +trace example.com NS
dig @1.1.1.1 example.com MX
dig @8.8.8.8 example.com MX
dig @1.1.1.1 _dmarc.example.com TXT
```

Then test these actual behaviors:

- The apex and www hostnames open over HTTPS.
- Incoming mail can be received from an external test account.
- Outgoing mail reaches an external test account, and its message headers show the expected authentication results.
- Mail provider verification and other services continue to work.

## Troubleshooting after the switch

| Symptom | Check first |
| --- | --- |
| Website works but incoming mail does not | MX answers and the mail hostnames they reference |
| Outgoing mail lands in spam | SPF, DKIM, DMARC alignment and actual message authentication results |
| Some resolvers show different records | Delegation and record caches, old and new authoritative servers |
| DNS returns SERVFAIL after switching | DNSSEC and DS records, then authoritative service availability |
| MX lookup returns no answers | Full response status, old inventory and provider instructions; do not assume the mail service never existed |

The key lesson is to treat a nameserver move as a change to all DNS-dependent services, not just the website. Having a complete inventory before the cutover gives the team evidence to compare afterward.

## References

- [Cloudflare full setup and nameserver changes](https://developers.cloudflare.com/dns/zone-setups/full-setup/setup/)
- [Cloudflare DNS quick scan limitations](https://developers.cloudflare.com/dns/zone-setups/reference/dns-quick-scan/)
- [Troubleshooting email issues with Cloudflare DNS](https://developers.cloudflare.com/dns/troubleshooting/email-issues/)
