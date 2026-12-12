---
title: AWS Load Balancers Explained - Listeners, Target Groups, and EKS
date: 2026-12-12
category: tech
module: networking
summary: Understand ALB, NLB, listeners, listener rules, target groups, health checks, and how AWS routes traffic to Kubernetes pods in EKS.
---

Imagine an application running on three machines. When a user sends a request, which machine should receive it? What happens when one machine becomes unhealthy? How can two applications share a single public endpoint?

A load balancer helps solve these problems. In this article, we will understand the individual AWS load balancing components before connecting them to Amazon EKS (Elastic Kubernetes Service).

## What is a load balancer?

A load balancer receives incoming traffic and distributes it across configured backend targets. Those targets can be EC2 instances, application IP addresses, or other supported resources.

```mermaid
flowchart TD
    U[Users] --> L[Load balancer]
    L --> A[Application instance A]
    L --> B[Application instance B]
    L --> C[Application instance C]
```

Instead of users connecting directly to a particular machine, they connect to a common endpoint. The load balancer can distribute traffic across multiple healthy targets and Availability Zones.

A load balancer does not create application replicas by itself. EC2 Auto Scaling, Kubernetes Deployments, the Horizontal Pod Autoscaler and node autoscalers are separate mechanisms that manage application or infrastructure capacity.

## AWS load balancer types

Elastic Load Balancing (ELB) is the AWS managed load balancing service. It includes several types of load balancers.

| Type | Layer | Common purpose |
| --- | --- | --- |
| Application Load Balancer (ALB) | Layer 7 | Websites, HTTP APIs, gRPC and HTTP-aware routing |
| Network Load Balancer (NLB) | Layer 4 | TCP, TLS, UDP and network-level traffic |
| Gateway Load Balancer (GWLB) | Layer 3 | Traffic inspection through network appliances |
| Classic Load Balancer (CLB) | Legacy | Older applications using basic load balancing |

ALB and NLB are the main focus of this article.

## Understanding Layer 4 and Layer 7

Layer 4 is the transport layer. It deals with network connections, ports and transport protocols such as TCP and UDP.

Layer 7 is the application layer. An HTTP-aware load balancer can understand information such as the requested hostname, URL path, HTTP headers and methods.

```mermaid
flowchart TD
    A[Client request] --> B[Layer 7 ALB]
    B --> C[Inspect HTTP host and path]
    C --> D[Choose application target group]
    E[Client connection] --> F[Layer 4 NLB]
    F --> G[Choose target for network flow]
```

For example, an ALB can send `https://example.com/orders/123` to an orders application and `https://example.com/payments/456` to a payments application. An NLB does not inspect those HTTP paths to make routing decisions.

## The components of a load balancer

The terms load balancer, listener, rule and target group describe different parts of a traffic-routing configuration.

| Component | Purpose |
| --- | --- |
| Load balancer | Provides the network endpoint and distributes traffic |
| Listener | Accepts connections using a configured protocol and port |
| Listener rule | Determines an ALB action based on request conditions |
| Target group | Defines a collection of backend targets and their settings |
| Target | An actual backend instance, IP address or other supported resource |
| Health check | Tests whether a registered target is available |

```mermaid
flowchart TD
    U[Client] --> L[Application Load Balancer]
    L --> LS[HTTPS listener on port 443]
    LS --> R[Listener rule]
    R --> TG[Target group]
    TG --> P1[Target A]
    TG --> P2[Target B]
    TG -. Health checks .-> P1
    TG -. Health checks .-> P2
```

The target group is a logical AWS resource, not another server or a separate network hop. The load balancer uses its configuration to select a backend.

## What is a listener?

A listener defines how clients connect to the load balancer.

For example, an ALB may have two listeners:

| Listener protocol | Port | Default action |
| --- | --- | --- |
| HTTP | 80 | Redirect to HTTPS |
| HTTPS | 443 | Forward to an application target group |

An NLB may instead have a TCP listener on port 5672 for an AMQP messaging application, or a TLS listener on port 443.

The listener port is the port that the client connects to. It does not have to match the port on which the application runs.

## Listener port versus target port

Suppose a web application listens on port 8080, but users access it using HTTPS on port 443.

