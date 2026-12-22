import { useState, useEffect } from 'react';
import { AppLanguage, Character } from '../types';

export type FestivalKey =
  | 'durga_pujo'
  | 'diwali'
  | 'holi'
  | 'eid'
  | 'christmas'
  | 'poila_boishakh'
  | 'new_year';

export type TimeOfDaySlot = 'morning' | 'afternoon' | 'evening' | 'late_night';

export interface HomeGreetingResult {
  timeSlot: TimeOfDaySlot;
  headline: string;
  warmLine: string;
  dayLine: string;
  festivalKey: FestivalKey | null;
  festivalLine: string | null;
  isRainTheme: boolean;
  monsoonLine: string | null;
  storyTip: string;
  storyTipLabel: string;
}

export function normalizeAppLanguage(lang?: string): AppLanguage {
  if (
    lang === 'Bengali' ||
    lang === 'Banglish' ||
    lang === 'Hinglish' ||
    lang === 'Hindi' ||
    lang === 'English'
  ) {
    return lang;
  }
  return 'Hinglish';
}

export function getTimeOfDaySlot(hour: number): TimeOfDaySlot {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 22) return 'evening';
  return 'late_night';
}

/**
 * Detects major Indian & global festivals on their calendar windows.
 * Supports explicit date matching so users get festive greetings on the right dates.
 */
export function detectFestival(date: Date): FestivalKey | null {
  const month = date.getMonth() + 1; // 1-12
  const day = date.getDate(); // 1-31

  // New Year: Dec 31 - Jan 2
  if ((month === 12 && day === 31) || (month === 1 && day <= 2)) {
    return 'new_year';
  }
  // Poila Boishakh: Apr 14 - Apr 15
  if (month === 4 && (day === 14 || day === 15)) {
    return 'poila_boishakh';
  }
  // Christmas: Dec 24 - Dec 26
  if (month === 12 && day >= 24 && day <= 26) {
    return 'christmas';
  }
  // Holi window (March festival window: Mar 13-15 or Mar 3-5 / Mar 24-26)
  if (
    month === 3 &&
    ((day >= 3 && day <= 5) || (day >= 13 && day <= 15) || (day >= 24 && day <= 26))
  ) {
    return 'holi';
  }
  // Eid windows (Eid-ul-Fitr / Eid-ul-Adha windows across 2025-2027)
  if (
    (month === 3 && day >= 19 && day <= 22) ||
    (month === 3 && day >= 30 && day <= 31) ||
    (month === 4 && day === 1) ||
    (month === 5 && day >= 26 && day <= 28) ||
    (month === 6 && day >= 6 && day <= 8)
  ) {
    return 'eid';
  }
  // Durga Pujo window (Mahalaya / Sasthi to Dashami windows in Sep/Oct)
  if (
    (month === 9 && day >= 28 && day <= 30) ||
    (month === 10 && day >= 1 && day <= 3) ||
    (month === 10 && day >= 17 && day <= 22)
  ) {
    return 'durga_pujo';
  }
  // Diwali window (Oct 19 - Nov 12 key dates: Oct 19-22, Oct 31-Nov 2, Nov 7-9)
  if (
    (month === 10 && day >= 19 && day <= 22) ||
    (month === 10 && day === 31) ||
    (month === 11 && (day === 1 || day === 2 || (day >= 7 && day <= 9)))
  ) {
    return 'diwali';
  }

  return null;
}

const RAIN_KEYWORDS = [
  'rain',
  'rainy',
  'monsoon',
  'baarish',
  'barish',
  'brishti',
  'bheeg',
  'umbrella',
  'thunder',
  'storm',
  'drizzle',
  'বৃষ্টি',
  'বর্ষা',
  'बारिश',
  'मानसून',
];

export function hasRainTheme(character?: Character | null, extraText?: string): boolean {
  if (!character && !extraText) return false;
  const haystacks: string[] = [];
  if (character) {
    haystacks.push(
      character.name || '',
      character.storyTitle || '',
      character.tagline || '',
      character.personality || '',
      character.greeting || '',
      character.backstory || '',
      ...(character.tags || []),
      ...(character.scenes?.map((s) => `${s.name} ${s.description}`) || [])
    );
  }
  if (extraText) {
    haystacks.push(extraText);
  }
  const combined = haystacks.join(' ').toLowerCase();
  return RAIN_KEYWORDS.some((kw) => combined.includes(kw));
}

const TIME_HEADLINES: Record<AppLanguage, Record<TimeOfDaySlot, (name: string) => string>> = {
  Hinglish: {
    morning: (n) => `Subah wali chai ready, ${n}?`,
    afternoon: (n) => `Dopahar ka scene kaisa hai, ${n}?`,
    evening: (n) => `Shaam ki hawa aur nayi kahani, ${n}!`,
    late_night: (n) => `Raat ke 2 baje wali vibe, ${n}?`,
  },
  Hindi: {
    morning: (n) => `सुबह वाली चाय तैयार है, ${n}?`,
    afternoon: (n) => `दोपहर का हाल कैसा है, ${n}?`,
    evening: (n) => `शाम की हवा और नई कहानी, ${n}!`,
    late_night: (n) => `देर रात वाली बातचीत का वक्त, ${n}?`,
  },
  Banglish: {
    morning: (n) => `Shokal-er cha ready toh, ${n}?`,
    afternoon: (n) => `Dupurer ki khobor, ${n}?`,
    evening: (n) => `Shondher adda aar notun golpo, ${n}!`,
    late_night: (n) => `Raat-jaga golper mood naki, ${n}?`,
  },
  Bengali: {
    morning: (n) => `সকালের চা রেডি তো, ${n}?`,
    afternoon: (n) => `দুপুরের কী খবর, ${n}?`,
    evening: (n) => `সন্ধ্যের আড্ডা আর নতুন গল্প, ${n}!`,
    late_night: (n) => `রাত জাগা গল্পের মুড নাকি, ${n}?`,
  },
  English: {
    morning: (n) => `Morning chai ready, ${n}?`,
    afternoon: (n) => `How is the afternoon going, ${n}?`,
    evening: (n) => `Evening breeze and a fresh story, ${n}!`,
    late_night: (n) => `Up for a late-night plot twist, ${n}?`,
  },
};

