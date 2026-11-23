---
title: What is RabbitMQ?
date: 2026-11-22
category: tech
module: rabbitmq
summary: A simple introduction to RabbitMQ and how applications communicate using messages.
---

# What is RabbitMQ?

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