```mermaid
flowchart LR
    A[Browser] -->|HTTPS 443| B[ALB listener]
    B -->|HTTP 8080| C[Application target]
```

| Connection | Protocol | Port |
| --- | --- | --- |
| Client to ALB | HTTPS | 443 |
| ALB to application | HTTP | 8080 |

The ALB can terminate TLS using a certificate from AWS Certificate Manager (ACM), then establish a separate connection to the backend. Backend HTTPS can also be configured if encryption is required on that segment.

A certificate on an ALB HTTPS listener is not automatically installed inside the pod. Frontend TLS and backend TLS are separate configurations.

## What are ALB listener rules?

An ALB evaluates non-default listener rules in priority order, starting with the lowest numerical priority. The first matching rule determines the action. If none match, the default rule runs.

Rules can match HTTP hostnames, paths, headers, methods, query strings and source IP conditions.

For example:

| Priority | Condition | Action |
| --- | --- | --- |
| 10 | Host is api.example.com and path is /orders/* | Forward to orders target group |
| 20 | Host is api.example.com and path is /payments/* | Forward to payments target group |
| Default | No matching rule | Return HTTP 404 |

```mermaid
flowchart TD
    A[HTTPS request] --> B[Listener on port 443]
    B --> C{Match host and path}
    C -->|Orders| D[Orders target group]
    C -->|Payments| E[Payments target group]
    C -->|No match| F[Default 404 response]
    D --> G[Orders application]
    E --> H[Payments application]
```

A rule can forward traffic, redirect a request, or return a fixed response. An HTTP-to-HTTPS redirect is a common example. ALB forwarding actions can also distribute traffic across multiple target groups using weights.

NLB listeners do not provide the ALB-style HTTP hostname and path rule system.

## What is a target group?

A target group is a collection of destinations that a load balancer can send traffic to. It also defines how to communicate with and monitor those destinations.

A target group configuration includes:

- Target type, such as `instance` or `ip`.
- Backend protocol and default port.
- Registered targets and their ports.
- Health check protocol, port, path and thresholds.
- Target group attributes, such as deregistration delay.

Example:

| Setting | Value |
| --- | --- |
| Name | orders-api-tg |
| Target type | ip |
| Protocol | HTTP |
| Port | 8080 |
| Health check path | /health |

Registered targets might look like this:

| Target IP | Port | Health |
| --- | --- | --- |
| 10.0.10.21 | 8080 | Healthy |
| 10.0.20.34 | 8080 | Healthy |
| 10.0.20.35 | 8080 | Unhealthy |

A target group does not own or run the application. It simply references backend resources. The same target group may be used by multiple rules or listeners on its associated load balancer, subject to AWS constraints.

## Health checks

The load balancer periodically tests registered targets using the target group's health check configuration.

For an HTTP application, this could be a request to `/health` on the application port.

```mermaid
flowchart TD
    A[Load balancer] -->|GET /health| B[Pod A returns 200]
    A -->|GET /health| C[Pod B returns 200]
    A -->|GET /health| D[Pod C times out]
    B --> E[Healthy]
    C --> E
    D --> F[Unhealthy]
```

Example ALB health check configuration:

| Setting | Example |
| --- | --- |
| Protocol | HTTP |
| Port | Traffic port |
| Path | /health |
| Interval | 15 seconds |
| Timeout | 5 seconds |
| Healthy threshold | 2 |
| Unhealthy threshold | 2 |
| Success code | 200 |

These are illustrative settings, not universal defaults. Healthy and unhealthy thresholds define how many consecutive successful or failed checks are needed for a state transition.

Normally, traffic is directed toward healthy targets. An important exception is fail-open behavior: an ALB with registered targets that are all unhealthy can still route requests to those targets. Do not assume an unhealthy target can never receive traffic.

An NLB can use TCP health checks, or HTTP/HTTPS checks when appropriate. A TCP check can confirm that a port accepts connections without proving the application is functioning correctly.

## Deregistration delay and graceful shutdown

When a target is removed from a target group, it can enter a draining state. Deregistration delay provides time for existing work or connections to finish, subject to load balancer and target group settings.

This matters during Kubernetes rolling deployments. A pod may be terminating while the load balancer is still updating its registered targets.

Coordinate application shutdown, readiness, termination grace periods, any preStop hook, and load balancer deregistration behavior. Deregistration delay alone does not guarantee zero dropped requests.

## Application Load Balancer versus Network Load Balancer

| Feature | ALB | NLB |
| --- | --- | --- |
| Main protocols | HTTP, HTTPS | TCP, TLS, UDP and supported combinations |
| Routing | HTTP-aware | Network flow-based |
| Host and path routing | Yes | No |
| TLS termination | HTTPS listener | TLS listener |
| TLS passthrough | Not with an HTTPS listener | Possible using TCP listener |
| Static IP per enabled AZ | Not provided as an ordinary fixed public IP endpoint | Supported |
| Typical use | Web applications, REST APIs, HTTP services | Messaging, TCP services, UDP services |
| EKS resource commonly used | Ingress | Service of type LoadBalancer |

For a web storefront or REST API, ALB is often a natural choice. For a RabbitMQ AMQP endpoint, NLB is more appropriate because AMQP is not HTTP.

## Internet-facing versus internal load balancers

Both ALB and NLB can be configured with an internet-facing or internal scheme.

An internet-facing load balancer has a publicly reachable frontend, subject to routing and security configuration. An internal load balancer has private frontend addresses and requires network connectivity to those addresses.

The applications behind an internet-facing ALB do not need public IP addresses. The ALB can accept requests from the internet and forward them to private targets in the VPC.

```mermaid
flowchart TD
    A[Internet client] --> B[Internet-facing ALB]
    subgraph V[VPC]
      B --> C[Private application pod A]
      B --> D[Private application pod B]
      E[Internal ALB] --> F[Private internal application]
    end
    G[Connected private client] --> E
```

Security groups, network ACLs and routing still determine which connections are allowed. An internal load balancer is not automatically accessible from every private network.

## How AWS load balancing works in EKS

In Kubernetes, a Deployment manages application pods. A Service provides a stable way to discover and reach those pods. An Ingress defines HTTP routing requirements.

In a conventional EKS cluster, the AWS Load Balancer Controller watches supported Kubernetes resources and reconciles AWS load balancing resources to match them.

```mermaid
flowchart TD
    A[Kubernetes Ingress] --> C[AWS Load Balancer Controller]
    B[Kubernetes LoadBalancer Service] --> C
    C --> D[Application Load Balancer]
    C --> E[Network Load Balancer]
    D --> F[ALB listeners rules and target groups]
    E --> G[NLB listeners and target groups]
```

This diagram represents management and reconciliation, not the request path. The controller is not an HTTP proxy sitting between the ALB and pods. It calls AWS APIs to create and update resources.

The controller also updates target registration as pods or nodes change. It needs appropriate IAM permissions and suitable VPC networking. EKS Auto Mode has its own managed load balancing integration and some different configuration options; the manifests below assume the separately installed AWS Load Balancer Controller.

## Kubernetes Service ports

Before looking at an Ingress, understand these three port concepts.

| Field | Meaning |
| --- | --- |
| port | The port exposed by the Kubernetes Service |
| targetPort | The application port on the selected pods |
| nodePort | A port exposed on worker nodes for applicable Services |

A Service with port 80 and targetPort 8080 maps service traffic to the application listening on 8080.

```mermaid
flowchart LR
    A[Service port 80] --> B[Pod A port 8080]
    A --> C[Pod B port 8080]
```

The Deployment's `containerPort` documents the port used by the application. It does not make an application listen on that port; the application itself must be configured to do so.

## ALB target types in EKS

There are two commonly used modes for applications running on EKS worker nodes.

### Instance target mode

In instance mode, the target group registers EC2 worker nodes. The ALB forwards traffic to a Kubernetes NodePort on a registered node. Kubernetes service networking then selects a backend pod, which may be on another node depending on configuration.

```mermaid
flowchart TD
    A[ALB listener] --> B[Instance target group]
    B --> C[Worker node A NodePort 31080]
    B --> D[Worker node B NodePort 31080]
    C --> E[Kubernetes Service routing]
    D --> E
    E --> F[Application pod port 8080]
```

Instance mode requires the backend Service to expose a NodePort, typically using type NodePort or LoadBalancer.

### IP target mode

In IP mode, the target group registers pod IP addresses directly. The load balancer sends traffic to those addresses and ports without the extra NodePort routing step.

```mermaid
flowchart TD
    A[ALB listener] --> B[IP target group]
    B --> C[Pod A IP port 8080]
    B --> D[Pod B IP port 8080]
    B --> E[Pod C IP port 8080]
```

The Kubernetes Service still defines which pods are selected, but its ClusterIP is not the packet destination for ALB traffic in IP mode. The pod addresses must be reachable from the load balancer. Amazon VPC CNI is a common way to provide this connectivity in EKS.

| Feature | Instance mode | IP mode |
| --- | --- | --- |
| Registered target | EC2 instance | Pod IP |
| Backend port | NodePort | Pod target port |
| Service type for ALB backend | NodePort or LoadBalancer | ClusterIP is sufficient |
| Traffic path | Through node service routing | Directly to pod IP |
| Fargate pod targets | Not supported | Required |

## Example: Deploy an application behind an ALB

The following sample runs an nginx application on port 80 and exposes it through an internal ALB using IP targets. It assumes an existing EKS cluster, AWS Load Balancer Controller, suitable IAM permissions and discoverable subnets. Use a test namespace and adapt the settings to your environment. Creating load balancers incurs AWS charges.

Save this as `alb-demo.yaml`:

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
        - name: nginx
          image: nginx:alpine
          ports:
            - containerPort: 80
          readinessProbe:
            httpGet:
              path: /
              port: 80
---
apiVersion: v1
kind: Service
metadata:
  name: web-demo
spec:
  type: ClusterIP
  selector:
    app: web-demo
  ports:
    - port: 80
      targetPort: 80
---
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: web-demo
  annotations:
    alb.ingress.kubernetes.io/scheme: internal
    alb.ingress.kubernetes.io/target-type: ip
    alb.ingress.kubernetes.io/listen-ports: '[{"HTTP":80}]'
    alb.ingress.kubernetes.io/healthcheck-path: /
spec:
  ingressClassName: alb
  rules:
    - http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: web-demo
                port:
                  number: 80
```

Apply the manifest:

```bash
kubectl create namespace lb-demo
kubectl apply -n lb-demo -f alb-demo.yaml
kubectl get ingress -n lb-demo -w
```

Once provisioned, the Ingress address contains the ALB DNS name. Test it from a client with network access to the internal ALB.

The controller creates the ALB and supporting resources. You do not need to manually register individual pod IPs.

For an HTTPS production endpoint, configure a suitable ACM certificate, HTTPS listener, HTTP redirect if required, appropriate security groups, and DNS. The HTTP-only example above is for learning on a private network, not a production security baseline.

## Example: Use an NLB for TCP traffic in EKS

An NLB can be provisioned from a Service of type LoadBalancer. The following example assumes an existing application with pods labeled `app: messaging-demo` listening on TCP port 5672.

```yaml
apiVersion: v1
kind: Service
metadata:
  name: messaging-demo
  annotations:
    service.beta.kubernetes.io/aws-load-balancer-scheme: internal
    service.beta.kubernetes.io/aws-load-balancer-nlb-target-type: ip
spec:
  type: LoadBalancer
  loadBalancerClass: service.k8s.aws/nlb
  selector:
    app: messaging-demo
  ports:
    - name: amqp
      protocol: TCP
      port: 5672
      targetPort: 5672
```

```mermaid
flowchart TD
    A[AMQP client] -->|TCP 5672| B[NLB listener]
    B --> C[IP target group]
    C --> D[Messaging pod A port 5672]
    C --> E[Messaging pod B port 5672]
```

This is a networking example, not a complete RabbitMQ deployment. Messaging applications need their own clustering, persistence, authentication and TLS configuration. A TCP listener can pass TLS through when the backend is configured to terminate TLS; the listener does not add encryption to plaintext AMQP traffic.

## Sharing one ALB across multiple applications

An ALB can have many HTTP routing rules and target groups. This makes it possible to route multiple applications through one endpoint instead of creating a load balancer for every application.

With the AWS Load Balancer Controller, an IngressGroup can explicitly group Ingress resources onto a shared ALB using the annotation:

```yaml
alb.ingress.kubernetes.io/group.name: shared-apps
```

```mermaid
flowchart TD
    A[Shared ALB HTTPS 443] --> B[Host rule orders.example.com]
    A --> C[Host rule payments.example.com]
    A --> D[Host rule users.example.com]
    B --> E[Orders target group]
    C --> F[Payments target group]
    D --> G[Users target group]
    E --> H[Orders pods]
    F --> I[Payments pods]
    G --> J[Users pods]
```

Sharing an ALB can reduce the number of load balancers, but it also introduces shared quotas, operational dependencies and a larger failure domain. IngressGroup membership should only be allowed among users and namespaces within the same trust boundary; someone with permission to join the group may influence routing rules.

An ALB has limits on the number of rules, target groups and other resources. Feature-branch environments can consume these resources quickly when every new environment creates additional backends. Monitor usage against applicable AWS quotas and remove unused environments through their owning Kubernetes resources.

## Weighted target groups and traffic shifting

An ALB forwarding rule can distribute traffic across two or more target groups using weights.

| Target group | Weight | Approximate share of eligible requests |
| --- | --- | --- |
| Existing application | 90 | 90% |
| New application | 10 | 10% |

```mermaid
flowchart TD
    A[ALB listener rule] -->|Weight 90| B[Existing target group]
    A -->|Weight 10| C[New target group]
    B --> D[Existing application]
    C --> E[New application]
```

Weights are relative, not guaranteed exact percentages for small samples. Stickiness can influence how requests are distributed. If one weighted target group has no healthy targets, ALB does not automatically redistribute its assigned weight to healthy groups. Monitor each group and have a rollback plan.

For controller-managed load balancers, configure traffic shifting through the owning Kubernetes configuration or deployment tooling rather than making unmanaged console changes that reconciliation may overwrite.

## Kubernetes readiness versus AWS target health

Kubernetes readiness probes and AWS target group health checks are separate checks.

| Check | Performed by | Purpose |
| --- | --- | --- |
| Readiness probe | Kubelet | Determines whether a pod is ready to serve traffic |
| Liveness probe | Kubelet | Determines whether a container should be restarted |
| Startup probe | Kubelet | Allows time for an application to start |
| Target health check | AWS load balancer | Determines target health from the load balancer's perspective |

A pod can be Running and Ready in Kubernetes but still be unhealthy in AWS, for example if the load balancer cannot reach its health check port. The controller also supports pod readiness gates for applicable IP target configurations to help coordinate rollouts with AWS target health.

## Where to find these components in AWS

Open the AWS console and navigate to EC2, then Load Balancing.

Under Load Balancers, select your ALB or NLB and examine its DNS name, scheme, network mapping, security groups where applicable, and listeners.

For an ALB, open the Listeners and rules section. Select a listener and inspect its rule conditions, priorities and forwarding actions.

Under Target Groups, select a target group and inspect its target type, protocol, port, health check configuration, registered targets and target health reasons.

## Troubleshooting a load balancer in EKS

When an application fails to respond, follow the traffic path rather than assuming the pod is the problem.

```mermaid
flowchart TD
    A[Client cannot reach application] --> B[Check DNS and network connectivity]
    B --> C[Check listener protocol and port]
    C --> D[Check listener rule and target group]
    D --> E[Check registered targets and health]
    E --> F[Check Kubernetes Service and EndpointSlices]
    F --> G[Check pod readiness ports and logs]
```

### Inspect Kubernetes resources

```bash
kubectl get ingress -A
kubectl get svc -A
kubectl get pods -n lb-demo -o wide
kubectl describe ingress web-demo -n lb-demo
kubectl describe svc web-demo -n lb-demo
kubectl get endpointslices -n lb-demo \
  -l kubernetes.io/service-name=web-demo
kubectl get events -n lb-demo --sort-by=.lastTimestamp
```

If EndpointSlices contain no ready backend endpoints, investigate pod readiness and whether the Service selector matches the pod labels.

### Inspect the AWS Load Balancer Controller

```bash
kubectl logs -n kube-system \
  deployment/aws-load-balancer-controller --tail=100
```

Look for IAM permission failures, subnet discovery problems, reconciliation errors, invalid annotations or AWS quota errors. The controller's namespace and deployment name may differ in your cluster.

### Inspect AWS resources with the CLI

```bash
aws elbv2 describe-load-balancers --region us-east-2

aws elbv2 describe-listeners \
  --load-balancer-arn "$LB_ARN" --region us-east-2

aws elbv2 describe-rules \
  --listener-arn "$LISTENER_ARN" --region us-east-2

aws elbv2 describe-target-groups \
  --load-balancer-arn "$LB_ARN" --region us-east-2

aws elbv2 describe-target-health \
  --target-group-arn "$TG_ARN" --region us-east-2
```

Set the ARN variables to the appropriate resource ARNs and use your actual region and AWS credentials. `describe-rules` is useful for ALB listener rules.

### Common symptoms

| Symptom | What to investigate |
| --- | --- |
| Ingress address is empty | Controller reconciliation, IAM, subnets, quotas |
| Target is unhealthy | Health check path, ports, application response, security groups |
| ALB returns 404 | Listener rule, host/path match, fixed response or application route |
| ALB returns 502 | Backend reset, invalid response, backend protocol mismatch or other gateway error |
| ALB returns 503 | No registered or usable targets, or an explicit fixed/application response |
| ALB returns 504 | Backend connection or response timeout, network connectivity |
| NLB connection times out | Listener, target health, routing, security controls and application port |
| New pods do not receive traffic | Service selectors, readiness, endpoint registration and controller events |

HTTP errors can originate from the application or the ALB. Use access logs, application logs and CloudWatch metrics to distinguish the source.

## Monitoring with CloudWatch

ALB and NLB metrics are available under their respective CloudWatch namespaces.

| Metric | Meaning |
| --- | --- |
| HealthyHostCount | Number of healthy registered targets |
| UnHealthyHostCount | Number of unhealthy registered targets |
| RequestCount (ALB) | Requests processed by the load balancer |
| TargetResponseTime (ALB) | Time until the target begins sending response headers |
| HTTPCode_ELB_5XX_Count (ALB) | Server errors generated by the load balancer |
| HTTPCode_Target_5XX_Count (ALB) | Server errors returned by targets |
| ActiveFlowCount (NLB) | Active network flows |
| TCP_Target_Reset_Count (NLB) | TCP resets generated by targets |

Monitor target health, request latency and errors together. Also monitor quota usage where available and inspect the controller when provisioning errors occur.

## Cleaning up EKS load balancers

When an Ingress or LoadBalancer Service owns AWS resources, normally remove the Kubernetes resource and allow its controller to reconcile the deletion.

For the ALB demo above:

```bash
kubectl delete -n lb-demo -f alb-demo.yaml
kubectl delete namespace lb-demo
```

Verify that the controller has removed the demo ALB and its associated resources. Shared load balancers may remain if other Ingresses still use them. Separately remove any NLB demo Service if you created it.

Avoid manually removing Kubernetes finalizers just to make deletion complete. Finalizers allow controllers to perform cleanup. Removing them prematurely can leave orphaned AWS resources and unnecessary charges. Investigate stuck deletions before intervening manually.

## Quick reference

| Term | Simple meaning |
| --- | --- |
| ELB | AWS managed load balancing service |
| ALB | HTTP-aware application load balancer |
| NLB | Network flow-based load balancer |
| Listener | Entry protocol and port |
| Listener rule | HTTP routing condition and action |
| Target group | Backend destinations and health settings |
| Target | Actual backend endpoint |
| ACM | AWS certificate management |
| Ingress | Kubernetes HTTP routing configuration |
| Service | Stable Kubernetes application discovery and connectivity |
| NodePort | Service port exposed on worker nodes |
| IP target mode | Load balancer routes to pod addresses |
| Instance target mode | Load balancer routes to worker nodes and NodePorts |
| AWS Load Balancer Controller | Reconciles Kubernetes configuration with AWS resources |

The key is to distinguish configuration from traffic flow. The controller manages the AWS resources, the listener receives the connection, a rule selects the destination group when applicable, and the load balancer forwards traffic to a registered target. Once these pieces are clear, debugging EKS networking becomes much easier.