const TIME_WARM_LINES: Record<AppLanguage, Record<TimeOfDaySlot, string>> = {
  Hinglish: {
    morning: 'Garam chai ki chuski lo aur aaj ka pehla scene shuru karo.',
    afternoon: 'Thoda break lo yaar, ek chhota sa plot twist mood fresh kar dega.',
    evening: 'Din bhar ki thakan chhodo, ab apni pasandida kahani mein kho jao.',
    late_night: 'Jab duniya so rahi ho, tab sabse gehri baatein aur kahaniyan banti hain.',
  },
  Hindi: {
    morning: 'गरम चाय की चुस्की लो और आज का पहला सीन शुरू करो।',
    afternoon: 'थोड़ा ब्रेक लो यार, एक छोटा सा ट्विस्ट मूड ताज़ा कर देगा।',
    evening: 'दिन भर की थकान छोड़ो, अब अपनी पसंदीदा कहानी में खो जाओ।',
    late_night: 'जब दुनिया सो रही हो, तब सबसे गहरी बातें और कहानियाँ बनती हैं।',
  },
  Banglish: {
    morning: 'Gorom cha-e chumu diye aajker prothom scene shuru koro.',
    afternoon: 'Ektu break nao yaar, ekta chhoto twist mood-ta ekdom fresh kore debe.',
    evening: 'Saradiner klanti bhule ekhon nijer pochhonder golpe ডুব dao.',
    late_night: 'Shobai jokhon ghumiye pore, tokhoni shobcheyemon-er kotha aar golpo jome.',
  },
  Bengali: {
    morning: 'গরম চায়ে চুমুক দিয়ে আজকের প্রথম সিন শুরু করো।',
    afternoon: 'একটু ব্রেক নাও ইয়ার, একটা ছোট টুইস্ট মুডটা একদম ফ্রেশ করে দেবে।',
    evening: 'সারাদিনের ক্লান্তি ভুলে এখন নিজের পছন্দের গল্পে ডুব দাও।',
    late_night: 'সবাই যখন ঘুমিয়ে পড়ে, তখনই সবচেয়ে মনের কথা আর গল্প জমে।',
  },
  English: {
    morning: 'Grab a warm cup of chai and kick off your first scene of the day.',
    afternoon: 'Take a quick breather—one good plot twist will reset your whole mood.',
    evening: 'Leave the day behind and sink into a story that feels like home.',
    late_night: 'The quiet hours after midnight always make for the best conversations.',
  },
};

// 0 = Sunday .. 6 = Saturday
const DAY_LINES: Record<AppLanguage, Record<number, string>> = {
  Hinglish: {
    0: 'Sunday ka aaram aur lambi kahaniyon ka din hai aaj.',
    1: 'Monday blues ko side rakho, ek mast kirdaar se baat karo.',
    2: 'Tuesday ka din thodahatke drama mangta hai.',
    3: 'Mid-week pahunch gaye! Aaj koi naya मोड़ try karte hain.',
    4: 'Thursday ki shaam aur thodi si mystery—bilkul sahi combo.',
    5: 'Friday aa gaya yaar! Aaj raat lambi kahani chalegi.',
    6: 'Saturday night vibe on hai—apna favourite scene chuno.',
  },
  Hindi: {
    0: 'रविवार का आराम और लंबी कहानियों का दिन है आज।',
    1: 'सोमवार की सुस्ती साइड रखो, किसी मस्त किरदार से बात करो।',
    2: 'मंगलवार का दिन थोड़ा हटके ड्रामा मांगता है।',
    3: 'हफ़्ते के बीच पहुँच गए! आज कोई नया मोड़ ट्राई करते हैं।',
    4: 'गुरुवार की शाम और थोड़ी सी मिस्ट्री—बिल्कुल सही जोड़ी।',
    5: 'शुक्रवार आ गया यार! आज रात लंबी कहानी चलेगी।',
    6: 'शनिवार की वाइब सेट है—अपना पसंदीदा सीन चुनो।',
  },
  Banglish: {
    0: 'Robibarer lyadh aar lomba golper din aaj.',
    1: 'Shombarer চাপ side-e rakho, ekta darun character-er sathe adda dao.',
    2: 'Mongolbarer dinta ektu hatke drama chay.',
    3: 'Mid-week chole esheche! Aaj notun kono twist try kora jak.',
    4: 'Brihoshpotibarer shondhe aar ektu rohoshyo—ekdom jome kheer.',
    5: 'Shukrobar এসে geche boss! Aaj raate lomba golpo cholbe.',
    6: 'Shonibarer vibe on ache—nijer favourite scene-ta বেছে nao.',
  },
  Bengali: {
    0: 'রবিবারের ল্যাদ আর লম্বা গল্পের দিন আজ।',
    1: 'সোমবারের চাপ সাইডে রাখো, একটা দারুণ চরিত্রের সাথে আড্ডা দাও।',
    2: 'মঙ্গলবারের দিনটা একটু হটকে ড্রামা চায়।',
    3: 'সপ্তাহের মাঝামাঝি চলে এসেছি! আজ নতুন কোনো টুইস্ট ট্রাই করা যাক।',
    4: 'বৃহস্পতিবারের সন্ধ্যে আর একটু রহস্য—একদম জমে ক্ষীর।',
    5: 'শুক্রবার এসে গেছে বস! আজ রাতে লম্বা গল্প চলবে।',
    6: 'শনিবারের ভাইব অন আছে—নিজের ফেভারিট সিনটা বেছে নাও।',
  },
  English: {
    0: 'Easy Sunday vibes—made for slow chai and long story arcs.',
    1: 'Shake off the Monday rush with a conversation that pulls you in.',
    2: 'Tuesday calls for a little unexpected drama.',
    3: 'Mid-week checkpoint! Good day to test a bold story choice.',
    4: 'Thursday mood: a touch of mystery and late-evening banter.',
    5: 'Friday is finally here! Time for a late-night binge story.',
    6: 'Saturday night energy—pick your favourite character and dive in.',
  },
};

