// Pure functions for the self-updating "By the numbers" block in README.md.
// No network, no file access: update-numbers.mjs fetches the sources and calls these.
// Every line links to the published data it was counted from.

export const START = '<!-- numbers:start -->';
export const END = '<!-- numbers:end -->';

const fmt = (n) => Number(n).toLocaleString('en-US');
export const longDate = (iso) => new Date(`${iso.slice(0, 10)}T12:00:00Z`)
  .toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });

export function parseCSV(text) {
  const rows = []; let row = [], field = '', q = false;
  text = String(text).replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { field += '"'; i++; } else if (c === '"') q = false; else field += c; continue; }
    if (c === '"') q = true; else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; } else if (c !== '\r') field += c;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.some((v) => v !== ''));
  return head ? body.map((r) => Object.fromEntries(head.map((h, k) => [h, r[k] ?? '']))) : [];
}

// Each builder returns one markdown line (without the trailing key comment), or null if the data is unusable.
export const builders = {
  tools(html) {
    const n = (String(html).match(/class="card-badge">[^<]*\bLive Tool\b[^<]*</g) || []).length;
    return n ? `**${n} live tools**, all free and open source ([portfolio](https://meyeringn.github.io/))` : null;
  },
  accessibility(json) {
    if (!json || !json.pages) return null;
    return `**${json.passed} of ${json.pages}** pages passed the latest automated accessibility check (WCAG 2.2 A and AA, phone and desktop), on ${longDate(json.checked_utc)} ([report card](https://meyeringn.github.io/accessibility/))`;
  },
  elevators(csv) {
    const rows = parseCSV(csv);
    if (!rows.length || !('status' in rows[0])) return null;
    const open = rows.filter((r) => r.status === 'open').length;
    const first = rows.map((r) => r.first_seen_utc).filter(Boolean).sort()[0];
    return `**${fmt(rows.length)} SEPTA elevator outages** logged since ${longDate(first)}, **${open}** out at the last check ([Elevator Watch](https://meyeringn.github.io/uplift-transit/elevator-watch/))`;
  },
  meetings(json) {
    if (!json || !Array.isArray(json.bodies) || !json.bodies.length) return null;
    let met = 0, audited = 0;
    for (const b of json.bodies) for (const f of Object.values(b.findings || {})) {
      if (f.status === 'notyet') continue;
      audited++; if (f.status === 'met') met++;
    }
    return `**${json.bodies.length} public bodies** checked for meeting access: **${met} of ${audited}** practice checks documented as met, as of ${longDate(json.checked)} ([Open Door Index](https://meyeringn.github.io/open-door-index/))`;
  },
  tracts(json) {
    if (!json || !json.tracts) return null;
    const t = Object.values(json.tracts).filter((x) => x.score != null);
    const critical = t.filter((x) => x.tier === 'Critical').length;
    return `**${fmt(t.length)} census tracts** scored for climate burden, **${fmt(critical)}** of them Critical ([Climate Burden Index](https://meyeringn.github.io/climate-burden-index/))`;
  },
  model(json) {
    const t = json?.primary?.test, sp = json?.primary?.split?.test;
    if (!t || !sp) return null;
    return `UpLift tested on **${fmt(sp.rows)}** real MTA elevator and escalator months it never saw: AUC-ROC **${t.model.auc_roc.toFixed(3)}**, against ${t.past_year.auc_roc.toFixed(3)} for the best no-model rule ([UpLift](https://github.com/meyeringn/uplift-transit))`;
  },
};
export const ORDER = ['tools', 'accessibility', 'elevators', 'meetings', 'tracts', 'model'];

// Lines from the current README block, by key, so a source that fails this week keeps last week's line.
export function previousLines(readme) {
  const block = String(readme).split(START)[1]?.split(END)[0] || '';
  const out = {};
  for (const m of block.matchAll(/^- (.*) <!-- n:(\w+) -->$/gm)) out[m[2]] = m[1];
  return out;
}

export function renderBlock(lines, todayIso) {
  const items = ORDER.filter((k) => lines[k]).map((k) => `- ${lines[k]} <!-- n:${k} -->`);
  return `${START}
### 📊 By the numbers

*Counted automatically every Monday from each tool's published data. Last updated ${longDate(todayIso)}.*

${items.join('\n')}
${END}`;
}

export function updateReadme(readme, lines, todayIso) {
  if (!readme.includes(START) || !readme.includes(END)) throw new Error('README is missing the numbers markers');
  const re = new RegExp(`${START}[\\s\\S]*?${END}`);
  let out = readme.replace(re, renderBlock(lines, todayIso));
  const tools = /\*\*(\d+) live tools\*\*/.exec(lines.tools || '');
  if (tools) out = out.replace(/(\*\*At a glance:\*\* )\d+( live tools)/, `$1${tools[1]}$2`);
  return out;
}

// Same content apart from the "Last updated" date? Then there's nothing worth committing.
export const sameNumbers = (a, b) => a.replace(/Last updated [^.]+\./, '') === b.replace(/Last updated [^.]+\./, '');
