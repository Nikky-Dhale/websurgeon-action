# 🩺 WebSurgeon — AI-Readiness (GEO) & Security Audit

**Is your website invisible to ChatGPT, Perplexity, and Google Gemini?**  
WebSurgeon scans any website in seconds for **AI-Readiness (GEO)**, `/llms.txt`, AI crawler blocks (`GPTBot`, `PerplexityBot`, `ClaudeBot`, `Google-Extended`), structured `JSON-LD`, and **exposed API secrets** — right from your **Terminal**, **GitHub Actions**, or **README Badge**.

All errors are shown instantly. **One-click auto-fixes** happen on **[websurgeon.tech](https://websurgeon.tech)**.

---

## ⚡ 1. Run in Terminal (Zero Install)

```bash
npx websurgeon https://yoursite.com
```

---

## 🤖 2. Add to GitHub Actions (Auto-Audit Every PR)

Create `.github/workflows/websurgeon.yml`:

```yaml
name: WebSurgeon Audit
on:
  push:
    branches: [main]
  pull_request:

jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - name: Run WebSurgeon AI-Readiness Audit
        uses: Nikisha-Technologies/websurgeon-action@v1
        with:
          url: https://yoursite.com
```

---

## 🏷️ 3. Add a Live Score Badge to Your README

```markdown
[![WebSurgeon AI-Readiness](https://img.shields.io/badge/WebSurgeon-AI%20Readiness%20Audit-00d4aa?style=for-the-badge)](https://websurgeon.tech)
```

---

## 🔍 What WebSurgeon Checks

| Check | Why It Matters |
| :--- | :--- |
| **`/llms.txt`** | Helps ChatGPT, Claude & Perplexity understand and cite your site |
| **AI Crawler Access** | Detects if `GPTBot`, `PerplexityBot`, `ClaudeBot`, or `Google-Extended` are blocked |
| **Exposed Secrets** | Catches leaked API keys (`sk_live_`, `AIza`, `AKIA`) in public HTML |
| **JSON-LD & Canonical** | Ensures AI search engines index your canonical pages accurately |
| **`/robots.txt` & `/sitemap.xml`** | Validates core crawlability and indexation |

---

Built by **[Nikisha Technologies](https://websurgeon.tech)** • Fix all detected issues at **[websurgeon.tech](https://websurgeon.tech)**