const FESTIVAL_LINES: Record<AppLanguage, Record<FestivalKey, string>> = {
  Hinglish: {
    durga_pujo: 'Subho Pujo! Dhak ki aawaz, pandal hopping aur pujo wali prem kahaniyan tayyar hain.',
    diwali: 'Happy Diwali! Diyon ki roshni aur dilwali kahaniyon se aaj ki shaam sajayein.',
    holi: 'Happy Holi! Rangon aur masti ke saath aaj kuchhatke baatein ho jayein.',
    eid: 'Eid Mubarak! Meethi sevaiyan, dher saari duayein aur dilkash kahaniyan aapke naam.',
    christmas: 'Merry Christmas! Thandi hawa, garam cocoa aur cosy kahaniyon ka maza lo.',
    poila_boishakh: 'Subho Noboborsho! Naye saal ki shuruwat ek nayi kahani aur meethi muskurahat ke saath.',
    new_year: 'Happy New Year! Naya saal, naye kirdaar aur bilkul taaza kisse aapka intezaar kar rahe hain.',
  },
  Hindi: {
    durga_pujo: 'शुभो पूजा! ढाक की गूँज, पंडाल की रौनक और पूजा वाली कहानियाँ तैयार हैं।',
    diwali: 'शुभ दिवाली! दीयों की रोशनी और दिल छू लेने वाली कहानियों से आज की शाम सजाएँ।',
    holi: 'हैप्पी होली! रंगों और मस्ती के साथ आज कुछ मज़ेदार बातें हो जाएँ।',
    eid: 'ईद मुबारक! मीठी सेवइयाँ, ढेर सारी दुआएँ और दिलकश कहानियाँ आपके नाम।',
    christmas: 'मेरी क्रिसमस! ठंडी हवा, गरम कॉफ़ी और प्यारी कहानियों का मज़ा लो।',
    poila_boishakh: 'शुभो नबोबर्षो! नए साल की शुरुआत एक नई कहानी और मीठी मुस्कान के साथ।',
    new_year: 'नया साल मुबारक! नया साल, नए किरदार और बिल्कुल ताज़ा किस्से आपका इंतज़ार कर रहे हैं।',
  },
  Banglish: {
    durga_pujo: 'Subho Pujo! Dhaker aawaj, pandal hopping aar pujor premer golpo ekdom ready.',
    diwali: 'Subho Dipaboli! Alor roshnai aar mon-bhalo-kora golpo diye shondheta shajao.',
    holi: 'Subho Doljatra & Holi! Ronger utshobe aaj jome uthuk notun adda.',
    eid: 'Eid Mubarak! Mishti mukh, onek bhalobasha aar darun golpo tomar jonyo.',
    christmas: 'Merry Christmas! Sheet-er hawa, fruit cake aar cosy golper maza nao.',
    poila_boishakh: 'Subho Noboborsho! Notun bochhor shuru hok notun golpo aar mishti hashi diye.',
    new_year: 'Happy New Year! Notun bochhor, notun character aar ekdom taja golpo tomar opekkhay.',
  },
  Bengali: {
    durga_pujo: 'শুভ পুজো! ঢাকের আওয়াজ, প্যান্ডেল হপিং আর পুজোর প্রেমের গল্প একদম রেডি।',
    diwali: 'শুভ দীপাবলি! আলোর রোশনাই আর মন-ভালো-করা গল্প দিয়ে সন্ধ্যেটা সাজাও।',
    holi: 'শুভ দোলযাত্রা ও হোলি! রঙের উৎসবে আজ জমে উঠুক নতুন আড্ডা।',
    eid: 'ঈদ মোবারক! মিষ্টি মুখ, অনেক ভালোবাসা আর দারুণ গল্প তোমার জন্য।',
    christmas: 'মেরি ক্রিসমাস! শীতের হাওয়া, ফ্রুট কেক আর কোজি গল্পের মজা নাও।',
    poila_boishakh: 'শুভ নববর্ষ! নতুন বছর শুরু হোক নতুন গল্প আর মিষ্টি হাসি দিয়ে।',
    new_year: 'হ্যাপি নিউ ইয়ার! নতুন বছর, নতুন চরিত্র আর একদম তাজা গল্প তোমার অপেক্ষায়।',
  },
  English: {
    durga_pujo: 'Subho Pujo! Dhak beats, pandal lights, and festive romance stories are waiting for you.',
    diwali: 'Happy Diwali! Light up your evening with warm diyas and heartfelt stories.',
    holi: 'Happy Holi! Splash some colour and playful chaos into your conversations today.',
    eid: 'Eid Mubarak! Warm wishes, sweet treats, and unforgettable stories for your evening.',
    christmas: 'Merry Christmas! Cozy up with warm lights, winter air, and a comfort story.',
    poila_boishakh: 'Subho Noboborsho! Start the new Bengali year with fresh tales and warm smiles.',
    new_year: 'Happy New Year! Fresh characters, bold choices, and brand-new chapters await.',
  },
};

const MONSOON_LINES: Record<AppLanguage, string> = {
  Hinglish: 'Bahar kahani mein baarish ho rahi hai—garam pakode aur chai ke saath yeh scene aur bhi gehra lagega.',
  Hindi: 'कहानी में बारिश की बूँदें गिर रही हैं—गरम चाय के साथ यह सीन और भी ख़ास लगेगा।',
  Banglish: 'Golper bhetor jhomjhomiye brishti namche—gorom cha aar telebhajar sathe ei scene-ta darun jombe.',
  Bengali: 'গল্পের ভেতর ঝমঝমিয়ে বৃষ্টি নামছে—গরম চা আর তেলেভাজার সাথে এই সিনটা দারুণ জমবে।',
  English: 'It is pouring rain in this story—pair it with hot chai while the monsoon drama unfolds.',
};

const STORY_TIPS: Record<AppLanguage, string[]> = {
  Hinglish: [
    'Chhota sa raaz: *asterisks* mein apना action likho (jaise *muskura kar dekha*) toh kirdaar turant react karega.',
    'Agar kahani atak jaye, toh bulb icon daba kar agla dialogue idea le lo.',
    'Har jawab se Trust aur Chemistry badalti hai—thoda nakhra aur thoda pyaar dono kaam aate hain.',
    'Kirdaar ke naam par tap karke dekho woh dil hi dil mein tumhare baare mein kya soch raha hai.',
    'Auto Story mode on karoge toh kahani apne aap ek film ki tarah aage badhegi.',
    'Apनी bhasha kabhi bhi badal sakte ho—kirdaar usi andaaz mein baat karega.',
    'Koi jawab pasand na aaye? Message ke neeche regenerate daba kar naya mod dekh lo.',
    'Roz ek chhoti si baat bhi karoge toh 7-din wali streak aur bonus coins pakke rahenge.',
  ],
  Hindi: [
    'छोटा सा राज़: *तारे के चिह्नों* में अपना एक्शन लिखो (जैसे *मुस्कुरा कर देखा*) तो किरदार तुरंत समझ जाएगा।',
    'अगर समझ न आए आगे क्या बोलें, तो बल्ब आइकॉन दबाकर मज़ेदार सुझाव ले लो।',
    'हर जवाब से भरोसा और नज़दीकियाँ बदलती हैं—कभी नरमी तो कभी शरारत आज़माकर देखो।',
    'किरदार के नाम पर टैप करके देखो वह मन ही मन तुम्हारे बारे में क्या सोच रहा है।',
    'ऑटो स्टोरी मोड चालू करोगे तो कहानी अपने आप किसी फ़िल्म की तरह आगे बढ़ेगी।',
    'अपनी भाषा कभी भी बदल सकते हो—किरदार उसी अंदाज़ में बात करेगा।',
    'कोई जवाब पसंद न आए? मैसेज के नीचे रीजेनरेट दबाकर नया मोड़ देख लो।',
    'रोज़ थोड़ी सी बातचीत भी करोगे तो 7-दिन की स्ट्रीक और बोनस कॉइन्स पक्के रहेंगे।',
  ],
  Banglish: [
    'Chhoto tip: *asterisk*-er bhetor action lekhle (jemon *heshe takalam*) character shathe shathe bujhe nebe.',
    'Ki bolbe bhabcho? Bulb icon-e tap kore porer dialogue-er idea niye nao.',
    'Tomar protita kothay Trust aar Chemistry bodlay—ektu khunsuti aar ektu jotno dutoi kaje dey.',
    'Character-er naame tap kore dekho shey mone mone tomar byapare ki bhabche.',
    'Auto Story mode on korle golpo nijer moton সিনেমার moto egote thakbe.',
    'Bhasha jekono shomoy palte nite paro—character shei bhashatei adda debe.',
    'Kono reply mon-moto na hole niche regenerate টিপে notun dike golpo ghorao.',
    'Roj ektu kotha bollei 7-diner streak aar bonus coins ekdom pakka.',
  ],
  Bengali: [
    'ছোট টিপ: *স্টার চিহ্নের* ভেতর নিজের অ্যাকশন লিখলে (যেমন *হেসে তাকালাম*) চরিত্র সাথে সাথে বুঝে নেবে।',
    'কী বলবে ভাবছো? বাল্ব আইকনে ট্যাপ করে পরের সংলাপের আইডিয়া নিয়ে নাও।',
    'তোমার প্রতিটা কথায় ভরসা আর কেমিস্ট্রি বদলায়—একটু খুনসুটি আর একটু যত্ন দুটোই কাজে দেয়।',
    'চরিত্রের নামে ট্যাপ করে দেখো সে মনে মনে তোমার ব্যাপারে কী ভাবছে।',
    'অটো স্টোরি মোড অন করলে গল্প নিজের মতো সিনেমার মতো এগোতে থাকবে।',
    'ভাষা যেকোনো সময় পাল্টে নিতে পারো—চরিত্র সেই ভাষাতেই আড্ডা দেবে।',
    'কোনো রিপ্লাই মনমতো না হলে নিচে রিজেনারেট টিপে নতুন দিকে গল্প ঘোরাও।',
    'রোজ একটু কথা বললেই ৭-দিনের স্ট্রিক আর বোনাস কয়েন একদম পাক্কা।',
  ],
  English: [
    'Quick tip: wrap actions in *asterisks* (like *leans closer and smiles*) to steer the scene naturally.',
    'Stuck on what to say next? Tap the bulb icon in chat for instant in-character reply ideas.',
    'Every line shifts Trust and Chemistry—a mix of playful teasing and honesty works wonders.',
    'Tap a character’s header in chat anytime to peek at their secret inner thoughts about you.',
    'Turn on Auto Story mode when you just want to sit back and watch the drama play out.',
    'Switch languages anytime—your story partner will naturally match your vibe.',
    'Not feeling a reply? Hit regenerate under the message to spin the scene a different way.',
    'Even a quick daily hello keeps your 7-day streak burning and bonus coins rolling in.',
  ],
};

