---
title: Understanding the OSI and TCP/IP Models: A Beginner’s Guide
date: 2026-12-31
category: tech
module: infra
summary: Learn how computers communicate over a network by exploring the OSI and TCP/IP models in plain English. Understand networking layers, their responsibilities, and how data travels between devices through simple examples, visual diagrams, and practical DevOps use cases.
---
Have you ever wondered what happens when you open a website, send an email, or connect to a server?

It looks simple from the outside. You enter a website address, and the page appears. But behind the scenes, several things are happening before the information reaches your computer.

Let's understand how this works in plain English.

## Why do we need networking layers?

Imagine opening a website in your browser.

Your computer needs to:

- Find the IP address of the website.
- Prepare a request for the web server.
- Establish communication with the server.
- Send the request across the network.
- Receive the response and display the website.

Rather than treating all of this as one big process, networking models divide communication into smaller parts called **layers**.

Each layer has a specific job. This makes it easier to understand how networking works and troubleshoot problems.

Two common models are:

- The OSI model
- The TCP/IP model

## What is the OSI model?

OSI stands for **Open Systems Interconnection**.

It is a reference model that explains network communication using seven layers.

Think of it as a guide that helps us understand what needs to happen for one computer to communicate with another.

Here are the seven layers, from top to bottom:

| Layer | Name | Main responsibility |
| --- | --- | --- |
| 7 | Application | Help applications communicate |
| 6 | Presentation | Format and represent data |
| 5 | Session | Manage communication sessions |
| 4 | Transport | Deliver data between applications |
| 3 | Network | Route data toward its destination |
| 2 | Data Link | Deliver data across a local network link |
| 1 | Physical | Transmit bits as physical signals |

```mermaid
flowchart TD
    A["7. Application — Network services"]
    B["6. Presentation — Data formatting"]
    C["5. Session — Manage sessions"]
    D["4. Transport — Data delivery"]
    E["3. Network — IP and routing"]
    F["2. Data Link — Local communication"]
    G["1. Physical — Signals"]

    A --> B --> C --> D --> E --> F --> G

    classDef layer fill:#E8F0DF,stroke:#648264,color:#263D2C
    class A,B,C,D,E,F,G layer
```

Let's understand each layer individually.

### Layer 7 : Application

This is the layer closest to the applications we use.

When you open a website, your browser uses HTTP or HTTPS to request information from a web server.

Other examples include DNS for finding IP addresses from domain names and SMTP for sending emails.

**In simple words:** What information do I want to send or receive?

### Layer 6 :  Presentation

This layer describes how data is represented so that another system can understand it.

For example, two computers need to agree on how text is encoded. Data may also be compressed to reduce its size or encrypted to protect it.

**In simple words:** How should the information be formatted and protected?

### Layer 5 : Session

A session is an ongoing conversation between two systems.

This layer describes how communication sessions are started, managed, and ended.

For example, applications may need to exchange several messages as part of one ongoing conversation.

**In simple words:** How do the two systems manage their conversation?

In actual internet applications, session management and data formatting are often handled by application protocols or libraries rather than separate layers.

### Layer 4 : Transport

Imagine that you need to deliver information to an application running on another computer.

The transport layer helps applications exchange data. Two important protocols at this layer are TCP and UDP.

- **TCP:** Delivers a reliable, ordered stream of data. If some data is lost, TCP can retransmit it.
- **UDP:** Sends messages without guaranteeing that they arrive or arrive in order.

This layer also uses port numbers.

An IP address helps reach a device or network endpoint, while a port number helps identify the service running there.

| Service | Common port |
| --- | --- |
| HTTP | 80 |
| HTTPS | 443 |
| SSH | 22 |
| RabbitMQ (AMQP) | 5672 |

**In simple words:** How do I send data to the right application?

### Layer 3 :  Network

Your computer and the website's server may be on completely different networks.

The network layer uses IP addresses to help route packets toward the destination. Routers examine destination IP addresses and forward packets along the network.

You may already have heard of IPv4, IPv6, routers, or AWS route tables. These are related to this layer.

**In simple words:** Where does the data need to go?

### Layer 2 : Data Link

Before data can travel across multiple networks, it needs to move across an individual network link.

For example, your laptop may need to send data to your home router over Wi-Fi.

The data link layer handles communication across that local link. Ethernet and Wi-Fi use frames and MAC addresses at this layer.

**In simple words:** How do I deliver the data to the next device on this link?

### Layer 1 : Physical

This is the layer that physically carries the information.

Computers represent information using bits (zeros and ones). These bits are transmitted as electrical, optical, or radio signals.

Examples include:

- Ethernet cables.
- Fiber optic cables.
- Wi-Fi radio signals.

