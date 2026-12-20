const crypto = require('crypto');
const { byId } = require('./topics');
const safety = require('./safety');
const fallback = require('./fallback');
const prompts = require('./prompts');
const llmDefault = require('./llm');
const context = require('../../config/meera-context.json');

const MAX_PARENT_TURNS = 14;
const GOODBYE = /\b(bye|good\s*night|rakhti\s*hoon|rakhta\s*hoon|rakhti\s*hu|chalo\s*theek|theek\s*hai\s*chalo|chalte\s*hain|alvida|phone\s*rakh|that'?s\s*all)\b|रखती\s*हूँ|रखता\s*हूँ|रखती\s*हूं|चलो\s*ठीक|ठीक\s*है\s*चलो|चलते\s*हैं|बाय|अलविदा/i;
const REPEAT = /phir\s*se\s*bolo|dobara\s*bolo|repeat|say\s*again|फिर\s*से\s*बोल|दोबारा\s*बोल/i;

const GREET = {
  hn: p => `Namaste ${p}! Main Meera ki taraf se baat kar rahi hoon, wo abhi busy hai. Aap jo bologe main usse bata dungi.`,
  hi: p => `नमस्ते ${p}! मैं मीरा की तरफ़ से बात कर रही हूँ, वो अभी व्यस्त है। आप जो बोलोगे मैं उसे बता दूँगी।`,
  en: p => `Namaste ${p}! I am speaking on Meera's behalf, she is busy right now. I will tell her everything you say.`
};
const BYE = {
  hn: p => `Theek hai ${p}, apna khayal rakhna. Main Meera ko sab bata dungi. Bye!`,
  hi: p => `ठीक है ${p}, अपना ख़्याल रखना। मैं मीरा को सब बता दूँगी। बाय!`,
  en: p => `Okay ${p}, take care. I will tell Meera everything. Bye!`
};
const calls = new Map();
setInterval(() => { for (const [k, c] of calls) if (Date.now() - c.started > 3600e3) calls.delete(k); }, 600e3).unref();

function start({ who, topic, lang }) {
  const p = context.parents[who].label;
  const first = byId[topic].open[lang];
  const call = { id: crypto.randomUUID(), who, topic, lang, started: Date.now(), parentTurns: 0, urgent: false, urgentKind: null, done: false, turns: [], usedFallback: false };
  const greeting = GREET[lang](p), text = `${greeting} ${first}`;
  call.turns.push({ role: 'agent', text });
  calls.set(call.id, call);
  return { call, reply: text, greetingOnly: greeting };
}

// Server, not the model, decides when a call ends: parent says goodbye, or hard cap.
const isDone = (call, text) => GOODBYE.test(text) || call.parentTurns >= MAX_PARENT_TURNS;

async function turn(call, text, llm = llmDefault) {
  const p = context.parents[call.who].label;
  call.parentTurns++; call.turns.push({ role: 'parent', text });
  const s = safety.check(text, call.lang);
  let reply, urgent = false;
  if (s.urgent) { reply = s.reply; call.urgent = urgent = true; call.urgentKind = s.kind; }
  else if (isDone(call, text)) { reply = BYE[call.lang](p); call.done = true; }
  else if (REPEAT.test(text)) { reply = [...call.turns].reverse().find(t => t.role === 'agent')?.text; }
  else {
    try {
      if (!llm.enabled()) throw new Error('no key');
      reply = await llm.chat(prompts.system({ who: call.who, topic: call.topic, lang: call.lang, context }), call.turns);
    } catch (e) {
      console.warn('[agent] LLM failed, using fallback:', e.message);
      call.usedFallback = true; reply = fallback.reply(text, call.lang, call.parentTurns);
    }
  }
  call.turns.push({ role: 'agent', text: reply });
  return { reply, urgent, done: call.done, usedFallback: call.usedFallback };
}

const asks = turns => turns.filter(t => t.role === 'parent' && /\?|kab|kya|kyun|kaise|कब|क्या|क्यों|कैसे|when|what|why|how/i.test(t.text)).map(t => t.text).slice(0, 4);
const MOOD = [[/pareshan|tension|dukh|rona|परेशान|टेंशन|worried|upset|sad/i, 'worried'], [/gussa|jhagda|झगड़ा|गुस्सा|angry|fight/i, 'upset'], [/khush|badhiya|mubarak|खुश|बधाई|happy|great|good news/i, 'happy']];
function heuristicCard(call) {
  const said = call.turns.filter(t => t.role === 'parent').map(t => t.text);
  const all = said.join(' ');
  const mood = (MOOD.find(([r]) => r.test(all)) || [0, 'warm'])[1];
  const flag = byId[call.topic].flag || 'normal';
  return {
    summary: said.length ? said.slice(0, 3).map(s => s.slice(0, 140)) : ['Parent opened the call but said nothing.'],
    mood, asks: asks(call.turns), openQuestions: asks(call.turns),
    urgency: call.urgent ? 'URGENT' : flag, callbackTime: context.callbackWindow
  };
}
function whatsapp(call, card) {
  const p = context.parents[call.who];
  const t = card.urgency === 'URGENT' ? `${p.label}, main abhi call kar rahi hoon. Please phone uthana.`
    : `${p.label}, aapki baat mujhe mil gayi (${byId[call.topic].label.hn}). Main ${card.callbackTime} call karti hoon. Tab tak khayal rakhna.`;
  return `https://wa.me/${(p.phone || '').replace(/\D/g, '')}?text=${encodeURIComponent(t)}`;
}
async function finalize(call, llm = llmDefault) {
  if (call.card) return call.card;
  let c = heuristicCard(call);
  if (llm.enabled() && call.parentTurns > 0 && !call.usedFallback) {
    try {
      const j = await llm.json(prompts.CARD, `Topic: ${byId[call.topic].label.en}. Transcript:\n` + call.turns.map(t => `${t.role}: ${t.text}`).join('\n'));
      const ok = x => Array.isArray(x) ? x.map(String).slice(0, 5) : [];
      c = { summary: ok(j.summary).slice(0, 3), mood: ['warm', 'worried', 'upset', 'happy'].includes(j.mood) ? j.mood : c.mood,
        asks: ok(j.asks), openQuestions: ok(j.openQuestions), urgency: ['normal', 'call today', 'URGENT'].includes(j.urgency) ? j.urgency : c.urgency, callbackTime: String(j.callbackTime || c.callbackTime).slice(0, 60) };
      if (!c.summary.length) c.summary = heuristicCard(call).summary;
      if (call.urgent) c.urgency = 'URGENT'; // safety layer always wins
    } catch (e) { console.warn('[agent] card LLM failed, using heuristics:', e.message); }
  }
  call.card = { id: call.id, at: new Date().toISOString(), who: context.parents[call.who].label, topic: byId[call.topic].label.en, lang: call.lang,
    ...c, resolved: false, usedFallback: call.usedFallback, transcript: call.turns, whatsapp: null };
  call.card.whatsapp = whatsapp(call, c);
  return call.card;
}
function callbackRequest({ who }) {
  const p = context.parents[who];
  const card = { id: crypto.randomUUID(), at: new Date().toISOString(), who: p.label, topic: 'Callback request', lang: '-', summary: [`${p.label} pressed "Meera ko call karwao".`], mood: 'warm', asks: ['Please call back'], openQuestions: [], urgency: 'call today', callbackTime: 'as soon as free', resolved: false, transcript: [] };
  card.whatsapp = `https://wa.me/${(p.phone || '').replace(/\D/g, '')}?text=${encodeURIComponent(`${p.label}, main free hote hi call karti hoon.`)}`;
  return card;
}
module.exports = { start, turn, finalize, callbackRequest, get: id => calls.get(id), isDone, GOODBYE };