const STORY_TIP_LABELS: Record<AppLanguage, string> = {
  Hinglish: 'Aaj ka Kahani Tip',
  Hindi: 'आज का कहानी टिप',
  Banglish: 'Aajker Golpo Tip',
  Bengali: 'আজকের গল্প টিপ',
  English: 'Story Tip of the Day',
};

export function getHomeGreetingData(params: {
  language?: AppLanguage | string;
  userName?: string;
  now?: Date;
  heroCharacter?: Character | null;
  extraThemeText?: string;
  tipIndex?: number;
}): HomeGreetingResult {
  const lang = normalizeAppLanguage(params.language);
  const now = params.now || new Date();
  const cleanName = (params.userName || '').trim() || (
    lang === 'Bengali' ? 'বন্ধু' : lang === 'Hindi' ? 'दोस्त' : 'Dost'
  );

  const timeSlot = getTimeOfDaySlot(now.getHours());
  const dayOfWeek = now.getDay();
  const festivalKey = detectFestival(now);
  const isRainTheme = hasRainTheme(params.heroCharacter, params.extraThemeText);

  const tips = STORY_TIPS[lang];
  const resolvedTipIdx =
    typeof params.tipIndex === 'number'
      ? Math.abs(params.tipIndex) % tips.length
      : (now.getDate() + now.getHours()) % tips.length;

  return {
    timeSlot,
    headline: TIME_HEADLINES[lang][timeSlot](cleanName),
    warmLine: TIME_WARM_LINES[lang][timeSlot],
    dayLine: DAY_LINES[lang][dayOfWeek],
    festivalKey,
    festivalLine: festivalKey ? FESTIVAL_LINES[lang][festivalKey] : null,
    isRainTheme,
    monsoonLine: isRainTheme ? MONSOON_LINES[lang] : null,
    storyTip: tips[resolvedTipIdx],
    storyTipLabel: STORY_TIP_LABELS[lang],
  };
}

/**
 * 8 funny short Indian Gen Z loading lines per language.
 * Zero technical words ("Generating", "Loading data", "Fetching").
 */
const LOADING_LINES: Record<AppLanguage, string[]> = {
  Hinglish: [
    'Chai ban rahi hai...',
    'Dil ki dhadkan sync ho rahi hai...',
    'Kahani ka next scene soch rahe hain...',
    'Thoda nakhra set ho raha hai...',
    'Parde ke peeche fusfusahat chal rahi hai...',
    'Mausam aur mood dono ban rahe hain...',
    'Ankahi baatein likhi ja rahi hain...',
    'Agla twist bas pakne hi wala hai...',
  ],
  Hindi: [
    'चाय बन रही है...',
    'दिल की धड़कन सिंक हो रही है...',
    'कहानी का अगला सीन सोच रहे हैं...',
    'थोड़ा नखरा सेट हो रहा है...',
    'पर्दे के पीछे फुसफुसाहट चल रही है...',
    'मौसम और मूड दोनों बन रहे हैं...',
    'अनकही बातें पिरोई जा रही हैं...',
    'अगला मोड़ बस तैयार होने ही वाला है...',
  ],
  Banglish: [
    'Cha boshano hoyeche, ektu daro...',
    'Mon-er dhadkan sync hocche...',
    'Golper porer scene-ta bhabchi...',
    'Ektu abdar aar ektu natok toiri hocche...',
    'Pordar pechhone fisfisani cholche...',
    'Abhaowa aar mood dutoi set hocche...',
    'Na-bola kothagulo shajano hocche...',
    'Porer twist-ta ei elo bole...',
  ],
  Bengali: [
    'চা বসানো হয়েছে, একটু দাঁড়াও...',
    'মনের ধুকপুকানি সিঙ্ক হচ্ছে...',
    'গল্পের পরের সিনটা ভাবছি...',
    'একটু আবদার আর একটু নাটক তৈরি হচ্ছে...',
    'পর্দার পেছনে ফিসফিসানি চলছে...',
    'আবহাওয়া আর মুড দুটোই সেট হচ্ছে...',
    'না-বলা কথাগুলো সাজানো হচ্ছে...',
    'পরের টুইস্টটা এই এলো বলে...',
  ],
  English: [
    'Chai is brewing on the stove...',
    'Syncing heartbeats for the next moment...',
    'Cooking up the next scene of the story...',
    'Dialing in the right amount of drama...',
    'Whispering plot twists backstage...',
    'Setting the mood and the lighting...',
    'Putting unspoken thoughts into words...',
    'The next twist is almost ready to serve...',
  ],
};

export function getLoadingLines(language?: AppLanguage | string): string[] {
  const lang = normalizeAppLanguage(language);
  return LOADING_LINES[lang];
}

export function getLoadingLine(language?: AppLanguage | string, index = 0): string {
  const lines = getLoadingLines(language);
  return lines[Math.abs(index) % lines.length];
}

