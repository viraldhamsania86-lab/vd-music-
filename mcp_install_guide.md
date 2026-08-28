# MCP (Topview.ai) Local Installation & Login Authorization Guide

## Overview
The **MCP (Multi‑Component Platform)** from [Topview.ai](https://topview.ai) is delivered as a **Topview Skill** that you integrate into a compatible AI agent (e.g., Claude Code, Cursor, Antigravity, etc.).  The skill communicates with Topview’s cloud services; there is no heavyweight binary to install on your workstation.  Below are the steps to **install the skill locally** and **authorize your account** so you can use video generation, image editing, talking‑avatars, and voice content directly from your AI assistant.

---

## 1️⃣ Prerequisites
| Requirement | Recommended Version |
|-------------|----------------------|
| **Operating System** | Windows 10/11 (PowerShell) |
| **Python** | ≥3.9 (if you use a Python‑based agent) |
| **Node.js** | ≥18 (for JavaScript‑based agents) |
| **Git** | Latest stable |
| **Docker** (optional) | 24.x – required only for the optional self‑hosted API server |
| **Internet access** | Required for pulling the skill and signing‑in |

> **Tip**: Ensure `git` is available in your PATH (`git --version`).  If not, install from https://git-scm.com/.

---

## 2️⃣ Install the Topview Skill
The skill lives in a public Git repository.  Run the **install command** inside the chat window of your AI assistant (e.g., Antigravity, Claude Code, Cursor).  The assistant will fetch the repo and register the skill automatically.

```text
Install Topview Skill for me: https://github.com/topviewai/skill.git
```

### What the command does
1. **Clones** the `skill.git` repository into the agent’s plugin directory.
2. **Adds** a connector that knows how to call Topview’s REST API.
3. **Registers** a set of natural‑language commands (e.g., “create a talking avatar of …”).

If your environment does not support the automatic *Install* syntax, you can perform the steps manually:

```bash
# 1️⃣ Clone the repository
git clone https://github.com/topviewai/skill.git "%USERPROFILE%/antigravity/skills/topview"

# 2️⃣ (Python agents) Install the Python package
cd "%USERPROFILE%/antigravity/skills/topview"
python -m pip install -e .

# 3️⃣ (Node agents) Install the npm package
cd "%USERPROFILE%/antigravity/skills/topview"
npm install
```

---

## 3️⃣ Authorize Your Account (Login Flow)
After the skill is installed, the agent will **prompt you with a login URL**.  Follow these steps:

1. **Trigger the login** – send any Topview‑related request, e.g.:
   ```text
   Generate a short video of a dancing avatar.
   ```
2. **Agent replies** with a clickable link, e.g. `https://auth.topview.ai/authorize?state=...`.
3. **Click the link** – a browser window opens; sign in with your Topview credentials (or create a new account).
4. **Grant permissions** – the page asks you to allow the MCP skill to act on your behalf. Click **Allow**.
5. **Success screen** – you’ll see a message “Authorization successful”.  The agent now stores a short‑lived OAuth token locally and can call the Topview API.

### Where the token is stored
- **Antigravity** – `%APPDATA%\antigravity\auth\topview_token.json`
- **Claude Code / Cursor** – stored in the agent’s encrypted credentials vault.

> **Security note** – The token is *refreshable* and automatically rotated.  Do **not** share the token file.

---

## 4️⃣ Using the Skill
Now you can issue natural‑language commands:

| Example Prompt | What Happens |
|----------------|--------------|
| `Create a 10‑second video of a cat playing piano.` | Topview generates the video and returns a download link.
| `Edit this image to add a sunset background.` | The skill calls the image‑editing endpoint and returns the edited file.
| `Give me a talking‑avatar that says “Welcome to my website”.` | A short avatar clip is produced and posted in the chat.

You can also invoke the underlying REST API directly (advanced).

---

## 5️⃣ (Optional) Self‑Hosted API Server
If you need to run the Topview API **offline** (e.g., for privacy‑critical workloads), you can spin up the official Docker image:

```bash
docker pull topviewai/mcp:latest

docker run -d \
  -p 8000:8000 \
  -e TOPVIEW_UID=<your‑uid> \
  -e TOPVIEW_API_KEY=<your‑api‑key> \
  --name topview-mcp \
  topviewai/mcp:latest
```

Then point the skill to your local endpoint by setting the environment variable:

```bash
# PowerShell
$env:TOPVIEW_ENDPOINT = "http://localhost:8000"
```

The login flow remains identical – the skill will still open the OAuth page, but it will communicate with the local container instead of the cloud endpoint.

---

## 6️⃣ Troubleshooting
| Symptom | Likely Cause | Fix |
|---------|--------------|-----|
| *“Authorization failed”* | Wrong or expired token | Run `Clear Topview credentials` in the agent or delete `%APPDATA%\antigravity\auth\topview_token.json` and repeat the login flow. |
| *“Command not recognized”* | Skill not loaded | Verify the skill directory exists (`%USERPROFILE%/antigravity/skills/topview`) and restart the agent. |
| *Network timeout* | Firewall or proxy blocking `api.topview.ai` | Add an exception for `api.topview.ai` (port 443) or configure the proxy in the agent’s settings. |

---

## 7️⃣ Quick Reference Cheat Sheet
```text
# Install (single line)
Install Topview Skill for me: https://github.com/topviewai/skill.git

# Manual install (Python)
git clone https://github.com/topviewai/skill.git "%USERPROFILE%/antigravity/skills/topview"
python -m pip install -e "%USERPROFILE%/antigravity/skills/topview"

# Manual install (Node)
git clone https://github.com/topviewai/skill.git "%USERPROFILE%/antigravity/skills/topview"
cd "%USERPROFILE%/antigravity/skills/topview"
npm install

# Login flow (example prompt)
Generate a short video of a dancing avatar.
```

---

**You now have a complete local installation guide and login‑authorization workflow for the Topview MCP.** Feel free to ask if you need help with a specific agent configuration or with running the optional Docker container.

---

*Generated by Antigravity – your AI coding partner.*
