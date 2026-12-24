---
title: What is RabbitMQ?
date: 2026-11-22
category: tech
module: rabbitmq
summary: Learn how RabbitMQ routes messages, handles acknowledgements, and helps you investigate queue backlogs with a practical example.
---


RabbitMQ is a **message broker**.

It helps different applications communicate by sending and receiving messages.
![RabbitMQ message flow](/assets/img/rabbitmq-flow.png)
Instead of one application talking directly to another, it can send a message through RabbitMQ.

## A simple example

Imagine a user signs up on a website.

1. The Website App creates the new user.
2. The Website App sends a message to RabbitMQ.
3. RabbitMQ routes the message to a queue.
4. The Email Service reads the message.
5. The Email Service sends a welcome email.

This helps the Website App and Email Service work independently.

## Simple diagram

```text
Website App  →  RabbitMQ Exchange  →  Queue  →  Email Service
     |                                                 |
     |                                                 |
Creates new user                               Sends welcome email

```
## How RabbitMQ works
The basic message flow looks like this:
```text
Producer → Exchange → Queue → Consumer
```
- Producer: The application that sends a message.
- Exchange: Decides where the message should go.
- Queue: Stores the message until it is processed.
- Consumer: The application that receives and handles the message.
  
## Why use RabbitMQ?
RabbitMQ helps applications:
- communicate asynchronously
- reduce direct dependency between services
- process background tasks
- handle spikes in traffic
- distribute work between consumers

## Follow a message through the broker

In the sign-up example, the producer could publish an event with the routing key `user.created` to a direct exchange named `accounts.events`. A binding connects that key to an `email.welcome` queue. The email service consumes from the queue, not from the exchange itself.

| Component | Example | Responsibility |
| --- | --- | --- |
| Producer | Accounts service | Publishes the event |
| Exchange | accounts.events | Evaluates the routing key and bindings |
| Binding | user.created | Connects matching publications to the queue |
| Queue | email.welcome | Holds work until consumers receive it |
| Consumer | Email worker | Performs the work |

A publication with the wrong routing key might not reach any queue. Successful authentication to the broker is not evidence that messages are reaching the intended consumer.

## Try this in a local RabbitMQ lab

On a disposable RabbitMQ instance with the management plugin enabled, create a test virtual host and give your lab user appropriate permissions. Do not use a shared or production broker.

1. Create a direct exchange called `accounts.events`.
2. Create a durable queue called `email.welcome`.
3. Add a binding from that exchange to the queue with routing key `user.created`.
4. Use the exchange's publish-message panel to publish a small test payload, such as `{"event_id":"demo-001","type":"user.created"}`.
5. Open the queue and inspect its Ready count. With no consumer attached, a correctly routed message should be waiting there.
6. Publish again with the key `user.updated`. With no matching binding or other route configured, this publication should not increase the queue depth.
7. Use the queue's get-messages function with a requeue option if you want to inspect the test message without removing it. Remove your lab resources when finished.

The important experiment is changing the routing key while keeping everything else the same. It shows the difference between publishing to an exchange and successfully routing to a queue.

## When is a message considered complete?

Two separate acknowledgements are involved in a typical reliable messaging setup.

- **Publisher confirm:** the broker reports the outcome of a publish. For a routed persistent message going to a durable queue, confirmation involves durable acceptance according to the queue type. It does not prove that the email was sent.
- **Consumer acknowledgement:** the consumer tells RabbitMQ that a delivery has been handled and can be removed from the queue.

An unroutable publication can still receive a publisher confirm. If routing to at least one queue is required, use the mandatory publish flag and handle returned messages as well as confirms.

If a consumer completes work but loses its connection before acknowledging, the broker can deliver that message again. For the email example, an application can record the event ID and use a duplicate-safe processing design. A message broker alone does not guarantee exactly-once business processing.

## What a growing queue is telling you

Imagine that 120 messages arrive each minute while workers successfully process and acknowledge 90. If these are the only inputs and outputs, backlog grows by about 30 messages per minute. After ten minutes, that is approximately 300 additional messages.

| What you observe | What to investigate |
| --- | --- |
| Ready count keeps growing, zero consumers | Whether the worker is connected to the correct broker, vhost and queue |
| Ready count grows with active consumers | Publish versus acknowledgement rate, worker capacity and downstream dependencies |
| Unacknowledged count stays high | Slow processing, prefetch settings, blocked workers or missing acknowledgements |
| Queue remains empty although publishing is reported | Exchange name, routing key, bindings and returned messages |

These are starting points, not proof of a specific root cause. Check rates over time alongside consumer logs before adding more workers.

## When RabbitMQ is not necessary

If a small application needs an immediate response from another service and has no reason to buffer or retry work independently, a simple synchronous API may be easier to operate. Messaging also introduces failure modes: duplicate deliveries, retry loops, unroutable messages and queues that require monitoring.

## Continue learning

- [Classic, mirrored and quorum queues](/posts/rabbitmq-classic-vs-quorum-queues/)
- [RabbitMQ administration and management](/posts/rabbitmq-admin-management/)

## References

- [RabbitMQ tutorials](https://www.rabbitmq.com/tutorials)
- [Publisher confirms and consumer acknowledgements](https://www.rabbitmq.com/docs/confirms)
- [RabbitMQ reliability guide](https://www.rabbitmq.com/docs/reliability)
- [Queue behavior and optional arguments](https://www.rabbitmq.com/docs/queues)
