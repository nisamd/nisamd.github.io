---
title: On the power of SSH
description: Some SSH features I use daily
date: 2026-12-13T10:57:36+03:30
tags:
  - Linux
  - shpool
draft: true
---

## SSH is deceptively simple

- Open with `ssh server` and a familiar example from [my home server](/blog/my-homeserver-setup/) or [debugging my Steam Deck](/blog/claude-story/).
- Come back to that same command at the end. What if I want to pick up exactly where I left off?

## What's behind `ssh server`?

- Show a long SSH command and the equivalent `Host` entry in `~/.ssh/config`. Reuse `server` throughout the post.
- How I choose a key with `IdentityFile` and an agent with `IdentityAgent`. Where `IdentitiesOnly` comes in.
- What trusting a remote machine with `ForwardAgent` means while I'm connected.

## SSH features I can't live without

### Which machine is localhost?

- Start with logging in to Codex on a remote machine. My browser is on my laptop, but the process waiting for the login callback is on the server.
- Follow the [Codex login callback](https://developers.openai.com/codex/auth/#fallback-forward-the-localhost-callback-over-ssh) through `ssh -L 1455:localhost:1455 server`. Which end of the tunnel does each `1455` refer to?
- Flip the direction with remote forwarding (`-R`). Show how the server could reach a dev site running on my laptop.
- Clear up a common mix-up. How does a reverse tunnel differ from a reverse shell?

### Using SSH as a proxy and connecting through one

- Use `-D` to give a local app a SOCKS5 proxy through the server.
- Show how to reach a private host through a jump host with `ProxyJump` (`-J`).
- What changes when SSH itself has to go through an existing proxy? Show where `ProxyCommand` fits.

### One pipeline, two machines

- Try `ssh server 'journalctl -b' | less`. The server reads its logs and my laptop runs the pager.

## Little tricks I wish I knew earlier

- Inspect the settings SSH picked with `ssh -G server` and trace a failed connection with `ssh -vvv server`.
- Reuse a connection across terminal tabs with `ControlMaster` and `ControlPersist`.
- Press Enter, then type `~?` for help, `~#` to list forwarded connections, or `~.` to close a frozen connection.

## What happens when my connection drops?

- Explain my `ServerAliveInterval 30` and `ServerAliveCountMax 3` settings. How does SSH notice a silent connection has died?
- Once I reconnect, what happens to the command I was running?

## Why I prefer shpool to tmux

- Which parts of tmux did I actually use? Cover tabs, panes and scrollback in my terminal, then explain what I want the server to keep alive.
- Sketch how the [shpool daemon](https://github.com/shell-pool/shpool) holds on to the shell when the SSH client disappears. Distinguish disconnecting, exiting the shell and rebooting the server.

## My `pssh` function

Show the workflow first, then walk through the function from my `.zshrc`.

```zsh
pssh server research       # On my laptop, open a named session
export demo="still here"   # In the remote shell
# Close this terminal tab without typing exit.

pssh -l server             # In a new local tab, find the session
pssh server research       # Reattach
echo "$demo"               # In the remote shell, expect "still here"
```

- Explain `ssh -t`, how `shpool attach -f` can take over an existing attachment, and why that matters if the old connection is stuck.
- Show how `pssh server` picks the first eight characters of a UUID and how Zsh completes hostnames.
- Cover detaching versus ending a session. `pssh -k server research` ends one session. Omitting the name prompts before killing **all** sessions on that host.

## The time AutoSSH kept kicking me out

- Tell the story from the symptom first. My shell was still running, yet I kept getting disconnected.
- Reveal the old AutoSSH process that outlived its terminal and kept taking the session back with `attach -f`.
- Briefly compare [Mosh](https://mosh.org/) for roaming over UDP and [Eternal Terminal](https://eternalterminal.dev/) for automatic reconnection over TCP.
- Close with what I use today. Plain SSH connects me, shpool keeps the shell alive, and I run `pssh server research` again when I want it back.
