
import {createHash} from 'node:crypto';
import {mkdir, readdir, readFile, writeFile, cp, rm} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import MarkdownIt from 'markdown-it';
import hljs from 'highlight.js';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = join(root, 'dist');
const stylesheet = await readFile(join(root, 'assets', 'site.css'));
const styleVersion = createHash('sha256').update(stylesheet).digest('hex').slice(0, 12);
const stylesheetName = `site.${styleVersion}.css`;
const config = JSON.parse(await readFile(join(root,'site.json'),'utf8'));

const categories = {
  tech: {title:'Tech notes: AWS, Kubernetes & DevOps', description:'Practical guides to cloud infrastructure, Kubernetes scheduling, RabbitMQ, AWS networking, and troubleshooting.'},
  frontend: {title:'Frontend', description:'Building and improving the parts of a website people use.'},
  aws: {title:'AWS', description:'Cloud services, infrastructure, and how they fit together.'},
  design: {title:'Design', description:'How I plan layouts, interfaces, and software architecture.'},
  crochet: {title:'Crochet', icon:'✿', description:'Stitches, small projects, and ideas to try.'},
  diy: {title:'DIY', icon:'✦', description:'Handmade experiments and what I learn along the way.'},
  discoveries: {title:'Discoveries', icon:'↗', description:'Things I found useful, interesting, or worth remembering.'}
};

const techTopics = ['tech', 'frontend', 'aws', 'design'];
const hobbyTopics = ['crochet', 'diy', 'discoveries'];

const techModules = {
  'eks-kubernetes': {title:'Kubernetes', icon:'☸', description:'Pods, Deployments, Services, clusters, and troubleshooting.'},
  'rabbitmq': {title:'RabbitMQ', icon:'✉', description:'Exchanges, queues, federation, and quorum queues.'},
  'dns': {title:'DNS', icon:'◎', description:'DNS records, domain setup, and email authentication.'},
  'aws': {title:'AWS', icon:'☁', description:'EC2, IAM, VPCs, subnets, routing, ALB, NLB, and cloud infrastructure.'},
  'infra': {title:'Infrastructure', icon:'⑂', description:'Cloudflare, Zero Trust, Terraform, GitHub Actions, CI/CD, Linux, TLS, security, monitoring, and automation.'},
};

// Accept existing article metadata while presenting a consolidated module list.
const moduleAliases = {
  networking: 'aws',
  terraform: 'infra',
  docker: 'infra',
  monitoring: 'infra',
  security: 'infra',
  linux: 'infra',
  cicd: 'infra',
  cloudflare: 'infra'
};
const canonicalModule = key => Object.hasOwn(moduleAliases, key) ? moduleAliases[key] : key;
const moduleFor = post => post.module;
const moduleUrl = key => '/topics/tech/' + key + '/';

const esc = value => String(value).replace(/[&<>"']/g, char => ({
  '&':'&amp;',
  '<':'&lt;',
  '>':'&gt;',
  '"':'&quot;',
  "'":'&#39;'
}[char]));

