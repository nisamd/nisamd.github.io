---
title: On the power of SSH
description: Some SSH features I use daily.
date: 2026-12-28T00:00:00+03:30
tags:
  - Linux
  - shpool
draft: false
---

SSH (Secure Shell) is a simple tool and one of the first few that anyone learning Linux encounters. Basically, it does what its name suggests: it lets you have a secure shell on another host. Yet, this simple program has some very useful features that change how you interact with servers, and I'm going to share my experience with them in this post.

## SSH is deceptively simple

All you do to connect to a server is type this in your terminal:

```console
> ssh user@host
```

You enter your password and you're in. A shell just like yours is under your control, but it's actually running on a different server, and the bridge between you and the server is just the internet. No matter if the server is close to your feet or on the other side of the globe, you use it the same way, except for some delay.

However, the SSH command can get a bit complicated. You may use public key authentication for better security, the server may use a different port, or you may want to use some of the great features that SSH offers. In that case, it's better to use the SSH config file, usually at `~/.ssh/config`. Mine includes several servers, and I'm going to use examples from it throughout this post.

```ssh-config
Host legion
	HostName legion.lan
	User lich
	IdentityFile ~/.ssh/id_rsa.pub
```

With this in your SSH config, you just need to run `ssh legion` and you're in. I use the `.pub` file here because my private key is in Bitwarden's SSH agent. If yours is on disk, use `~/.ssh/id_rsa` instead.

## SSH features I can't live without

Here are a few SSH features that I use daily and think are a bit underrated.

### Port forwarding

When you log in to OpenAI's Codex on a remote server, you may need to forward a specific callback port so that Codex can retrieve the auth secret. This can be done with SSH port forwarding, which basically connects a port on your machine to a port on the remote server. In other words, everything sent to that port on your machine ends up on the server over SSH, without any extra configuration. More info can be found in [Codex login callback](https://developers.openai.com/codex/auth/#fallback-forward-the-localhost-callback-over-ssh), but you basically need to have this in your config file:

```ssh-config
Host server
	HostName server.lan
	User username
	LocalForward 1455 127.0.0.1:1455
```

That was just one example. You can forward basically any TCP port over SSH. For example, you can forward the Postgres port and use a database in pgAdmin, without a VPN that sends all your traffic through the host that has access to it.

Port forwarding can be done in the reverse direction too, and it's most useful when the remote machine, like your work computer, is behind a firewall. Normally, you need to enable your VPN to connect to your work network, but that could make your connection slower. Instead, you can initiate the connection from your work machine to a public VPS and then connect to that VPS from your device, so you don't need the work VPN. The following diagram shows the architecture:

```mermaid
flowchart LR
    accTitle: Reverse port forwarding through a VPS
    accDescr: The work computer behind a firewall opens an SSH tunnel out to a VPS. From my laptop, I SSH to the VPS and then connect to its localhost port 2222 to reach the work computer.

    Laptop["My laptop"]
    VPS["Public VPS<br/>localhost:2222"]
    subgraph FW["Behind the firewall"]
        Work["Work computer<br/>port 22"]
    end

    Laptop -->|"2. ssh<br/>&nbsp;"| VPS
    VPS <-.-|"1. ssh -R<br/>&nbsp;"| Work
```

You need to do this:

1. **On your work machine:** `ssh -N -R 2222:localhost:22 user@vps`
2. **From home:** SSH to the VPS and then run `ssh -p 2222 workuser@localhost`

Essentially, you have opened `localhost:2222` on the VPS, and everything sent to it goes to port `22` on the work computer, where the SSH server is waiting for your request.

### Using SSH as a proxy

Instead of forwarding ports one by one, you can open a port on your machine and everything that's sent to it will go through your server. In other words, you have a SOCKS5 proxy on your device that can be used in multiple services or VPN clients. For example, assume there's a Grafana instance that is only accessible from the server you're SSHing to. Instead of enabling a VPN, you just use that proxy in your browser (with FoxyProxy, for example), and you can open Grafana with just a config line and an SSH command. This is how you can enable it:

```ssh-config
Host server
	HostName server.lan
	User username
	DynamicForward 5022
```

After running `ssh server`, you end up with a SOCKS5 proxy on `127.0.0.1:5022` on your machine.

### SSH jump host

Imagine you have a server that's not directly accessible for security reasons, but it can be accessed via another server that you can SSH to. One thing that comes to mind is just using SSH to go to server 1 and then using SSH again to go to server 2. But this requires running the SSH command twice, and with multiple servers, it doesn't really make sense. Instead, you can use another gem of SSH: the jump host. You just SSH to server 2, and SSH handles the connection via server 1 for you. This is the setup:

```mermaid
flowchart LR
    accTitle: Reaching a private server with and without a jump host
    accDescr: The usual way is to log in to server 1 and then start a second SSH session from there to server 2. With a jump host, I run one command and my laptop connects to server 2 through server 1.

    %% Mermaid draws the last group on top
    subgraph Jump["Jump host: ssh -J server1 server2"]
        L2["My laptop"]
        A2["Server 1<br/>just forwards"]
        B2["Server 2<br/>private"]
    end
    subgraph Usual["Usual way: log in twice"]
        L1["My laptop"]
        A1["Server 1<br/>public"]
        B1["Server 2<br/>private"]
    end

    L2 ---|"one command<br/>&nbsp;"| A2
    A2 --> B2
    L1 -->|"1. ssh<br/>&nbsp;"| A1
    A1 -->|"2. ssh<br/>&nbsp;"| B1
```

And in your config file, put this:

```ssh-config
Host server1
	HostName server1.lan
	User username

Host server2
	HostName 10.0.0.5
	User username
	ProxyJump server1
```

### SSH via proxy

Living in a country with internet filtering, you need to use a VPN a lot. If you want to connect to a server outside your country, it's most likely filtered or throttled, so it makes sense to use a VPN or proxy. You can do so in your SSH config with the help of `nc` (the OpenBSD version of netcat). This is an example that uses a SOCKS5 proxy to connect to a server:

```ssh-config
Host server
	HostName server.example.com
	User user
	ProxyCommand nc -X 5 -x 127.0.0.1:2080 %h %p
```

This uses a SOCKS5 proxy running on localhost on port `2080`. As mentioned earlier, you can also use the SOCKS5 proxy that you get from SSH itself. For example, you may have a VPS that has access to your blocked target server, and you can reach it via that. A jump host might be more useful in that case, though, and more consistent across operating systems.

## Persistent sessions

When you close your terminal emulator, the SSH session running in it is also closed, even though the server is still running. Assume you're running a long Python script that trains an LLM. It doesn't make sense to keep your device on until it finishes. Instead, you need some sort of persistent session that keeps running even when you shut down your system.

One solution is tmux, which is very powerful and lightweight. However, tmux is a bit janky, especially when it comes to using AI CLI tools (Codex, Claude Code, etc.) or when you want to use the mouse. Plus, it has a bit of a steep learning curve if you want to use all of its features.

That's why I was trying to find an alternative that handles the mouse better, doesn't require extensive configuration, and works better with my terminal emulator. And I found `shpool`, which gives you persistent sessions with no extra configuration or mouse issues. It's very minimal and doesn't have a lot of tmux's features, but it uses your existing terminal settings and doesn't require sudo or anything like it to install. Plus, the most important factor of all, it's written in Rust :). You can find more info in [their GitHub repo](https://github.com/shell-pool/shpool).

With that, I have a `pssh` function in my `.zshrc` that makes it easy to start, list, reattach to, and kill persistent sessions on a server, all using `shpool`. This is the function:

```zsh
pssh() {
    case $1 in
        -l)
            [[ $# -eq 2 ]] || { echo "Usage: pssh -l host"; return 1; }
            ssh "$2" shpool list
            return
            ;;
        -k)
            [[ $# -ge 2 ]] || { echo "Usage: pssh -k host [session...]"; return 1; }
            if [[ $# -eq 2 ]]; then
                read -q "?Kill all shpool sessions on $2? [y/N] " || { echo; return 1; }
                echo
                ssh "$2" "shpool list | awk 'NR>1 {print \$1}' | xargs -r shpool kill"
            else
                ssh "$2" shpool kill "${(qq)@[3,-1]}"
            fi
            return
            ;;
    esac
    [[ $# -gt 0 ]] || { echo "Usage: pssh [-l|-k] host [session...]"; return 1; }

    local session=${2:-$(uuidgen | cut -c1-8)}
    ssh -t "$1" "shpool attach -f ${(qq)session}"
}
```

The typical usage is:

```console
> pssh server                  # Create a session with a random name
> pssh server test             # Create or attach to a session named 'test'
> pssh -l server               # List sessions
> pssh -k server test          # Kill session test
> pssh -k server               # Kill all sessions
```

______

Hope you found this topic useful. Feel free to share how you use SSH!
