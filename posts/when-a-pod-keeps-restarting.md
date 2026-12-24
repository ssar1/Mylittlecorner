---
title: When a Kubernetes Pod keeps restarting: a CrashLoopBackOff troubleshooting guide
date: 2026-12-23
category: tech
module: eks-kubernetes
summary: Diagnose a restarting container using previous logs, exit reasons, events and probes, with a reproducible lab and a troubleshooting checklist.
---

A Pod can look healthy for a few seconds, disappear from service traffic, then start again. Before changing a Deployment or increasing its resources, I want to know **what caused the previous container instance to stop**.

## Understand the difference between a restart and replacement

The kubelet may restart an exited container within its existing Pod according to the restart policy. The restart count rises. When a Deployment controller replaces a deleted Pod, the replacement has a new identity and its restart count can start at zero.

CrashLoopBackOff is a waiting reason that indicates the kubelet is delaying repeated container restart attempts. It is not the root cause. A process can exit with an error, run out of memory, fail a liveness or startup probe, or even exit normally when the workload is expected to stay running.

## Start with evidence

First confirm the cluster context and identify the affected Pod and container. The following inspection commands are read-only; replace the placeholders with values from your own environment.

```sh
kubectl config current-context
kubectl get pods -n NAMESPACE -o wide
kubectl describe pod POD_NAME -n NAMESPACE
kubectl logs POD_NAME -n NAMESPACE -c CONTAINER_NAME --previous
kubectl logs POD_NAME -n NAMESPACE -c CONTAINER_NAME
```

The previous logs request is particularly useful when a process stops before you can inspect its current output. It can fail if there is no previous container instance or the logs are no longer available.

Look at the container's current state, last terminated state, reason, exit code and recent events. For a Pod with multiple containers, the one that is restarting may be a sidecar rather than the main application.

```sh
kubectl get pod POD_NAME -n NAMESPACE -o jsonpath='{range .status.containerStatuses[*]}{.name}{"\t"}{.restartCount}{"\t"}{.lastState.terminated.reason}{"\t"}{.lastState.terminated.exitCode}{"\n"}{end}'
```

This prints each regular container's name, restart count, previous termination reason and exit code. For an init-container problem, inspect initContainerStatuses separately.

## Choose the next check based on the symptom

| Observation | Likely direction to investigate | What not to assume |
| --- | --- | --- |
| Last reason OOMKilled | Memory limits, application memory usage, node events | Exit code 137 alone is not proof of an OOM kill |
| Last reason Error and a nonzero exit code | Previous application logs, command, configuration or dependencies | Adding memory will not fix every crash |
| Last reason Completed | Whether the container is intended to run continuously | Exit code 0 is not proof the workload is healthy |
| Unhealthy events for a liveness probe | Endpoint behavior, probe timeouts, application response | All probe failures do not mean the process is broken |
| Readiness failure without restarts | Readiness endpoint and dependencies, Service endpoints | Readiness alone does not restart the container |
| Pending / FailedScheduling | Resource requests, capacity, scheduling constraints | This is not the same as a crash loop |
| ImagePullBackOff | Image reference, registry authentication, connectivity | Application logs may not exist yet |

## Worked scenario: a slow-starting application

Consider a hypothetical service that needs about 80 seconds to initialize but has a liveness check that starts almost immediately and permits only a few failures. The events show failed liveness probes followed by container termination even though logs indicate the application is still initializing.

If the application is healthy once initialization finishes, a startup probe is an appropriate setting to investigate. For an application that really exposes matching health endpoints, a container spec might use:

```yaml
startupProbe:
  httpGet:
    path: /healthz
    port: 8080
  periodSeconds: 5
  failureThreshold: 24
livenessProbe:
  httpGet:
    path: /healthz
    port: 8080
  periodSeconds: 10
  timeoutSeconds: 2
readinessProbe:
  httpGet:
    path: /readyz
    port: 8080
  periodSeconds: 5
  timeoutSeconds: 2
```

This gives startup an approximate 120-second failure window before startup-probe failure causes a restart. Regular liveness and readiness checks begin after startup succeeds. Use timings based on measured startup behavior and real application endpoints rather than blindly copying these values. A readiness probe should represent whether the application can accept traffic; a liveness probe should signal failure that warrants a restart.

## Reproduce a crash loop in a lab

This small experiment deliberately fails a container in an isolated namespace. It is for a disposable development cluster only.

Confirm your context and ensure that the new namespace does not already exist.

```sh
kubectl config current-context
kubectl create namespace retech-restart-lab

kubectl run restart-demo -n retech-restart-lab \
  --image=busybox:1.36 --restart=Always \
  -- /bin/sh -c 'echo "Demo: simulated startup failure"; exit 1'
```

After the image pulls, the container should exit and Kubernetes should attempt to restart it. Watch the status and stop watching with Ctrl+C:

```sh
kubectl get pods -n retech-restart-lab -w
kubectl describe pod restart-demo -n retech-restart-lab
kubectl logs restart-demo -n retech-restart-lab --previous
```

Run the previous-logs command once there has been a restart. You should see the simulated error message. The cause is the deliberately failing command, not a lack of capacity or a broken scheduler.

Remove only your lab Pod when finished:

```sh
kubectl delete pod restart-demo -n retech-restart-lab
```

## Verify that a fix really worked

For an affected Deployment, inspect rollout status and compare the restart count over a meaningful interval. Check that the relevant containers are Ready and that the application's request success rate or health metrics have recovered. A newly created Pod can have zero restarts even if the original problem will recur later.

Avoid repeatedly deleting failing Pods without using the logs and events to learn why they fail. Record the observed reason, your change and the signal that confirmed recovery.

If the actual symptom is Pending rather than restarting, start with [Kubernetes scheduling and node autoscaling](/posts/eks-scheduler-and-node-autoscaling/).

## References

- [Kubernetes Pod lifecycle](https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/)
- [Liveness, readiness and startup probes](https://kubernetes.io/docs/concepts/workloads/pods/probes/)
- [kubectl logs reference](https://kubernetes.io/docs/reference/kubectl/generated/kubectl_logs/)
- [Deployment rollout status](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/)
