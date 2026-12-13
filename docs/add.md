# My Little Corner — ReTechNotes

A lightweight static blog for technology notes, DevOps, infrastructure, photography and crafts. The site is generated from Markdown using a custom Node.js build script and is designed for Cloudflare hosting.

## Repository structure

```text
Mylittlecorner/
├── posts/              # Published Markdown articles (direct children only)
├── assets/             # CSS, JavaScript, images and interactive tools
├── package.json        # Node.js dependencies
├── package-lock.json   # Locked dependency versions
├── build.mjs           # Static website generator
├── site.json           # Site title, description, footer and contact settings
├── post-template.md    # Article metadata template
├── TECH-MODULES.md     # Technology module documentation
├── about.md            # About page content
├── sitemap.xml         # Source sitemap copied then replaced during build
├── worker.js           # Cloudflare Worker entry point
├── wrangler.jsonc      # Worker and static asset configuration
└── dist/               # Generated website; do not edit manually
```

## Add a new technology article

1. Create a lowercase, hyphenated `.md` filename directly under `posts/` (not in the repository root or a nested directory).
2. Start the file with the following metadata. Use plain unquoted values because the current parser is a simple key/value parser, not a full YAML parser.
3. Write the article below the closing `---`. The title and summary are already displayed automatically; begin the body with an introduction or a `##` heading to avoid repeating the title.

Example: `posts/aws-ec2-fundamentals.md`

```markdown
---
title: Amazon EC2 Fundamentals - A Complete Beginner's Guide
date: 2026-12-11
category: tech
module: aws
summary: Understand EC2 instances, CPU, memory, EBS, networking and performance.
---

Amazon EC2 provides computing capacity in AWS.

## What is EC2?

An EC2 instance is a machine used to run applications.
```

Required fields: `title`, `date` (YYYY-MM-DD), `category`, `summary`, and nonempty article text. Explicitly set `module` for every technology article; older posts without one may be automatically classified. Category and module keys are case-sensitive. `description` does not replace `summary`. Optional `sample: true` labels a sample article. Tags are not currently used for navigation or search.

## Technology modules

Use `category: tech` for new technology posts and select a module below. The generator also recognizes the legacy technology categories `frontend`, `aws`, and `design`.

| Module key | Display name |
| --- | --- |
| eks-kubernetes | EKS / Kubernetes |
| rabbitmq | RabbitMQ |
| dns | DNS & Domains |
| aws | AWS Cloud |
| networking | Networking & Load Balancers |
| cloudflare | Cloudflare |
| terraform | Terraform |
| docker | Docker & Containers |
| cicd | CI/CD & GitHub |
| monitoring | Monitoring & Observability |
| security | Security & TLS |
| linux | Linux & Troubleshooting |

Module page: `/topics/tech/<module>/`. Article page: `/posts/<filename-without-md>/`.

Hobby categories accepted by the parser are `crochet`, `diy`, and `discoveries`; omit `module` for these. The main hobby navigation currently emphasizes photo galleries rather than article lists. Gallery images belong in `assets/photography/` or `assets/hobbies/`.

## Markdown formatting

Articles use Markdown-it, with Highlight.js for fenced code and Mermaid for diagrams. Use descriptive `##` and `###` headings without numbering, tables, lists, bold text, and fenced code blocks with a language such as `bash`, `yaml` or `json`. Raw HTML is disabled. Use root-relative paths for local images.

Example Mermaid diagram:

```mermaid
flowchart LR
    Client --> ALB
    ALB --> TargetGroup
    TargetGroup --> Pod
```

Example image:

```markdown
![EC2 architecture](/assets/img/ec2-architecture.png)
```

Place that image in `assets/img/ec2-architecture.png`. Assets are copied into `dist/assets/` automatically.

## Build and preview locally

Use a modern Node.js version (Node 22 LTS is a suggested baseline, not a repository-pinned requirement).

```bash
git clone https://github.com/ssar1/Mylittlecorner.git
cd Mylittlecorner
npm ci
node build.mjs
python3 -m http.server 8080 --directory dist
```

Open `http://localhost:8080/`, then navigate to Tech notes, the module page and the new article. Test search, images, links and formatting. Confirm `dist/posts/<slug>/index.html`, `dist/search-index.json` and `dist/sitemap.xml` contain the article. The build recreates `dist/` on each run. Run `npm ci` after cloning or when dependencies change.

## Pull request workflow

Start from an up-to-date main branch. Choose a branch name that describes your change.

```bash
git switch main
git pull --ff-only
git switch -c content/add-aws-flashcards
```

Make the changes, run `npm ci` if needed, then `node build.mjs` and preview locally. Stage only the relevant source files. For example:

```bash
git add assets/flashcards/decks/aws.json
git diff --cached
git commit -m "Add AWS flashcards"
git push -u origin content/add-aws-flashcards
```

Open a PR targeting `main`, describe what changed and how it was tested, then merge after review. Check the Cloudflare deployment and verify the live page at https://retechnotes.online. The Workers configuration points at `dist/`; the configured build must run before deployment. Do not commit `dist/` or `node_modules/`.

## Quick contribution reference

| Change | Files to include in PR |
| --- | --- |
| New article | `posts/<slug>.md` |
| Existing article | Relevant Markdown file in `posts/` |
| Article image | `assets/img/<image>` and related article |
| Mermaid diagram | Related article only |
| Add or edit flashcards | `assets/flashcards/decks/<topic>.json` |
| New flashcard topic | New deck JSON and `assets/flashcards/decks/index.json` |
| Photography | `assets/photography/` |
| Hobby photo | `assets/hobbies/` |
| New technology module | `build.mjs`, `TECH-MODULES.md` |
| Site styling | `assets/site.css` |
| NodeWise planner | Relevant files in `assets/nodewise/` |
| Flashcard behavior | `assets/flashcards/flashcards.js` |
| Flashcard styling | `assets/flashcards/flashcards.css` |
| Site settings | `site.json` |
| About page | `about.md` |
| Deployment or API changes | `wrangler.jsonc`, `worker.js` as applicable |
| Documentation | `README.md`, `TECH-MODULES.md` as applicable |