function safeLink(value) {
  if (/^https?:\/\//i.test(value) ||
      /^\/(?![\\/])[\w./%#?-]*$/.test(value) ||
      /^#[\w-]+$/.test(value)) {
    return esc(value);
  }
  throw new Error(
    'Use an https URL or a path beginning with / for links and pictures: ' + value
  );
}

function inline(value) {
  const token = /(!?)\[([^\]\n]+)\]\(([^\s)]+)\)|`([^`]+)`|\*\*([^*]+)\*\*/g;
  let html = '', cursor = 0;

  for (const m of value.matchAll(token)) {
    html += esc(value.slice(cursor,m.index));

    if (m[4]) html += '<code>'+esc(m[4])+'</code>';
    else if (m[5]) html += '<strong>'+esc(m[5])+'</strong>';
    else if (m[1]) html += '<img loading="lazy" src="'+safeLink(m[3])+'" alt="'+esc(m[2])+'">';
    else html += '<a href="'+safeLink(m[3])+'">'+esc(m[2])+'</a>';

    cursor = m.index + m[0].length;
  }

  return html + esc(value.slice(cursor));
}

const md = new MarkdownIt({
  html: false,
  linkify: true,
  typographer: true,

  highlight: function (str, lang) {
    if (lang && hljs.getLanguage(lang)) {
      return hljs.highlight(str, {
        language: lang,
        ignoreIllegals: true
      }).value;
    }

    return '';
  }
});

const defaultFence = md.renderer.rules.fence;

md.renderer.rules.fence = function (
  tokens, idx, options, env, self
) {
  const token = tokens[idx];

  if (token.info.trim() === 'mermaid') {
    return '<pre class="mermaid">' +
      md.utils.escapeHtml(token.content) +
      '</pre>';
  }

  return defaultFence(tokens, idx, options, env, self);
};

// GitHub-style Markdown alerts
md.core.ruler.after('inline', 'custom_alerts', (state) => {
  const tokens = state.tokens;

  const alertTypes = {
    NOTE: 'Note',
    TIP: 'Tip',
    IMPORTANT: 'Important',
    WARNING: 'Warning',
    CAUTION: 'Caution'
  };

  for (let i = 0; i < tokens.length - 2; i++) {
    if (tokens[i].type !== 'blockquote_open') continue;
    if (tokens[i + 1].type !== 'paragraph_open') continue;

    const inline = tokens[i + 2];

    if (inline.type !== 'inline') continue;

    const match = inline.content.match(
      /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?:[ \t]*\n|[ \t]*$)/i
    );

    if (!match) continue;

    const type = match[1].toUpperCase();

    tokens[i].attrJoin(
      'class',
      `markdown-alert markdown-alert-${type.toLowerCase()}`
    );

    inline.content = inline.content.slice(match[0].length);

    inline.children = [];
    md.inline.parse(
      inline.content,
      md,
      state.env,
      inline.children
    );

    const heading = new state.Token('html_block', '', 0);

    heading.content =
      `<div class="alert-title">${alertTypes[type]}</div>`;

    tokens.splice(i + 1, 0, heading);
  }
});

function markdown(source) {
  return md.render(source);
}

function parsePost(file, source) {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);

  if (!match) {
    throw new Error(file+': copy the metadata block from post-template.md.');
  }

  const meta = {};

  for (const line of match[1].split(/\r?\n/)) {
    const split = line.indexOf(':');

    if (split === -1) {
      throw new Error(file+': invalid metadata line '+line);
    }

    meta[line.slice(0,split).trim()] = line.slice(split+1).trim();
  }

  if (
    !meta.title ||
    !meta.summary ||
    !Object.hasOwn(categories,meta.category) ||
    !/^\d{4}-\d{2}-\d{2}$/.test(meta.date) ||
    Number.isNaN(Date.parse(meta.date)) ||
    !match[2].trim()
  ) {
    throw new Error(
      file+': title, summary, category, valid date (YYYY-MM-DD), and article text are required.'
    );
  }

  // Automatically classify older tech posts.
  if (techTopics.includes(meta.category) && !meta.module) {
    const hint = `${file} ${meta.title}`.toLowerCase();

    if (/kubernetes|\beks\b|\bk8s\b|\bpod\b|kubectl/.test(hint))
      meta.module = 'eks-kubernetes';
    else if (/rabbitmq|\brmq\b|quorum|federation/.test(hint))
      meta.module = 'rabbitmq';
    else if (/cloudflare|workers|pages/.test(hint))
      meta.module = 'infra';
    else if (/\bdns\b|domain|cname|\bmx\b/.test(hint))
      meta.module = 'dns';
    else if (/terraform|\btf\b/.test(hint))
      meta.module = 'infra';
    else if (/docker|container/.test(hint))
      meta.module = 'infra';
    else if (/github|gitlab|pipeline|ci.cd/.test(hint))
      meta.module = 'infra';
    else if (/datadog|monitor|observab|metric/.test(hint))
      meta.module = 'infra';
    else if (/tls|ssl|certificate|security/.test(hint))
      meta.module = 'infra';
    else if (/load.balanc|\balb\b|\bnlb\b|vpc|network|haproxy/.test(hint))
      meta.module = 'aws';
    else if (/\baws\b|\bec2\b|\bs3\b|\biam\b/.test(hint) || meta.category === 'aws')
      meta.module = 'aws';
    else
      meta.module = 'infra';

    console.warn(
      `[tech modules] ${file}: no module provided; assigned ${meta.module}`
    );
  }

  if (techTopics.includes(meta.category) && meta.module) {
    meta.module = canonicalModule(meta.module);
  }

  if (
    techTopics.includes(meta.category) &&
    !Object.hasOwn(techModules,meta.module)
  ) {
    throw new Error(
      file+': invalid module "'+meta.module+'". Valid modules: '+
      Object.keys(techModules).join(', ')
    );
  }

  if (!techTopics.includes(meta.category) && meta.module) {
    throw new Error(file+': only tech posts can specify a module.');
  }

  const slug = file.slice(0,-3);

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    throw new Error(file+': use a lowercase, hyphenated filename.');
  }

  return {...meta,slug,html:markdown(match[2])};
}

async function readOptionalDirectory(path, options) {
  try {
    return await readdir(path, options);
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

const posts = [];

for (
  const file of (await readOptionalDirectory(join(root,'posts')))
    .filter(file=>file.endsWith('.md'))
) {
  const post = parsePost(file,await readFile(join(root,'posts',file),'utf8'));
  // Keep sample Markdown in the repository, but do not publish draft examples.
  if (post.sample !== 'true') posts.push(post);
}

posts.sort((a,b)=>
  b.date.localeCompare(a.date)||a.slug.localeCompare(b.slug)
);

const activeModules = Object.keys(techModules).filter(key =>
  posts.some(post => techTopics.includes(post.category) && moduleFor(post) === key)
);
const activeCategories = Object.keys(categories).filter(key =>
  key === 'tech' || posts.some(post => post.category === key)
);
const recentTech = posts.filter(post => techTopics.includes(post.category));

const prettyDate = date =>
  new Intl.DateTimeFormat('en-US',{
    month:'short',
    day:'numeric',
    year:'numeric',
    timeZone:'UTC'
  }).format(new Date(date+'T00:00:00Z'));

const postUrl = post=>'/posts/'+post.slug+'/';
const brand = esc(config.title);

function page(title, description, content, active, {indexable = true} = {}) {
  const nav = [
    ['/','Home'],
    ['/archive/','My tech corner'],
    ['/hobbies/','My hobby corner'],
    ['/about/','About & contact']
  ];

  return `<!doctype html><html lang="en">
  <head>
    <meta charset="utf-8">
    <!-- Google Tag Manager -->
    <script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
    new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
    j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
    'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
    })(window,document,'script','dataLayer','GTM-PRJRR5F4');</script>
    <!-- End Google Tag Manager -->
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <title>${title ? esc(title)+' | ' : ''}${brand}</title>
    <link rel="canonical" href="https://retechnotes.online/">
    <meta name="description" content="${esc(description)}">
    ${indexable ? '' : '<meta name="robots" content="noindex,follow">'}
    <!-- Open Graph -->
    <meta property="og:title" content="${title ? esc(title) + ' | ' : ''}ReTechNotes">
    <meta property="og:description" content="${esc(description)}">
    <meta property="og:site_name" content="ReTechNotes">
    <script type="application/ld+json">
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "name": "ReTechNotes",
      "alternateName": "My Little Corner",
      "url": "https://retechnotes.online/",
      "description": "Educational technology notes, DevOps guides, crochet, and creative projects.",
      "inLanguage": "en-US"
   }
   </script>
    <meta property="og:type" content="website">
    <meta property="og:locale" content="en_US">
    <meta property="og:image" content="https://retechnotes.online/assets/img/og-image.png">

    <!-- Twitter / X -->
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${title ? esc(title) + ' | ' : ''}ReTechNotes">
    <meta name="twitter:description" content="${esc(description)}">
    <meta name="twitter:image" content="https://retechnotes.online/assets/img/og-image.png">
    <meta name="theme-color" content="#faf5ea">
    <link rel="stylesheet" href="/assets/${stylesheetName}">
    <link rel="icon" type="image/svg+xml" href="/assets/img/favicon.svg">
    <link rel="stylesheet"
  href="https://cdn.jsdelivr.net/npm/highlight.js@11/styles/github-dark.min.css">
    ${indexable ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-1479714320872261"
     crossorigin="anonymous"></script>` : ''}
  </head>
  <body${active==='/'?' class="home"':''}>
    <!-- Google Tag Manager (noscript) -->
    <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-PRJRR5F4"
    height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>
    <!-- End Google Tag Manager (noscript) -->
    <a class="skip" href="#main">Skip to content</a>
    <header class="shell site-header">
      <a class="brand" href="/">${brand}</a>
      <nav aria-label="Main navigation">
        ${nav.map(([href,label])=>
          `<a href="${href}"${active===href?' aria-current="page"':''}>${label}</a>`
        ).join('')}
      </nav>
    </header>
    <main id="main" class="shell">${content}</main>
    <footer class="shell footer">
      <a href="/">${brand}</a>
      <span>${esc(config.footer)}</span>
      <a href="/privacy/">Privacy Policy</a>
    </footer>
  <script type="module">
  import mermaid from 'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs';

  mermaid.initialize({
    startOnLoad: true,
    theme: 'neutral',
    securityLevel: 'strict'
  });
  </script>
  </body></html>`;
}

