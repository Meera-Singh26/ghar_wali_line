const $ = id => document.getElementById(id);
const UI = {
  hn: { tag: 'Meera ki taraf se, aapke liye', who: 'Aap kaun ho?', topic: 'Kis baare mein baat karni hai?', start: 'Baat shuru karein', mic: 'Bolne ke liye diya dabao', listen: 'Sun rahi hoon... bol chuke ho toh dobara dabao', think: 'Soch rahi hoon...', speak: 'Bol rahi hoon...', again: 'Phir se suno', end: 'Call khatam', typed: 'Yahan likh bhi sakte ho', send: 'Bhejo', cb: 'Meera ko call karwao', cbok: 'Theek hai, Meera ko bata diya.', nomic: 'Mic nahi chal raha. Neeche likh ke bhejo.', oops: 'Thodi dikkat hui, phir se bolo.', done: 'Call khatam. Meera ko sab bata diya.', urgent: 'ZAROORI: abhi 112 par call karo' },
  hi: { tag: 'मीरा की तरफ़ से, आपके लिए', who: 'आप कौन हो?', topic: 'किस बारे में बात करनी है?', start: 'बात शुरू करें', mic: 'बोलने के लिए दीया दबाओ', listen: 'सुन रही हूँ... बोल चुके हो तो दोबारा दबाओ', think: 'सोच रही हूँ...', speak: 'बोल रही हूँ...', again: 'फिर से सुनो', end: 'कॉल ख़त्म', typed: 'यहाँ लिख भी सकते हो', send: 'भेजो', cb: 'मीरा को कॉल करवाओ', cbok: 'ठीक है, मीरा को बता दिया।', nomic: 'माइक नहीं चल रहा। नीचे लिखकर भेजो।', oops: 'थोड़ी दिक्कत हुई, फिर से बोलो।', done: 'कॉल ख़त्म। मीरा को सब बता दिया।', urgent: 'ज़रूरी: अभी 112 पर कॉल करो' },
  en: { tag: 'On Meera\'s behalf, for you', who: 'Who are you?', topic: 'What would you like to talk about?', start: 'Start talking', mic: 'Tap the diya to speak', listen: 'Listening... tap again when you are done', think: 'Thinking...', speak: 'Speaking...', again: 'Hear again', end: 'End call', typed: 'You can also type here', send: 'Send', cb: 'Ask Meera to call me', cbok: 'Done, I have told Meera.', nomic: 'Mic is not working. Please type below.', oops: 'Something went wrong, please say that again.', done: 'Call ended. I have told Meera everything.', urgent: 'URGENT: call 112 now' }
};
const SPEECH = { hn: 'hi-IN', hi: 'hi-IN', en: 'en-IN' };
let lang = localStorage.lang || 'hn', who = 'mummy', meta, callId = null, last = '', busy = false, rec = null, listening = false;
const t = k => UI[lang][k];

function paint() {
  document.documentElement.lang = lang === 'en' ? 'en' : 'hi';
  for (const [id, k] of [['tag','tag'],['lWho','who'],['lTopic','topic'],['start','start'],['again','again'],['end','end'],['send','send'],['cb','cb']]) $(id).textContent = t(k);
  $('typed').placeholder = t('typed'); $('status').textContent = callId ? '' : t('mic');
  $('langs').innerHTML = ''; [['hn','Hinglish'],['hi','हिन्दी'],['en','English']].forEach(([k, n]) => { const b = el('button', 'pill', n); b.setAttribute('aria-pressed', k === lang); b.onclick = () => { lang = k; localStorage.lang = k; paint(); }; $('langs').append(b); });
  if (meta) {
    $('who').innerHTML = ''; meta.parents.forEach(p => { const b = el('button', 'pill', p.label); b.setAttribute('aria-pressed', p.id === who); b.onclick = () => { who = p.id; paint(); }; $('who').append(b); });
    const cur = $('topic').value; $('topic').innerHTML = meta.topics.map(x => `<option value="${x.id}">${x.label[lang]}</option>`).join(''); if (cur) $('topic').value = cur;
  }
}
const el = (tag, cls, txt) => { const e = document.createElement(tag); e.className = cls; if (txt) e.textContent = txt; return e; };
const bubble = (cls, text) => { const b = el('div', 'b ' + cls, text); $('log').append(b); $('log').scrollTop = 1e6; };
const post = (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); });

