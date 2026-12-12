## Local Development and Build Setup

### Prerequisites

- Node.js
- npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/ssar1/Mylittlecorner.git
cd Mylittlecorner
```

### 2. Initial dependency setup (one-time)

The website uses `markdown-it` to support enhanced Markdown formatting.

```bash
npm init -y
npm install markdown-it
```

These commands generate:

- `package.json` — Project configuration and dependencies.
- `package-lock.json` — Locked dependency versions.
- `node_modules/` — Locally installed dependencies.

Commit `package.json` and `package-lock.json` to GitHub. Do not commit `node_modules/`.

### 3. Install existing dependencies

For future development or after cloning the repository, run:

```bash
npm ci
```

There is no need to run `npm init -y` again once `package.json` exists.

### 4. Build the website locally

```bash
node build.mjs
```

The build generates the `dist/` directory, including:

- Article HTML pages
- Technology module pages
- Search index
- Sitemap
- Static assets

### 5. Preview the website locally

```bash
python3 -m http.server 8000 --directory dist
```

Open `http://localhost:8000` in your browser.

### 6. Git ignore configuration

Ensure `.gitignore` contains:

```gitignore
node_modules/
dist/
.DS_Store
```

### 7. Cloudflare Pages configuration

| Setting | Value |
|---|---|
| Framework preset | None |
| Build command | `node build.mjs` |
| Build output directory | `dist` |
| Root directory | Repository root |

Cloudflare Pages installs the npm dependencies during deployment under its normal automatic dependency installation configuration.

### 8. Publishing a new blog article

1. Create a Markdown file under `posts/`.
2. Add the required article metadata.
3. Run `node build.mjs`.
4. Preview the website locally.
5. Commit and push the changes.
6. Verify the Cloudflare deployment.

No dependency installation or build script changes are required for ordinary new articles.