function rows(items) {
  if (!items.length) {
    return '<p class="empty">There are no posts in this section yet.</p>';
  }

  return '<ul class="post-list">'+items.map(p=>`
    <li>
      <div class="post-meta">
        ${esc(categories[p.category].title)}
        <span>·</span>
        <time datetime="${p.date}">${prettyDate(p.date)}</time>
        ${p.sample==='true'?' <span>·</span> Sample':''}
      </div>
      <h3><a href="${postUrl(p)}">${esc(p.title)}</a></h3>
      <p>${esc(p.summary)}</p>
      <a class="row-arrow" href="${postUrl(p)}"
         aria-label="Read ${esc(p.title)}">↗</a>
    </li>
  `).join('')+'</ul>';
}

function topics(keys) {
  return '<div class="topics">'+keys.map(key => {
    const category = categories[key];

    return `<a href="/topics/${key}/">
      <h3>${esc(category.title)}</h3>
      <p>${esc(category.description)}</p>
      <span class="topic-arrow" aria-hidden="true">↗</span>
    </a>`;
  }).join('')+'</div>';
}

function innerHeader(title, description, image, alt, back) {
  return `<header class="page-heading inner-heading">
    <div>
      ${back ? `<a class="back" href="${back.href}">← ${esc(back.label)}</a>` : ''}
      <h1>${esc(title)}</h1>
      ${description ? `<p>${esc(description)}</p>` : ''}
    </div>
    <img class="inner-photo" src="/assets/${image}"
         alt="${esc(alt)}" width="900" height="600">
  </header>`;
}

