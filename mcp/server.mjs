#!/usr/bin/env node
/**
 * Zero-dependency local stdio MCP server for Taro's Tarot 78-card dataset.
 * Reads the bundled tarot-cards.json offline (no network, no API key).
 *
 * Remote HTTP endpoint (no install): https://tarostarot.com/api/tarot-card-data/mcp
 * Docs & licence (CC BY 4.0):        https://tarostarot.com/tarot-card-data
 */

import fs from 'node:fs';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataPath = path.resolve(__dirname, '../tarot-cards.json');
const dataset = JSON.parse(fs.readFileSync(dataPath, 'utf8'));
const CARDS = dataset.cards;

const META = {
  version: dataset.version,
  source: dataset.source,
  license: dataset.license,
  license_url: dataset.license_url,
  attribution: dataset.attribution,
};

const PROTOCOL_VERSIONS = ['2025-03-26', '2024-11-05'];
const SERVER_INFO = { name: 'taros-tarot-card-data', version: dataset.version };

const FILTERS = {
  arcana: ['major', 'minor'],
  suit: ['wands', 'cups', 'swords', 'pentacles'],
  element: ['fire', 'water', 'air', 'earth'],
  yes_no: ['yes', 'no', 'maybe'],
};

const TOOLS = [
  {
    name: 'get_tarot_card',
    description:
      'Look up one Rider-Waite-Smith tarot card by slug id (e.g. "the-fool", "ace-of-cups") or name query (e.g. "Queen of Swords", "Tower", "3 of Cups"). Returns meanings, keywords, yes/no verdict, element, astrology, public-domain 1909 image URL, and full guide link.',
    inputSchema: {
      type: 'object',
      properties: {
        id: { type: 'string', description: 'Exact card slug id, such as "the-fool" or "ten-of-pentacles".' },
        query: { type: 'string', description: 'Card name or shorthand when the exact slug is unknown.' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'search_tarot_cards',
    description:
      'Filter the 78-card tarot deck by arcana, suit, element, upright yes/no verdict, or free-text keyword search.',
    inputSchema: {
      type: 'object',
      properties: {
        arcana: { type: 'string', enum: FILTERS.arcana },
        suit: { type: 'string', enum: FILTERS.suit },
        element: { type: 'string', enum: FILTERS.element },
        yes_no: { type: 'string', enum: FILTERS.yes_no },
        query: { type: 'string', description: 'Case-insensitive text match across name, keywords, and meanings.' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'draw_tarot_cards',
    description:
      'Draw 1 to 10 unique tarot cards without replacement, with upright or reversed orientation, active meaning, yes/no answer, and 1909 public-domain image URL.',
    inputSchema: {
      type: 'object',
      properties: {
        count: { type: 'integer', minimum: 1, maximum: 10, default: 1 },
        allow_reversed: { type: 'boolean', default: true },
        arcana: { type: 'string', enum: FILTERS.arcana },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'get_daily_tarot_card',
    description:
      "Get the deterministic UTC Tarot Card of the Day (matching Taro's Tarot's site and daily card embed).",
    inputSchema: {
      type: 'object',
      properties: {
        date: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$', description: 'Optional UTC date YYYY-MM-DD.' },
      },
      additionalProperties: false,
    },
  },
];

const RESOURCES = [
  {
    uri: 'tarot://cards',
    name: 'All 78 Tarot Cards (JSON)',
    description: 'Complete structured dataset of all 78 Rider-Waite-Smith tarot cards under CC BY 4.0.',
    mimeType: 'application/json',
  },
  {
    uri: 'tarot://license',
    name: 'Dataset Licence and 1909 Image Provenance',
    description: 'CC BY 4.0 attribution terms for the text data and public-domain provenance for the 1909 card scans.',
    mimeType: 'text/plain',
  },
];

const NUMBER_WORDS = {
  0: 'fool', 1: 'ace', 2: 'two', 3: 'three', 4: 'four',
  5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 10: 'ten',
};

function normalizeLookup(input) {
  return input
    .trim()
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .map((tok) => NUMBER_WORDS[tok] ?? tok)
    .join('-');
}

function findCard(id, query) {
  if (id) {
    const exact = CARDS.find((c) => c.id === id.trim().toLowerCase());
    if (exact) return exact;
  }
  const raw = (query ?? id ?? '').trim();
  if (!raw) return null;
  const norm = normalizeLookup(raw);
  const direct = CARDS.find((c) => c.id === norm || c.id === `the-${norm}`);
  if (direct) return direct;
  const lower = raw.toLowerCase();
  const byName = CARDS.find((c) => c.name.toLowerCase() === lower || c.name.toLowerCase() === `the ${lower}`);
  if (byName) return byName;
  const normSpaces = norm.replace(/-/g, ' ');
  return (
    CARDS.find(
      (c) =>
        c.id.includes(norm) ||
        c.name.toLowerCase().includes(lower) ||
        c.name.toLowerCase().includes(normSpaces),
    ) ?? null
  );
}

// Same hash as getDailyCard() on tarostarot.com and /embed/daily-card.js.
function cyrb53(str) {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507);
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507);
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}

function firstRandom(seed) {
  let t = (seed += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

function parseUtcDate(dateStr) {
  if (!dateStr) return new Date();
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const dt = new Date(Date.UTC(y, mo - 1, d, 12, 0, 0));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return dt;
}

function toolResult(payload, isError = false) {
  return {
    content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
    structuredContent: payload,
    ...(isError ? { isError: true } : {}),
  };
}

function callTool(name, args) {
  if (name === 'get_tarot_card') {
    const id = typeof args.id === 'string' ? args.id : undefined;
    const query = typeof args.query === 'string' ? args.query : undefined;
    if (!id && !query) return toolResult({ error: 'Provide "id" or "query".' }, true);
    const card = findCard(id, query);
    if (!card) return toolResult({ error: `No tarot card matched "${id ?? query}".` }, true);
    return toolResult({ ...META, card });
  }

  if (name === 'search_tarot_cards') {
    for (const key of Object.keys(FILTERS)) {
      const v = args[key];
      if (v !== undefined && (typeof v !== 'string' || !FILTERS[key].includes(v))) {
        return toolResult({ error: `${key} must be one of: ${FILTERS[key].join(', ')}.` }, true);
      }
    }
    let list = CARDS;
    if (typeof args.arcana === 'string') list = list.filter((c) => c.arcana === args.arcana);
    if (typeof args.suit === 'string') list = list.filter((c) => c.suit === args.suit);
    if (typeof args.element === 'string') list = list.filter((c) => c.element === args.element);
    if (typeof args.yes_no === 'string') list = list.filter((c) => c.yes_no.upright === args.yes_no);
    if (typeof args.query === 'string' && args.query.trim()) {
      const q = args.query.trim().toLowerCase();
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.id.includes(q) ||
          c.keywords.some((k) => k.toLowerCase().includes(q)) ||
          c.upright.toLowerCase().includes(q) ||
          c.reversed.toLowerCase().includes(q),
      );
    }
    return toolResult({ ...META, count: list.length, cards: list });
  }

  if (name === 'draw_tarot_cards') {
    const count = args.count === undefined ? 1 : Number(args.count);
    if (!Number.isInteger(count) || count < 1 || count > 10) {
      return toolResult({ error: 'count must be an integer between 1 and 10.' }, true);
    }
    const allowReversed = args.allow_reversed === undefined ? true : Boolean(args.allow_reversed);
    let pool = [...CARDS];
    if (args.arcana !== undefined) {
      if (typeof args.arcana !== 'string' || !FILTERS.arcana.includes(args.arcana)) {
        return toolResult({ error: 'arcana must be "major" or "minor".' }, true);
      }
      pool = pool.filter((c) => c.arcana === args.arcana);
    }
    const drawn = [];
    for (let i = 0; i < count; i++) {
      const [card] = pool.splice(Math.floor(Math.random() * pool.length), 1);
      const reversed = allowReversed ? Math.random() < 0.5 : false;
      drawn.push({
        position: i + 1,
        orientation: reversed ? 'reversed' : 'upright',
        meaning: reversed ? card.reversed : card.upright,
        yes_no: reversed ? card.yes_no.reversed : card.yes_no.upright,
        card,
      });
    }
    return toolResult({ ...META, count: drawn.length, cards: drawn });
  }

  if (name === 'get_daily_tarot_card') {
    const dt = parseUtcDate(typeof args.date === 'string' ? args.date : undefined);
    if (!dt) return toolResult({ error: 'date must be YYYY-MM-DD.' }, true);
    const key = dt.toISOString().slice(0, 10);
    const card = CARDS[Math.floor(firstRandom(cyrb53(`${key}tarot`)) * CARDS.length)];
    return toolResult({ ...META, date: key, card });
  }

  return toolResult({ error: `Unknown tool: ${name}` }, true);
}

function handle(msg) {
  if (!msg || typeof msg !== 'object' || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') {
    return { jsonrpc: '2.0', id: msg?.id ?? null, error: { code: -32600, message: 'Invalid request' } };
  }
  const id = msg.id ?? null;
  const params = msg.params && typeof msg.params === 'object' ? msg.params : {};
  if (msg.method === 'notifications/initialized' || msg.method === 'notifications/cancelled') return null;
  if (msg.method === 'initialize') {
    const reqVer = typeof params.protocolVersion === 'string' ? params.protocolVersion : PROTOCOL_VERSIONS[0];
    const protocolVersion = PROTOCOL_VERSIONS.includes(reqVer) ? reqVer : PROTOCOL_VERSIONS[0];
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion,
        capabilities: { tools: { listChanged: false }, resources: { subscribe: false, listChanged: false } },
        serverInfo: SERVER_INFO,
      },
    };
  }
  if (msg.method === 'ping') return { jsonrpc: '2.0', id, result: {} };
  if (msg.method === 'tools/list') return { jsonrpc: '2.0', id, result: { tools: TOOLS } };
  if (msg.method === 'tools/call') {
    return { jsonrpc: '2.0', id, result: callTool(String(params.name ?? ''), params.arguments ?? {}) };
  }
  if (msg.method === 'resources/list') return { jsonrpc: '2.0', id, result: { resources: RESOURCES } };
  if (msg.method === 'resources/read') {
    if (params.uri === 'tarot://cards') {
      return {
        jsonrpc: '2.0',
        id,
        result: { contents: [{ uri: params.uri, mimeType: 'application/json', text: JSON.stringify(dataset, null, 2) }] },
      };
    }
    if (params.uri === 'tarot://license') {
      const lic = fs.readFileSync(path.resolve(__dirname, '../LICENSE'), 'utf8');
      return { jsonrpc: '2.0', id, result: { contents: [{ uri: params.uri, mimeType: 'text/plain', text: lic }] } };
    }
    return { jsonrpc: '2.0', id, error: { code: -32002, message: `Resource not found: ${params.uri}` } };
  }
  if (msg.id === undefined) return null;
  return { jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${msg.method}` } };
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', (line) => {
  if (!line.trim()) return;
  let parsed;
  try {
    parsed = JSON.parse(line);
  } catch {
    process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }) + '\n');
    return;
  }
  const reply = handle(parsed);
  if (reply !== null) process.stdout.write(JSON.stringify(reply) + '\n');
});
