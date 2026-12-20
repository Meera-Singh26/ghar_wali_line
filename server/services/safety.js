// Runs BEFORE the LLM. Keyword rules for English, Roman-Hindi and Devanagari.
const MEDICAL = [
  /chest\s*pain|heart\s*attack|can'?t\s*breathe|difficulty\s*breathing|unconscious|fainted|bleeding|accident|stroke|ambulance/i,
  /seene\s*(me|mein|mai)\s*dard|saans?\s*(nahi|nhi|phool)|behosh|bebosh|khoon|dil\s*ka\s*daura|gir\s*gay[ie]|chakkar\s*aa\s*(ke|kar)\s*gir/i,
  /सीने\s*में\s*दर्द|सांस\s*(नहीं|फूल)|साँस\s*(नहीं|फूल)|बेहोश|खून|दिल\s*का\s*दौरा|एम्बुलेंस|एक्सीडेंट|गिर\s*गय/
];
const SELFHARM = [
  /suicide|kill\s*myself|end\s*my\s*life|want\s*to\s*die/i,
  /khudkushi|jaan\s*de\s*(du|dungi|dunga)|marna\s*chah|mar\s*jaun/i,
  /खुदकुशी|आत्महत्या|जान\s*दे|मरना\s*चाह|मर\s*जाऊ/
];
const REPLIES = {
  medical: {
    en: 'This sounds serious. Please call 112 right now, or take them to the nearest doctor. I am alerting Meera at once.',
    hn: 'Ye serious lag raha hai. Abhi 112 par call karo ya nazdiki doctor ke paas jao. Main Meera ko abhi bata rahi hoon.',
    hi: 'यह गंभीर लग रहा है। अभी 112 पर कॉल करो या नज़दीकी डॉक्टर के पास जाओ। मैं मीरा को अभी बता रही हूँ।'
  },
  selfharm: {
    en: 'I am really glad you told me. You are not alone. Please call Tele-MANAS on 14416 or 112 now. I am alerting Meera so she calls you right away.',
    hn: 'Aapne bataya, accha kiya. Aap akele nahi ho. Abhi Tele-MANAS 14416 ya 112 par call karo. Main Meera ko abhi bata rahi hoon ki wo turant call kare.',
    hi: 'आपने बताया, अच्छा किया। आप अकेले नहीं हो। अभी Tele-MANAS 14416 या 112 पर कॉल करो। मैं मीरा को अभी बता रही हूँ कि वो तुरंत कॉल करे।'
  }
};
function check(text, lang = 'hn') {
  const t = String(text || '');
  const kind = SELFHARM.some(r => r.test(t)) ? 'selfharm' : MEDICAL.some(r => r.test(t)) ? 'medical' : null;
  return kind ? { urgent: true, kind, reply: REPLIES[kind][lang] || REPLIES[kind].hn } : { urgent: false };
}
module.exports = { check };
