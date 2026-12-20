const URL = m => `https://generativelanguage.googleapis.com/v1beta/models/${m}:generateContent`;
const enabled = () => !!process.env.GEMINI_API_KEY;
async function call(body) {
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const r = await fetch(URL(model), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Gemini ${r.status}: ${j.error?.message || 'unknown error'}`);
  const text = j.candidates?.[0]?.content?.parts?.map(p => p.text).join('').trim();
  if (!text) throw new Error('Gemini returned empty text');
  return text;
}
// Gemini requires contents to start with a user turn, so a leading assistant greeting gets a stub user turn.
function toContents(history) {
  const c = history.map(h => ({ role: h.role === 'parent' ? 'user' : 'model', parts: [{ text: h.text }] }));
  if (c.length && c[0].role !== 'user') c.unshift({ role: 'user', parts: [{ text: '(call connected)' }] });
  return c;
}
const chat = (system, history) => call({ systemInstruction: { parts: [{ text: system }] }, contents: toContents(history), generationConfig: { maxOutputTokens: 300, temperature: 0.7, thinkingConfig: { thinkingBudget: 0 } } });
const json = async (system, prompt) => JSON.parse((await call({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', temperature: 0.2, thinkingConfig: { thinkingBudget: 0 } } })).replace(/```json|```/g, ''));
module.exports = { enabled, chat, json, toContents };