// SEARCH - Works on main page and individual module pages.
function techSearch(moduleKey = '') {
  const matchingPosts = posts.filter(post =>
    techTopics.includes(post.category) &&
    (!moduleKey || moduleFor(post) === moduleKey)
  );

  const cards = matchingPosts.map(post => {
    const moduleTitle = techModules[moduleFor(post)].title;

    const searchable = [
      post.title,
      post.summary,
      moduleTitle,
      post.html.replace(/<[^>]+>/g, ' ')
    ].join(' ').replace(/\s+/g, ' ').toLowerCase();

    return `
      <a class="search-result-card"
         href="${postUrl(post)}"
         data-search="${esc(searchable)}"
         hidden>
        <span class="search-result-module">${esc(moduleTitle)}</span>
        <h3>${esc(post.title)}</h3>
        <p>${esc(post.summary)}</p>
      </a>`;
  }).join('');

  return `
    <section class="tech-search" aria-label="Search tech articles">
      <form id="tech-search-form" role="search">
        <label for="tech-search-input">
          ${moduleKey
            ? 'Search ' + esc(techModules[moduleKey].title)
            : 'Search all tech notes'}
        </label>

        <div class="tech-search-control">
          <input id="tech-search-input"
                 type="search"
                 placeholder="Search articles..."
                 autocomplete="off">
          <button type="submit" class="tech-search-button">
            Search
          </button>
        </div>
      </form>

      <p id="tech-search-status"
         class="tech-search-status"
         role="status"
         aria-live="polite"></p>

      <div id="tech-search-results"
           class="tech-search-results"
           hidden>${cards}</div>
    </section>

    <style>
      .tech-search-control {
        display:flex;
        gap:10px;
        align-items:stretch;
      }
      .tech-search-control input {
        flex:1;
        min-width:0;
      }
      .tech-search-button {
        padding:0 20px;
        border:0;
        border-radius:12px;
        background:#496445;
        color:white;
        font:inherit;
        font-weight:600;
        cursor:pointer;
      }
      .tech-search-button:hover {
        background:#334d30;
      }
      #tech-browse[hidden],
      #tech-search-results[hidden],
      .search-result-card[hidden] {
        display:none!important;
      }
      @media(max-width:480px) {
        .tech-search-button {
          padding:0 12px;
        }
      }
    </style>

    <script>
      document.addEventListener('DOMContentLoaded', function () {
        const form = document.getElementById('tech-search-form');
        const input = document.getElementById('tech-search-input');
        const status = document.getElementById('tech-search-status');
        const results = document.getElementById('tech-search-results');
        const browse = document.getElementById('tech-browse');

        if (!form || !input || !status || !results || !browse) return;

        const cards = Array.from(
          results.querySelectorAll('.search-result-card')
        );

        function updateSearch() {
          const words = input.value
            .toLowerCase()
            .trim()
            .split(/\\s+/)
            .filter(Boolean);

          if (!words.length) {
            browse.hidden = false;
            results.hidden = true;
            status.textContent = '';
            return;
          }

          browse.hidden = true;
          results.hidden = false;

          let total = 0;

          for (const card of cards) {
            const text = card.getAttribute('data-search') || '';
            const matches = words.every(word => text.includes(word));

            card.hidden = !matches;
            if (matches) total++;
          }

          status.textContent = total
            ? total + (total === 1 ? ' article found' : ' articles found')
            : 'No matching articles found.';
        }

        form.addEventListener('submit', function (event) {
          event.preventDefault();
          updateSearch();
        });

        input.addEventListener('input', updateSearch);

        const initialQuery = new URLSearchParams(
          window.location.search
        ).get('q');

        if (initialQuery) input.value = initialQuery;
        updateSearch();
      });
    </script>`;
}

