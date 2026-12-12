---
title: "Amazon EC2 Fundamentals: A Complete Beginner's Guide"
description: "Understand EC2 instance types, vCPU, memory, EBS, gp2 vs gp3, IOPS, throughput, networking, and performance troubleshooting."
category: AWS
tags: [AWS, EC2, EBS, Linux, Infrastructure, Cloud Computing]
---

# Amazon EC2 Fundamentals: A Complete Beginner's Guide

Have you ever wondered why a cloud server becomes slow even when its CPU and memory utilization look normal?

To understand cloud infrastructure, we first need to understand the machine underneath our applications. Whether we run a web application, a database, a GitHub Actions runner or an EKS worker node, the underlying computing resources play an important role in performance.

In this article, we will explore Amazon EC2 from the ground up, using simple examples and comparisons with everyday computers.

## 1. What is Amazon EC2?

Amazon EC2 stands for **Elastic Compute Cloud**. It allows us to rent computing capacity in AWS instead of purchasing physical servers.

Think of an EC2 instance as a computer running in an AWS data center. Like a laptop, it has CPU, memory, storage, networking and an operating system.

```mermaid
flowchart TD
    A[AWS physical server] --> B[Virtualization / Nitro System]
    B --> C[EC2 instance A]
    B --> D[EC2 instance B]
    C --> E[CPU, RAM, networking and OS]
    D --> F[CPU, RAM, networking and OS]
```

Most EC2 instances are virtual machines with isolated resources on underlying physical hardware. AWS also provides bare-metal instances for workloads that require direct access to physical server resources.

## 2. Main components of EC2

| Component | Purpose | Laptop equivalent |
| --- | --- | --- |
| CPU | Executes instructions | Processor |
| RAM | Holds actively used data | Working memory |
| Storage | Stores files and data | SSD or hard drive |
| Network interface | Communicates with other machines | Ethernet or Wi-Fi adapter |
| GPU (optional) | Specialized parallel processing | Graphics card |
| Operating system | Manages hardware and software | Linux, Windows or macOS |

Each component can influence application performance independently.

## 3. Understanding CPU and vCPU

CPU stands for Central Processing Unit. It executes instructions, performs calculations, processes requests and runs application code.

### Processor, core, thread and vCPU

- **Processor:** A physical CPU chip.
- **Core:** A processing unit inside the chip.
- **Hardware thread:** A logical execution context within a core.
- **vCPU:** A logical CPU exposed to an EC2 instance.

```mermaid
flowchart TD
    P[Physical processor] --> C1[Core 1]
    P --> C2[Core 2]
    C1 --> T1[Thread 1 / vCPU 1]
    C1 --> T2[Thread 2 / vCPU 2]
    C2 --> T3[Thread 1 / vCPU 3]
    C2 --> T4[Thread 2 / vCPU 4]
```

This example illustrates a processor using simultaneous multithreading. Many Intel and AMD EC2 instances expose two hardware threads per physical core, while AWS Graviton generally exposes one vCPU per physical core. The exact mapping depends on the instance type and CPU options.

### What does CPU utilization mean?

For an instance with 8 vCPUs:

| CPU utilization | Equivalent CPU capacity in use |
| --- | --- |
| 25% | 2 vCPUs |
| 50% | 4 vCPUs |
| 75% | 6 vCPUs |
| 100% | 8 vCPUs |

These are aggregate values, not necessarily the number of individual CPUs that are fully busy. A single-threaded application can saturate one vCPU while overall CPU utilization remains low.

When CPU demand exceeds available capacity, processes compete for CPU time. This can lead to slow requests, longer builds and delayed background jobs.

## 4. Understanding RAM

RAM stands for Random Access Memory. It is temporary working memory used by the operating system and running applications.

Think about opening Chrome, Slack, VS Code and Docker on your laptop. Each application uses some of the available memory.

Here is an illustrative EC2 instance with 16 GiB of RAM:

| Component | Memory |
| --- | ---: |
| Operating system | 2 GiB |
| Application A | 4 GiB |
| Application B | 3 GiB |
| Background processes | 2 GiB |
| Available | 5 GiB |
| Total | 16 GiB |

### What happens when memory runs out?

