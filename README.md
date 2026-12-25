# My Little Corner — ReTechNotes

A lightweight static blog for technology notes, DevOps, infrastructure, photography and crafts. The site is generated from Markdown using a custom Node.js build script and is designed for Cloudflare hosting.

## Repository structure

```text
Mylittlecorner/
├── posts/              # Published Markdown articles (direct children only)
├── assets/             # CSS, JavaScript, images and interactive tools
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
| eks-kubernetes | Kubernetes |
| rabbitmq | RabbitMQ |
| dns | DNS |
| aws | AWS |
| infra | Infrastructure |

Module page: `/topics/tech/<module>/`. Article page: `/posts/<filename-without-md>/`. Only modules containing non-sample posts appear in the tech module grid. The legacy `networking` key maps to `aws`; `cicd`, `cloudflare`, `terraform`, `docker`, `monitoring`, `security` and `linux` map to `infra`. Use `infra` for new Cloudflare and infrastructure posts. The generated Cloudflare `_redirects` file preserves old module URLs.

Hobby categories accepted by the parser are `crochet`, `diy`, and `discoveries`; omit `module` for these. The main hobby navigation currently emphasizes photo galleries rather than article lists. Gallery images belong in `assets/photography/` or `assets/hobbies/`.

## Markdown formatting

The custom renderer currently supports headings (`#` through `###`), paragraphs, bold text, inline code, fenced code blocks, simple unordered and ordered lists, links and images. Fences must be closed. Use absolute HTTP(S) URLs, root-relative paths, or simple fragment links. Relative links such as `images/example.png` are rejected. Raw HTML is escaped. Tables, Mermaid diagrams, italic syntax and nested lists are not properly rendered by the current implementation. Code fences are rendered as plain code, without language-specific highlighting. For diagrams use image assets until Mermaid support is added.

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
node build.mjs
python3 -m http.server 8080 --directory dist
```

Open `http://localhost:8080/`, then navigate to Tech notes, the module page and the new article. Test search, images, links and formatting. Confirm `dist/posts/<slug>/index.html`, `dist/search-index.json` and `dist/sitemap.xml` contain the article. The build recreates `dist/` on each run. The build script uses Node built-ins; no package installation is required for the current generator.

## Publish

```bash
git add posts/aws-ec2-fundamentals.md
# Also stage new assets if needed.
git commit -m "Add EC2 fundamentals article"
git push origin main
```

If using a feature branch, merge through a pull request instead. For Cloudflare Pages, the documented build command is `node build.mjs` and output directory is `dist`. The repository also has a Workers configuration (`wrangler.jsonc`) pointing at `./dist`; if using Workers deployment, build first and deploy using the configured Workers workflow (for manual deployment, `npx wrangler deploy` with authorized credentials). Verify which Cloudflare project and production branch are configured in the dashboard; repository files alone do not establish live deployment settings. After deployment, check the article URL, module page and search.

## What changes per article?

| File | Action |
| --- | --- |
| `posts/<slug>.md` | Create or edit |
| `assets/` | Add images or tools only if needed |
| `build.mjs`, `site.json`, `wrangler.jsonc` | No ordinary per-post change |
| `TECH-MODULES.md`, `README.md` | Update only for documentation or structural changes |
| `sitemap.xml`, `dist/`, `dist/search-index.json` | No manual per-post change |

The build generates article HTML, topic/module listings, article counts, tech search data and the sitemap automatically. Posts are sorted by date descending, then slug. New module definitions require a one-time change to `techModules` in `build.mjs` and an update to `TECH-MODULES.md`.

## Current issues and recommended one-time improvements

- The EC2 article at the repository root is not discovered. Move it to `posts/` and replace its metadata with the example above. Review its formatting before publishing.
- The current build hardcodes `https://beepad.site` in sitemap and canonical links. Confirm the intended production domain (`https://retechnotes.online`), centralize it in site configuration and generate page-specific canonical links. The current canonical points every page to the old homepage. Rebuild and verify sitemap URLs and search-engine configuration after the change.
- Improve Markdown support for tables and diagrams (e.g., a maintained Markdown renderer with safe HTML handling and explicit Mermaid integration). This requires a one-time implementation and tests; it is not currently supported.
- Keep `posts/` as the single source of published articles; root-level duplicates can cause confusion but are not read by the build.

## Publishing checklist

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

This README documents the inspected source on `main`; live Cloudflare settings and actual build execution were not independently verified.