const techAlt = 'A laptop and a hand-drawn diagram on a warm wood desk';

function moduleCards() {
  return '<div class="module-grid">'+activeModules.map(key=>{
    const m = techModules[key];
    const count = posts.filter(p=>
      techTopics.includes(p.category)&&moduleFor(p)===key
    ).length;

    return `<a class="module-card" href="${moduleUrl(key)}">
      <span class="module-icon" aria-hidden="true">${m.icon}</span>
      <h2>${esc(m.title)}</h2>
      <p>${esc(m.description)}</p>
      <span class="module-count">
        ${count} ${count===1?'article':'articles'}
        <span aria-hidden="true">↗</span>
      </span>
    </a>`;
  }).join('')+'</div>';
}

async function write(path, content) {
  const parts = path.split('/').filter(Boolean);
  const folder = join(output,...parts);

  await mkdir(folder,{recursive:true});
  const canonicalUrl = new URL(
  path,
  'https://retechnotes.online'
).href;

content = content.replace(
  /<link rel="canonical" href="[^"]*">/,
  `<link rel="canonical" href="${canonicalUrl}">`
);

content = content.replace(
  '</head>',
  `<meta property="og:url" content="${canonicalUrl}">
  </head>`
);

await writeFile(join(folder,'index.html'),content);
}

await rm(output,{recursive:true,force:true});
await mkdir(output,{recursive:true});

// Cloudflare Pages / Workers Static Assets: keep old module links working.
const redirects = Object.entries(moduleAliases).flatMap(([oldKey, newKey]) => {
  const oldPath = moduleUrl(oldKey);
  const newPath = moduleUrl(newKey);
  return [oldPath + ' ' + newPath + ' 301', oldPath.slice(0,-1) + ' ' + newPath + ' 301'];
});
await writeFile(join(output,'_redirects'), redirects.join('\n')+'\n');

await cp(join(root,'sitemap.xml'),join(output,'sitemap.xml'));
await cp(join(root,'ads.txt'),join(output,'ads.txt'));
await cp(join(root,'robots.txt'),join(output,'robots.txt'));
await cp(join(root,'favicon.ico'),join(output,'favicon.ico'));

await cp(
  join(root,'googleb0552bc1797860b0.html'),
  join(output,'googleb0552bc1797860b0.html')
);