**In simple words:** How does the information physically travel?

## What is the TCP/IP model?

TCP/IP stands for **Transmission Control Protocol / Internet Protocol**.

While the OSI model is a reference model with seven layers, the TCP/IP model describes how internet protocols work together using a simpler grouping.

A commonly used version of the TCP/IP model has four layers.

### 1. Application Layer

Handles communication for applications such as browsers, email services, and DNS.

It broadly combines the Application, Presentation, and Session responsibilities of the OSI model.

### 2. Transport Layer

Handles communication between applications.

TCP and UDP are examples of transport protocols.

### 3. Internet Layer

Uses IP addresses to route packets between networks.

### 4. Network Access Layer

Handles local network communication and the physical transmission of data, such as through Ethernet or Wi-Fi.

> Some networking resources use a five-layer model by separating Data Link and Physical. Here, we are using the common four-layer TCP/IP model.

## OSI vs. TCP/IP

Both models help us understand network communication. The main difference is how they group the responsibilities.

```mermaid
flowchart LR
    subgraph OSI["OSI Model"]
        direction TB
        A["7. Application"]
        B["6. Presentation"]
        C["5. Session"]
        D["4. Transport"]
        E["3. Network"]
        F["2. Data Link"]
        G["1. Physical"]
        A ~~~ B ~~~ C ~~~ D ~~~ E ~~~ F ~~~ G
    end

    subgraph TCP["TCP/IP Model"]
        direction TB
        H["Application"]
        I["Transport"]
        J["Internet"]
        K["Network Access"]
        H ~~~ I ~~~ J ~~~ K
    end

    A --> H
    B --> H
    C --> H
    D --> I
    E --> J
    F --> K
    G --> K

    classDef layer fill:#E8F0DF,stroke:#648264,color:#263D2C
    class A,B,C,D,E,F,G,H,I,J,K layer
```

| OSI model | TCP/IP model |
| --- | --- |
| Seven layers | Four layers (common version) |
| Conceptual reference model | Model of the internet protocol suite |
| Explains networking in more detail | Groups related networking responsibilities |

They are not two separate networks. They are two ways to describe the same communication process.

## A simple example: Opening a website

Let's say you open `https://retechnotes.online` in your browser. For this example, assume the browser uses HTTPS over TCP.

First, DNS helps your browser find the server's IP address. The browser then establishes a TCP connection and a secure TLS connection before exchanging HTTP requests and responses.

Now let's follow an HTTP request through the TCP/IP layers.

1. **Application:** The browser prepares an HTTP request, which TLS protects.
2. **Transport:** TCP prepares the data for reliable transmission to the server's application port.
3. **Internet:** IP adds addressing information so packets can be routed toward the server.
4. **Network Access:** The data is carried across a local network link using Wi-Fi or Ethernet.

```mermaid
flowchart TD
    subgraph Sender["Your computer — Sender"]
        A["Application"]
        B["Transport"]
        C["Internet"]
        D["Network Access"]
        A --> B --> C --> D
    end

    D --> N["Network"]

    subgraph Receiver["Web server — Receiver"]
        E["Network Access"]
        F["Internet"]
        G["Transport"]
        H["Application"]
        E --> F --> G --> H
    end

    N --> E

    classDef layer fill:#E8F0DF,stroke:#648264,color:#263D2C
    classDef network fill:#FFF4DE,stroke:#B6A17C,color:#57482F
    class A,B,C,D,E,F,G,H layer
    class N network
```

The information moves down the layers on the sending device and up the layers on the receiving device.

Each router along the way forwards IP packets and prepares them for the next network link.

Adding protocol information as data moves down the layers is called **encapsulation**. Processing and removing that information at the receiving end is called **decapsulation**.

## Why is this important for DevOps?

Understanding networking layers helps us figure out where to start when something goes wrong.

For example, if an application cannot connect to RabbitMQ, we can ask:

- Is the hostname resolving to an IP address?
- Is there a network route to the destination?
- Can the application establish a TCP connection to port 5672?
- Is RabbitMQ accepting the connection and authenticating the application?

Instead of restarting everything, we can investigate each part of the communication.

## Key takeaways

- Networking layers divide a complex communication process into smaller responsibilities.
- The OSI model has seven layers.
- The commonly used TCP/IP model has four layers.
- IP addresses help route data toward a destination.
- Port numbers help deliver data to the appropriate service.
- Data moves down the networking layers on the sender and up the layers on the receiver.

You do not need to memorize every protocol or layer name when learning networking. Start by understanding the responsibility of each layer and how they work together.

Once these basics are clear, concepts like proxies, load balancers, and Kubernetes networking become much easier to understand.
