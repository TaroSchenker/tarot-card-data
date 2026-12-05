/**
 * Zero-dependency Discord daily tarot draw poster (Node 18+).
 * Posts a random card (with its public-domain 1909 Rider-Waite-Smith image)
 * to any Discord channel webhook. No API key required.
 *
 * Usage:
 *   DISCORD_WEBHOOK_URL="https://discord.com/api/webhooks/..." node bot.mjs
 *   DISCORD_WEBHOOK_URL="..." ALLOW_REVERSED=false node bot.mjs
 */

const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
if (!webhookUrl) {
  console.error('Set DISCORD_WEBHOOK_URL first.');
  process.exit(1);
}

const allowReversed = process.env.ALLOW_REVERSED !== 'false';
const apiUrl = allowReversed
  ? 'https://tarostarot.com/api/tarot-card-data/random'
  : 'https://tarostarot.com/api/tarot-card-data/random?reversed=false';

const res = await fetch(apiUrl);
if (!res.ok) throw new Error(`Tarot API error: ${res.status}`);
const { card, orientation, meaning, yes_no } = await res.json();

const title = orientation === 'reversed' ? `${card.name} (Reversed)` : card.name;
const payload = {
  embeds: [
    {
      title,
      url: card.url,
      description: meaning,
      color: orientation === 'reversed' ? 0x6b4c7a : 0x43538a,
      thumbnail: { url: card.image },
      fields: [
        { name: 'Keywords', value: card.keywords.slice(0, 4).join(' · '), inline: true },
        { name: 'Yes / No', value: yes_no.toUpperCase(), inline: true },
        { name: 'Element', value: card.element, inline: true },
      ],
      footer: { text: "Tarot card data by Taro's Tarot (CC BY 4.0) · tarostarot.com/tarot-card-data" },
    },
  ],
};

const post = await fetch(webhookUrl, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(payload),
});
if (!post.ok) throw new Error(`Discord webhook error: ${post.status}`);
console.log(`Posted ${title} to Discord.`);