## Add or update flashcards

Flashcards use static JSON data. The browser stores learning progress locally; no backend or additional dependency is required.

### Existing topics

| Topic | Deck file (under `assets/flashcards/decks/`) |
| --- | --- |
| AWS EC2 & EBS | `aws.json` |
| AWS Load Balancers | `load-balancers.json` |
| EKS & Kubernetes | `kubernetes.json` |
| RabbitMQ | `rabbitmq.json` |
| Networking & DNS | `networking.json` |
| Terraform | `terraform.json` |
| Security & TLS | `security.json` |
| Linux | `linux.json` |
| CI/CD & GitHub | `cicd.json` |
| Cloudflare | `cloudflare.json` |

To add a card, open the appropriate JSON file and append an object inside the existing array (with a comma separating objects). For example:

```json
{
  "id": "aws-021",
  "question": "What is an Elastic IP?",
  "answer": "A static public IPv4 address allocated by AWS."
}
```

Check that the example ID is still unused before adding it. IDs must be unique and stable within the deck; preserve IDs when editing cards so saved progress remains associated with the correct question. Do not reuse removed IDs. Keep questions focused and answers concise. JSON does not allow trailing commas or comments.

**PR files:** only the updated deck JSON. No HTML, CSS or build changes are needed.

### New flashcard topic

Create `assets/flashcards/decks/docker.json`, for example:

```json
[
  {
    "id": "docker-001",
    "question": "What is a Docker image?",
    "answer": "A packaged template used to create containers."
  }
]
```

Append this entry to the existing array in `assets/flashcards/decks/index.json`:

```json
{
  "id": "docker",
  "title": "Docker & Containers",
  "file": "docker.json"
}
```

**PR files:** `docker.json` and `index.json`. No build-script changes are needed for an ordinary new deck.

Validate the JSON and build:

```bash
python3 -m json.tool assets/flashcards/decks/docker.json > /dev/null
python3 -m json.tool assets/flashcards/decks/index.json > /dev/null
node build.mjs
```

Preview at `http://localhost:8080/assets/flashcards/index.html` when using the local server below or above. Verify the topic loads, questions flip, navigation and shuffle work, rating and missed-card review work, and progress persists after refreshing. For an existing deck, validate its JSON instead.

## Add images, photographs or hobby content

- Blog illustrations: place images in `assets/img/` and reference them with `![Descriptive alt text](/assets/img/example.webp)` in the article.
- Photography: add an appropriately sized image to `assets/photography/`.
- Hobby photos: add an image to `assets/hobbies/`.
- Hobby articles: use a Markdown file in `posts/` with category `crochet`, `diy` or `discoveries`.

Use descriptive, lowercase, hyphenated filenames; optimize image size and check the gallery or article after building. Include only new or changed images and any related source content in the PR.

## What changes per article?

| File | Action |
| --- | --- |
| `posts/<slug>.md` | Create or edit |
| `assets/` | Add images or tools only if needed |
| `build.mjs`, `site.json`, `wrangler.jsonc` | No ordinary per-post change |
| `TECH-MODULES.md`, `README.md` | Update only for documentation or structural changes |
| `sitemap.xml`, `dist/`, `dist/search-index.json` | No manual per-post change |

The build generates article HTML, topic/module listings, article counts, tech search data and the sitemap automatically. Posts are sorted by date descending, then slug. New module definitions require a one-time change to `techModules` in `build.mjs` and an update to `TECH-MODULES.md`.

## Maintenance notes

- Keep `posts/` as the single source of published articles.
- Keep generated output and dependencies out of Git.
- Verify page-specific canonical URLs and the generated sitemap when changing SEO configuration.
- Do not include credentials, internal company details or private data in public articles, examples or screenshots.

## Publishing checklist

For article PRs (adapt the checks to the type of content changed):

- [ ] Markdown file is directly inside `posts/`.
- [ ] Lowercase hyphenated filename and valid metadata.
- [ ] Correct module and meaningful summary.
- [ ] Images and links work; no unsupported formatting left unreviewed.
- [ ] `node build.mjs` succeeds and local preview looks correct.
- [ ] Commit and push; check Cloudflare deployment.
- [ ] Verify live article, module listing, search, sitemap and canonical URL.

## NodeWise capacity planner

The interactive planner lives under `assets/nodewise/`. To update it, replace the relevant planner assets (including `planner.js`) and update `posts/nodewise-kubernetes-capacity-planner.md` if necessary. After deployment, open `/assets/nodewise/node.html`. No build changes are needed for assets already copied recursively. The planner uses illustrative EC2 data, assumes identical nodes and pods and equal existing overhead per node; adjust example system reserve (15%) and pod slots (110) to match the target cluster. Custom input works without the catalog.

## Source references

- [Build script](https://github.com/ssar1/Mylittlecorner/blob/main/build.mjs)
- [Post template](https://github.com/ssar1/Mylittlecorner/blob/main/post-template.md)
- [Technology modules](https://github.com/ssar1/Mylittlecorner/blob/main/TECH-MODULES.md)
- [Worker configuration](https://github.com/ssar1/Mylittlecorner/blob/main/wrangler.jsonc)

Flashcard instructions assume the flashcard package and its Tech Corner link have been installed. Live deployment settings are not documented as verified.
