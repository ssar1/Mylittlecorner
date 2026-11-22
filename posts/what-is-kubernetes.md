---
title: What is Kubernetes?
date: 2026-11-11
category: tech
module: eks-kubernetes
summary: A beginner’s note on Pods, Deployments, and how Kubernetes keeps an app running.
---

# What Is Kubernetes? Why Amazon EKS?

Imagine you have developed an application and deployed it on a server.

Everything is working fine.

But what happens if:
- Your application crashes?
- Thousands of users start accessing it?
- You need to run multiple copies of your application?
- You want to deploy a new version without downtime?

Managing all of this manually can become difficult, especially when you have many applications.

This is where Kubernetes comes in.

## What Is Kubernetes?

**Kubernetes (K8s)** is an open-source platform used to manage containerized applications.

In simple terms, Kubernetes helps us deploy, manage, scale, and recover applications running in containers.

For example, imagine you have an application running in three containers.

You tell Kubernetes:

"I want three copies of my application running."

Kubernetes works to make sure those three copies stay running.

If one crashes, Kubernetes can replace it automatically.

If traffic increases, Kubernetes can scale the application when autoscaling is configured.

This is called **container orchestration**.

### Why Do We Need Kubernetes?

Kubernetes helps with:

- **Self-healing:** Replaces failed containers or Pods.
- **Scaling:** Increases or decreases application replicas when configured.
- **Load balancing:** Distributes traffic across application Pods using Services.
- **Rolling updates:** Deploys new application versions gradually.
- **Desired state:** Continuously works to maintain the configuration we define.

Instead of managing every container manually, we tell Kubernetes what we want, and it works to maintain that state.

## Why Amazon EKS?

Now that we understand Kubernetes, let's see why we use Amazon EKS.

We can install and manage Kubernetes ourselves on servers such as Amazon EC2 instances.

But running Kubernetes involves managing the control plane, maintaining its availability, handling upgrades, and configuring infrastructure.

**Amazon Elastic Kubernetes Service (EKS)** is AWS's managed Kubernetes service.

With standard EKS, AWS manages the Kubernetes control plane for us.

This includes managing core control plane components and their availability.

Our applications can run on Amazon EC2 worker nodes or AWS Fargate.

We are still responsible for deploying and managing our applications, and some infrastructure responsibilities depend on the EKS configuration.

### Kubernetes vs Amazon EKS

| Kubernetes | Amazon EKS |
|---|---|
| Open-source container orchestration platform | AWS-managed Kubernetes service |
| Can be installed and managed on your own infrastructure | AWS manages the Kubernetes control plane |
| You manage the control plane when self-hosting | AWS handles control plane availability and maintenance |
| Can run across different environments | Integrates with AWS services |

## Simple Way to Remember

**Docker / Containers:** Package and run our applications.

**Kubernetes:** Manages containerized applications.

**Amazon EKS:** Runs Kubernetes on AWS with an AWS-managed control plane.

## Final Thoughts

Kubernetes helps us manage applications reliably without manually controlling every container.

Amazon EKS makes running Kubernetes on AWS easier by removing much of the work involved in managing the Kubernetes control plane.

In the next post, we'll explore how Kubernetes works internally, including Pods, Nodes, Deployments, and Services.

---

**References:**
- [Kubernetes Documentation](https://kubernetes.io/docs/concepts/overview/)
- [Amazon EKS Documentation](https://docs.aws.amazon.com/eks/latest/userguide/what-is-eks.html)
