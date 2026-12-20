---
title:AWS EKS: Who Schedules Pods and Who Creates Nodes?
date: 2026-12-19
category: tech
module: eks-kubernetes
summary: Choose a node, enter your pod requests, and see how many pods fit—with the maths explained.
---
# AWS EKS: Who Schedules Pods and Who Creates Nodes?

When we deploy an application to Kubernetes, we usually define the number of replicas, CPU and memory requirements, and other configurations in a Kubernetes manifest.

But have you ever wondered:
- Who decides which worker node runs a Pod?
- What happens when existing nodes are full?
- Who creates additional worker nodes?
- Do we always need Karpenter?

Before understanding advanced Kubernetes scheduling concepts, let's understand how these components work together.

## 1. The problem

Imagine we have an AWS EKS cluster with three EC2 worker nodes.

Each node is already running several application Pods.

Now, we deploy another application that requires 2 vCPUs and 4 GiB of memory.

Unfortunately, none of the existing worker nodes has enough available allocatable resources, based on existing Pod requests, to accommodate the new Pod.

What happens next? Does Kubernetes automatically create another EC2 instance?

Not necessarily. It depends on how our EKS infrastructure is configured.

## 2. Understanding the Kubernetes Scheduler

The Kubernetes Scheduler is a component of the Kubernetes control plane.

Its responsibility is to find a suitable worker node for a Pod.

When a new Pod is created, the scheduler evaluates available nodes based on factors such as:

- CPU and memory requests
- Node labels
- Node selectors
- Node affinity
- Pod affinity and anti-affinity
- Taints and tolerations
- Topology spread constraints

The scheduler filters out unsuitable nodes, scores eligible nodes, and selects a node for the Pod.

Once assigned, the kubelet on that worker node works with the container runtime to start the containers.

However, the Kubernetes Scheduler does not create EC2 instances.

If no suitable worker node is available, the Pod remains Pending.

## 3. How do we solve the capacity problem?

We need a mechanism that provides additional worker node capacity when existing nodes cannot accommodate our applications.

In AWS EKS, there are several ways to achieve this.

### Option 1: Managed Node Groups without a Kubernetes node autoscaler

An EKS managed node group uses an AWS Auto Scaling Group to manage EC2 instances.

For example:

- Minimum capacity: 2
- Desired capacity: 3
- Maximum capacity: 10

The Auto Scaling Group maintains the configured desired capacity.

However, without additional scaling automation, it does not automatically increase capacity simply because a Kubernetes Pod is Pending.

We can manually increase the desired capacity from three to four nodes.

Once the new worker node joins the cluster, the Kubernetes Scheduler can assign the Pending Pod to it, provided the node satisfies its requirements.

### Option 2: Cluster Autoscaler

Cluster Autoscaler automatically adjusts the size of existing node groups based on Kubernetes workload requirements.

When a Pod cannot be scheduled because of insufficient resources, Cluster Autoscaler checks whether increasing the size of a compatible node group would help.

If suitable capacity can be added, it increases the desired capacity of the associated AWS Auto Scaling Group.

AWS launches another EC2 instance, the node joins the cluster, and the Kubernetes Scheduler can schedule the Pod.

Cluster Autoscaler works within the configured minimum and maximum capacity of the node groups.

### Option 3: Karpenter

Karpenter takes a different approach to node provisioning.

Rather than simply increasing the size of an existing Auto Scaling Group, Karpenter evaluates the requirements of unschedulable Pods and determines suitable infrastructure within its configured NodePools.

It considers factors such as:

- CPU and memory requirements
- EC2 instance types
- Availability Zones
- Spot or On-Demand capacity
- Node selectors and affinity
- Taints and tolerations

Karpenter can then provision compatible EC2 capacity.

Once the new node becomes available, the Kubernetes Scheduler is still responsible for assigning the Pod.

Karpenter does not replace the Kubernetes Scheduler.

