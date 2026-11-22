---
title: When a Kubernetes pod keeps restarting
date: 2026-11-11
category: tech
module: eks-kubernetes
summary: A sample troubleshooting note with the commands I’d start with and what each one can tell me.
sample: true
---
When I see a pod restarting, the question I want to answer first is: **what happened just before the last restart?**

## Start with the pod

```sh
kubectl describe pod POD_NAME -n NAMESPACE
kubectl logs POD_NAME -n NAMESPACE --previous
```

The first command shows pod details and recent events. The second asks for logs from the previous container instance, when those logs are available. For a pod with multiple containers, add `-c CONTAINER_NAME` to the logs command.

## Write down what changed

- Did a deployment or configuration change happen around the first restart?
- Does the previous container state show a reason such as `OOMKilled`?
- Do the events mention a failing health check?

Once I have an answer, I’d add the symptoms, the change I made, and the observation that confirmed it helped. This sample is a starting point for a future write-up of a real issue.
