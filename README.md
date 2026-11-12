# My little corner

A personal homepage with one link to your notes and projects, plus topic pages and individual post pages. The starter posts are marked as samples. Change the site name and homepage introduction in site.json. Replace assets/desk.webp with a photo of your own and update its alt text in build.mjs.

## Publish a new post

1. Copy post-template.md to posts/my-new-post.md.
2. Change the title, date, category, and summary at the top. Use a lowercase filename with hyphens. Use tech, frontend, aws, or design for My tech corner.
3. Write the post under the second line of dashes. Use Markdown headings, lists, bold, code fences, links, or images.
4. Commit the new file. On the next build the new article is linked automatically from Tech notes under My tech corner.

Each listing sorts posts by date, newest first. To include a photo, add it in assets and put a line like this in the post:

    ![A close-up of the finished earrings](/assets/my-earrings.jpg)

Delete the sample Markdown files from posts when you are ready to replace them.

## Preview locally

Run node build.mjs with Node.js 20 or newer, then serve dist with a static server. For example, run python3 -m http.server 8000 --directory dist and visit http://localhost:8000. The site uses paths from the domain root.

## Deploy on Cloudflare Pages

Connect the GitHub repo to a Pages project. Use Framework preset None, Build command node build.mjs, and Build output directory dist. Set the production branch to main or your preferred publishing branch. No npm dependencies, database, or backend are required.

A Git push triggers the rebuild when your Pages project has automatic deployments enabled. If you deploy by direct upload instead, run the build locally and upload the contents of dist after every change.

## Add a hobby photo

Put a JPG, PNG, WebP, or AVIF in assets/photography for Photography, or assets/hobbies for Crochet & crafts. Commit the file and the next build adds it to the corresponding gallery. Use a descriptive filename like blue-crochet-scarf.jpg because the filename supplies the image description. No post file is needed.

## About & contact

Edit about.md to update your introduction. When you are ready to share a contact address, set contactEmail in site.json to the public email address you choose. The build adds the email link to About & contact.

The Photography banner uses the sunset photo. To feature a different picture, change favoritePhoto in build.mjs to the filename you want from assets/photography. To change the tech banner, replace assets/tech-desk.webp and update techAlt in build.mjs.
