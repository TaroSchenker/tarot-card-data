# Discord Daily Tarot Webhook Bot (Zero Dependencies)

Posts a drawn tarot card with its upright or reversed meaning, keywords, yes/no verdict, and public-domain 1909 Rider-Waite-Smith image to a Discord channel via webhook.

## Setup (2 minutes)

1. In Discord, open **Channel Settings → Integrations → Webhooks → New Webhook** and copy the webhook URL.
2. Run with Node 18+:

```bash
DISCORD_WEBHOOK_URL="https://discord.com/api/webhooks/..." node bot.mjs
```

3. For upright-only draws:

```bash
DISCORD_WEBHOOK_URL="https://discord.com/api/webhooks/..." ALLOW_REVERSED=false node bot.mjs
```

Schedule it daily with `cron` or a GitHub Actions workflow (`schedule: - cron: "0 13 * * *"`).

*Data licence: CC BY 4.0 — credit [Taro's Tarot](https://tarostarot.com/tarot-card-data).*