### Option 4: Amazon EKS Auto Mode

Amazon EKS Auto Mode provides AWS-managed compute autoscaling and additional infrastructure management capabilities.

It uses Karpenter-based node provisioning managed by AWS.

This reduces the operational overhead of installing and maintaining a separate node autoscaler.

## 4. Comparing the different approaches

| Feature | Managed Node Groups Only | Cluster Autoscaler | Karpenter |
|---|---|---|---|
| Pod scheduling | Kubernetes Scheduler | Kubernetes Scheduler | Kubernetes Scheduler |
| Automatic Pod-driven node scaling | No | Yes | Yes |
| Infrastructure management | Node groups | Existing node groups | NodePools |
| EC2 provisioning | AWS Auto Scaling Group | AWS Auto Scaling Group | Karpenter |
| Instance selection | Preconfigured | Node group configuration | Dynamic, within configured constraints |
| Kubernetes scheduling rules | Supported | Supported | Supported |

Regardless of which infrastructure management approach we choose, the Kubernetes Scheduler remains responsible for assigning Pods to eligible nodes.

## 5. How does the Kubernetes manifest fit into this?

Consider the following Deployment manifest:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: example-app
spec:
  replicas: 3
  selector:
    matchLabels:
      app: example-app
  template:
    metadata:
      labels:
        app: example-app
    spec:
      containers:
        - name: example-app
          image: nginx:alpine
          resources:
            requests:
              cpu: "2"
              memory: "4Gi"
```

This Deployment requests three application replicas.

Each Pod requests:

- CPU: 2 vCPUs
- Memory: 4 GiB

The combined resource requests are 6 vCPUs and 12 GiB of memory.

The Kubernetes Scheduler tries to find suitable nodes for each Pod.

If the existing nodes cannot accommodate these Pods, they may remain Pending.

Depending on our EKS configuration, Cluster Autoscaler, Karpenter, EKS Auto Mode, or manual intervention can provide additional worker node capacity.

## 6. Pod scaling vs node scaling

Another common source of confusion is the difference between scaling Pods and scaling worker nodes.

The Horizontal Pod Autoscaler (HPA) adjusts the number of application replicas based on configured metrics.

Cluster Autoscaler and Karpenter manage worker node capacity.

For example, when application traffic increases:

1. HPA increases the desired number of application replicas.
2. Kubernetes creates additional Pods.
3. The Kubernetes Scheduler attempts to schedule them.
4. If suitable capacity is unavailable, some Pods remain Pending.
5. A configured node autoscaler may provision additional capacity.
6. Kubernetes schedules the Pods on eligible nodes.

These components work together, but each has a different responsibility.

## 7. Useful troubleshooting commands

Check existing worker nodes:

```bash
kubectl get nodes
```

Check which nodes are running our Pods:

```bash
kubectl get pods -A -o wide
```

Find Pending Pods:

```bash
kubectl get pods -A --field-selector=status.phase=Pending
```

Investigate why a Pod cannot be scheduled:

```bash
kubectl describe pod <pod-name> -n <namespace>
```

Check for scheduling-related events:

```bash
kubectl get events -A \
  --field-selector reason=FailedScheduling
```

Inspect node capacity and allocated resources:

```bash
kubectl describe node <node-name>
```

Check whether Cluster Autoscaler or Karpenter is running as a Deployment:

```bash
kubectl get deployments -A | grep -E 'cluster-autoscaler|karpenter'
```

This last command is a useful starting point, but does not detect every possible deployment model, including AWS-managed EKS Auto Mode.

## Final thoughts

The Kubernetes Scheduler decides where a Pod should run.

Cluster Autoscaler and Karpenter help provide the infrastructure needed to run those Pods.

The Kubernetes manifest defines the application's requirements and scheduling constraints.

Understanding these responsibilities is important before learning more advanced scheduling concepts.

In the next article, we will explore how to use Node Selector to control which worker nodes are allowed to run our applications.
