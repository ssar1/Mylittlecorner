# Simple node planner — blog update

Copy assets/nodewise/ into your blog repository's assets/nodewise/ folder, replacing the previous planner files. Include the new planner.js file.
Copy posts/nodewise-kubernetes-capacity-planner.md into posts/ to update the article.
Commit and let Cloudflare rebuild with node build.mjs. No build.mjs changes are needed when assets/ is already copied to dist/assets/.

Open /assets/nodewise/node.html on your blog after deployment.
This package is only the planner and article, not a replacement for your whole blog.

The planner uses example EC2 data from NodeWise. Custom input works without the catalog. It assumes identical nodes and pods and the same existing workload overhead on every node. The default 15% system reserve and 110 pod slots are illustrative and should be adjusted for your cluster.