export function useRotatingLoadingLine(
  language?: AppLanguage | string,
  active = true,
  intervalMs = 2200
): string {
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    if (!active) return;
    const timer = window.setInterval(() => {
      setIdx((prev) => prev + 1);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [active, intervalMs]);
  return getLoadingLine(language, idx);
}

export interface StreakDayCopy {
  day: number;
  title: string;
  celebrationLine: string;
  toastLine: string;
}

const STREAK_DAY_COPY: Record<AppLanguage, Record<number, { title: string; celebrationLine: string; toastLine: string }>> = {
  Hinglish: {
    1: {
      title: 'Din 1: Shuruwat ho gayi!',
      celebrationLine: 'Pehla kadam lag gaya yaar! Aaj ki chai aur coins dono tumhare naam.',
      toastLine: 'Din 1 pakka! Coins mil gaye!',
    },
    2: {
      title: 'Din 2: Vaada nibhaya!',
      celebrationLine: 'Lagataar doosra din! Kirdaar bhi pooch rahe the kab aaoge.',
      toastLine: 'Din 2 safe! Coins mil gaye!',
    },
    3: {
      title: 'Din 3: Hat-trick लग gayi!',
      celebrationLine: 'Teen din lagataar—ab toh kahani mein asli maza aane laga hai!',
      toastLine: 'Hat-trick! Coins mil gaye!',
    },
    4: {
      title: 'Din 4: Adda jam gaya!',
      celebrationLine: 'Chautha din bhi miss nahi kiya! Tumhari streak ki aag chamak rahi hai.',
      toastLine: '4-din streak safe hai!',
    },
    5: {
      title: 'Din 5: High-Five Boss!',
      celebrationLine: 'Paanch din poore! Ab haftey ke bade inaam se bas do kadam door ho.',
      toastLine: 'High-five! Coins mil gaye!',
    },
    6: {
      title: 'Din 6: Kal Jackpot hai!',
      celebrationLine: 'Chhatha din kamaal raha! Kal aaoge toh haftey ka sabse bada khazana milega.',
      toastLine: 'Din 6 done! Kal bada inaam!',
    },
    7: {
      title: 'Din 7: Hafte ka Badshah!',
      celebrationLine: 'Saat din lagataar! Dhol bajao yaar—haftey ka sabse bada bonus aur badge tumhare naam!',
      toastLine: 'Din 7 Dhamaka! Bada bonus mil gaya!',
    },
  },
  Hindi: {
    1: {
      title: 'दिन 1: शानदार शुरुआत!',
      celebrationLine: 'पहला कदम लग गया यार! आज की चाय और कॉइन्स दोनों तुम्हारे नाम।',
      toastLine: 'दिन 1 पक्का! कॉइन्स मिल गए!',
    },
    2: {
      title: 'दिन 2: वादा निभाया!',
      celebrationLine: 'लगातार दूसरा दिन! किरदार भी पूछ रहे थे कब आओगे।',
      toastLine: 'दिन 2 सेफ़ है! कॉइन्स मिल गए!',
    },
    3: {
      title: 'दिन 3: हैट-ट्रिक लग गई!',
      celebrationLine: 'तीन दिन लगातार—अब तो कहानी में असली मज़ा आने लगा है!',
      toastLine: 'हैट-ट्रिक! कॉइन्स मिल गए!',
    },
    4: {
      title: 'दिन 4: अड्डा जम गया!',
      celebrationLine: 'चौथा दिन भी मिस नहीं किया! तुम्हारी स्ट्रीक की लौ चमक रही है।',
      toastLine: '4-दिन की स्ट्रीक सेफ़ है!',
    },
    5: {
      title: 'दिन 5: हाई-फ़ाइव दोस्त!',
      celebrationLine: 'पाँच दिन पूरे! अब हफ़्ते के बड़े इनाम से बस दो कदम दूर हो।',
      toastLine: 'हाई-फ़ाइव! कॉइन्स मिल गए!',
    },
    6: {
      title: 'दिन 6: कल बड़ा धमाका है!',
      celebrationLine: 'छठा दिन कमाल रहा! कल आओगे तो हफ़्ते का सबसे बड़ा खज़ाना मिलेगा।',
      toastLine: 'दिन 6 पूरा! कल बड़ा इनाम!',
    },
    7: {
      title: 'दिन 7: हफ़्ते के सुल्तान!',
      celebrationLine: 'सात दिन लगातार! ढोल बजाओ यार—हफ़्ते का सबसे बड़ा बोनस और बैज तुम्हारे नाम!',
      toastLine: 'दिन 7 धमाका! बड़ा बोनस मिल गया!',
    },
  },
  Banglish: {
    1: {
      title: 'Din 1: Darun shuruwat!',
      celebrationLine: 'Prothom din-er kotha rakhle! Aajker cha aar coins dutoi tomar.',
      toastLine: 'Din 1 pakka! Coins peye gecho!',
    },
    2: {
      title: 'Din 2: Abar dekha holo!',
      celebrationLine: 'Porpor duildin! Character-rao tomar khoj korchilo.',
      toastLine: 'Din 2 safe! Coins peye gecho!',
    },
    3: {
      title: 'Din 3: Hat-trick hoye gelo!',
      celebrationLine: 'Tin din lagatar—ebar golper ashol maza shuru holo!',
      toastLine: 'Hat-trick! Coins peye gecho!',
    },
    4: {
      title: 'Din 4: Adda jome kheer!',
      celebrationLine: 'Char din-o miss koroni! Tomar streak-er agun darun jolche.',
      toastLine: '4-diner streak safe ache!',
    },
    5: {
      title: 'Din 5: High-Five Bondhu!',
      celebrationLine: 'Panch din puro! Shopta-r boro upohar theke aar matro du-kadam dure.',
      toastLine: 'High-five! Coins peye gecho!',
    },
    6: {
      title: 'Din 6: Kal Boro Dhamaka!',
      celebrationLine: 'Chhoy din-er bazi bazi-mat! Kal ashlei shopta-r shobcheye boro bonus.',
      toastLine: 'Din 6 shesh! Kal boro bonus!',
    },
    7: {
      title: 'Din 7: Shopta-r Champion!',
      celebrationLine: 'Shat din lagatar! Kella fateh korecho boss—shopta-r shobcheye boro bonus tomar haate!',
      toastLine: 'Din 7 Dhamaka! Boro bonus peye gecho!',
    },
  },
  Bengali: {
    1: {
      title: 'দিন ১: দারুণ শুরু!',
      celebrationLine: 'প্রথম দিনের কথা রাখলে! আজকের চা আর কয়েন দুটোই তোমার।',
      toastLine: 'দিন ১ পাক্কা! কয়েন পেয়ে গেছো!',
    },
    2: {
      title: 'দিন ২: আবার দেখা হলো!',
      celebrationLine: 'পরপর দুই দিন! চরিত্ররাও তোমার খোঁজ করছিল।',
      toastLine: 'দিন ২ সেফ! কয়েন পেয়ে গেছো!',
    },
    3: {
      title: 'দিন ৩: হ্যাটট্রিক হয়ে গেল!',
      celebrationLine: 'তিন দিন লাগাতার—এবার গল্পের আসল মজা শুরু হলো!',
      toastLine: 'হ্যাটট্রিক! কয়েন পেয়ে গেছো!',
    },
    4: {
      title: 'দিন ৪: আড্ডা জমে ক্ষীর!',
      celebrationLine: 'চার দিনও মিস করোনি! তোমার স্ট্রিকের আগুন দারুণ জ্বলছে।',
      toastLine: '৪-দিনের স্ট্রিক সেফ আছে!',
    },
    5: {
      title: 'দিন ৫: হাই-ফাইভ বন্ধু!',
      celebrationLine: 'পাঁচ দিন পুরো! সপ্তাহের বড় উপহার থেকে আর মাত্র দু-কদম দূরে।',
      toastLine: 'হাই-ফাইভ! কয়েন পেয়ে গেছো!',
    },
    6: {
      title: 'দিন ৬: কাল বড় ধামাকা!',
      celebrationLine: 'ছয় দিনের বাজিমাত! কাল আসলেই সপ্তাহের সবচেয়ে বড় বোনাস।',
      toastLine: 'দিন ৬ শেষ! কাল বড় বোনাস!',
    },
    7: {
      title: 'দিন ৭: সপ্তাহের চ্যাম্পিয়ন!',
      celebrationLine: 'সাত দিন লাগাতার! কেল্লা ফতে করেছো বস—সপ্তাহের সবচেয়ে বড় বোনাস তোমার হাতে!',
      toastLine: 'দিন ৭ ধামাকা! বড় বोनাস পেয়ে গেছো!',
    },
  },
  English: {
    1: {
      title: 'Day 1: Fresh Spark!',
      celebrationLine: 'First day locked in! Grab your warm chai and your starter coins.',
      toastLine: 'Day 1 locked! Coins added!',
    },
    2: {
      title: 'Day 2: Back for More!',
      celebrationLine: 'Two days in a row! Your story partners were waiting for you.',
      toastLine: 'Day 2 safe! Coins added!',
    },
    3: {
      title: 'Day 3: Hat-Trick Energy!',
      celebrationLine: 'Three days straight—now the real plot twists start kicking in!',
      toastLine: 'Hat-trick! Coins added!',
    },
    4: {
      title: 'Day 4: Rhythm Locked!',
      celebrationLine: 'Four days without a miss! Your streak flame is glowing bright.',
      toastLine: '4-day streak is safe!',
    },
    5: {
      title: 'Day 5: High-Five!',
      celebrationLine: 'Five days strong! Just two steps left to the big weekly treasure.',
      toastLine: 'High-five! Coins added!',
    },
    6: {
      title: 'Day 6: Eve of the Finale!',
      celebrationLine: 'Six days done! Show up tomorrow to claim the biggest reward of the week.',
      toastLine: 'Day 6 done! Big finale tomorrow!',
    },
    7: {
      title: 'Day 7: Full-Week Legend!',
      celebrationLine: 'Seven days straight! Sound the dhol—the grand weekly bonus and glory are all yours!',
      toastLine: 'Day 7 Jackpot! Grand bonus claimed!',
    },
  },
};

export function getStreakDayCopy(dayNum: number, language?: AppLanguage | string): StreakDayCopy {
  const lang = normalizeAppLanguage(language);
  const clamped = ((Math.max(1, Math.floor(dayNum)) - 1) % 7) + 1;
  const entry = STREAK_DAY_COPY[lang][clamped];
  return {
    day: clamped,
    title: entry.title,
    celebrationLine: entry.celebrationLine,
    toastLine: entry.toastLine,
  };
}

export interface LocalizedUiCopy {
  // Natural Buttons & Labels
  letUsStart: string;
  moveAhead: string;
  goBack: string;
  tryAgain: string;
  jumpIntoStory: string;
  keepTalking: string;
  sendUtr: string;
  lockAnswer: string;
  makeAvatar: string;
  saveChanges: string;
  savedToast: string;
  coinsReceivedToast: string;
  streakSafeToast: string;
  copiedToast: string;
  storyResetToast: string;
  favouritesChip: string;
  allStoriesChip: string;
  opensInPrefix: string;
  badgeEarnedLabel: string;
  badgeLockedLabel: string;

  // Empty States
  emptyChatsTitle: string;
  emptyChatsBody: string;
  emptyChatsCta: string;

  emptyFavouritesTitle: string;
  emptyFavouritesBody: string;
  emptyFavouritesCta: string;

  emptySearchTitle: string;
  emptySearchBody: string;
  emptySearchCta: string;

  emptyBadgesTitle: string;
  emptyBadgesBody: string;
  emptyBadgesCta: string;

  emptyStreakTitle: string;
  emptyStreakBody: string;
  emptyStreakCta: string;

  // Friendly In-Character Errors & Fast Loading Lines
  chatErrorLine: string;
  rateLimitErrorLine: string;
  networkErrorLine: string;
  genericErrorLine: string;
  serverWakingLine: string;
  stillThinkingLine: string;
  timeoutRetryLine: string;
}

const UI_COPY: Record<AppLanguage, LocalizedUiCopy> = {
  Hinglish: {
    letUsStart: 'Chalo shuru karein',
    moveAhead: 'Aage badho',
    goBack: 'Wapas jaao',
    tryAgain: 'Phir se koshish karo',
    jumpIntoStory: 'Kahani mein utro',
    keepTalking: 'Baat jaari rakho',
    sendUtr: 'UTR bhejo',
    lockAnswer: 'Jawab lock karo',
    makeAvatar: 'Tasveer banao',
    saveChanges: 'Save karo',
    savedToast: 'Save ho gaya!',
    coinsReceivedToast: 'Coins mil gaye!',
    streakSafeToast: 'Streak safe hai!',
    copiedToast: 'Copy ho gaya!',
    storyResetToast: 'Kahani phir se shuru!',
    favouritesChip: 'Pasandida',
    allStoriesChip: 'Saari Kahaniyan',
    opensInPrefix: 'Khulega',
    badgeEarnedLabel: 'Mil gaya',
    badgeLockedLabel: 'Abhi baaki hai',

    emptyChatsTitle: 'Abhi tak सन्नाटा hai yaar!',
    emptyChatsBody: 'Chai thandi ho rahi hai—kisi kirdaar ko hello bolo aur apni pehli kahani shuru karo.',
    emptyChatsCta: 'Chalo shuru karein',

    emptyFavouritesTitle: 'Dil abhi kisi pe aaya nahi?',
    emptyFavouritesBody: 'Jo kahani ya kirdaar dil chhoo jaye, uspe heart daba kar yahan sambhal ke rakh lo.',
    emptyFavouritesCta: 'Kahaniyan dekho',

    emptySearchTitle: 'Aisi koi kahani mili nahi!',
    emptySearchBody: 'Shayad naam kuch alag hai—filter hata kar saari kahaniyan dekh lo.',
    emptySearchCta: 'Saari kahaniyan dikhao',

    emptyBadgesTitle: 'Trophy shelf abhi khaali hai!',
    emptyBadgesBody: 'Kahaniyan padho, roz streak banao aur ek-ek karke saare chamakte badges apne naam karo.',
    emptyBadgesCta: 'Pehla badge jeeto',

    emptyStreakTitle: 'Streak ki chingari abhi baaki hai!',
    emptyStreakBody: 'Aaj ka pehla inaam le lo aur apni 7-din wali streak ki shuruwat karo.',
    emptyStreakCta: 'Aaj se shuru karo',

    chatErrorLine: 'Arre yaar, network ne beech mein chai gira di! Ek baar phir try karein?',
    rateLimitErrorLine: 'Thoda saans le lo yaar! Do pal ruko, phir baat aage badhate hain.',
    networkErrorLine: 'Internet thoda nakhre dikha raha hai. Connection check karke wapas aao!',
    genericErrorLine: 'Kuch chhota sa gadbad ho gaya yaar. Chalo ek baar phir koshish karte hain.',
    serverWakingLine: 'Server jaag raha hai, ek minute...',
    stillThinkingLine: 'Still thinking...',
    timeoutRetryLine: 'Jawab aane mein zyada waqt lag raha hai. Retry par tap karo.',
  },
  Hindi: {
    letUsStart: 'चलो शुरू करें',
    moveAhead: 'आगे बढ़ो',
    goBack: 'वापस जाओ',
    tryAgain: 'फिर से कोशिश करो',
    jumpIntoStory: 'कहानी में उतरो',
    keepTalking: 'बात जारी रखो',
    sendUtr: 'UTR भेजो',
    lockAnswer: 'जवाब लॉक करो',
    makeAvatar: 'तस्वीर बनाओ',
    saveChanges: 'सेव करो',
    savedToast: 'सेव हो गया!',
    coinsReceivedToast: 'कॉइन्स मिल गए!',
    streakSafeToast: 'स्ट्रीक सेफ़ है!',
    copiedToast: 'कॉपी हो गया!',
    storyResetToast: 'कहानी फिर से शुरू!',
    favouritesChip: 'पसंदीदा',
    allStoriesChip: 'सारी कहानियाँ',
    opensInPrefix: 'खुलेगा',
    badgeEarnedLabel: 'मिल गया',
    badgeLockedLabel: 'अभी बाकी है',

    emptyChatsTitle: 'अभी तक सन्नाटा है यार!',
    emptyChatsBody: 'चाय ठंडी हो रही है—किसी किरदार को हेलो बोलो और अपनी पहली कहानी शुरू करो।',
    emptyChatsCta: 'चलो शुरू करें',

    emptyFavouritesTitle: 'दिल अभी किसी पर आया नहीं?',
    emptyFavouritesBody: 'जो कहानी या किरदार दिल छू जाए, उस पर दिल का बटन दबाकर यहाँ सहेज लो।',
    emptyFavouritesCta: 'कहानियाँ देखो',

    emptySearchTitle: 'ऐसी कोई कहानी मिली नहीं!',
    emptySearchBody: 'शायद नाम कुछ अलग है—फ़िल्टर हटाकर सारी कहानियाँ देख लो।',
    emptySearchCta: 'सारी कहानियाँ दिखाओ',

    emptyBadgesTitle: 'ट्रॉफ़ी शेल्फ़ अभी खाली है!',
    emptyBadgesBody: 'कहानियाँ पढ़ो, रोज़ स्ट्रीक बनाओ और एक-एक करके सारे चमकते बैज अपने नाम करो।',
    emptyBadgesCta: 'पहला बैज जीतो',

    emptyStreakTitle: 'स्ट्रीक की चिंगारी अभी बाकी है!',
    emptyStreakBody: 'आज का पहला इनाम ले लो और अपनी 7-दिन वाली स्ट्रीक की शुरुआत करो।',
    emptyStreakCta: 'आज से शुरू करो',

    chatErrorLine: 'अरे यार, नेटवर्क ने बीच में चाय गिरा दी! एक बार फिर ट्राई करें?',
    rateLimitErrorLine: 'थोड़ा साँस ले लो यार! दो पल रुको, फिर बात आगे बढ़ाते हैं।',
    networkErrorLine: 'इंटरनेट थोड़ा नखरे दिखा रहा है। कनेक्शन चेक करके वापस आओ!',
    genericErrorLine: 'कुछ छोटी सी गड़बड़ हो गई यार। चलो एक बार फिर कोशिश करते हैं।',
    serverWakingLine: 'सर्वर जाग रहा है, एक मिनट...',
    stillThinkingLine: 'अभी सोच रहा है...',
    timeoutRetryLine: 'जवाब आने में ज़्यादा समय लग रहा है। फिर से कोशिश करें।',
  },
  Banglish: {
    letUsStart: 'Cholo shuru kori',
    moveAhead: 'Egiye cholo',
    goBack: 'Phire jao',
    tryAgain: 'Abar cheshta koro',
    jumpIntoStory: 'Golpe ঢুকে poro',
    keepTalking: 'Adda chaliye jao',
    sendUtr: 'UTR pathao',
    lockAnswer: 'Uttor lock koro',
    makeAvatar: 'Chhobi banao',
    saveChanges: 'Save koro',
    savedToast: 'Save hoye geche!',
    coinsReceivedToast: 'Coins peye gecho!',
    streakSafeToast: 'Streak safe ache!',
    copiedToast: 'Copy hoye geche!',
    storyResetToast: 'Golpo abar notun kore shuru!',
    favouritesChip: 'Pochhondo',
    allStoriesChip: 'Shob Golpo',
    opensInPrefix: 'Khulbe',
    badgeEarnedLabel: 'Peye gecho',
    badgeLockedLabel: 'Ekhono baki',

    emptyChatsTitle: 'Ekhono kono adda shuru hoyni!',
    emptyChatsBody: 'Cha thanda hoye jacche toh—jekono character-ke hi bole prothom golpo shuru koro.',
    emptyChatsCta: 'Cholo shuru kori',

    emptyFavouritesTitle: 'Mon ekhono keu keregelo na?',
    emptyFavouritesBody: 'Je golpo ba character bhalo lagbe, tate heart টিপে ekhane jomiye rakho.',
    emptyFavouritesCta: 'Golpo dekho',

    emptySearchTitle: 'Emon kono golpo paoa gelo na!',
    emptySearchBody: 'Hoyto naam-ta ektu alada—filter shoriye shob golpo dekhe nao.',
    emptySearchCta: 'Shob golpo dekhao',

    emptyBadgesTitle: 'Trophy-r tak ekhono khali!',
    emptyBadgesBody: 'Golpo poro, roj streak rakho aar ek-ek kore shob badge nijer kore nao.',
    emptyBadgesCta: 'Prothom badge jeto',

    emptyStreakTitle: 'Streak-er agun ekhono joleni!',
    emptyStreakBody: 'Aajker prothom bonus-ta niye 7-diner streak shuru kore dao.',
    emptyStreakCta: 'Aaj thekei shuru koro',

    chatErrorLine: 'Arre dhur, network majhkhane cha fele diyeche! Abar try korbo?',
    rateLimitErrorLine: 'Ektu dom niye nao bondhu! Du-pala thamo, tarpor abar adda cholbe.',
    networkErrorLine: 'Internet ektu bayna korche. Connection-ta dekhe abar phire esho!',
    genericErrorLine: 'Chhoto ekta golmal hoye geche. Cholo aar ekbar cheshta kori.',
    serverWakingLine: 'Server jagche, ektu daro...',
    stillThinkingLine: 'Ekhono bhabche...',
    timeoutRetryLine: 'Uttor ashte deri hochhe. Retry-te tap koro.',
  },
  Bengali: {
    letUsStart: 'চলো শুরু করি',
    moveAhead: 'এগিয়ে চলো',
    goBack: 'ফিরে যাও',
    tryAgain: 'আবার চেষ্টা করো',
    jumpIntoStory: 'গল্পে ডুব দাও',
    keepTalking: 'আড্ডা চালিয়ে যাও',
    sendUtr: 'UTR পাঠাও',
    lockAnswer: 'উত্তর লক করো',
    makeAvatar: 'ছবি বানাও',
    saveChanges: 'সেভ করো',
    savedToast: 'সেভ হয়ে গেছে!',
    coinsReceivedToast: 'কয়েন পেয়ে গেছো!',
    streakSafeToast: 'স্ট্রিক সেফ আছে!',
    copiedToast: 'কপি হয়ে গেছে!',
    storyResetToast: 'গল্প আবার নতুন করে শুরু!',
    favouritesChip: 'পছন্দের',
    allStoriesChip: 'সব গল্প',
    opensInPrefix: 'খুলবে',
    badgeEarnedLabel: 'পেয়ে গেছো',
    badgeLockedLabel: 'এখনো বাকি',

    emptyChatsTitle: 'এখনো কোনো আড্ডা শুরু হয়নি!',
    emptyChatsBody: 'চা ঠান্ডা হয়ে যাচ্ছে তো—যেকোনো চরিত্রকে হাই বলে প্রথম গল্প শুরু করো।',
    emptyChatsCta: 'চলো শুরু করি',

    emptyFavouritesTitle: 'মন এখনো কেউ কাড়লো না?',
    emptyFavouritesBody: 'যে গল্প বা চরিত্র ভালো লাগবে, তাতে হার্ট টিপে এখানে জমিয়ে রাখো।',
    emptyFavouritesCta: 'গল্প দেখো',

    emptySearchTitle: 'এমন কোনো গল্প পাওয়া গেল না!',
    emptySearchBody: 'হয়তো নামটা একটু আলাদা—ফিল্টার সরিয়ে সব গল্প দেখে নাও।',
    emptySearchCta: 'সব গল্প দেখাও',

    emptyBadgesTitle: 'ট্রফির তাক এখনো খালি!',
    emptyBadgesBody: 'গল্প পড়ো, রোজ স্ট্রিক রাখো আর এক-এক করে সব ব্যাজ নিজের করে নাও।',
    emptyBadgesCta: 'প্রথম ব্যাজ জেতো',

    emptyStreakTitle: 'স্ট্রিকের আগুন এখনো জ্বলেনি!',
    emptyStreakBody: 'আজকের প্রথম বোনাসটা নিয়ে ৭-দিনের স্ট্রিক শুরু করে দাও।',
    emptyStreakCta: 'আজ থেকেই শুরু করো',

    chatErrorLine: 'আরে ধুর, নেটওয়ার্ক মাঝখানে চা ফেলে দিয়েছে! আবার ট্রাই করবো?',
    rateLimitErrorLine: 'একটু দম নিয়ে নাও বন্ধু! দু-পল থামো, তারপর আবার আড্ডা চলবে।',
    networkErrorLine: 'ইন্টারনেট একটু বায়না করছে। কানেকশনটা দেখে আবার ফিরে এসো!',
    genericErrorLine: 'ছোট একটা গোলমাল হয়ে গেছে। চলো আর একবার চেষ্টা করি।',
    serverWakingLine: 'সার্ভার জাগছে, একটু দাঁড়াও...',
    stillThinkingLine: 'এখনো ভাবছে...',
    timeoutRetryLine: 'উত্তর আসতে বেশি সময় লাগছে। আবার চেষ্টা করো।',
  },
  English: {
    letUsStart: 'Let’s dive in',
    moveAhead: 'Keep going',
    goBack: 'Head back',
    tryAgain: 'Try again',
    jumpIntoStory: 'Step into the story',
    keepTalking: 'Keep chatting',
    sendUtr: 'Send UTR',
    lockAnswer: 'Lock answer',
    makeAvatar: 'Create portrait',
    saveChanges: 'Save',
    savedToast: 'Saved!',
    coinsReceivedToast: 'Coins added!',
    streakSafeToast: 'Streak is safe!',
    copiedToast: 'Copied!',
    storyResetToast: 'Fresh start ready!',
    favouritesChip: 'Favourites',
    allStoriesChip: 'All Stories',
    opensInPrefix: 'Opens in',
    badgeEarnedLabel: 'Earned',
    badgeLockedLabel: 'Locked',

    emptyChatsTitle: 'Quiet as an empty tapri right now!',
    emptyChatsBody: 'Your chai is getting cold—say hello to a character and kick off your first story.',
    emptyChatsCta: 'Let’s dive in',

    emptyFavouritesTitle: 'No stories saved to your heart yet!',
    emptyFavouritesBody: 'Tap the heart on any story you love so you can find it right here anytime.',
    emptyFavouritesCta: 'Browse stories',

    emptySearchTitle: 'No stories matched that vibe!',
    emptySearchBody: 'Try another name or clear your filters to see the full lineup.',
    emptySearchCta: 'Show all stories',

    emptyBadgesTitle: 'Your trophy shelf is waiting!',
    emptyBadgesBody: 'Play through stories, keep your daily streak alive, and collect shiny badges along the way.',
    emptyBadgesCta: 'Win your first badge',

    emptyStreakTitle: 'Your streak spark is waiting!',
    emptyStreakBody: 'Grab today’s reward to light up Day 1 of your 7-day cycle.',
    emptyStreakCta: 'Light Day 1 now',

    chatErrorLine: 'Oops, the network spilled the chai mid-scene! Want to try that reply again?',
    rateLimitErrorLine: 'Easy there! Give it a few seconds to catch its breath, then try again.',
    networkErrorLine: 'Looks like your internet is acting up. Check your signal and try again!',
    genericErrorLine: 'Something tripped backstage. Let’s give that one more try.',
    serverWakingLine: 'Server is waking up, just a moment...',
    stillThinkingLine: 'Still thinking...',
    timeoutRetryLine: 'This is taking longer than usual. Tap Retry to try again.',
  },
};

export function getUiCopy(language?: AppLanguage | string): LocalizedUiCopy {
  const lang = normalizeAppLanguage(language);
  return UI_COPY[lang];
}