Linux may reclaim cached memory, use swap if configured, or terminate processes through its Out of Memory (OOM) mechanism when it cannot satisfy memory allocations.

High memory usage alone does not necessarily indicate a problem: Linux also uses otherwise idle memory for caching. Available memory, swap activity and memory pressure provide additional context.

### What is swap?

Swap provides additional backing for memory pages. Traditional disk-based swap is much slower than RAM. Compressed RAM-based swap, such as zram, trades CPU time for improved effective memory capacity.

RAM is volatile, meaning its contents are generally lost when the machine is powered off.

## 5. EC2 storage: EBS vs instance store

EC2 can use two main types of block storage: Amazon EBS and instance store.

```mermaid
flowchart TD
    EC2[EC2 instance] --> LOCAL[Instance store - local host storage]
    EC2 --> EBS[Amazon EBS - attached block storage]
```

| Feature | EBS | Instance store |
| --- | --- | --- |
| Location | Separate AWS storage infrastructure | Local physical host |
| Persistence | Persistent, subject to deletion settings | Temporary |
| Survives instance stop | Yes | No |
| Detach and reattach | Supported | Not supported |
| Resize | Generally supported | Fixed by instance type |
| Common usage | OS, application data, databases | Caches, scratch data, temporary files |

Not every EC2 instance type provides instance store. Instance store generally survives an ordinary reboot but not instance termination, stop or underlying disk failure.

### What is EBS?

Elastic Block Store provides block storage volumes that can be attached to EC2 instances in the same Availability Zone. An EBS volume behaves like a disk from the operating system's perspective.

An EC2 instance may have multiple EBS volumes, for example a root volume for the OS and separate volumes for application data.

### EBS volume types

| Volume type | Technology | Purpose |
| --- | --- | --- |
| gp2 | General Purpose SSD | Older generation with performance tied to volume size |
| gp3 | General Purpose SSD | Separately configurable capacity, IOPS and throughput |
| io1 | Provisioned IOPS SSD | I/O-intensive workloads |
| io2 | Provisioned IOPS SSD | High-performance, high-durability workloads |
| st1 | Throughput Optimized HDD | Large sequential I/O workloads |
| sc1 | Cold HDD | Infrequently accessed data |

SSD volumes are generally better suited to low-latency random access. HDD volumes are better suited to certain large sequential workloads. HDD EBS volumes cannot be used as boot volumes.

## 6. Understanding storage performance

Four important measurements determine how a disk behaves.

| Measurement | Meaning | Example |
| --- | --- | --- |
| Capacity | How much data can be stored | 100 GiB |
| IOPS | Number of I/O operations per second | 3,000 IOPS |
| Throughput | Amount of data transferred per second | 125 MiB/s |
| Latency | Time taken to complete an operation | 1 ms (illustrative) |

### IOPS

IOPS stands for Input/Output Operations Per Second. Reading or writing many small files, such as during dependency installation, can require high IOPS.

### Throughput

Throughput measures the amount of data transferred per second. Reading a large Docker image or copying a large file may require high throughput.

### How IOPS and throughput work together

A simplified theoretical calculation is:

```text
Throughput (MiB/s) = IOPS × I/O size (KiB) / 1024
```

For a disk with 3,000 IOPS and a throughput limit of 125 MiB/s:

| I/O size | Throughput from IOPS | Effective theoretical throughput |
| --- | ---: | ---: |
| 4 KiB | 11.7 MiB/s | 11.7 MiB/s |
| 16 KiB | 46.9 MiB/s | 46.9 MiB/s |
| 64 KiB | 187.5 MiB/s | 125 MiB/s |
| 128 KiB | 375 MiB/s | 125 MiB/s |

Actual performance also depends on latency, queue depth, I/O patterns and instance-level limits.

### EC2 also has EBS performance limits

Suppose an EBS volume can provide 500 MiB/s, but the EC2 instance can sustain only 250 MiB/s of EBS throughput. In this simplified example, the instance becomes the bottleneck.

```mermaid
flowchart TD
    A[EC2 instance: 250 MiB/s limit] <--> B[EBS volume: 500 MiB/s limit]
    B --> C[Effective maximum: 250 MiB/s]
```

Increasing the volume's performance alone will not resolve an instance-level bottleneck. Multiple attached volumes may also share the instance's aggregate EBS bandwidth.