function speak(text) {
  return new Promise(res => {
    if (!window.speechSynthesis) return res();
    speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = SPEECH[lang]; u.rate = 0.85;
    const v = speechSynthesis.getVoices().filter(v => v.lang.replace('_', '-').startsWith(u.lang.slice(0, 2)));
    u.voice = v.find(x => /female|lekha|heera|kalpana|neerja|google/i.test(x.name)) || v[0] || null;
    u.onend = u.onerror = () => res(); speechSynthesis.speak(u);
  });
}
async function say(text, clipFirst) {
  $('status').textContent = t('speak'); last = text;
  if (clipFirst && lang === 'hn') { // optional real recording of Meera's voice, see README
    const url = `/voice/greeting-${who}.mp3`;
    try { if ((await fetch(url, { method: 'HEAD' })).ok) { await new Promise(r => { const a = new Audio(url); a.onended = a.onerror = r; a.play().catch(r); }); text = text.slice(clipFirst.length).trim(); } } catch {}
  }
  if (text) await speak(text);
  $('status').textContent = t('mic');
}

async function start() {
  try {
    const r = await post('/api/call/start', { who, topic: $('topic').value, lang });
    callId = r.id; $('setup').classList.add('hidden'); $('call').classList.remove('hidden'); $('log').innerHTML = ''; $('alert').classList.add('hidden');
    bubble('agent', r.reply); await say(r.reply, r.greetingOnly);
  } catch { alert(t('oops')); }
}
async function send(text) {
  text = text.trim(); if (!text || busy || !callId) return; busy = true; bubble('parent', text); $('status').textContent = t('think');
  try {
    const r = await post(`/api/call/${callId}/turn`, { text });
    bubble('agent', r.reply);
    if (r.urgent) { $('alert').textContent = t('urgent'); $('alert').classList.remove('hidden'); }
    await say(r.reply);
    if (r.done) finish();
  } catch { bubble('agent', t('oops')); $('status').textContent = t('mic'); }
  busy = false;
}
function finish() { callId = null; $('status').textContent = t('done'); setTimeout(() => { $('call').classList.add('hidden'); $('setup').classList.remove('hidden'); paint(); }, 4000); }

function listen() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) { $('status').textContent = t('nomic'); return; }
  if (listening) { rec.stop(); return; }
  speechSynthesis.cancel(); rec = new SR(); rec.lang = SPEECH[lang]; rec.continuous = true; rec.interimResults = false;
  let said = '', timer; // patient: waits 4s of silence before sending, so long pauses do not cut the parent off
  rec.onresult = e => { said = [...e.results].map(r => r[0].transcript).join(' '); clearTimeout(timer); timer = setTimeout(() => rec.stop(), 4000); };
  rec.onstart = () => { listening = true; $('mic').classList.add('on'); $('status').textContent = t('listen'); timer = setTimeout(() => rec.stop(), 9000); };
  rec.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') $('status').textContent = t('nomic'); };
  rec.onend = () => { listening = false; clearTimeout(timer); $('mic').classList.remove('on'); if (said) send(said); else if (callId && !busy) $('status').textContent = t('mic'); };
  try { rec.start(); } catch { $('status').textContent = t('nomic'); }
}

$('start').onclick = start; $('mic').onclick = listen;
$('send').onclick = () => { send($('typed').value); $('typed').value = ''; };
$('typed').onkeydown = e => { if (e.key === 'Enter') $('send').click(); };
$('again').onclick = () => last && say(last);
$('end').onclick = async () => { if (callId) { post(`/api/call/${callId}/end`, {}).catch(() => {}); } speechSynthesis.cancel(); finish(); };
$('cb').onclick = async () => { try { await post('/api/callback', { who }); alert(t('cbok')); } catch { alert(t('oops')); } };

fetch('/api/topics').then(r => r.json()).then(m => { meta = m; paint(); }).catch(() => paint());
paint();
