---
title: My Home Server Setup
description: How I improved my home server and what I'm hosting on it
date: 2026-12-03T10:21:03+03:30
tags:
  - self-hosting
  - homelab
draft: false
---

For the past couple of years, I've been fascinated with hosting the services I use on my own hardware. There's this feeling of ownership that I love, and I get to understand how things work. Along the way, you also learn about new tools, infra, and why some tools exist in the first place (like CI).

Every once in a while, I'd tinker with the devices I had, find issues, and fix them. At some point, I restructured everything so my home server would go from being just a hobby to something I rely on day to day.

In this post, I'll go over what I did, the issues I ran into, what I'm hosting and using right now, and how I'm planning to expand my home lab.

## Previous Setup

### Motivation

When I was doing my master's, I took a course on data networks. I was most interested in IP and the application layer, but the course didn't go into either in much detail. It was aimed at electrical engineering students, so we mostly covered the physical layer.

I also watched a lot of movies and shows. To watch them on the TV, I'd do it the good old way and copy them to a flash drive (which took like 10 minutes). Then I'd plug it into the TV and start watching. But if I wanted to watch another movie or the next episode, I had to do the copying all over again. Or I could waste space on the drive and copy the whole season just in case I ended up watching it all (you know what it's like when you start watching a show).

So I had two main motivations.
- Watch movies and shows whenever I wanted without wasting time transferring them.
- See what I could do to understand networking better.

### First Setup

When I started 4 years ago, all I had was a `Raspberry Pi 400` that was sitting around and an old PC with 2 GB of DDR2 RAM, a Celeron CPU, a 500 GB HDD, and no SSD. To store movies and shows, I needed disks, and a lot of them. For starters, I bought a 1 TB WD Purple HDD and installed it in the old PC.

But that PC was very weak. It had no integrated or dedicated GPU for transcoding or `ffmpeg` acceleration, and with only 2 CPU cores, it was essentially impossible to host anything other than **Jellyfin** on it. I started with Jellyfin because it was pretty easy to set up, had no licensing or online login requirements whatsoever, and fit my setup perfectly.

The thing I liked about Jellyfin was how it automatically gathered metadata. You just had to follow a specific naming pattern for movies and shows, and posters, descriptions, and actors' names would show up in a nice Netflix-like interface.

On the Raspberry Pi, I set up a few more services. I started with **OpenBooks** and **Pi-hole** and really liked Pi-hole for its DNS management.

One issue I had with these two devices was that I had to remember IP addresses and ports, which wasn't great. So I set up Pi-hole as my DNS server with ad blocking and configured the modem to tell every connected device to use the Pi for DNS. That gave me local hostnames for my services.

For the port mapping, I used **Nginx**. I kept hearing about it back then but didn't know why you'd use it apart from load balancing (which I didn't need). Once I mapped each hostname to the right port with Nginx, I didn't have to remember the ports either. That was like a spark for me. I finally understood what I'd use Nginx for.

### Going Online

One issue with this setup was that I couldn't access it while I was away from home. I was using TCI ADSL, and I knew they gave me a public IP address. As far as I knew, there was only one layer of NAT on their end. So if I knew my public IP and configured the modem to forward incoming traffic to the Pi, I could access my home services online.

That left me with two questions.
- How could I make everything secure?
- What if my ISP changed my public IP or I got a new one when I disconnected and reconnected the modem?

For the first problem, the obvious solution was to use a VPN. I set up **WireGuard** using the guide in the Pi-hole docs. I liked that it used UDP, and I wanted something fast and secure.

But the main problem was that my public IP changed at least once a day since I shut everything down at night, even the modem. I searched online and found a free solution called **Dynamic DNS (DDNS)**.

Basically, the DNS provider gives you a hostname and a URL. When you hit that URL with curl, the provider updates its DNS records with your public IP. You can then use that hostname in WireGuard to connect from anywhere in the world.

For the IP updates, I just ran a cron job on my Pi that hit that URL every minute. That was it. I remember the thrill of connecting to my home network, watching Jellyfin load up, and seeing all my movies.

But it was super slow. My ADSL connection gave me 16 Mbps down and 1 Mbps up. That's megabits per second. In practice, I was uploading at around 100 KB/s, which was awful. Still, back then, it was great just to be able to connect from outside the house. At least SSH worked okay :)

### Simplifying the Setup

Here's what my setup looked like back then.

```mermaid
flowchart TB
    subgraph Internet["Internet"]
        Client["Remote Device<br/>(WireGuard Client)"]
        DDNS["DDNS Provider<br/>hostname → Public IP"]
    end

    Modem["TCI ADSL Modem<br/>Dynamic Public IP + Port Forwarding"]

    subgraph LAN["Home Network (LAN)"]
        subgraph Pi["Raspberry Pi 400"]
            Cron["Cron Job (every 1 min)<br/>curls DDNS update link"]
            WG["WireGuard VPN (UDP)"]
            Proxy["Pi-hole (DNS) + Nginx"]
            PiApps["Openbooks"]
        end

        subgraph PC["Old PC"]
            Jellyfin["Jellyfin"]
        end
    end

    %% Keep DDNS record synced with the changing public IP
    DDNS <-.-|"Updates current public IP"| Cron

    %% Connecting from outside home
    Client -->|"1. Resolve hostname"| DDNS
    DDNS -.->|"Returns public IP"| Client
    Client ==>|"2. WireGuard tunnel (UDP)"| Modem
    Modem ==>|"3. Port forward"| WG
    WG -->|"4. Local DNS + reverse proxy"| Proxy
    Proxy --> PiApps
    Proxy -->|"LAN"| Jellyfin
```

It was getting complicated, especially with two devices to manage. Technically, the old PC's only job was to host movies, and I thought keeping the entry point (the Pi) separate from the PC was a good idea. But with that upload speed, I barely used the remote connection for anything other than SSH. So I removed WireGuard, retired the old PC, and started moving everything to the Pi.

I still needed somewhere to put my movies and a bunch of other files, and the collection kept growing. I had two options back then.
- Buy internal HDDs and adapters for them.
- Buy external HDDs and just plug them in via USB.

I went with the second option. I bought a 4 TB WD My Passport drive, connected it to the Pi, and transferred everything to it. That was my setup until about 3 months ago.

### Issues

I was happy with what I had since my use cases were kind of limited. I knew about cool tools like Bitwarden, the \*arr stack, and OpenWrt routers, but I stuck with what I had. With home labs, you gotta start with what you have and only expand when you need to. Otherwise, the rabbit hole just keeps going on and on.

The only other service I added a few months ago was **Navidrome**. I'm not a Spotify person. I download the songs I like and only use Spotify for its suggestions. Manually syncing my playlists and transferring songs to my phone, watch, laptop, and PC became a hell of a burden, and my playlists still kept getting out of sync.

Then, while messing around with Claude, I stumbled on a couple of serious issues.
- The SD card I had my Pi's OS on was fake. It was a 64 GB card modified to report 128 GB, and only the first 64 GB were writable.
- My external HDD was showing signs of failure, and movies were randomly getting corrupted.

With both drives going downhill, I was starting to think that leaving my external HDD running nonstop for a year or two hadn't been such a good idea. I had a few other issues, too, but they were pretty minor in comparison.
- My Pi didn't have a GPU I could use for hardware transcoding with ffmpeg.
- I only had 4 GB of RAM, which was pretty limiting.
- I didn't have the resources to run Docker containers.
- I couldn't add another disk, even an external one, because the Pi's USB ports couldn't supply enough power.
- The network setup was janky. I couldn't get a stable VPN connection on all my devices, and I had to transfer VPN subscriptions by hand. Getting the services on the Pi to work with **v2rayA** also took a lot of fiddling.

I knew about all these issues but didn't have the time or energy to fix them.

## Current Setup

After a few years of dealing with this setup, I finally decided to fix these issues. I started with the network, replaced the Pi 400 with a midrange PC, and then updated the software stack.

This is the new setup:

```mermaid
---
config:
  flowchart:
    nodeSpacing: 18
    rankSpacing: 34
    padding: 10
---
flowchart TB
    accTitle: My current home server setup
    accDescr: OpenWrt uses ADSL first and switches to TD-LTE if the link goes down. At home I reach legion over the LAN. Away from home I use Tailscale, with Headscale on a VPS coordinating the connection.

    ADSL["D-Link<br/>TCI ADSL<br/>Primary"] --- Router
    LTE["Huawei<br/>TD-LTE<br/>Metered failover"] --- Router
    Router["Xiaomi AX3000T<br/>OpenWrt + Passwall2"]
    Router --- WiFi["5G Wi-Fi<br/>VPN for traffic<br/>outside Iran"]
    Router --- LAN["Wired LAN<br/>TP-Link LS1008G"]
    Router --- Direct["Direct Wi-Fi<br/>VPN for<br/>selected sites"]

    LAN --- Server
    subgraph Legion["legion · Home server"]
        Server["Ubuntu<br/>Tailscale"]
        Server --- Native["On the host<br/>Jellyfin<br/>Navidrome<br/>Grafana"]
        Server --- Docker["In Docker<br/>Immich<br/>Gitea<br/>Vaultwarden"]
    end

    Server <==> Client["Remote device<br/>Tailscale"]
    Server -.- VPS["Headscale (VPS)<br/>Coordination"]
    Client -.- VPS
```

### Network Side

I have two modems, a D-Link for ADSL and a Huawei for LTE and TD-LTE. I used to switch between them manually depending on what I needed (ADSL for downloading files and LTE for online meetings).

Plus, I ran VPN clients on all my devices. That was relatively easy on laptops, phones, and PCs. With my Steam Deck, Android box, and smartwatches, though, it was a pain. Linux, Windows, and macOS all have different clients with their own pros and cons, but I couldn't find one that gave me everything I wanted.
- Routing rules and automatic updates
- System-wide tunneling that worked with both apps and command-line tools
- The same experience across all operating systems

The only client that came close to what I needed was v2rayN. However, its tunneling was inconsistent across operating systems, and I had issues with some VPN configs in v2rayN that I didn't have in v2rayNG.

The solution was to get an OpenWrt router. I'd been putting off buying one because of the work involved in configuring it. But with AI making things easier, I decided it was a good time to give it a shot.

I bought a Xiaomi AX3000T and installed OpenWrt on it. And man, was it easy. At first, I asked ChatGPT questions and applied the changes one by one. Then I just used Claude Code and let it configure the router over SSH. I still needed to understand what was going on so I could step in before things went down.

![AX3000T Router](router-image.jpeg)

Aside from the flexibility of OpenWrt, the best part for me was getting 1 Gbps Ethernet and 5 GHz Wi-Fi. My modem only had 2.4 GHz Wi-Fi and a 100 Mbps Ethernet link, so transferring anything between devices was very slow.

I installed [Passwall2](https://github.com/Openwrt-Passwall/openwrt-passwall2) on it to manage my VPN configs. What I liked most was its support for multiple protocols, smart routing, and load balancing between VPN configs based on ping. I use one main VPN subscription and keep another as a backup in case the main one breaks. Within the main subscription, I just switch the active VPN profile based on the speed test results, and it's been working pretty seamlessly.

The router doesn't have much RAM, and Passwall2 used to crash pretty frequently. After some digging, I traced the crashes to the QUIC traffic my MacBook generated at login for iCloud and other Apple services. I just disabled QUIC, and the router became much more stable.

Since I have two WAN connections (TD-LTE and ADSL), I wanted a way to manage and use both. OpenWrt has a package called mwan3 that gives you a lot of control over how you use each connection. But apparently it could interfere with Passwall2, so I kept things simple. ADSL is my main connection, and if the modem is off or the link goes down, the router switches to TD-LTE.

I also set up two Wi-Fi networks (SSIDs) with different VPN rules.
- On **5G Wi-Fi**, all traffic to destinations outside Iran goes through the VPN, even traffic to Google and other services that aren't filtered.
- On **Direct Wi-Fi**, I manually list the services that should go through the VPN because they're filtered or blocked, like AI tools, YouTube, Telegram, and Instagram.

The issue with Direct Wi-Fi is that the list of hostnames and IP addresses can get very long. Plus, some AI tools like Gemini and Antigravity don't work properly when traffic to some Google domains goes through the VPN and traffic to others doesn't. That's why I set up the 5G network the way I did.

Network-wise, I'm pretty much done. The only other thing I'd like is to replace ADSL and TD-LTE with fiber to the home (FTTH). Unfortunately, fiber isn't available in my neighborhood as of this writing.

### Main Server

For the main server (which I call `legion`), I just bought a midrange PC. I also considered thin clients and other small form-factor PCs, but I couldn't find a good one. Plus, I had some spare HDDs I wanted to put in, so I figured a PC was a better idea, even with a bit of fan noise and higher power consumption.

Here are the specs.

|  Component  |                  Spec                  |
| :---------: | :------------------------------------: |
|     CPU     |  Intel i5-9400 (6 cores / 6 threads)   |
| Motherboard |           ASUS PRIME H310M-K           |
|     RAM     |         8 GB Crucial DDR4-2666         |
|     GPU     | Intel UHD Graphics 630 with Quick Sync |
|   Network   |   Realtek Gigabit Ethernet (1 Gbps)    |
|     PSU     |       Green Power GP380A, 380 W        |
|   Storage   |  4 TB WD Purple + 480 GB WD Green SSD  |
|     OS      |           Ubuntu 26.04.1 LTS           |

I also have a 120 GB SSD and a 500 GB Seagate HDD, but these disks are pretty old, so I just keep some temporary stuff on them. With this setup, I retired the Pi 400, and the new PC became my daily driver.

### Hosted Services

On the software side, I'm hosting a bunch of services and tools. Some have become essential to me, and some are more of a vanity thing, but I like keeping them around. I'm not going to discuss every single one of them in this post. I'll go into more detail in follow-up posts. I've also set up a Telegram bot for management and Headscale for remote access, and each deserves a post of its own.

![Glance homelab page](glance.png)

Here are some of the services I host.
- **Jellyfin** for hosting movies and shows with a Netflix-like interface
- **Immich** as a self-hosted alternative to Google Photos
- **qBittorrent** for downloading and seeding torrents
- **Navidrome** as a self-hosted alternative to Spotify
- **Aldine** as a self-hosted alternative to Overleaf with Git support
- **Gitea** for hosting my home server's Git repos and configs
- **Paperless-ngx** for document management
- **Vikunja** for task management
- **Miniflux** for reading RSS feeds
- **Karakeep** for keeping all my bookmarks in one place
- **Kiwix** for offline access to documents
- **Vaultwarden** as a self-hosted Bitwarden-compatible server

I also run a few monitoring and quality-of-life services and bots that I'll cover in other posts.

### Security

After setting up the services, I started hardening them to protect my data both inside and outside my home network. I started moving all my passwords to Vaultwarden and used Bitwarden's SSH agent to authenticate with the hosts and servers I connect to.

I also set up a dedicated VPS running only Headscale, with a firewall, key-only SSH login, Fail2Ban, and a few other Linux hardening measures. I wanted to keep the public attack surface limited to the VPS. Security updates are installed daily. I also limit and monitor which Docker containers can talk to each other and what commands they can run on `legion`.

With this setup, two risks come to mind.
- A device connected to my home network gets compromised.
- An app exposed to the internet has a zero-day or another vulnerability.

To limit the damage if a device gets compromised, I make sure I don't reuse passwords. I only allow key-based SSH access from specific devices, with Bitwarden handling authentication. I also require HTTPS and don't expose HTTP even on my home network, so passwords and other sensitive data are encrypted in transit.

Since you need to be connected via Tailscale to access my home services from outside, keeping the VPS and Headscale up to date is the most important part of my daily update routine.

### Costs

Here's what I spent on the new setup over the past few months. All prices are in millions of tomans (MT).

|              Item              |                                                                                                                                                                                Description                                                                                                                                                                                | Cost    |
| :----------------------------: | :-----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------: | ------- |
|           legion PC            |                                                                                                                                                          Case + CPU + RAM + PSU + fan + 120 GB SSD + Motherboard                                                                                                                                                          | 49 MT   |
|       4 TB WD Purple HDD       |                                                                                                                                                                          Original with warranty                                                                                                                                                                           | 55 MT   |
|     Xiaomi AX3000T Router      |                                                                                            From [Digikala](https://www.digikala.com/product/dkp-14031261/%D8%B1%D9%88%D8%AA%D8%B1-%D8%B4%DB%8C%D8%A7%D8%A6%D9%88%D9%85%DB%8C-%D9%85%D8%AF%D9%84-ax3000t/?variant_id=82723470)                                                                                             | 22 MT   |
| TP-Link LS1008G Gigabit Switch |                          From [Digikala](https://www.digikala.com/product/dkp-5727827/%D8%B3%D9%88%DB%8C%DB%8C%DA%86-8-%D9%BE%D9%88%D8%B1%D8%AA-%DA%AF%DB%8C%DA%AF%D8%A7%D8%A8%DB%8C%D8%AA%DB%8C-%D9%88-%D8%AF%D8%B3%DA%A9%D8%AA%D8%A7%D9%BE-%D8%AA%DB%8C-%D9%BE%DB%8C-%D9%84%DB%8C%D9%86%DA%A9-%D9%85%D8%AF%D9%84-ls1008g/?variant_id=77240832)                          | 4.5 MT  |
|    480 GB WD Green SATA SSD    | From [Digikala](https://www.digikala.com/product/dkp-201978/%D8%A7%D8%B3-%D8%A7%D8%B3-%D8%AF%DB%8C-%D8%A7%DB%8C%D9%86%D8%AA%D8%B1%D9%86%D8%A7%D9%84-sata-iii-%D9%88%D8%B3%D8%AA%D8%B1%D9%86-%D8%AF%DB%8C%D8%AC%DB%8C%D8%AA%D8%A7%D9%84-%D9%85%D8%AF%D9%84-green-%D8%B8%D8%B1%D9%81%DB%8C%D8%AA-480-%DA%AF%DB%8C%DA%AF%D8%A7%D8%A8%D8%A7%DB%8C%D8%AA/?variant_id=67538992) | 15.2 MT |
|             Cables             |                                                                                                                                                                         Ethernet, HDMI, and SATA                                                                                                                                                                          | 2.5 MT  |

Most of my monthly costs go toward my TCI ADSL and Irancell TD-LTE plans, plus the VPS. Right now, the VPS costs around 1.1 MT a month. I've been trying to find a cheaper provider that's just as stable, but I haven't found one yet.

## What's Next?

I'm pretty happy with how things have turned out. I don't have much else in mind apart from a few upgrades.
- I've got around 5 TB of storage, and it's getting a bit tight. I'll probably buy an 8 TB disk and possibly get a dedicated NAS further down the road.
- For now, 8 GB of RAM is good enough, but upgrading to 16 GB would give me more room to run new services.
- I'd like to buy a UPS to protect the home server when the power goes out (which is pretty common).

Thanks for reading this post. Let me know if you have any suggestions for me!
