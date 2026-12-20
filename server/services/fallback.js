// Rule-based replies used when Gemini fails. Rotates by turn index so it never loops on one line.
const ACK = {
  hn: ['Achha, samajh gayi.', 'Hmm, theek hai.', 'Accha, ye toh badhiya hai.', 'Samajh gayi, main Meera ko bata dungi.'],
  hi: ['अच्छा, समझ गई।', 'हम्म, ठीक है।', 'अच्छा, ये तो बढ़िया है।', 'समझ गई, मैं मीरा को बता दूँगी।'],
  en: ['I see.', 'Okay, got it.', 'That is nice to hear.', 'Understood, I will tell Meera.']
};
const SAD = {
  hn: 'Aap thoda pareshan lag rahe ho. Main yahin hoon, aaram se batao.',
  hi: 'आप थोड़े परेशान लग रहे हो। मैं यहीं हूँ, आराम से बताओ।',
  en: 'You sound a little worried. I am here, take your time.'
};
const ASK = {
  hn: ['Aur batao, ghar par sab theek hai?', 'Aapne aaj kya kiya?', 'Is baare mein kuch aur batana hai?', 'Meera se kuch khaas kehna hai?', 'Aur koi baat jo main Meera ko bata doon?'],
  hi: ['और बताओ, घर पर सब ठीक है?', 'आपने आज क्या किया?', 'इस बारे में कुछ और बताना है?', 'मीरा से कुछ ख़ास कहना है?', 'और कोई बात जो मैं मीरा को बता दूँ?'],
  en: ['Tell me more, is everything fine at home?', 'What did you do today?', 'Anything more you want to say about this?', 'Is there something special you want to tell Meera?', 'Anything else I should pass on to Meera?']
};
const WORRY = /pareshan|tension|dar\s|ro\s|rona|dukh|bura|दुखी|परेशान|टेंशन|रो\s|worried|sad|upset|scared|cry/i;
function reply(text, lang, turn) {
  const l = ASK[lang] ? lang : 'hn';
  const ack = WORRY.test(text || '') ? SAD[l] : ACK[l][turn % ACK[l].length];
  return `${ack} ${ASK[l][turn % ASK[l].length]}`;
}
module.exports = { reply };
