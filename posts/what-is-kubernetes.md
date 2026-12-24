---
title: What is Kubernetes?
date: 2026-11-11
category: tech
module: eks-kubernetes
summary: Understand Pods, Deployments, Services and the EKS control plane, then deploy a small web application and observe how Kubernetes maintains it.
---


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

If a container crashes, the kubelet can restart it. If a Deployment-managed Pod is removed, the controller can create a replacement Pod.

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

To see those responsibilities in action, try the following small example in a local or disposable cluster.

## A practical example: run a web application

The goal is to have two copies of one web application and a stable Service that can reach them.

| Kubernetes object | What it does in this example |
| --- | --- |
| Deployment | Describes two desired replicas and the container image |
| ReplicaSet | Maintains the requested number of Pods |
| Pod | Runs an NGINX container |
| Node | Supplies compute, memory and networking for the Pod |
| Service | Provides stable access to Pods selected by a label |

Save this example as `web-demo.yaml`. Use a disposable cluster where you are authorized to create workloads.

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web-demo
spec:
  replicas: 2
  selector:
    matchLabels:
      app: web-demo
  template:
    metadata:
      labels:
        app: web-demo
    spec:
      containers:
        - name: web
          image: nginx:1.28-alpine
          ports:
            - containerPort: 80
          resources:
            requests:
              cpu: 100m
              memory: 64Mi
            limits:
              memory: 128Mi
          readinessProbe:
            httpGet:
              path: /
              port: 80
            periodSeconds: 5
---
apiVersion: v1
kind: Service
metadata:
  name: web-demo
spec:
  selector:
    app: web-demo
  ports:
    - port: 80
      targetPort: 80
  type: ClusterIP
```

First confirm that your current context is the intended test cluster. Create a new lab namespace; if the name already exists, choose another rather than reusing someone else's namespace.

```sh
kubectl config current-context
kubectl create namespace retech-web-lab
kubectl apply -n retech-web-lab -f web-demo.yaml
kubectl rollout status deployment/web-demo -n retech-web-lab
kubectl get pods -n retech-web-lab -o wide
kubectl get service web-demo -n retech-web-lab
```

The expected result is two Pods that become Ready, assuming the cluster has capacity and can pull the image. They do not necessarily run on separate nodes.

To visit the application without creating an internet-facing load balancer, run:

```sh
kubectl port-forward -n retech-web-lab service/web-demo 8080:80
```

In another terminal, run `curl http://localhost:8080`. You should receive the NGINX welcome page. Stop the port-forward with Ctrl+C.

## Observe desired state rather than memorizing it

Record the names of both Pods, then delete **one of your own lab Pods only** using its actual name. Stop the port-forward first.

```sh
kubectl get pods -n retech-web-lab
kubectl delete pod YOUR_LAB_POD_NAME -n retech-web-lab
kubectl get pods -n retech-web-lab -w
```

The ReplicaSet should create a different Pod to restore the desired count. Stop watching with Ctrl+C. This is different from a container restart inside an existing Pod, which increases its restart count without necessarily changing the Pod's name.

You can inspect how the Service finds Pods using:

```sh
kubectl get endpointslices -n retech-web-lab -l kubernetes.io/service-name=web-demo
```

If Pods are running but are not Ready, their endpoints normally are not used for regular Service traffic. Check readiness probes and confirm that the Service selector matches the Pod labels.

When finished, remove the resources created by this lab:

```sh
kubectl delete -n retech-web-lab -f web-demo.yaml
```

## What Kubernetes cannot guarantee automatically

Two replicas do not guarantee that they are distributed across nodes or availability zones. A Deployment can request more Pods than the cluster can fit. And an application that is repeatedly failing may remain unhealthy even if Kubernetes restarts it.

That is why resource requests, health probes, node capacity, placement rules and application monitoring matter. Read [how the scheduler and node autoscaling work](/posts/eks-scheduler-and-node-autoscaling/) and [how to investigate a restarting Pod](/posts/when-a-pod-keeps-restarting/) next.

---

**References:**
- [Kubernetes Documentation](https://kubernetes.io/docs/concepts/overview/)
- [Amazon EKS Documentation](https://docs.aws.amazon.com/eks/latest/userguide/what-is-eks.html)
- [Kubernetes Deployments](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/)
- [Kubernetes Services](https://kubernetes.io/docs/concepts/services-networking/service/)
- [Container health probes](https://kubernetes.io/docs/concepts/workloads/pods/probes/)
