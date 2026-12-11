import { test } from 'node:test';
import assert from 'node:assert/strict';
import { builders, previousLines, updateReadme, sameNumbers, START, END, longDate } from '../scripts/numbers.mjs';

test('counts Live Tool badges only', () => {
  const html = '<span class="card-badge">Live Tool</span><span class="card-badge">ML Model</span><span class="card-badge">Live Tool</span><span class="card-badge">New · Live Tool</span>';
  assert.match(builders.tools(html), /^\*\*3 live tools\*\*/);
  assert.equal(builders.tools('<p>nothing</p>'), null);
});

test('elevator outages: total, open now, first date', () => {
  const csv = 'outage_id,first_seen_utc,status\na,2026-11-30T05:36:00Z,resolved\nb,2026-12-02T01:00:00Z,open\nc,2026-12-03T01:00:00Z,open\n';
  const line = builders.elevators(csv);
  assert.match(line, /\*\*3 SEPTA elevator outages\*\* logged since November 30, 2026, \*\*2\*\* out/);
});

test('meetings: not-yet-audited checks are left out of the total', () => {
  const j = { checked: '2026-11-25', bodies: [
    { findings: { a: { status: 'met' }, b: { status: 'notfound' }, c: { status: 'notyet' } } },
    { findings: { a: { status: 'partial' }, b: { status: 'met' } } }] };
  assert.match(builders.meetings(j), /\*\*2 public bodies\*\*.*\*\*2 of 4\*\*/);
});

test('tracts: unscored tracts are not counted', () => {
  const j = { tracts: { a: { score: 90, tier: 'Critical' }, b: { score: null, tier: null }, c: { score: 40, tier: 'Lower' } } };
  assert.match(builders.tracts(j), /\*\*2 census tracts\*\*.*\*\*1\*\* of them Critical/);
});

test('bad data gives null, not a made-up number', () => {
  assert.equal(builders.accessibility({}), null);
  assert.equal(builders.model({}), null);
  assert.equal(builders.elevators(''), null);
  assert.equal(builders.meetings({ bodies: [] }), null);
});

test('a failed source keeps last week\'s line', () => {
  const readme = `x\n${START}\n- old tools line <!-- n:tools -->\n- old model line <!-- n:model -->\n${END}\ny`;
  assert.deepEqual(previousLines(readme), { tools: 'old tools line', model: 'old model line' });
});

test('updateReadme rewrites only the block and the At a glance count', () => {
  const readme = `**At a glance:** 16 live tools · more\n\n${START}\nold\n${END}\n\nKeep me.`;
  const out = updateReadme(readme, { tools: '**18 live tools**, all free' }, '2026-12-14');
  assert.match(out, /\*\*At a glance:\*\* 18 live tools · more/);
  assert.match(out, /Last updated December 14, 2026\./);
  assert.match(out, /- \*\*18 live tools\*\*, all free <!-- n:tools -->/);
  assert.match(out, /Keep me\.$/);
  assert.throws(() => updateReadme('no markers', {}, '2026-12-14'));
});

test('a new date alone is not a change worth committing', () => {
  const a = updateReadme(`${START}\n${END}`, { tools: '**1 live tools**' }, '2026-12-14');
  const b = updateReadme(`${START}\n${END}`, { tools: '**1 live tools**' }, '2026-12-21');
  assert.ok(sameNumbers(a, b));
  assert.equal(longDate('2026-12-01T03:00:00Z'), 'December 1, 2026');
});
