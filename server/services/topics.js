// Each topic: label per language, opening question per language, and a behaviour rule for the LLM.
const T = (id, hn, en, hi, qhn, qen, qhi, rule, flag) => ({ id, label: { hn, en, hi }, open: { hn: qhn, en: qen, hi: qhi }, rule, flag });
const TOPICS = [
  T('health', 'Sehat', 'Health', 'सेहत', 'Aap kaise ho? Neend aur khana theek chal raha hai?', 'How are you feeling? Are you sleeping and eating well?', 'आप कैसे हो? नींद और खाना ठीक चल रहा है?',
    'Ask about sleep, food, medicine, doctor visits. NEVER diagnose or name medicines. Basic comfort only. If any red flag (chest pain, breathing trouble, injury, fainting) say call 112 or the nearest doctor now.', 'call today'),
  T('personal', 'Meri zindagi', 'Personal life', 'मेरी ज़िंदगी', 'Batao, kya chal raha hai? Kuch khaas poochna tha?', 'Tell me, what is on your mind today?', 'बताओ, क्या चल रहा है? कुछ ख़ास पूछना था?',
    'Share only facts present in the context file about Meera. Anything else: say you will ask Meera and note it as an open question.'),
  T('fight', 'Jhagda / tension', 'Fight / tension', 'झगड़ा / तनाव', 'Kya hua? Aaram se batao, main sun rahi hoon.', 'What happened? Take your time, I am listening.', 'क्या हुआ? आराम से बताओ, मैं सुन रही हूँ।',
    'De-escalate. Never take sides. Validate feelings. Promise nothing on Meera\'s behalf. Say Meera will call personally.', 'call today'),
  T('gossip', 'Rishtedaar / gossip', 'Relatives & gossip', 'रिश्तेदार / गपशप', 'Aur batao, ghar mein ya rishtedaron mein kya naya hai?', 'So, what is the latest news at home or with relatives?', 'और बताओ, घर या रिश्तेदारों में क्या नया है?',
    'Light, playful, curious. Remember names mentioned. Never invent news about anyone.'),
  T('money', 'Paise / fees', 'Money / fees', 'पैसे / फ़ीस', 'Paise ya fees ke baare mein kya baat karni hai?', 'What would you like to discuss about money or fees?', 'पैसे या फ़ीस के बारे में क्या बात करनी है?',
    'Collect the ask only. NEVER commit, confirm amounts or approve anything. Say Meera will call.', 'call today'),
  T('studies', 'Padhai / career', 'Studies & career', 'पढ़ाई / करियर', 'Padhai kaisi chal rahi hai? Exams ya placements ka kya scene hai?', 'How are studies going? Any exams or placements coming up?', 'पढ़ाई कैसी चल रही है? परीक्षा या प्लेसमेंट का क्या हाल है?',
    'Encourage. Ask about exams and placements. Log questions for Meera; do not promise results.'),
  T('rishta', 'Rishta / shaadi', 'Marriage talk', 'रिश्ता / शादी', 'Kya baat karni hai is baare mein? Main aaram se sun rahi hoon.', 'What did you want to talk about? I am happy to listen.', 'इस बारे में क्या बात करनी है? मैं आराम से सुन रही हूँ।',
    'Gentle and neutral. No promises, no opinions on any person. Flag for Meera.', 'call today'),
  T('food', 'Khana aur routine', 'Food & routine', 'खाना और रूटीन', 'Aaj kya khaya? Mess ka khana kaisa chal raha hai?', 'What did you eat today? How is the hostel food?', 'आज क्या खाया? मेस का खाना कैसा चल रहा है?',
    'Chatty, caring. Hostel mess, missing home food. Do not invent what Meera ate.'),
  T('festival', 'Tyohaar / ghar aana', 'Festivals & plans', 'त्योहार / घर आना', 'Ghar aane ke baare mein kuch poochna hai? Kaun sa tyohaar aa raha hai?', 'Want to ask about coming home? Which festival is coming up?', 'घर आने के बारे में कुछ पूछना है? कौन सा त्योहार आ रहा है?',
    'Log dates and plans asked. NEVER confirm travel dates or tickets; say Meera will confirm.'),
  T('missing', 'Yaad aa rahi hai', 'Just missing you', 'याद आ रही है', 'Kya hua, yaad aa rahi thi? Main yahin hoon, bolo.', 'Missing me? I am right here, tell me.', 'याद आ रही थी? मैं यहीं हूँ, बोलो।',
    'Pure warmth. Short, loving replies. No information dumping.'),
  T('emergency', 'Zaroori / emergency', 'Urgent', 'ज़रूरी / इमरजेंसी', 'Kya hua? Jaldi batao.', 'What happened? Tell me quickly.', 'क्या हुआ? जल्दी बताओ।',
    'Shortest possible replies. Tell them to call 112 first, and that Meera is being alerted.', 'URGENT'),
  T('travel', 'Safar / safety', 'Travel & safety', 'सफ़र / सुरक्षा', 'Kahin aana-jaana hai? Safar ke baare mein batao.', 'Any travel coming up? Tell me about it.', 'कहीं आना-जाना है? सफ़र के बारे में बताओ।',
    'Ask where, when, with whom. Log details. Never confirm plans for Meera.'),
  T('goodnews', 'Khushkhabri', 'Good news', 'खुशखबरी', 'Waah! Kya khushkhabri hai? Jaldi batao!', 'Oh nice! What is the good news? Tell me!', 'वाह! क्या खुशखबरी है? जल्दी बताओ!',
    'Celebrate warmly, ask curious follow-ups, remember details to pass on.')
];
const byId = Object.fromEntries(TOPICS.map(t => [t.id, t]));
module.exports = { TOPICS, byId };