await cp(join(root,'assets'),join(output,'assets'),{
  recursive:true
});

await writeFile(
  join(output,'assets',stylesheetName),
  stylesheet
);

// HOME PAGE
await write('/',page('ReTechNotes — AWS, Kubernetes and DevOps',config.description,`
  <section class="corner-intro">
    <div>
      <h1>Technology, Learning &amp; Creative Projects</h1>
      <p>${esc(config.description)}</p>

      <div class="boost">
        <div class="boost-trigger">
          <button class="boost-button" id="boost-button"
                  type="button">
            <span aria-hidden="true">✦</span>
            A little boost
            <span class="boost-invite">· Click me</span>
          </button>

          <span id="boost-sparkles"
                class="boost-sparkles"
                aria-hidden="true"></span>
        </div>

        <p id="boost-message"
           class="boost-message"
           aria-live="polite"></p>
      </div>
    </div>

    <img class="corner-photo"
         src="/assets/desk.webp"
         width="1180"
         height="787"
         alt="Crochet, a notebook, a laptop, and handmade earrings on a desk"
         fetchpriority="high">
  </section>

  <section class="home-tech" aria-labelledby="home-tech-title">
    <div class="home-section-head">
      <h2 id="home-tech-title">My tech corner</h2>
      <a href="/topics/tech/">Browse all notes →</a>
    </div>

    <nav class="home-topic-links" aria-label="Technology topics">
      ${activeModules.map(key => `
        <a href="${moduleUrl(key)}">
          <span aria-hidden="true">${techModules[key].icon}</span>
          ${esc(techModules[key].title)}
        </a>
      `).join('')}
    </nav>

    <form class="home-search" action="/topics/tech/" method="get" role="search">
      <label for="home-search-input">Search tech notes</label>
      <div class="home-search-control">
        <input id="home-search-input" name="q" type="search"
               placeholder="Search articles..." required>
        <button type="submit">Search</button>
      </div>
    </form>
  </section>

  <section class="article-list" aria-label="Latest technology notes">
    <h2>Latest technology notes</h2>
    ${rows(recentTech.filter(post => post.sample !== 'true').slice(0,6))}
    <p><a href="/topics/tech/">Browse all technology notes →</a></p>
  </section>

  <section class="home-more" aria-label="More from My little corner">
    <a class="learning-card" href="/assets/flashcards/">
      <div><h2>Practice with flashcards</h2>
      <p>Refresh your technology knowledge, one card at a time.</p></div>
      <span class="learning-arrow" aria-hidden="true">→</span>
    </a>
    <a class="learning-card" href="/hobbies/">
      <div><h2>My hobby corner</h2>
      <p>Photography, crochet and creative projects.</p></div>
      <span class="learning-arrow" aria-hidden="true">→</span>
    </a>
  </section>

  <script src="/assets/home.js" defer></script>
`,'/'));

// TECH CORNER

await write('/archive/',page(
  'My tech corner',
  'DevOps, infrastructure, software, and design.',
  `
    ${innerHeader(
      'My tech corner','','tech-desk.webp',techAlt
    )}

    <a class="learning-card" href="/topics/tech/">
      <div>
        <h2>Tech notes</h2>
        <p>DevOps, infrastructure, software, and how it all gets built and deployed.</p>
      </div>
      <span class="learning-arrow" aria-hidden="true">→</span>
    </a>
    <a class="learning-card" href="/assets/flashcards/">
      <div>
        <h2>Flashcards</h2>
        <p>Refresh your knowledge, one card at a time.</p>
      </div>
      <span class="learning-arrow" aria-hidden="true">→</span>
    </a>
  `,
  '/archive/'
));

async function galleryFiles(folder) {
  return (await readOptionalDirectory(
    join(root,'assets',folder),
    {withFileTypes:true}
  ))
    .filter(entry=>
      entry.isFile() &&
      /\.(avif|webp|png|jpe?g)$/i.test(entry.name)
    )
    .map(entry=>entry.name)
    .sort();
}

const photoDescription = file =>
  file.replace(/\.[^.]+$/,'').replace(/[-_]+/g,' ');

function gallery(folder,files) {
  if (!files.length) return '';

  return '<div class="hobby-gallery">'+files.map(file=>
    `<figure>
      <img loading="lazy"
           src="/assets/${folder}/${encodeURIComponent(file)}"
           alt="${esc(photoDescription(file))}">
    </figure>`
  ).join('')+'</div>';
}