## 7. gp2 vs gp3

We choose the EBS volume type separately from the EC2 instance type, subject to the launch configuration and supported options.

With gp2, baseline IOPS are tied to capacity, generally at 3 IOPS per GiB, subject to minimum and maximum limits. Smaller volumes can temporarily burst above their baseline.

With gp3, the baseline is 3,000 IOPS and 125 MiB/s. Additional performance can be provisioned independently of capacity within supported limits.

| Capacity | gp2 baseline IOPS | gp3 baseline IOPS |
| --- | ---: | ---: |
| 100 GiB | 300 | 3,000 |
| 200 GiB | 600 | 3,000 |
| 500 GiB | 1,500 | 3,000 |
| 1,000 GiB | 3,000 | 3,000 |

These are baseline values, not maximum burst performance.

### Example gp3 configuration

```hcl
volume_type = "gp3"
volume_size = 100
iops        = 6000
throughput  = 250
```

This configures 100 GiB capacity, 6,000 provisioned IOPS and 250 MiB/s provisioned throughput. Additional provisioned performance may incur additional charges.

A bigger disk is not necessarily a faster disk, particularly when using gp3.

## 8. EC2 networking

An Elastic Network Interface (ENI) acts like a virtual network adapter for an EC2 instance.

```mermaid
flowchart TD
    subgraph VPC
        subgraph PrivateSubnet[Private subnet]
            A[EC2 instance] --> B[ENI / Private IP]
        end
        B --> C[Application services]
        B --> D[Database]
    end
```

| Component | Purpose |
| --- | --- |
| VPC | Isolated virtual network |
| Subnet | Network segment within a VPC |
| ENI | Virtual network adapter |
| Private IP | Internal network communication |
| Public IP | Public communication when routing permits |
| Security group | Stateful virtual firewall |
| Route table | Determines where traffic goes |

### Network performance

- **Bandwidth:** Amount of data transferred per second.
- **Latency:** Time taken for communication.
- **PPS:** Packets processed per second.
- **Connection tracking:** Capacity for tracked network connections.

An instance may have unused CPU and memory but still experience slow downloads, API latency or connection failures because of networking constraints.

## 9. EC2 instance families

AWS provides different instance families for different workloads.

| Family | Category | Common use |
| --- | --- | --- |
| T | Burstable general purpose | Small or intermittent workloads |
| M | General purpose | Web servers and general applications |
| C | Compute optimized | CPU-intensive processing and builds |
| R | Memory optimized | Databases and caches |
| I | Storage optimized | Fast local storage workloads |
| D | Dense storage | Large local storage capacity |
| G | Accelerated computing | Graphics and machine learning |
| P | Accelerated computing | AI training and scientific computing |
| X | Memory optimized | Very large memory workloads |
| HPC | High-performance computing | Scientific simulations |

### Comparing compute and memory

Consider these three instance types with the same number of vCPUs:

| Instance | Category | vCPUs | RAM |
| --- | --- | ---: | ---: |
| c6i.2xlarge | Compute optimized | 8 | 16 GiB |
| m6i.2xlarge | General purpose | 8 | 32 GiB |
| r6i.2xlarge | Memory optimized | 8 | 64 GiB |

The right instance depends on which resources the workload needs, not simply which instance is larger.

### Burstable instances and CPU credits

T-family instances use CPU credits. They earn credits when running below their baseline CPU utilization and consume credits when running above it.

One CPU credit represents one vCPU running at 100% utilization for one minute.

- In **Standard mode**, running out of credits reduces performance toward the baseline.
- In **Unlimited mode**, the instance can continue above baseline, potentially incurring surplus credit charges.

A burstable instance may therefore behave differently from a general-purpose M-family instance during sustained CPU-intensive work.

## 10. EC2 instance naming conventions

Consider `m7gd.2xlarge`:

| Part | Meaning |
| --- | --- |
| m | General-purpose family |
| 7 | Seventh generation |
| g | AWS Graviton processor |
| d | Local instance store included |
| 2xlarge | Instance size |

Common attributes include `i` for Intel, `a` for AMD, `g` for Graviton, `d` for instance store, `n` for network and EBS optimization, and `b` for block storage optimization. Naming details can vary by family.

