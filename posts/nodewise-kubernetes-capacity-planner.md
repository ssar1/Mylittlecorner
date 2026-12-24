---
title: A simple Kubernetes node capacity planner
date: 2026-11-12
category: tech
module: eks-kubernetes
summary: Choose a node, enter your pod requests, and see how many pods fit—with the maths explained.
---
How many pods can one node hold? This simple planner compares CPU requests, memory requests, and available pod slots.

## Try the planner

[Open the node capacity planner](/assets/nodewise/node.html)

Choose your node size, enter the resource requests for one pod, and add the number of pods you want to run. The result shows additional pods per node and the number of identical nodes needed.

Extra settings let you use actual allocatable resources, change the pod limit, and account for existing workloads or DaemonSets on each node. The default system reserve and pod limit are examples, not universal defaults.

This is a learning estimate. Actual scheduling also depends on affinity, taints, storage, and networking. Plan separately for node failures and availability.

## Worked example: which resource runs out first?

Suppose an example node has 3,000 millicores of CPU, 6,144 MiB of memory and 10 pod slots available after accounting for existing workloads. Each additional pod requests 500 millicores and 768 MiB of memory.

| Constraint | Calculation | Maximum additional pods |
| --- | --- | --- |
| CPU | 3,000 / 500 | 6 |
| Memory | 6,144 / 768 | 8 |
| Pod slots | 10 available | 10 |

The smallest result determines the estimated capacity: **6 additional pods per node**. In this example, CPU is the limiting resource. For 14 identical pods and identical available capacity on each node, the estimate is three nodes (round 14 / 6 up).

Try changing the pod's CPU request to 250 millicores and compare the result. Memory then becomes the limiting resource, with an estimate of eight additional pods per node.

## Before using the estimate in a real cluster

Use node allocatable resources rather than the advertised EC2 instance capacity. Account for existing requests, including DaemonSets, once; do not subtract the same overhead twice. Check the remaining pod slots as well. The planner does not replace the scheduler or account for different requests across pods, placement restrictions, availability zones or failover capacity.

To understand why a pending pod does not necessarily trigger a new worker node, read [Who schedules pods and who creates nodes?](/posts/eks-scheduler-and-node-autoscaling/).
