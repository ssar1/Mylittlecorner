---
title: GitHub Actions Authentication: GITHUB_TOKEN vs PAT vs GitHub App vs OIDC
date: 2026-12-23
category: tech
module: cicd
summary: Choose the right credential for an automated workflow by understanding which identity it represents, what it can access, how it expires, and whether the target is GitHub or a cloud provider.
---

A GitHub Actions workflow may need to read the current repository, update a different repository, or deploy infrastructure to AWS. These operations do not all need the same type of credential.

A confusing part of automation is that we use the word token for several things that represent different identities. Choosing the credential by its purpose is more useful than saving another personal access token for every workflow.

## Start with the destination

```mermaid
flowchart TD
    A["GitHub Actions job"] --> B{"What is the destination?"}
    B -->|"Current GitHub repository"| C["GITHUB_TOKEN"]
    B -->|"Other authorized GitHub repositories"| D["GitHub App installation token"]
    B -->|"Cloud API"| E["OIDC + cloud role"]
    B -->|"User-specific operation"| F["Personal token if required"]
```

These are good starting choices, not universal rules. The operation still needs the relevant permissions.

## Compare the credentials

| Credential | Identity | Typical scope |
| --- | --- | --- |
| GITHUB_TOKEN | The workflow's repository installation identity | GitHub resources in the workflow repository |
| Personal access token (PAT) | A GitHub user | Access allowed by both the user's permissions and token scopes or fine-grained permissions |
| GitHub App installation token | An installed application | Authorized repositories and app permissions, narrowed further when minting the token |
| OpenID Connect (OIDC) | Claims identifying a workflow job | Used to obtain temporary credentials from a trusting external service |

A personal token is a user credential. A GitHub App installation token represents an application installation rather than depending on a person's continuing repository access. OIDC is different again: it lets an external service validate a short-lived identity assertion and decide whether to issue its own credentials.

## Scenario 1: the workflow only needs its own repository

Start with the built-in GITHUB_TOKEN rather than creating a personal token. GitHub issues it for the job, and its permissions can be limited in the workflow.

Here is a read-only manual workflow for a repository that uses a GitHub-hosted runner. Save it in .github/workflows/read-repository.yml in your own test repository.

```yaml
name: Read repository metadata

on:
  workflow_dispatch:

permissions:
  contents: read

jobs:
  repository:
    runs-on: ubuntu-latest
    steps:
      - name: Read repository metadata
        env:
          GH_TOKEN: ${{ github.token }}
        run: gh api "repos/$GITHUB_REPOSITORY" --jq '.full_name'
```

The job should print a repository name if the GitHub CLI and access are available. It does not need repository write access, a stored PAT, or AWS credentials. Do not print the token itself.

The token belongs to the repository containing the workflow. Giving it more permissions within that repository does not automatically grant private access to another repository.

## Scenario 2: a CI workflow updates a separate repository

Imagine an application builds an image in repository A. After validation, an automation in that repository proposes a deployment manifest update in repository B.

Repository B might be a private infrastructure repository with tighter controls than repository A. Using a shared organization-wide PAT is convenient, but a leaked token could reach more resources than the workflow needs, depending on its scopes and the user's access.

One design is to create a dedicated GitHub App, install it on only the required repository or repositories, and give it the minimum permissions required for the operation. If the job needs to create a pull request, it may need appropriate contents and pull-request permissions. It does not automatically need administrative permission.

The workflow can mint a short-lived installation access token through an approved app-token action or the GitHub App API. An installation token normally expires after an hour.

This changes secret management rather than eliminating it: the app's private key remains a powerful credential. Protect it, rotate it when appropriate, and ensure untrusted workflows cannot access it. Restrict installation scope and narrow the minted token to the intended repository and permissions.

Prefer a reviewable pull request over having every application workflow directly modify the infrastructure repository's protected branch.

## Scenario 3: the workflow needs AWS access

A GitHub App token does not authenticate to AWS. For a GitHub Actions deployment into AWS, OIDC can avoid storing a long-lived AWS access key as a GitHub secret.

```mermaid
flowchart LR
    A["Workflow"] -->|"Requests identity token"| B["GitHub OIDC issuer"]
    B -->|"Signed JWT"| A
    A -->|"AssumeRoleWithWebIdentity"| C["AWS STS"]
    C -->|"Temporary AWS credentials"| A
    A --> D["Authorized AWS API"]
```

The AWS IAM role must have a trust policy that accepts GitHub's identity provider and the intended audience and subject claims. The role's permissions policy separately controls what the credentials are allowed to do.

For example, a production deployment should not trust every repository or every branch in an organization just because they use the same CI workflow.

For an illustrative repository named example-org/infra and a repository using the legacy subject format, a main-branch condition could look like this:

```json
{
  "StringEquals": {
    "token.actions.githubusercontent.com:aud": "sts.amazonaws.com",
    "token.actions.githubusercontent.com:sub": "repo:example-org/infra:ref:refs/heads/main"
  }
}
```

This is only the condition block of a trust policy, not a complete IAM policy. Replace example values with approved values that match the actual repository. GitHub documents a newer immutable subject format for repositories created after July 15, 2026 or opting into immutable claims; their subject includes owner and repository IDs. Environments can also change the subject format. Verify the actual trusted claim before configuring the policy.

Only the specific deployment job needs permission to request an OIDC token:

```yaml
permissions:
  contents: read
  id-token: write
```

The id-token permission allows the job to request the identity token; it is not an AWS administrator permission. AWS still decides whether the token may assume a role and what the role can do.

Where possible, use a separate deployment role for each environment, review production environment protections, and pin external Actions to reviewed full commit SHAs.

## A useful review before moving from a PAT

| Question | Why it matters |
| --- | --- |
| Which repository receives the API request? | Identifies whether the built-in token is sufficient |
| Is the operation a user action or service automation? | Helps decide between user and application identity |
| Does the job really need to write? | Read-only permissions reduce unintended changes |
| Can an untrusted pull request reach these credentials? | Prevents untrusted code from gaining deployment privileges |
| Is the destination GitHub or AWS? | Determines which authentication system is relevant |
| How is the credential revoked or rotated? | Helps maintain a recovery plan |

One additional risk is reusable workflows. Passing a role ARN or a token as an input does not make that role safe to assume. Validate the trust conditions, caller context and deployment approval controls independently of the workflow's input parameters.

## Verify the identity without exposing credentials

For a GitHub API operation, check the requested resource and permissions using a read-only test like the first workflow. For an approved AWS test role, a job can run the following after it has obtained temporary credentials through the configured OIDC integration:

```sh
aws sts get-caller-identity
```

Inspect the returned account and role identity. This confirms which AWS identity is active; it does not prove the role is least-privileged or that the deployment will succeed. Avoid posting credentials, identity tokens or sensitive account details in public logs or screenshots.

## References

- [GitHub Actions GITHUB_TOKEN](https://docs.github.com/en/actions/concepts/security/github_token)
- [Personal access token management](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens)
- [Using a GitHub App in an Actions workflow](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/making-authenticated-api-requests-with-a-github-app-in-a-github-actions-workflow)
- [GitHub OIDC reference](https://docs.github.com/en/actions/reference/security/oidc)
- [Configuring OIDC with AWS](https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-aws)
