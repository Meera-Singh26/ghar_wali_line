const test = require('node:test'), assert = require('node:assert');
const safety = require('../server/services/safety'), fallback = require('../server/services/fallback'), agent = require('../server/services/agent'), { toContents } = require('../server/services/llm');

test('safety: English, Roman Hindi and Devanagari emergencies', () => {
  for (const t of ['papa ko chest pain hai', 'papa ko seene mein dard hai', 'पापा को सीने में दर्द है', 'woh behosh ho gaye'])
    assert.equal(safety.check(t).kind, 'medical', t);
  assert.equal(safety.check('mujhe khudkushi ka mann hai').kind, 'selfharm');
  assert.match(safety.check('chest pain', 'en').reply, /112/);
  assert.equal(safety.check('aaj dinner mein roti banayi').urgent, false);
});
test('fallback never repeats the same line on consecutive turns', () => {
  for (const l of ['hn', 'hi', 'en']) { const a = fallback.reply('theek hai', l, 1), b = fallback.reply('theek hai', l, 2); assert.notEqual(a, b); }
});
test('gemini history starts with a user turn', () => {
  assert.equal(toContents([{ role: 'agent', text: 'Namaste' }, { role: 'parent', text: 'hi' }])[0].role, 'user');
});
test('server decides end of call: only goodbye or cap', async () => {
  const off = { enabled: () => false };
  const { call } = agent.start({ who: 'mummy', topic: 'food', lang: 'hn' });
  assert.match(call.turns[0].text, /Meera ki taraf se/);
  for (let i = 0; i < 4; i++) assert.equal((await agent.turn(call, 'aaj kuch khaas nahi', off)).done, false);
  assert.equal((await agent.turn(call, 'theek hai chalo bye', off)).done, true);
});
test('emergency flags card URGENT even without LLM', async () => {
  const off = { enabled: () => false };
  const { call } = agent.start({ who: 'papa', topic: 'personal', lang: 'hn' });
  const r = await agent.turn(call, 'seene mein dard hai', off);
  assert.equal(r.urgent, true);
  assert.equal((await agent.finalize(call, off)).urgency, 'URGENT');
});
