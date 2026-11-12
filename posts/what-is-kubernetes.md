---
title: What is Kubernetes?
date: 2026-11-11
category: tech
summary: A beginner’s note on Pods, Deployments, and how Kubernetes keeps an app running.
---
Kubernetes is a system for running applications packaged in containers. It helps you tell a group of machines what you want running, then works to keep the actual state close to what you asked for.

## Start with a simple example

Imagine I have an order service and want two copies running. I create a **Deployment** that asks for two replicas. The Deployment manages a **ReplicaSet**, which keeps track of how many matching **Pods** should exist. A Pod is the unit Kubernetes runs. It can contain one or more containers.

If one of the two Pods is deleted, the ReplicaSet can create a replacement. The Deployment stays in place, and the desired count is still two.

## Where a Service fits

A replacement Pod can have a different IP address. A Kubernetes **Service** gives other applications a stable way to reach the matching Pods.

## What I want to try next

- Run a small app with two replicas.
- Watch the Pods before and after deleting one.
- Check that the Service still reaches the app.

[Read the Kubernetes overview](https://kubernetes.io/docs/concepts/overview/)