### Instance sizes

| M6i instance | vCPUs | RAM |
| --- | ---: | ---: |
| m6i.large | 2 | 8 GiB |
| m6i.xlarge | 4 | 16 GiB |
| m6i.2xlarge | 8 | 32 GiB |
| m6i.4xlarge | 16 | 64 GiB |
| m6i.8xlarge | 32 | 128 GiB |
| m6i.16xlarge | 64 | 256 GiB |
| m6i.32xlarge | 128 | 512 GiB |

### Processor architecture

| Processor | Architecture |
| --- | --- |
| Intel | x86_64 |
| AMD | x86_64 |
| AWS Graviton | ARM64 |

Processor architecture matters when choosing AMIs, compiling software or building Docker images. Software built for x86_64 generally cannot execute natively on ARM64 without a compatible build or emulation.

## 11. AMI: Amazon Machine Image

An AMI is a template for launching an EC2 instance. It defines the initial operating system and may include preinstalled software and configurations.

Examples include Amazon Linux, Ubuntu, Windows Server and Bottlerocket.

```mermaid
flowchart TD
    A[AMI: OS and initial software] --> B[EC2 instance 1]
    A --> C[EC2 instance 2]
    A --> D[EC2 instance 3]
```

The AMI determines the initial software environment. The instance type determines the hardware resource configuration. The AMI architecture must be compatible with the instance type.

## 12. EC2 purchasing options

| Option | Description |
| --- | --- |
| On-Demand | Pay for usage without long-term commitment |
| Spot | Discounted spare capacity that can be interrupted |
| Reserved Instances | Billing discounts for eligible commitments |
| Savings Plans | Discounts for a usage spending commitment |
| Dedicated Hosts | Physical servers dedicated to your use |

Purchasing options affect cost, tenancy or availability characteristics. An On-Demand and a Spot instance of the same type have the same instance-type resource specifications.

## 13. Putting everything together

Here is an example of a complete EC2 configuration:

| Component | Configuration |
| --- | --- |
| Instance type | m6i.2xlarge |
| Processor architecture | x86_64 |
| vCPUs | 8 |
| RAM | 32 GiB |
| Operating system | Amazon Linux |
| EBS volume type | gp3 |
| EBS capacity | 100 GiB |
| Provisioned IOPS | 3,000 |
| Provisioned throughput | 125 MiB/s |
| Network | VPC, subnet, ENI and security group |
| Purchasing option | On-Demand |

```mermaid
flowchart TD
    A[EC2: m6i.2xlarge] --> B[8 vCPUs]
    A --> C[32 GiB RAM]
    A --> D[Amazon Linux AMI]
    A --> E[ENI / Networking]
    A --> F[100 GiB gp3 EBS]
    F --> G[3000 IOPS]
    F --> H[125 MiB/s throughput]
```

### Terraform launch template example

```hcl
resource "aws_launch_template" "example" {
  name_prefix   = "ec2-example-"
  image_id      = var.ami_id
  instance_type = "m6i.2xlarge"

  block_device_mappings {
    device_name = "/dev/xvda"

    ebs {
      volume_type           = "gp3"
      volume_size           = 100
      iops                  = 3000
      throughput            = 125
      encrypted             = true
      delete_on_termination = true
    }
  }
}
```

This is an illustrative launch template, not a complete deployment. Supply a compatible AMI ID and verify its root device name. The instance still needs appropriate networking and other launch settings. The deletion setting means this volume is deleted when its instance terminates.

## 14. Troubleshooting a slow EC2 instance

When an application becomes slow, do not immediately assume it needs a bigger machine. First identify the resource bottleneck.

| Possible bottleneck | Common symptom |
| --- | --- |
| CPU | Slow computation, high request latency |
| Memory | Swapping, allocation failures, OOM errors |
| Disk capacity | Failed writes, full filesystems |
| Disk IOPS | Slow small-file operations |
| Disk throughput | Slow large-file transfers |
| Network | Slow downloads, packet drops, timeouts |
| CPU credits | Reduced sustained CPU performance in Standard mode |

### Useful Linux commands