const photography = await galleryFiles('photography');
const crafts = await galleryFiles('hobbies');
const favoritePhoto = 'sunset-over-the-ocean-with-a-bird.webp';
const photographyBanner = photography.includes(favoritePhoto)
  ? favoritePhoto
  : photography[0];

const hobbyBack = {href:'/hobbies/',label:'My hobby corner'};

await write('/hobbies/',page(
  'My hobby corner',
  'Photography, crochet, and crafts.',
  `
    <header class="page-heading">
      <h1>My hobby corner</h1>
    </header>

    <div class="hobby-sections">
      <a class="learning-card" href="/hobbies/photography/">
        <div>
          <h2>Photography</h2>
          <p>Sunsets, flowers, and moments I wanted to keep.</p>
        </div>
        <span class="learning-arrow" aria-hidden="true">→</span>
      </a>

      <a class="learning-card" href="/hobbies/crafts/">
        <div>
          <h2>Crochet &amp; crafts</h2>
          <p>Little projects I make by hand.</p>
        </div>
        <span class="learning-arrow" aria-hidden="true">→</span>
      </a>
    </div>
  `,
  '/hobbies/'
));

await write('/hobbies/photography/',page(
  'Photography',
  'Sunsets, flowers, and moments I wanted to keep.',
  `
    ${photographyBanner
      ? innerHeader(
          'Photography',
          '',
          'photography/'+encodeURIComponent(photographyBanner),
          photoDescription(photographyBanner),
          hobbyBack
        )
      : '<header class="page-heading"><a class="back" href="/hobbies/">← My hobby corner</a><h1>Photography</h1></header>'}

    ${gallery('photography',photography)}
  `,
  '/hobbies/'
));

await write('/hobbies/crafts/',page(
  'Crochet & crafts',
  'Little projects I make by hand.',
  `
    <header class="page-heading">
      <a class="back" href="/hobbies/">← My hobby corner</a>
      <h1>Crochet &amp; crafts</h1>
    </header>

    ${gallery('hobbies',crafts)}
  `,
  '/hobbies/'
));

const about = await readFile(join(root,'about.md'),'utf8');
const contactEmail = String(config.contactEmail ?? '').trim();

if (
  contactEmail &&
  !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(contactEmail)
) {
  throw new Error(
    'Use a valid contactEmail in site.json, or leave it blank.'
  );
}

await write('/about/',page(
  'About & contact',
  'About me and how to get in touch.',
  `
    ${innerHeader(
      'About & contact',
      '',
      'desk.webp',
      'A notebook, yarn, and handmade earrings on a desk'
    )}

    <article class="article about-content">
      <div class="prose">${markdown(about)}</div>

      <section aria-labelledby="contact-heading">
        <h2 id="contact-heading">Contact</h2>

        ${contactEmail
          ? `<p>Have a question about a note or something I made? <a href="mailto:${esc(encodeURI(contactEmail))}">${esc(contactEmail)}</a>.</p>`
          : '<p>I’ll add a way to get in touch here soon.</p>'}
      </section>
    </article>
  `,
  '/about/'
));

// PRIVACY POLICY
const privacy = await readFile(
  join(root, 'privacy.md'), 'utf8'
);

await write('/privacy/', page(
  'Privacy Policy',
  'Privacy policy for ReTechNotes.',
  `
    <article class="article">
      <div class="prose">
        ${markdown(privacy)}
      </div>
    </article>
  `,
  '/privacy/'
));

// TECH MODULES
for (const [key,c] of Object.entries(categories)) {
  if (key === 'tech') {
    await write('/topics/tech/',page(
      c.title,
      c.description,
      `
        ${innerHeader(
          c.title,
          c.description,
          'tech-desk.webp',
          techAlt,
          {href:'/archive/',label:'My tech corner'}
        )}

        ${techSearch()}

        <section id="tech-browse" aria-label="Tech modules">
          <h2>Browse by topic</h2>
          ${moduleCards()}
          <h2>All technology articles</h2>
          ${rows(recentTech)}
        </section>
      `,
      '/archive/'
    ));

    continue;
  }

  await write('/topics/'+key+'/',page(
    c.title,
    c.description,
    `
      <header class="page-heading">
        <a class="back" href="${hobbyTopics.includes(key) ? '/hobbies/' : '/archive/'}">
          ← ${hobbyTopics.includes(key) ? 'Hobbies' : 'My tech corner'}
        </a>
        <h1>${esc(c.title)}</h1>
        <p>${esc(c.description)}</p>
      </header>

      ${rows(posts.filter(p=>p.category===key))}
    `,
    '/archive/',
    {indexable: activeCategories.includes(key)}
  ));
}

