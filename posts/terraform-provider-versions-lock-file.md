---
title: Terraform Provider Version Constraints vs the Lock File
date: 2026-12-23
category: tech
module: terraform
summary: Understand why provider constraints and .terraform.lock.hcl solve different problems, reproduce the behavior locally, and design a predictable Terraform initialization workflow in CI.
---

Imagine two developers run Terraform plan for the same configuration. One installed an AWS provider last month. Another initializes the configuration today.

Both developers may have the same Terraform CLI version, but without a shared provider version selection they could use different AWS provider releases. Changes in provider behavior can then create unexpected plan differences.

This is the distinction I want to understand: **what versions are allowed, and which version was actually selected?**

## Three versions that are easy to confuse

| Version or setting | Example | What it controls |
| --- | --- | --- |
| Terraform CLI | required_version = ">= 1.5, < 2.0" | Which Terraform CLI versions can run the configuration |
| Provider constraint | version = "~> 3.6" | The acceptable versions of a specific provider |
| Dependency lock file | version = "3.7.2" | One selected provider version and package checksums |

The numbers are illustrative rather than a recommendation to use a particular release. Terraform CLI upgrades and provider upgrades are separate changes.

A Terraform module also has its own version or source reference. The dependency lock file records provider selections, not remote module selections, so module versions or Git references need their own version management.

## Understand common version constraints

| Constraint | Meaning |
| --- | --- |
| = 3.6.2 | Only that exact release |
| >= 3.6, < 4.0 | Any compatible release in that interval |
| ~> 3.6 | At least 3.6 but below 4.0 |
| ~> 3.6.0 | At least 3.6.0 but below 3.7.0 |

Version constraints define acceptable releases, not a guarantee that the chosen provider release will stay the same across fresh installations. In particular, a broad constraint alone is not enough to reproduce today's dependency selection six months later.

## A small lab without creating cloud resources

Use a new empty directory and an installed Terraform CLI. The following configuration uses the random provider rather than AWS, so the experiment needs network access to the provider registry but does not require cloud credentials or create cloud resources.

Save this as main.tf:

```hcl
terraform {
  required_version = ">= 1.5, < 2.0"

  required_providers {
    random = {
      source  = "hashicorp/random"
      version = "~> 3.6"
    }
  }
}

resource "random_pet" "example" {
  length = 2
}
```

Initialize the configuration, then inspect the files.

```sh
terraform init
ls -la
cat .terraform.lock.hcl
terraform providers
```

The expected result is a new .terraform directory and a .terraform.lock.hcl file. Look for the provider source address, the selected version, the constraints and a collection of hashes.

Run init again:

```sh
terraform init
```

Terraform should use the recorded provider selection when compatible with the configuration. It may add missing checksum information as needed.

No apply is needed for this lab.

## Why committing the lock file matters

Consider a root module that allows provider releases between 3.6 and 4.0. In a hypothetical timeline:

| Time | Available compatible releases | Fresh init without shared lock |
| --- | --- | --- |
| Monday | 3.6.2 and 3.7.0 | Selects 3.7.0 |
| Friday | 3.6.2, 3.7.0 and 3.7.1 | Selects 3.7.1 |

If Monday's selected lock file has been committed, Friday's normal init can use the same selection instead. This makes dependency changes visible and reviewable.

Provider hashes matter too: they let Terraform verify the provider package against recorded checksums. Do not edit the hashes manually to bypass a mismatch. Investigate the source, installation platform and provider provenance instead.

## The CI runner is temporary, but Git is not

A common question is: if Terraform runs only on ephemeral CI runners, why commit what the runner generates?

Each fresh runner starts from the checked-out repository. When the lock file is absent, its local generated file generally disappears with the runner. The next job is free to make a different provider selection if the allowed versions have changed.

When the lock file is tracked, both the local machine and new runners begin from the same recorded selection.

```mermaid
flowchart LR
    G["Git: configuration + lock file"] --> A["Developer laptop"]
    G --> B["CI runner"]
    A --> C["Selected provider version"]
    B --> C
```

The plugin cache directory .terraform is not the same as the lock file. The directory contains downloaded working data; it normally stays out of Git. The root module's .terraform.lock.hcl belongs in version control.

## Make initialization predictable in CI

For a normal plan workflow, a team can check that the lock file is tracked before initialization and use read-only lock mode to avoid silently updating it:

```sh
set -eu

git ls-files --error-unmatch .terraform.lock.hcl
terraform init -input=false -lockfile=readonly
terraform validate
```

Run this from the relevant root module in the checked-out repository. If the repository has separate QA and production root configurations, each root needs its appropriate lock file.

Read-only mode verifies recorded checksums while suppressing lock file updates. By itself, it is not a replacement for checking that a lock file is present and tracked. It also conflicts with init -upgrade.

Do not silently regenerate a missing lock file in the deployment workflow. Create or update it in a reviewed change instead.

### Handle different runner architectures

A lock file produced on an Apple Silicon laptop may not contain all the package checksum information your Linux runner needs, especially if alternative installation mirrors are involved. To prepare selected platform checksums using upstream registries, a team can run:

```sh
terraform providers lock \
  -platform=darwin_arm64 \
  -platform=linux_amd64 \
  -platform=linux_arm64
```

Include the platforms your team actually supports and verify provider availability. If you use an internal mirror, follow the mirror-specific options in Terraform's documentation. Review the resulting changes and commit them.

## Upgrade intentionally

When you want a more recent compatible provider, do the upgrade on a branch rather than enabling upgrades on every CI run.

```sh
terraform init -upgrade
terraform validate
git diff -- .terraform.lock.hcl
```

Init -upgrade can also refresh remote module selections within their constraints. Review module versions, release notes and provider changes, and run plans against the appropriate environment before approval. An unchanged provider lock file alone is not proof that the infrastructure is unchanged.

If the currently selected version is outside an updated constraint, a normal init can report a selection conflict. Do not fix that by deleting the lock file without reviewing the dependency change.

## A simple distinction to remember

- Version constraints define what Terraform may install.
- The lock file records what Terraform selected.
- The Terraform CLI version controls the executable itself.
- The state lock prevents concurrent state changes; it is unrelated to the provider dependency lock file.

Using these mechanisms together lets a team stay up to date without making every pipeline run an uncontrolled provider upgrade.

## References

- [Terraform dependency lock file](https://developer.hashicorp.com/terraform/language/files/dependency-lock)
- [Provider requirements](https://developer.hashicorp.com/terraform/language/providers/requirements)
- [terraform init command](https://developer.hashicorp.com/terraform/cli/commands/init)
- [terraform providers lock command](https://developer.hashicorp.com/terraform/cli/commands/providers/lock)
