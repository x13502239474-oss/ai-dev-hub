import { XMLParser } from 'fast-xml-parser';

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  trimValues: true,
  parseTagValue: false,
});

function asArray(value) {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function extractText(val) {
  if (!val) return '';
  if (typeof val === 'string') return val;
  if (typeof val === 'object') {
    if (typeof val['#text'] === 'string') return val['#text'];
    if (typeof val['@_href'] === 'string') return val['@_href'];
  }
  return String(val);
}

function extractAtomLink(links) {
  const list = asArray(links);
  const alt = list.find((l) => l && (l['@_rel'] === 'alternate' || !l['@_rel']));
  const chosen = alt || list[0];
  if (!chosen) return '';
  return typeof chosen === 'string' ? chosen : chosen['@_href'] || '';
}

export function parseFeedXml(xmlText) {
  if (!xmlText || typeof xmlText !== 'string') return [];
  const doc = parser.parse(xmlText);

  // RSS 2.0
  if (doc?.rss?.channel) {
    const items = asArray(doc.rss.channel.item);
    return items.map((item) => ({
      id: extractText(item.guid) || extractText(item.link),
      title: extractText(item.title),
      url: extractText(item.link),
      author: extractText(item['dc:creator']) || extractText(item.author) || null,
      summary: extractText(item.description) || extractText(item['content:encoded']) || '',
      publishedAt: extractText(item.pubDate) || extractText(item['dc:date']) || null,
      categories: asArray(item.category).map(extractText).filter(Boolean),
    }));
  }

  // Atom 1.0
  if (doc?.feed) {
    const entries = asArray(doc.feed.entry);
    return entries.map((entry) => ({
      id: extractText(entry.id) || extractAtomLink(entry.link),
      title: extractText(entry.title),
      url: extractAtomLink(entry.link),
      author: extractText(entry.author?.name) || extractText(entry.author) || null,
      summary: extractText(entry.summary) || extractText(entry.content) || '',
      publishedAt: extractText(entry.published) || extractText(entry.updated) || null,
      categories: asArray(entry.category)
        .map((c) => (typeof c === 'string' ? c : c?.['@_term'] || c?.['@_label'] || ''))
        .filter(Boolean),
      views: entry.views ?? null,
      diggs: entry.diggs ?? null,
      comments: entry.comments ?? entry['thr:total'] ?? null,
    }));
  }

  return [];
}
