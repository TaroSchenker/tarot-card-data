# Migrating from the Retired Heroku `rws-cards-api`

Many older tarot tutorials and student projects point to `https://rws-cards-api.herokuapp.com/api/v1/cards`, which stopped working when Heroku retired its free tier.

You can switch to Taro's Tarot open API (`https://tarostarot.com/api/tarot-card-data`) with **no API key**, **open CORS**, **CDN caching**, and **public-domain 1909 Rider-Waite-Smith card images** included on every card.

## Endpoint Mapping

| Legacy `rws-cards-api` | Taro's Tarot Open API |
| --- | --- |
| `GET /api/v1/cards` | `GET https://tarostarot.com/api/tarot-card-data/cards` |
| `GET /api/v1/cards/random?n=1` | `GET https://tarostarot.com/api/tarot-card-data/random` |
| `GET /api/v1/cards/search?type=major` | `GET https://tarostarot.com/api/tarot-card-data/cards?arcana=major` |
| `GET /api/v1/cards/search?suit=cups` | `GET https://tarostarot.com/api/tarot-card-data/cards?suit=cups` |
| `GET /api/v1/cards/{name_short}` | `GET https://tarostarot.com/api/tarot-card-data/cards/{id}` (e.g. `the-fool`, `ace-of-cups`) |

## Field Mapping

| Legacy field | Taro's Tarot field |
| --- | --- |
| `name` | `name` |
| `name_short` | `id` (slug, e.g. `the-fool`) |
| `value_int` | `number` |
| `type` (`major`/`minor`) | `arcana` (`major`/`minor`) |
| `suit` | `suit` (`wands`, `cups`, `swords`, `pentacles`, or `null`) |
| `meaning_up` | `upright` |
| `meaning_rev` | `reversed` |
| *(none — had to host your own images)* | `image` (public-domain 1909 WebP on `cdn.tarostarot.com`) |
| *(none)* | `keywords`, `yes_no`, `element`, `astrology`, `url` |

*Data licence: CC BY 4.0 — credit [Taro's Tarot](https://tarostarot.com/tarot-card-data). Images: 1909 Rider-Waite-Smith scans, public domain.*
