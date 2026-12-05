<%*
/**
 * Obsidian Templater snippet: insert a random tarot pull (with 1909 card image,
 * upright/reversed meaning, keywords, and yes/no) into your Daily Note.
 * Requires the community Templater plugin. Zero API keys.
 * Data: https://tarostarot.com/tarot-card-data (CC BY 4.0)
 */
const res = await fetch("https://tarostarot.com/api/tarot-card-data/random");
const data = await res.json();
const { card, orientation, meaning, yes_no } = data;
const label = orientation === "reversed" ? `${card.name} (Reversed)` : card.name;
%>
## Daily Tarot Pull: <% label %>

![<% card.name %>](<% card.image %>)

- **Orientation:** <% orientation %>
- **Meaning:** <% meaning %>
- **Keywords:** <% card.keywords.join(", ") %>
- **Yes / No:** <% yes_no %> (<% card.yes_no.summary %>)
- **Element:** <% card.element %>
- **Full guide:** [<% card.name %>](<% card.url %>)

*Card data by [Taro's Tarot](https://tarostarot.com/tarot-card-data) (CC BY 4.0).*
