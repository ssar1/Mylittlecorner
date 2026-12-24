---
title: RabbitMQ Classic vs Mirrored vs Quorum Queues
date: 2026-11-22
category: tech
module: rabbitmq
summary: Understanding classic queues, classic mirrored queues, quorum queues, and what changed in RabbitMQ 4.x.
---


While exploring RabbitMQ 4.3.2, I noticed that I could create a **Classic Queue** or a **Quorum Queue**, but there was no option for a Classic Mirrored Queue.

Why?

RabbitMQ removed classic queue mirroring in version 4.0, but regular classic queues are still supported.

Let's understand the differences.

##  What is a Classic Queue?

A classic queue is the traditional queue type in RabbitMQ.

It stores messages until they are consumed and acknowledged.

In RabbitMQ 4.x, a classic queue resides on a single RabbitMQ node and does not have replicas on other cluster nodes.

**Example:**

Producer → Exchange → Classic Queue → Consumer

If the node hosting that queue becomes unavailable, the queue will also be unavailable until it can recover.

Classic queues are useful when queue replication is not required.

## What is a Classic Mirrored Queue?

In older RabbitMQ versions, classic queues could be mirrored across multiple cluster nodes.

For example, in a three-node cluster:

- Node 1: Queue master
- Node 2: Queue mirror
- Node 3: Queue mirror

The purpose was to provide high availability by maintaining copies of queue data on other nodes.

RabbitMQ administrators could enable mirroring using policies.

For example, older RabbitMQ configurations could use:

`{"ha-mode":"all","ha-sync-mode":"automatic"}`

This policy requested mirroring across all eligible cluster nodes with automatic synchronization.

However, classic mirroring had limitations, particularly around synchronization, failures, and network partitions.

RabbitMQ deprecated classic mirroring and removed it in version 4.0.

**Important:** Classic mirrored queues are no longer supported in RabbitMQ 4.x.

##  What is a Quorum Queue?

A quorum queue is a durable, replicated queue designed for high availability and data safety.

Quorum queues use the **Raft consensus algorithm**.

A quorum queue can have multiple members across different RabbitMQ cluster nodes.

For example:

- Node 1: Leader
- Node 2: Follower
- Node 3: Follower

The members coordinate to replicate messages and maintain a consistent state.

For a three-member quorum queue, at least two members must be available to maintain a majority.

If one member fails, the remaining two can continue processing messages.

If two members fail, the queue loses its majority and becomes unavailable until enough members recover.

Quorum queues are generally recommended when replicated, highly available work queues are needed.

##  Classic vs Mirrored vs Quorum

**Classic Queue**

- Supported in RabbitMQ 3.7 and 4.3
- Does not replicate across nodes in RabbitMQ 4.x
- Supports message priorities
- Suitable when queue replication is not required

**Classic Mirrored Queue**

- Supported in older RabbitMQ 3.x releases
- Removed in RabbitMQ 4.0
- Replicated queue data using classic mirroring
- Used legacy high-availability policies

**Quorum Queue**

- Introduced in RabbitMQ 3.8
- Supported in RabbitMQ 4.3
- Uses Raft consensus for replication
- Requires a majority of configured members for availability
- Supports message priorities starting in 4.0; strict 32-level priorities arrived in 4.3. Behavior differs from classic queues.

## Priority support depends on the broker version

The queue type alone is not enough to know whether an application can use message priority.

| Version | Classic queues | Quorum queues |
| --- | --- | --- |
| 3.7 | Optional message priority | Not available |
| 3.8–3.13 | Optional message priority | No message priority |
| 4.0–4.2 | Optional message priority | Two internal priority groups; high is favored at a 2:1 ratio |
| 4.3 | Optional message priority | 32 strict priority levels (0–31), with prefetch and returned-message caveats |

Classic queues require the `x-max-priority` queue argument to enable message priority. In 4.3 quorum queues have priorities enabled automatically, and a message without a priority uses 4 rather than the classic default of 0. Already delivered messages are not pulled back from a consumer just because a higher priority message arrives.

A migration from an older classic queue should therefore test actual dispatch behavior on the target version instead of assuming that the same code produces the same ordering.

## How to reason about replica failures

Assume a healthy quorum queue with three members on three different nodes and a functioning majority network.

| Available members | Majority? | Expected queue availability |
| --- | --- | --- |
| 3 of 3 | Yes | Available |
| 2 of 3 | Yes | Can continue after any needed leader election |
| 1 of 3 | No | Unavailable until majority is restored |

A three-node cluster alone does not prove that every queue has three replicas. Inspect membership for each important quorum queue and account for the health and placement of those members.

## Before converting a classic queue

RabbitMQ does not change an existing queue's type in place. Redeclaring a classic queue as quorum under the same name is not a migration plan and may fail with an inequivalent-argument error.

For a controlled test:

1. Inventory the source queue type, durability, arguments, policies and dependencies.
2. Check the target RabbitMQ version for support for TTL, priorities, dead lettering and other features your application relies on.
3. Create a separate durable quorum test queue and exercise publishing, confirms, consumption, acknowledgements and retries.
4. Validate on an appropriately sized multi-node environment before drawing conclusions about failure tolerance.
5. Plan how to handle existing messages and switch producers and consumers without losing or duplicating business operations. Keep a rollback plan.

A single-node local experiment is useful for learning declaration behavior, but it cannot validate high availability.

## What Changed in RabbitMQ 4.0?

RabbitMQ 4.0 removed classic queue mirroring.

This does not mean classic queues were removed.

RabbitMQ still supports:

- Classic queues
- Quorum queues
- Streams

Streams are a different data structure designed for retained messages, replay, and event streaming.

For applications that previously depended on classic mirrored queues, quorum queues are the main alternative for replicated work queues.

However, quorum queues have different behavior and feature support, so applications should be reviewed before migration.

##  My RabbitMQ Docker Experiment

I started RabbitMQ 4.3.2 locally using Docker.

I opened the RabbitMQ Management UI and explored the available queue types.

I noticed that classic queues were supported, but classic mirroring was not available.

**RabbitMQ Management Dashboard**

![RabbitMQ queue types](/assets/img/queue-types.png)

This screenshot shows the queue types available in my RabbitMQ environment.

Because my Docker environment contains only one RabbitMQ node, I can explore classic and quorum queues, but I cannot demonstrate multi-node replication or failover.

##  What I Learned

The biggest lesson is that **Classic Queue and Classic Mirrored Queue are not the same thing**.

A classic queue can exist without replication.

Classic mirroring was an older mechanism for replicating classic queues across nodes.

Quorum queues provide a newer, consensus-based replication mechanism.

RabbitMQ 4.x continues to support classic queues, but classic mirroring has been removed.

**Key takeaway:** Quorum queues are the recommended choice for data safety when replicated RabbitMQ work queues are required. They provide majority-based failover rather than legacy classic mirroring.


## References

- [RabbitMQ 4.3 highlights and priority behavior](https://www.rabbitmq.com/blog/2026/04/23/rabbitmq-4.3-release)
- [RabbitMQ Classic Queues](https://www.rabbitmq.com/docs/classic-queues)
- [RabbitMQ Quorum Queues](https://www.rabbitmq.com/docs/quorum-queues)
- [Classic Queue Mirroring in v3.13](https://www.rabbitmq.com/docs/3.13/ha)
- [RabbitMQ 4.0 Release Notes](https://www.rabbitmq.com/blog/2024/08/28/rabbitmq-4.0.0-is-released)