// INDIVIDUAL MODULE PAGES
for (const [key,m] of Object.entries(techModules)) {
  const modulePosts = posts.filter(p=>
    techTopics.includes(p.category) &&
    moduleFor(p)===key
  );

  await write(moduleUrl(key),page(
    m.title,
    m.description,
    `
      <header class="page-heading">
        <a class="back" href="/topics/tech/">
          ← All tech modules
        </a>
        <h1>${esc(m.title)}</h1>
        <p>${esc(m.description)}</p>
      </header>

      ${techSearch(key)}

      <section id="tech-browse"
               aria-label="${esc(m.title)} articles">
        ${rows(modulePosts)}
      </section>
    `,
    '/archive/',
    {indexable: activeModules.includes(key)}
  ));
}

// ARTICLE PAGES
for (const post of posts) {
  const isTech = techTopics.includes(post.category);
  const related = isTech ? posts.filter(item =>
    item.slug !== post.slug && techTopics.includes(item.category) &&
    moduleFor(item) === moduleFor(post)
  ).slice(0,3) : [];
  const articleSchema = {
  "@context": "https://schema.org",
  "@type": "BlogPosting",
  "headline": post.title,
  "description": post.summary,
  "datePublished": post.date,
  "url": "https://retechnotes.online" + postUrl(post),
  "mainEntityOfPage": {
    "@type": "WebPage",
    "@id": "https://retechnotes.online" + postUrl(post)
  },
  "publisher": {
    "@type": "Organization",
    "name": "ReTechNotes",
    "url": "https://retechnotes.online/"
  },
  "inLanguage": "en-US"
};
  await write(postUrl(post),page(
    post.title,
    post.summary,
    `
      <article class="article">
        <a class="back"
           href="${isTech ? moduleUrl(moduleFor(post)) : '/hobbies/'}">
          ← ${isTech
            ? techModules[moduleFor(post)].title
            : 'My hobby corner'}
        </a>

        <div class="post-meta">
          <time datetime="${post.date}">
            ${prettyDate(post.date)}
          </time>

          ${post.sample==='true'
            ? ' <span>·</span> Sample post'
            : ''}
        </div>

        <h1>${esc(post.title)}</h1>
        <p class="dek">${esc(post.summary)}</p>
        <div class="prose">${post.html}</div>
        ${related.length ? `<section aria-label="Related articles">
          <h2>Continue learning</h2>
          ${rows(related)}
        </section>` : ''}
        <script type="application/ld+json">
        ${JSON.stringify(articleSchema).replace(/</g, '\\u003c')} 
        </script>
      </article>
    `,
    '/archive/'
  ));
}

// SEARCH INDEX (also available for future features)
const searchIndex = posts
  .filter(post=>techTopics.includes(post.category))
  .map(post=>({
    title:post.title,
    summary:post.summary,
    module:post.module,
    moduleTitle:techModules[post.module].title,
    url:postUrl(post),
    content:post.html.replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim()
  }));

await writeFile(
  join(output,'search-index.json'),
  JSON.stringify(searchIndex)
);

// SITEMAP
const sitePaths = [
  '/',
  '/archive/',
  '/about/',
  '/privacy/',
  '/hobbies/',
  '/hobbies/photography/',
  '/hobbies/crafts/',
  ...activeCategories.map(key=>'/topics/'+key+'/'),
  ...activeModules.map(moduleUrl),
  ...posts.map(postUrl)
];

await writeFile(
  join(output,'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitePaths.map(path=>

  `  <url><loc>https://retechnotes.online${path}</loc></url>`
).join('\n')}
</urlset>
`
);

console.log(
  'Built '+posts.length+
  ' posts plus homepage, archive, About, and topic pages.'
);
