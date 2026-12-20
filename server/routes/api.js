const express = require('express');
const agent = require('../services/agent');
const repo = require('../repo/callRepo');
const { TOPICS } = require('../services/topics');
const context = require('../../config/meera-context.json');
const router = express.Router();
const LANGS = ['hn', 'hi', 'en'];

// tiny in-memory per-IP limiter (see README for the 1,000-user version)
const hits = new Map();
router.use((req, res, next) => {
  const k = req.ip, now = Date.now(), a = (hits.get(k) || []).filter(t => now - t < 60e3);
  if (a.length >= 40) return res.status(429).json({ error: 'busy' });
  a.push(now); hits.set(k, a); next();
});
const pin = (req, res, next) => (req.get('x-pin') === (process.env.DASHBOARD_PIN || 'change-me') ? next() : res.status(401).json({ error: 'pin' }));
const bad = (res, m) => res.status(400).json({ error: m });

router.get('/topics', (req, res) => res.json({ topics: TOPICS.map(t => ({ id: t.id, label: t.label })), parents: Object.entries(context.parents).map(([id, p]) => ({ id, label: p.label })) }));

router.post('/call/start', (req, res) => {
  const { who, topic, lang } = req.body || {};
  if (!context.parents[who] || !TOPICS.some(t => t.id === topic) || !LANGS.includes(lang)) return bad(res, 'invalid');
  const { call, reply, greetingOnly } = agent.start({ who, topic, lang });
  res.json({ id: call.id, reply, greetingOnly });
});
router.post('/call/:id/turn', async (req, res) => {
  const call = agent.get(req.params.id), text = String(req.body?.text || '').trim();
  if (!call || call.done) return bad(res, 'call');
  if (!text || text.length > 500) return bad(res, 'text');
  try {
    const r = await agent.turn(call, text);
    if (r.done || r.urgent) await saveCard(call);
    res.json(r);
  } catch (e) { console.error(e); res.json({ reply: '...', urgent: false, done: false, usedFallback: true }); }
});
router.post('/call/:id/end', async (req, res) => {
  const call = agent.get(req.params.id); if (!call) return bad(res, 'call');
  call.done = true; await saveCard(call); res.json({ ok: true });
});
async function saveCard(call) {
  const had = !!call.card, card = await agent.finalize(call);
  if (!had) await repo.save(card); else if (call.urgent && card.urgency !== 'URGENT') await repo.update(card.id, { urgency: 'URGENT' });
}
router.post('/callback', async (req, res) => {
  if (!context.parents[req.body?.who]) return bad(res, 'invalid');
  await repo.save(agent.callbackRequest({ who: req.body.who })); res.json({ ok: true });
});
router.get('/cards', pin, (req, res) => res.json({ cards: repo.list(), llm: require('../services/llm').enabled() }));
router.post('/cards/:id/resolve', pin, async (req, res) => { await repo.update(req.params.id, { resolved: !!req.body?.resolved }); res.json({ ok: true }); });
module.exports = router;
