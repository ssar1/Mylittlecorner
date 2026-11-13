---
title: A simple Kubernetes node capacity planner
date: 2026-11-12
category: tech
summary: Choose a node, enter your pod requests, and see how many pods fit—with the maths explained.
---
How many pods can one node hold? This simple planner compares CPU requests, memory requests, and available pod slots.

## Try the planner

[Open the node capacity planner](/assets/nodewise/node.html)

Choose your node size, enter the resource requests for one pod, and add the number of pods you want to run. The result shows additional pods per node and the number of identical nodes needed.

Extra settings let you use actual allocatable resources, change the pod limit, and account for existing workloads or DaemonSets on each node. The default system reserve and pod limit are examples, not universal defaults.

This is a learning estimate. Actual scheduling also depends on affinity, taints, storage, and networking. Plan separately for node failures and availability.

[Original NodeWise project](https://github.com/rswee/Nodewise)
