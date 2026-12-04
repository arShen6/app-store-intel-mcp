# app-store-intel-mcp

**Google Play & Apple App Store B2B Leads + Multi-Country Review Pain-Point MCP Server & CLI** for Claude Desktop, Cursor, Windsurf, Claude Code, and AI agents.

Harvest verified **Google Play developer emails, legal business entities, phones, exact installs & IAP ranges**, break **Apple's 500-review/country RSS limit** via multi-country polling, and generate **1–2★ version-crash & churn pain digests** — zero proxies, zero LLM tokens. Powered by [`vayneshen/app-store-google-play-leads-reviews`](https://apify.com/vayneshen/app-store-google-play-leads-reviews) on Apify.

## Quick Start (Claude Desktop / Cursor / Claude Code)

Get a free `$5/mo` Apify API token at [Apify Integrations](https://console.apify.com/settings/integrations), then add to your MCP config:

```json
{
  "mcpServers": {
    "app-store-intel-mcp": {
      "command": "npx",
      "args": ["-y", "app-store-intel-mcp"],
      "env": {
        "APIFY_TOKEN": "apify_api_YOUR_TOKEN_HERE"
      }
    }
  }
}
```

## CLI Usage

```bash
# Preview sample developer leads & pain digest (no token required)
npx -y app-store-intel-mcp --sample

# Discover verified Android publisher emails by keyword
APIFY_TOKEN=your_token npx -y app-store-intel-mcp --live --query "ai note taker"
```

## Available MCP Tools

| Tool | Description |
| :--- | :--- |
| `scrape_app_developer_leads` | Discover apps by keyword or URL/ID and return developer email, phone, legal name, domain, exact installs & IAP range. |
| `analyze_app_review_pain_points` | Multi-country iOS & Google Play 1–2★ reviews + deterministic crash/billing/churn tags & per-app `pain_digest`. |
| `enrich_developer_domains` | Pipe `developerDomain` into `vayneshen/b2b-domain-contact-tech-enricher` for LinkedIn, extra role emails & 65+ tech signals. |
| `get_sample_app_intel` | Free no-token schema & sample preview. |

## Links

- **Hosted Apify Actor**: [App Store & Google Play Scraper — Leads & Review Intel](https://apify.com/vayneshen/app-store-google-play-leads-reviews)
- **Domain Contact & Tech Enricher**: [Contact Details & Email Scraper](https://apify.com/vayneshen/b2b-domain-contact-tech-enricher)
- **Sample Dataset**: [Hugging Face](https://huggingface.co/datasets/vayneshen/mobile-app-publishers-leads-and-review-pain-points) · [Kaggle](https://www.kaggle.com/datasets/vayneshen/mobile-app-publishers-leads-and-review-pain-points)