```bash
# Processor information
lscpu

# CPU and process utilization
top

# Memory and swap usage
free -h

# Filesystem usage
df -h

# Attached block devices
lsblk

# Disk performance (requires sysstat on many distributions)
iostat -xz 1

# System load
uptime

# Network interfaces
ip addr

# Network connection summary
ss -s

# Operating system information
cat /etc/os-release
```

These commands are intended for general Linux systems. Specialized operating systems such as Bottlerocket use different access methods.

### AWS CloudWatch metrics

| Resource | Useful metrics |
| --- | --- |
| CPU | CPUUtilization |
| CPU credits | CPUCreditBalance |
| Memory | mem_used_percent (CloudWatch Agent) |
| Filesystem capacity | disk_used_percent (CloudWatch Agent) |
| EBS operations | VolumeReadOps, VolumeWriteOps |
| EBS transferred bytes | VolumeReadBytes, VolumeWriteBytes |
| EBS congestion | VolumeQueueLength |
| Network | NetworkIn, NetworkOut |
| Instance health | StatusCheckFailed |

EBS operations and byte metrics are counts over the selected period; divide by the period in seconds to calculate rates when using the Sum statistic. Memory and filesystem capacity require an agent or another monitoring solution because standard EC2 metrics do not report them by default.

## 15. Real-world example: a slow GitHub runner

Imagine a runner hosted on an EC2 instance that has 8 vCPUs, 32 GiB RAM and a 100 GiB gp3 volume.

During a Docker build, the runner downloads dependencies, extracts files, compiles code and writes image layers to disk.

Suppose monitoring shows:

| Resource | Illustrative utilization |
| --- | ---: |
| CPU | 35% |
| Memory | 45% |
| Disk I/O capacity | 99% |
| Network capacity | 30% |

In this example, disk I/O is the likely bottleneck even though CPU and RAM are available. Before changing the instance size, investigate disk latency, IOPS, throughput, queue depth and the instance-level EBS limits.

This same principle applies to an EKS worker node: workloads running on a shared machine can compete for its available resources. Kubernetes-specific scheduling and resource management deserve a separate lesson.

## 16. EC2 cheat sheet

| Term | Simple meaning |
| --- | --- |
| EC2 | Cloud computing instance |
| Instance type | Hardware resource configuration |
| vCPU | Logical processing unit |
| RAM | Temporary working memory |
| AMI | Machine image used at launch |
| EBS | Attached block storage |
| gp2 / gp3 | General-purpose SSD volume types |
| io2 | Provisioned IOPS SSD |
| Instance store | Temporary local storage |
| IOPS | Disk operations per second |
| Throughput | Data transferred per second |
| Latency | Time taken to complete an operation |
| ENI | Virtual network adapter |
| Nitro | AWS virtualization and hardware offloading system |
| Launch template | Reusable EC2 launch configuration |
| Auto Scaling Group | Manages a fleet of EC2 instances |
| CloudWatch | AWS monitoring service |

## Conclusion

An EC2 instance is more than CPU and memory. Its overall performance depends on CPU capacity, memory availability, disk capacity, IOPS, throughput, network performance and operating system behavior.

The key to troubleshooting infrastructure is identifying the actual bottleneck before changing resources.

Understanding EC2 provides a strong foundation for learning EKS worker nodes, Kubernetes resource management, autoscaling and application performance.

## Official AWS references

- [Amazon EC2 instance types](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/instance-types.html)
- [EC2 instance naming conventions](https://docs.aws.amazon.com/ec2/latest/instancetypes/instance-type-names.html)
- [Amazon EBS volume types](https://docs.aws.amazon.com/ebs/latest/userguide/ebs-volume-types.html)
- [Amazon EBS I/O characteristics](https://docs.aws.amazon.com/ebs/latest/userguide/ebs-io-characteristics.html)
- [EBS-optimized instances](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ebs-optimized.html)
- [EC2 network bandwidth](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/ec2-instance-network-bandwidth.html)
- [Burstable performance instances](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/burstable-performance-instances.html)
- [Amazon Machine Images](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/AMIs.html)
- [EC2 CloudWatch metrics](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/viewing_metrics_with_cloudwatch.html)

*All resource usage scenarios in this article are illustrative, not measurements from a production environment. Instance examples use selected established families rather than an exhaustive or latest-generation catalog. Check AWS documentation for current limits and availability.*
