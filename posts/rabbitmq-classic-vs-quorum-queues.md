---
title: RabbitMQ Classic vs Mirrored vs Quorum Queues
date: 2026-11-22
category: tech
module: rabbitmq
summary: Understanding classic queues, classic mirrored queues, quorum queues, and what changed in RabbitMQ 4.x.
---

# RabbitMQ Classic vs Mirrored vs Quorum Queues

You can create a **Classic Queue** or a **Quorum Queue**, but there was no option for a Classic Mirrored Queue.

Why?

RabbitMQ removed classic queue mirroring in version 4.0, but regular classic queues are still supported.

Let's understand the differences.

## 1. What is a Classic Queue?

A classic queue is the traditional queue type in RabbitMQ.

It stores messages until they are consumed and acknowledged.

In RabbitMQ 4.x, a classic queue resides on a single RabbitMQ node and does not have replicas on other cluster nodes.

**Example:**

Producer → Exchange → Classic Queue → Consumer

If the node hosting that queue becomes unavailable, the queue will also be unavailable until it can recover.

Classic queues are useful when queue replication is not required.

## 2. What is a Classic Mirrored Queue?

In older RabbitMQ versions, classic queues could be mirrored across multiple cluster nodes.

For example, in a three-node cluster:

- Node 1: Queue leader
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

## 3. What is a Quorum Queue?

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

## 4. Classic vs Mirrored vs Quorum

| Feature | Classic | Classic Mirrored | Quorum |
|---|---|---|---|
| Supported in RabbitMQ 3.7 | Yes | Yes | No |
| Supported in RabbitMQ 4.3 | Yes | No | Yes |
| Replicated across nodes | No, in 4.x | Yes | Yes |
| Replication mechanism | None | Classic mirroring | Raft |
| High availability | No built-in replication | Legacy replication | Majority-based replication |
| Message priorities | Supported | Supported | Not supported |

## 5. What Changed in RabbitMQ 4.0?

RabbitMQ 4.0 removed classic queue mirroring.

This does not mean classic queues were removed.

RabbitMQ still supports:

- Classic queues
- Quorum queues
- Streams

Streams are a different data structure designed for retained messages, replay, and event streaming.

For applications that previously depended on classic mirrored queues, quorum queues are the main alternative for replicated work queues.

However, quorum queues have different behavior and feature support, so applications should be reviewed before migration.


**RabbitMQ Management Dashboard**

![RabbitMQ queue types](/assets/img/queue-types.png)

This screenshot shows the queue types available in my RabbitMQ environment.

**Classic and Quorum Queues**


## 7. What I Learned

The biggest lesson is that **Classic Queue and Classic Mirrored Queue are not the same thing**.

A classic queue can exist without replication.

Classic mirroring was an older mechanism for replicating classic queues across nodes.

Quorum queues provide a newer, consensus-based replication mechanism.

RabbitMQ 4.x continues to support `classic queues`, but `classic mirroring` has been removed.

```
Quorum Queues (QQ) are the go-to queue type for data safety in RabbitMQ. They provide predictable failover behaviour and higher throughput than Classic Mirrored Queues
``` 

## What's Next?

In my next RabbitMQ note, I'll explore how quorum queues use the Raft algorithm and what happens when a RabbitMQ node goes down.

## References

- [RabbitMQ Classic Queues](https://www.rabbitmq.com/docs/classic-queues)
- [RabbitMQ Quorum Queues](https://www.rabbitmq.com/docs/quorum-queues)
- [Classic Queue Mirroring (Deprecated) in v3.13](https://www.rabbitmq.com/docs/3.13/ha)
- [RabbitMQ 4.0 Release Notes](https://www.rabbitmq.com/blog/2024/08/28/rabbitmq-4.0.0-is-released)
