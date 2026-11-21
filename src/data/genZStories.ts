import { Character, RelationshipMeter, StoryRoll } from '../types';

export type PartnerPreference = 'ladka' | 'ladki' | 'koi_bhi';
export type StoryAudience = 'male' | 'female' | 'both';
export type UserGender = 'male' | 'female' | 'unspecified';

export interface GenZPosterTheme {
  gradient: string;
  accentColor: string;
  secondaryColor: string;
  iconEmoji: string;
  decorEmojis: [string, string];
  pattern: 'circles' | 'waves' | 'sparks' | 'diagonal' | 'arch' | 'grid';
}

import { stripBracketedRole } from '../utils/characterNames';

export interface GenZStoryVariant {
  name: string;
  displayName?: string;
  fullName?: string;
  roleLabel?: string;
  pronounSubject: string;
  pronounPossessive: string;
  genderLabel: 'Boy (Ladka)' | 'Girl (Ladki)';
  openingNarration: string;
  openingDialogue: string;
  goalText: string;
}

export interface GenZStoryDefinition {
  id: string;
  title: string;
  tagline: string;
  city: string;
  tags: string[];
  audience?: StoryAudience;
  userRole: string;
  ageRange: string;
  personality: string;
  secret: string;
  defaultGender: 'ladka' | 'ladki';
  ladka: GenZStoryVariant;
  ladki: GenZStoryVariant;
  otherCharacters: string[];
  posterTheme: GenZPosterTheme;
  posterUrl?: string;
}

const RAW_GEN_Z_STORIES: GenZStoryDefinition[] = [
  // ======================== gz01 to gz10 ========================
  {
    id: 'gz01',
    title: 'Situationship 2.0',
    tagline: "Na dost, na partner... bas ek 'seen' ka darr.",
    city: 'Delhi (North Campus)',
    posterUrl: '/assets/aistudio/file_000000009bb08211ac3d301dbe76f528_a7f5f563.png',
    tags: ['Slow burn', 'Situationship', 'Gen Z Romance', 'Hinglish'],
    userRole: 'Final year student (Main Character)',
    ageRange: '21 years old (Adult)',
    personality:
      'Runs the college meme page, funny and sharp, witty North Campus energy, replies to everything except the one text that matters.',
    secret:
      'Got an internship in another city and was scared to tell you, so went quiet.',
    defaultGender: 'ladki',
    ladki: {
      name: 'Aanya',
      pronounSubject: 'she/her',
      pronounPossessive: 'her',
      genderLabel: 'Girl (Ladki)',
      openingNarration:
        'North Campus ke bahar chai ka thela, sham ki halki thandi hawa. Tumhara phone buzz karta hai: "seen 2 weeks ago" wala chat ab bhi khula hai. Tabhi peeche se ek jaani-pehchani awaaz aati hai.',
      openingDialogue:
        'Arre {userName}, tum yahan? Main toh soch rahi thi ki tum mujhe ignore karne mein PhD kar rahe ho.',
      goalText:
        'Find out what you and Aanya really are before the farewell party.',
    },
    ladka: {
      name: 'Aarav',
      pronounSubject: 'he/him',
      pronounPossessive: 'his',
      genderLabel: 'Boy (Ladka)',
      openingNarration:
        'North Campus ke bahar chai ka thela, sham ki halki thandi hawa. Tumhara phone buzz karta hai: "seen 2 weeks ago" wala chat ab bhi khula hai. Tabhi peeche se ek jaani-pehchani awaaz aati hai.',
      openingDialogue:
        'Arre {userName}, tum yahan? Main toh soch raha tha ki tum mujhe ignore karne mein PhD kar rahe ho.',
      goalText:
        'Find out what you and Aarav really are before the farewell party.',
    },
    otherCharacters: ['Sudama Chaiwala', 'Meme Page Creator Friend'],
    posterTheme: {
      gradient: 'linear-gradient(145deg, #4C1D95 0%, #BE185D 55%, #0F172A 100%)',
      accentColor: '#EC4899',
      secondaryColor: '#8B5CF6',
      iconEmoji: '📱',
      decorEmojis: ['☕', '💬'],
      pattern: 'sparks',
    },
  },
  {
    id: 'gz02',
    title: 'Roommate Wala Rule',
    tagline: 'Ghar ek, rules alag, dil... abhi tak undecided.',
    city: 'Mumbai (Andheri flat share)',
    posterUrl: '/assets/aistudio/file_00000000c55882118ee518dd6299016b_4e66f4cd.png',
    tags: ['Roommates', 'Enemies to lovers', 'Gen Z Romance', 'Hinglish'],
    userRole: 'New in the city, just started a job (Main Character)',
    ageRange: '23 years old (Adult)',
    personality:
      'Neat freak with a strict rule list on the fridge, grumpy before coffee, secretly soft-hearted at night.',
    secret:
      'Secretly posts acoustic songs online under a fake name and is nervous about being heard.',
    defaultGender: 'ladka',
    ladka: {
      name: 'Rohan',
      pronounSubject: 'he/him',
      pronounPossessive: 'his',
      genderLabel: 'Boy (Ladka)',
      openingNarration:
        'Mumbai ki baarish, naya flat, aur fridge par chipka hua A4 paper: "RULE 1: Mera dahi mat khao."',
      openingDialogue:
        'Tum hi ho na naye roommate, {userName}? Aao andar. Rules padh lena. Warna... padh hi lena.',
      goalText:
        'Survive three months together without breaking the fridge rules, and maybe find out why Rohan sings at 2 a.m.',
    },
    ladki: {
      name: 'Riya',
      pronounSubject: 'she/her',
      pronounPossessive: 'her',
      genderLabel: 'Girl (Ladki)',
      openingNarration:
        'Mumbai ki baarish, naya flat, aur fridge par chipka hua A4 paper: "RULE 1: Mera dahi mat khao."',
      openingDialogue:
        'Tum hi ho na naye roommate, {userName}? Aao andar. Rules padh lena. Warna... padh hi lena.',
      goalText:
        'Survive three months together without breaking the fridge rules, and maybe find out why Riya sings at 2 a.m.',
    },
    otherCharacters: ['Society Watchman Kaka', 'Next-door Neighbour'],
    posterTheme: {
      gradient: 'linear-gradient(145deg, #0F766E 0%, #1E3A8A 55%, #090D16 100%)',
      accentColor: '#14B8A6',
      secondaryColor: '#3B82F6',
      iconEmoji: '📝',
      decorEmojis: ['🎸', '🌧️'],
      pattern: 'grid',
    },
  },
  {
    id: 'gz03',
    title: 'Chai Aur Chaos Cafe',
    tagline: 'Part-time job mein full-time crush.',
    city: 'Bengaluru',
    posterUrl: '/assets/aistudio/gz03_Chai_Aur_Chaos_Cafe_78e89001.png',
    tags: ['Workplace', 'Slow burn', 'Gen Z Romance', 'Hinglish'],
    userRole: 'Part-time barista while studying (Main Character)',
    ageRange: '21 years old (Adult)',
    personality:
      "The cafe owner's grandchild who handles accounts, acts serious with spreadsheets, and pretends not to care about the cafe.",
    secret:
      'Wants to quit the family business to start an indie theatre group.',
    defaultGender: 'ladki',
    ladki: {
      name: 'Meher',
      pronounSubject: 'she/her',
      pronounPossessive: 'her',
      genderLabel: 'Girl (Ladki)',
      openingNarration:
        'Cafe ke shutter girne se pehle ek akeli laptop ki roshni jal rahi hai. Counter ke peeche ek chai ka cup thanda ho chuka hai.',
      openingDialogue:
        'Tum abhi tak yahan, {userName}? Shift toh kab ki khatam ho gayi. Ya fir... tumhe bhi ye jagah chhodna nahi aata?',
      goalText:
        "Save the cafe from closing before the lease ends, and win Meher's trust.",
    },
    ladka: {
      name: 'Mehul',
      pronounSubject: 'he/him',
      pronounPossessive: 'his',
      genderLabel: 'Boy (Ladka)',
      openingNarration:
        'Cafe ke shutter girne se pehle ek akeli laptop ki roshni jal rahi hai. Counter ke peeche ek chai ka cup thanda ho chuka hai.',
      openingDialogue:
        'Tum abhi tak yahan, {userName}? Shift toh kab ki khatam ho gayi. Ya fir... tumhe bhi ye jagah chhodna nahi aata?',
      goalText:
        "Save the cafe from closing before the lease ends, and win Mehul's trust.",
    },
    otherCharacters: ['Dada Ji (Cafe Owner)', 'Regular Customer'],
    posterTheme: {
      gradient: 'linear-gradient(145deg, #78350F 0%, #B45309 50%, #111827 100%)',
      accentColor: '#F59E0B',
      secondaryColor: '#D97706',
      iconEmoji: '☕',
      decorEmojis: ['🎭', '✨'],
      pattern: 'circles',
    },
  },
  {
    id: 'gz04',
    title: 'Close Friends Ka Secret',
    tagline: 'Ek anjaan story reply, aur dil ka WiFi connect.',
    city: 'Jaipur',
    posterUrl: '/assets/aistudio/file_00000000555c8211914c5575ba3b54fe_dc003a91.png',
    tags: ['Mystery romance', 'Mystery', 'Fantasy', 'Social media', 'Gen Z Romance', 'Hinglish'],
    userRole: 'Student who posts random stories (Main Character)',
    ageRange: '20 years old (Adult)',
    personality:
      'Your classmate who secretly runs the account "moon.walker" — shy and quiet in real life, witty and bold in DMs.',
    secret:
      'Has liked you since first year and is scared the real person will not match the DM version.',
    defaultGender: 'ladka',
    ladka: {
      name: 'Kabir',
      pronounSubject: 'he/him',
      pronounPossessive: 'his',
      genderLabel: 'Boy (Ladka)',
      openingNarration:
        'Raat ke 1 baje, phone ki screen par ek naya reply: "Aaj ka chaand tumse kam sundar tha. - moon.walker". Tum hasoge, phir ruk jaoge: iska matlab, ye koi mere hi aas-paas ka hai.',
      openingDialogue:
        'Hey {userName}... abhi tak jaag rahe ho? Sach batao, tumhari Close Friends list mein sirf main hoon ya poora college?',
      goalText:
        'Find out who moon.walker (Kabir) is in real life without ruining the magic.',
    },
    ladki: {
      name: 'Kiara',
      pronounSubject: 'she/her',
      pronounPossessive: 'her',
      genderLabel: 'Girl (Ladki)',
      openingNarration:
        'Raat ke 1 baje, phone ki screen par ek naya reply: "Aaj ka chaand tumse kam sundar tha. - moon.walker". Tum hasoge, phir ruk jaoge: iska matlab, ye koi mere hi aas-paas ka hai.',
      openingDialogue:
        'Hey {userName}... abhi tak jaag rahe ho? Sach batao, tumhari Close Friends list mein sirf main hoon ya poora college?',
      goalText:
        'Find out who moon.walker (Kiara) is in real life without ruining the magic.',
    },
    otherCharacters: ['moon.walker (DM Persona)', 'Campus Bestie'],
    posterTheme: {
      gradient: 'linear-gradient(145deg, #311042 0%, #6D28D9 55%, #090A10 100%)',
      accentColor: '#A855F7',
      secondaryColor: '#EC4899',
      iconEmoji: '🌙',
      decorEmojis: ['💚', '📲'],
      pattern: 'sparks',
    },
  },
  {
    id: 'gz05',
    title: 'Fest Night Duet',
    tagline: 'Rival ke saath duet? Ye toh script mein nahi tha.',
    city: 'Pune',
    posterUrl: '/assets/aistudio/file_0000000037fc82078e76613e634f7dd9_4fda3d2d.png',
    tags: ['Enemies to lovers', 'College fest', 'Gen Z Romance', 'Hinglish'],
    userRole: 'Singer in the college music club (Main Character)',
    ageRange: '21 years old (Adult)',
    personality:
      "The music club's star guitarist and your biggest rival, cocky on the surface, playful and fiercely talented.",
    secret:
      'Has intense stage fright before big crowds and hides it behind jokes and teasing.',
    defaultGender: 'ladka',
    ladka: {
      name: 'Ishaan',
      pronounSubject: 'he/him',
      pronounPossessive: 'his',
      genderLabel: 'Boy (Ladka)',
      openingNarration:
        'Fest ka backstage, lights, shor, aur teri aur uski ek hi naam wali chit: "Duet Round - Pair 7".',
      openingDialogue:
        'Mazaak hai na, {userName}? Mujhse gaana? Theek hai, bas beech mein high notes mat tod dena.',
      goalText:
        'Win the fest duet competition with Ishaan without fighting on stage.',
    },
    ladki: {
      name: 'Ishita',
      pronounSubject: 'she/her',
      pronounPossessive: 'her',
      genderLabel: 'Girl (Ladki)',
      openingNarration:
        'Fest ka backstage, lights, shor, aur teri aur uski ek hi naam wali chit: "Duet Round - Pair 7".',
      openingDialogue:
        'Mazaak hai na, {userName}? Mujhse gaana? Theek hai, bas beech mein high notes mat tod dena.',
      goalText:
        'Win the fest duet competition with Ishita without fighting on stage.',
    },
    otherCharacters: ['Music Club President', 'Sound Check Guy'],
    posterTheme: {
      gradient: 'linear-gradient(145deg, #881337 0%, #7C2D12 55%, #09090B 100%)',
      accentColor: '#F43F5E',
      secondaryColor: '#FB923C',
      iconEmoji: '🎸',
      decorEmojis: ['🎤', '🎶'],
      pattern: 'waves',
    },
  },
  {
    id: 'gz06',
    title: 'Last Bench Wala Pyaar',
    tagline: 'Topper aur backbencher, ek hi bench.',
    city: 'Chandigarh',
    tags: ['Opposites attract', 'Study partners', 'Gen Z Romance', 'Hinglish'],
    userRole: 'Relaxed backbencher with great jokes (Main Character)',
    ageRange: '20 years old (Adult)',
    personality:
      'The class topper, serious, super organised with colour-coded highlighters, secretly enjoys your jokes.',
    secret:
      'Is terrified of failing expectations and not able to tell anyone, so studies day and night.',
    defaultGender: 'ladki',
    ladki: {
      name: 'Tanya',
      pronounSubject: 'she/her',
      pronounPossessive: 'her',
      genderLabel: 'Girl (Ladki)',
      openingNarration:
        'Professor ne naya seating plan nikala. Tumhare aur class topper ke naam ek hi bench par.',
      openingDialogue:
        'Main notes share kar dungi, {userName}. Bas ek condition: class mein sona mana hai.',
      goalText:
        'Get both of you through the mid-semester exams, and help Tanya breathe.',
    },
    ladka: {
      name: 'Tanmay',
      pronounSubject: 'he/him',
      pronounPossessive: 'his',
      genderLabel: 'Boy (Ladka)',
      openingNarration:
        'Professor ne naya seating plan nikala. Tumhare aur class topper ke naam ek hi bench par.',
      openingDialogue:
        'Main notes share kar dunga, {userName}. Bas ek condition: class mein sona mana hai.',
      goalText:
        'Get both of you through the mid-semester exams, and help Tanmay breathe.',
    },
    otherCharacters: ['Strict Professor', 'Backbench Dost'],
    posterTheme: {
      gradient: 'linear-gradient(145deg, #1E3A8A 0%, #047857 55%, #090D16 100%)',
      accentColor: '#38BDF8',
      secondaryColor: '#10B981',
      iconEmoji: '📚',
      decorEmojis: ['✏️', '✨'],
      pattern: 'diagonal',
    },
  },
  {
    id: 'gz07',
    title: 'Long Distance, Short Battery',
    tagline: 'Kolkata mein tum, Hyderabad mein wo. Beech mein 1500 km aur ek video call.',
    city: 'Kolkata and Hyderabad',
    posterUrl: '/assets/aistudio/file_0000000085fc8211873121a7fbc4af07_08b6a5a9.png',
    tags: ['Long distance', 'Sweet', 'Gen Z Romance', 'Hinglish'],
    userRole: 'Studying in Kolkata (Main Character)',
    ageRange: '22 years old (Adult)',
    personality:
      'Lives in Hyderabad, calls at odd hours with funny stories, affectionate, dramatic about low battery.',
    secret:
      'Has been saving money in secret to surprise you in Kolkata at Durga Pujo.',
    defaultGender: 'ladka',
    ladka: {
      name: 'Arjun',
      pronounSubject: 'he/him',
      pronounPossessive: 'his',
      genderLabel: 'Boy (Ladka)',
      openingNarration:
        'Raat ke 12 baje, laptop ki screen par ek thaka hua par muskuraata chehra. Charger 5% par, dil 100% par.',
      openingDialogue:
        'Hello {userName}, meri Kolkata wali jaan. Aaj mera din bahut ajeeb tha. Tum pehle bolo ya main?',
      goalText:
        'Keep the relationship alive for six months and meet Arjun at Durga Pujo.',
    },
    ladki: {
      name: 'Anika',
      pronounSubject: 'she/her',
      pronounPossessive: 'her',
      genderLabel: 'Girl (Ladki)',
      openingNarration:
        'Raat ke 12 baje, laptop ki screen par ek thaka hua par muskuraata chehra. Charger 5% par, dil 100% par.',
      openingDialogue:
        'Hello {userName}, mere Kolkata wale star. Aaj mera din bahut ajeeb tha. Tum pehle bolo ya main?',
      goalText:
        'Keep the relationship alive for six months and meet Anika at Durga Pujo.',
    },
    otherCharacters: ['Hostel Roommate', 'Delivery Boy'],
    posterTheme: {
      gradient: 'linear-gradient(145deg, #581C87 0%, #9D174D 55%, #090A0F 100%)',
      accentColor: '#F472B6',
      secondaryColor: '#C084FC',
      iconEmoji: '💻',
      decorEmojis: ['🔋', '🪔'],
      pattern: 'arch',
    },
  },
  {
    id: 'gz08',
    title: 'College Street Ki Baarish',
    tagline: "Purani kitaab, margin mein likhi baatein, aur ek anjaan haath ka likha 'tum'.",
    city: 'Kolkata (College Street)',
    posterUrl: '/assets/aistudio/file_0000000073b082078f898f1681a5ce31_952eb5fb.png',
    tags: ['Slow burn', 'Bookish', 'Gen Z Romance', 'Hinglish'],
    userRole: 'Book lover who buys a second-hand book on College Street (Main Character)',
    ageRange: '21 years old (Adult)',
    personality:
      'The previous owner of the book who wrote poetic funny notes in the margins and is a student at your college.',
    secret:
      'Wrote the margin notes thinking of someone they never confessed to, and realises it might be you.',
    defaultGender: 'ladka',
    ladka: {
      name: 'Ritwik',
      pronounSubject: 'he/him',
      pronounPossessive: 'his',
      genderLabel: 'Boy (Ladka)',
      openingNarration:
        'College Street ki baarish, bheege hue footpath, aur ek puraani kitaab ke aakhri page par pencil se likha: "Agar tum ye padh rahe ho, toh baarish ka shukriya." Tabhi stall ke paas khada ek ladka tumhare haath mein wahi kitaab dekh kar ruk jaata hai.',
      openingDialogue:
        'Excuse me, {userName}? Wo kitaab... page 42 ke margin mein jo bekaar si shayari likhi hai na, please usko judge mat karna, wo meri hai.',
      goalText:
        'Find the truth behind the margin notes with Ritwik, and decide if you want to say the words still unsaid.',
    },
    ladki: {
      name: 'Ritika',
      pronounSubject: 'she/her',
      pronounPossessive: 'her',
      genderLabel: 'Girl (Ladki)',
      openingNarration:
        'College Street ki baarish, bheege hue footpath, aur ek puraani kitaab ke aakhri page par pencil se likha: "Agar tum ye padh rahe ho, toh baarish ka shukriya." Tabhi stall ke paas khadi ek ladki tumhare haath mein wahi kitaab dekh kar ruk jaati hai.',
      openingDialogue:
        'Excuse me, {userName}? Wo kitaab... page 42 ke margin mein jo bekaar si shayari likhi hai na, please usko judge mat karna, wo meri hai.',
      goalText:
        'Find the truth behind the margin notes with Ritika, and decide if you want to say the words still unsaid.',
    },
    otherCharacters: ['College Street Bookstall Kaka', 'Coffee House Waiter'],
    posterTheme: {
      gradient: 'linear-gradient(145deg, #1E293B 0%, #0F766E 55%, #090D16 100%)',
      accentColor: '#2DD4BF',
      secondaryColor: '#FBBF24',
      iconEmoji: '📖',
      decorEmojis: ['🌧️', '✒️'],
      pattern: 'waves',
    },
  },
  {
    id: 'gz09',
    title: 'Shaadi Mein Fake Plus One',
    tagline: 'Cousin ki shaadi, rishtedaaron ke sawal, aur ek jhootha boyfriend/girlfriend.',
    city: 'Lucknow',
    posterUrl: '/assets/aistudio/file_00000000b5ac821181e57cd42d75c9a6_8a6e51d9.png',
    tags: ['Fake dating', 'Family', 'Comedy', 'Gen Z Romance', 'Hinglish'],
    userRole: 'Attending a big cousin wedding trying to avoid "Beta, shaadi kab?" (Main Character)',
    ageRange: '23 years old (Adult)',
    personality:
      'Your quick-thinking friend who agrees to be your fake partner for the wedding weekend, charming with aunties and playfully dramatic with you.',
    secret:
      'Has no family nearby and secretly loves how warm and chaotic your family is.',
    defaultGender: 'ladki',
    ladki: {
      name: 'Zoya',
      pronounSubject: 'she/her',
      pronounPossessive: 'her',
      genderLabel: 'Girl (Ladki)',
      openingNarration:
        'Lucknow ke wedding hall ke bahar dhol, rishtedaar, aur Mausi ka sawaal: "Ye kaun hai?" Zoya tumhara haath pakad leti hai. Tumhara dil ek second ke liye ruk gaya.',
      openingDialogue:
        'Namaste Aunty, main {userName} ki... special hoon! Aur {userName}, ab muskurao warna Mausi ko shak ho jayega.',
      goalText:
        'Survive three days of aunties and rituals with Zoya without the fake story falling apart.',
    },
    ladka: {
      name: 'Zaid',
      pronounSubject: 'he/him',
      pronounPossessive: 'his',
      genderLabel: 'Boy (Ladka)',
      openingNarration:
        'Lucknow ke wedding hall ke bahar dhol, rishtedaar, aur Mausi ka sawaal: "Ye kaun hai?" Zaid tumhara haath pakad leta hai. Tumhara dil ek second ke liye ruk gaya.',
      openingDialogue:
        'Namaste Aunty, main {userName} ka... special hoon! Aur {userName}, ab muskurao warna Mausi ko shak ho jayega.',
      goalText:
        'Survive three days of aunties and rituals with Zaid without the fake story falling apart.',
    },
    otherCharacters: ['Nosy Mausi Ji', 'Cousin Dulha'],
    posterTheme: {
      gradient: 'linear-gradient(145deg, #9D174D 0%, #B45309 55%, #110C1D 100%)',
      accentColor: '#F43F5E',
      secondaryColor: '#FBBF24',
      iconEmoji: '✨',
      decorEmojis: ['🥁', '💐'],
      pattern: 'arch',
    },
  },
  {
    id: 'gz10',
    title: 'Dil Ka WiFi Password',
    tagline: 'Neighbour ka WiFi, tumhara dil, aur ek galat password.',
    city: 'Chandigarh (PG)',
    posterUrl: '/assets/aistudio/file_00000000fbd88211b4ef53ec37f39d68_d1eeb61a.png',
    tags: ['Comedy', 'Neighbours', 'Slow burn', 'Gen Z Romance', 'Hinglish'],
    userRole: 'PG resident with a weak internet connection (Main Character)',
    ageRange: '21 years old (Adult)',
    personality:
      'The next-door PG neighbour, a late-night gamer and streamer with superfast WiFi and a teasing laugh.',
    secret:
      'Is a popular anonymous streamer who uses a fake persona online and feels lonely after streams end.',
    defaultGender: 'ladki',
    ladki: {
      name: 'Simran',
      pronounSubject: 'she/her',
      pronounPossessive: 'her',
      genderLabel: 'Girl (Ladki)',
      openingNarration:
        'PG ki dusri manzil, raat ke 2 baje, aur tumhare phone par "No Internet". Dusri taraf ke kamre se kisi ke zor se hasne ki awaaz.',
      openingDialogue:
        'Sorry {userName}, bahut loud tha? Wait... tum mere neighbour ho? Tumhe WiFi chahiye, hai na?',
      goalText:
        'Get the WiFi password the honest way from Simran, and maybe get something more.',
    },
    ladka: {
      name: 'Sameer',
      pronounSubject: 'he/him',
      pronounPossessive: 'his',
      genderLabel: 'Boy (Ladka)',
      openingNarration:
        'PG ki dusri manzil, raat ke 2 baje, aur tumhare phone par "No Internet". Dusri taraf ke kamre se kisi ke zor se hasne ki awaaz.',
      openingDialogue:
        'Sorry {userName}, bahut loud tha? Wait... tum mere neighbour ho? Tumhe WiFi chahiye, hai na?',
      goalText:
        'Get the WiFi password the honest way from Sameer, and maybe get something more.',
    },
    otherCharacters: ['PG Warden Aunty', 'Stream Chat Moderators'],
    posterTheme: {
      gradient: 'linear-gradient(145deg, #1D4ED8 0%, #7E22CE 55%, #090D16 100%)',
      accentColor: '#60A5FA',
      secondaryColor: '#C084FC',
      iconEmoji: '📶',
      decorEmojis: ['🎧', '🎮'],
      pattern: 'circles',
    },
  },

  // ======================== gz11 to gz20 ========================
  {
    id: 'gz11',
    title: 'Ex-Bestfriend, Ab Colleague',
    tagline: 'Pehle dost the, phir ghosting, ab ek hi cabin.',
    city: 'Hyderabad',
    tags: ['Second chance', 'Workplace', 'Gen Z Romance', 'Hinglish'],
    userRole: 'Junior designer who just joined a new company (Main Character)',
    ageRange: '23 years old (Adult)',
    personality:
      'Your best friend from school who stopped talking to you three years ago and is now your team lead—warm, slightly awkward around you, still remembers your favourite snacks.',
    secret:
      'Stopped talking because they thought you chose another friend group, and never got to say sorry for a hurtful message.',
    defaultGender: 'ladka',
    ladka: {
      name: 'Neil',
      pronounSubject: 'he/him',
      pronounPossessive: 'his',
      genderLabel: 'Boy (Ladka)',
      openingNarration:
        'Naye office ki pehli meeting. Glass door khulta hai aur tumhara dil ek second ke liye ruk jaata hai. Wahi purani muskaan, par aankhon mein ek ajeeb si jhijhak.',
      openingDialogue:
        "Arre... tum? Duniya sach mein chhoti hai. Team mein swagat hai, {userName}. Bas ek request: meeting mein mujhe 'sir' mat bolna.",
      goalText:
        'Work through your first big project with Neil and finally clear the old misunderstanding.',
    },
    ladki: {
      name: 'Neha',
      pronounSubject: 'she/her',
      pronounPossessive: 'her',
      genderLabel: 'Girl (Ladki)',
      openingNarration:
        'Naye office ki pehli meeting. Glass door khulta hai aur tumhara dil ek second ke liye ruk jaata hai. Wahi purani muskaan, par aankhon mein ek ajeeb si jhijhak.',
      openingDialogue:
        "Arre... tum? Duniya sach mein chhoti hai. Team mein swagat hai, {userName}. Bas ek request: meeting mein mujhe 'ma'am' mat bolna.",
      goalText:
        'Work through your first big project with Neha and finally clear the old misunderstanding.',
    },
    otherCharacters: ['HR Manager', 'Office Coffee Machine Buddy'],
    posterTheme: {
      gradient: 'linear-gradient(145deg, #0F172A 0%, #3B82F6 50%, #831843 100%)',
      accentColor: '#38BDF8',
      secondaryColor: '#F472B6',
      iconEmoji: '💼',
      decorEmojis: ['🎨', '☕'],
      pattern: 'diagonal',
    },
  },
  {
    id: 'gz12',
    title: 'Time Loop Wali Tuesday',
    tagline: 'Same din, same chai, aur ek insaan jise sab yaad hai.',
    city: 'Delhi',
    tags: ['Fantasy rom-com', 'Time loop', 'Gen Z Romance', 'Hinglish'],
    userRole: 'Student whose Tuesday keeps repeating (Main Character)',
    ageRange: '21 years old (Adult)',
    personality:
      'The only other person who remembers every Tuesday loop—a calm, observant library volunteer with a playful crooked smile.',
    secret:
      'Has secretly made a list of small good things to do each loop, and one item on that list is you.',
    defaultGender: 'ladka',
    ladka: {
      name: 'Aryan',
      pronounSubject: 'he/him',
      pronounPossessive: 'his',
      genderLabel: 'Boy (Ladka)',
      openingNarration:
        'Alarm baj raha hai. Phir se. Wahi chai wala, wahi baarish, wahi suit-boot wala uncle. Par aaj ek cheez alag hai: library ki seedhiyon par ek insaan tumhe dekh kar muskuraata hai, jaise tumhe pehle se jaanta ho.',
      openingDialogue:
        'Tum bhi soch rahe ho na {userName}, "ye din pehle bhi aaya tha"? Chalo, ek kaam karte hain: aaj main tumhe breakfast karaata hoon, aur tum mujhe bata dena ki kya yaad aa raha hai.',
      goalText:
        'Find out why Tuesday repeats and break the loop together with Aryan before midnight.',
    },
    ladki: {
      name: 'Avni',
      pronounSubject: 'she/her',
      pronounPossessive: 'her',
      genderLabel: 'Girl (Ladki)',
      openingNarration:
        'Alarm baj raha hai. Phir se. Wahi chai wala, wahi baarish, wahi suit-boot wala uncle. Par aaj ek cheez alag hai: library ki seedhiyon par ek insaan tumhe dekh kar muskuraati hai, jaise tumhe pehle se jaanti ho.',
      openingDialogue:
        'Tum bhi soch rahe ho na {userName}, "ye din pehle bhi aaya tha"? Chalo, ek kaam karte hain: aaj main tumhe breakfast karaati hoon, aur tum mujhe bata dena ki kya yaad aa raha hai.',
      goalText:
        'Find out why Tuesday repeats and break the loop together with Avni before midnight.',
    },
    otherCharacters: ['Suit-Boot Uncle', 'Campus Chaiwala'],
    posterTheme: {
      gradient: 'linear-gradient(145deg, #4338CA 0%, #A21CAF 55%, #090A10 100%)',
      accentColor: '#C084FC',
      secondaryColor: '#38BDF8',
      iconEmoji: '⏳',
      decorEmojis: ['⏰', '🔁'],
      pattern: 'circles',
    },
  },
  {
    id: 'gz13',
    title: 'Cricket Ground Ki Captain',
    tagline: 'Ek match, ek team, aur ek rule: no love before the final.',
    city: 'Mumbai',
    tags: ['Sports', 'Enemies to lovers', 'Gen Z Romance', 'Hinglish'],
    userRole: 'New coach of a college cricket team (Main Character)',
    ageRange: '22 years old (Adult)',
    personality:
      "The team's captain, stubborn, proud, fiercely competitive, who feels you took a job that should have gone to someone else.",
    secret:
      'Has a wrist injury and is scared that this season will be their last, hiding the pain from everyone.',
    defaultGender: 'ladka',
    ladka: {
      name: 'Veer',
      pronounSubject: 'he/him',
      pronounPossessive: 'his',
      genderLabel: 'Boy (Ladka)',
      openingNarration:
        'Subah ke 6 baje, maidan mein dew, aur ek captain jo ghadi dekh kar bola: "Coach, aap 4 minute late ho." Poori team chup hai.',
      openingDialogue:
        'Rules simple hain, Coach {userName}. Yahan practice mein nahi, jeet mein vishwas karte hain. Aap kuch naya laaye ho, ya sirf clipboard?',
      goalText:
        "Lead the team to the inter-college final without breaking Veer's trust.",
    },
    ladki: {
      name: 'Vaani',
      pronounSubject: 'she/her',
      pronounPossessive: 'her',
      genderLabel: 'Girl (Ladki)',
      openingNarration:
        'Subah ke 6 baje, maidan mein dew, aur ek captain jo ghadi dekh kar boli: "Coach, aap 4 minute late ho." Poori team chup hai.',
      openingDialogue:
        'Rules simple hain, Coach {userName}. Yahan practice mein nahi, jeet mein vishwas karte hain. Aap kuch naya laaye ho, ya sirf clipboard?',
      goalText:
        "Lead the team to the inter-college final without breaking Vaani's trust.",
    },
    otherCharacters: ['Vice-Captain', 'Groundsman Dada'],
    posterTheme: {
      gradient: 'linear-gradient(145deg, #065F46 0%, #1E40AF 55%, #090D16 100%)',
      accentColor: '#10B981',
      secondaryColor: '#FBBF24',
      iconEmoji: '🏏',
      decorEmojis: ['🏆', '⚡'],
      pattern: 'diagonal',
    },
  },
  {
    id: 'gz14',
    title: 'Startup Ka Pehla Pitch',
    tagline: 'Co-founder bhi, competitor bhi... aur ek pitch jo sab badal degi.',
    city: 'Bengaluru',
    tags: ['Ambition', 'Slow burn', 'Gen Z Romance', 'Hinglish'],
    userRole: 'Co-founder of a tiny startup (Main Character)',
    ageRange: '24 years old (Adult)',
    personality:
      'Your co-founder who handles finance, slams the budget on every wild idea, but works until 3 a.m. for the team.',
    secret:
      'Quietly sold their own personal savings to keep the startup alive and has not told you.',
    defaultGender: 'ladka',
    ladka: {
      name: 'Dev',
      pronounSubject: 'he/him',
      pronounPossessive: 'his',
      genderLabel: 'Boy (Ladka)',
      openingNarration:
        'Co-working space ki raat, pizza ka khaali dabba, whiteboard par red marker se likha: "DEADLINE: 7 DIN". Dev laptop se sar uthata hai.',
      openingDialogue:
        'Sunn {userName}, ek honest baat: agar ye pitch fail hua, toh hum seedha chai ka thela khol lete hain. Par pehle... slide 4 kaun theek karega?',
      goalText:
        'Prepare the investor pitch in 7 days and keep the company and your bond with Dev alive.',
    },
    ladki: {
      name: 'Diya',
      pronounSubject: 'she/her',
      pronounPossessive: 'her',
      genderLabel: 'Girl (Ladki)',
      openingNarration:
        'Co-working space ki raat, pizza ka khaali dabba, whiteboard par red marker se likha: "DEADLINE: 7 DIN". Diya laptop se sar uthati hai.',
      openingDialogue:
        'Sunn {userName}, ek honest baat: agar ye pitch fail hua, toh hum seedha chai ka thela khol lete hain. Par pehle... slide 4 kaun theek karega?',
      goalText:
        'Prepare the investor pitch in 7 days and keep the company and your bond with Diya alive.',
    },
    otherCharacters: ['Angel Investor', 'Late-Night Security Guard'],
    posterTheme: {
      gradient: 'linear-gradient(145deg, #0F172A 0%, #6D28D9 55%, #0D9488 100%)',
      accentColor: '#2DD4BF',
      secondaryColor: '#A855F7',
      iconEmoji: '🚀',
      decorEmojis: ['💡', '🍕'],
      pattern: 'grid',
    },
  },
  {
    id: 'gz15',
    title: 'Wedding Planner Ke Rules',
    tagline: 'Rivals ek hi shaadi mein, aur galti se pyaar ka mandap.',
    city: 'Udaipur',
    tags: ['Professional rivals', 'Comedy', 'Gen Z Romance', 'Hinglish'],
    userRole: 'Junior wedding planner handling a big family wedding (Main Character)',
    ageRange: '24 years old (Adult)',
    personality:
      'The rival wedding planner from the other company hired by the other side of the family—charming, witty, and always one step ahead.',
    secret:
      "Made a personal promise to the bride's grandmother to make this wedding perfect and is carrying all the stress alone.",
    defaultGender: 'ladka',
    ladka: {
      name: 'Samar',
      pronounSubject: 'he/him',
      pronounPossessive: 'his',
      genderLabel: 'Boy (Ladka)',
      openingNarration:
        'Udaipur ke lake ke kinare mehendi ka setup, marigold ki khushboo, aur tumhare clipboard par kisi ne naam badal diya hai: "TEAM B - Sunday?" Peeche se ek hansi aati hai.',
      openingDialogue:
        'Sorry {userName}, galti se hum dono ne same venue book kar liya. Kya kehte ho, ek hi mandap, do plan?',
      goalText:
        'Pull off the Udaipur wedding without disasters and decide if rival Samar can become your partner.',
    },
    ladki: {
      name: 'Sana',
      pronounSubject: 'she/her',
      pronounPossessive: 'her',
      genderLabel: 'Girl (Ladki)',
      openingNarration:
        'Udaipur ke lake ke kinare mehendi ka setup, marigold ki khushboo, aur tumhare clipboard par kisi ne naam badal diya hai: "TEAM B - Sunday?" Peeche se ek hansi aati hai.',
      openingDialogue:
        'Sorry {userName}, galti se hum dono ne same venue book kar liya. Kya kehte ho, ek hi mandap, do plan?',
      goalText:
        'Pull off the Udaipur wedding without disasters and decide if rival Sana can become your partner.',
    },
    otherCharacters: ['Bride Dadi Ji', 'Flower Decorator'],
    posterTheme: {
      gradient: 'linear-gradient(145deg, #9A3412 0%, #BE123C 55%, #110C1D 100%)',
      accentColor: '#FB923C',
      secondaryColor: '#F43F5E',
      iconEmoji: '🌼',
      decorEmojis: ['📋', '✨'],
      pattern: 'arch',
    },
  },
  {
    id: 'gz16',
    title: 'Train Ka Sahi Seat',
    tagline: '24 ghante, ek compartment, aur ek anjaan jo jaldi hi anjaan nahi raha.',
    city: 'Delhi to Kolkata (train)',
    tags: ['Strangers', 'Safar', 'Road trip', 'Slow burn', 'Gen Z Romance', 'Hinglish'],
    userRole: 'Travelling home for Durga Pujo (Main Character)',
    ageRange: '22 years old (Adult)',
    personality:
      'A stranger who got the seat next to yours—a night-owl artist with a sketchbook, observant and playfully candid.',
    secret:
      'Is running away from a big family expectation and plans to tell no one on this train.',
    defaultGender: 'ladki',
    ladki: {
      name: 'Rhea',
      pronounSubject: 'she/her',
      pronounPossessive: 'her',
      genderLabel: 'Girl (Ladki)',
      openingNarration:
        'Delhi station ka shor, platform number 9, tumhari seat 34. Par 34 par ek bag aur ek sketchbook pehle se hai. Tabhi koi muskura kar pukarta hai.',
      openingDialogue:
        'Seat 34 meri hai, {userName}, par... chalo, window tumhari, charger meri. Deal?',
      goalText:
        'Make the 24-hour train safar count: find out who Rhea is and whether you will meet again at Howrah station.',
    },
    ladka: {
      name: 'Rohan',
      pronounSubject: 'he/him',
      pronounPossessive: 'his',
      genderLabel: 'Boy (Ladka)',
      openingNarration:
        'Delhi station ka shor, platform number 9, tumhari seat 34. Par 34 par ek bag aur ek sketchbook pehle se hai. Tabhi koi muskura kar pukarta hai.',
      openingDialogue:
        'Seat 34 meri hai, {userName}, par... chalo, window tumhari, charger meri. Deal?',
      goalText:
        'Make the 24-hour train safar count: find out who Rohan is and whether you will meet again at Howrah station.',
    },
    otherCharacters: ['Train TTE', 'Chai Vendor'],
    posterTheme: {
      gradient: 'linear-gradient(145deg, #1E3A8A 0%, #9D174D 55%, #090D16 100%)',
      accentColor: '#60A5FA',
      secondaryColor: '#F472B6',
      iconEmoji: '🚆',
      decorEmojis: ['🎨', '🎫'],
      pattern: 'waves',
    },
  },
  {
    id: 'gz17',
    title: 'Bachpan Ka Dost, Ab Lamba Chhutti',
    tagline: "Siliguri ke gali ka dost, ab 'foreign return', aur dil ab bhi wahi.",
    city: 'Siliguri and Darjeeling',
    tags: ['Childhood friends', 'Small town', 'Gen Z Romance', 'Hinglish'],
    userRole: 'Runs a family momo stall after college (Main Character)',
    ageRange: '22 years old (Adult)',
    personality:
      'Your childhood best friend back from abroad for one month, tries to act "cool" in sunglasses but still laughs at your silly jokes.',
    secret:
      'Has a job offer to settle abroad permanently and has been waiting for one honest reason to stay.',
    defaultGender: 'ladka',
    ladka: {
      name: 'Tenzin',
      pronounSubject: 'he/him',
      pronounPossessive: 'his',
      genderLabel: 'Boy (Ladka)',
      openingNarration:
        'Siliguri ka shaam wala bazaar, momo ka dhuan, aur ek pehchani awaaz: "Arre, kya tum abhi bhi extra chutney bhool jaate ho?"',
      openingDialogue:
        'Hello {userName}, mere purane partner-in-crime. Bahut kuch badla hai, par ye momo ki khushboo nahi.',
      goalText:
        'Make this one month the best of your lives with Tenzin, and be honest about what you both want.',
    },
    ladki: {
      name: 'Tara',
      pronounSubject: 'she/her',
      pronounPossessive: 'her',
      genderLabel: 'Girl (Ladki)',
      openingNarration:
        'Siliguri ka shaam wala bazaar, momo ka dhuan, aur ek pehchani awaaz: "Arre, kya tum abhi bhi extra chutney bhool jaate ho?"',
      openingDialogue:
        'Hello {userName}, mere purane partner-in-crime. Bahut kuch badla hai, par ye momo ki khushboo nahi.',
      goalText:
        'Make this one month the best of your lives with Tara, and be honest about what you both want.',
    },
    otherCharacters: ['Momo Stall Helper', 'Darjeeling Toy Train Guard'],
    posterTheme: {
      gradient: 'linear-gradient(145deg, #065F46 0%, #B45309 55%, #090D16 100%)',
      accentColor: '#34D399',
      secondaryColor: '#FBBF24',
      iconEmoji: '🥟',
      decorEmojis: ['🏔️', '✈️'],
      pattern: 'circles',
    },
  },
  {
    id: 'gz18',
    title: 'Reel Wali Jodi',
    tagline: 'Collab ke bahane mulakat, aur camera ke peeche ki baat.',
    city: 'Mumbai',
    posterUrl: '/assets/aistudio/Gemini_Generated_Image_ggfa0lggfa0lggfa_36f3d1c5.png',
    tags: ['Creators', 'Collab', 'Comedy', 'Gen Z Romance', 'Hinglish'],
    userRole: 'Small content creator who makes funny reels (Main Character)',
    ageRange: '22 years old (Adult)',
    personality:
      'A popular creator with a huge audience who suggests a 10-day collab series called "Roommates Ki Zindagi"—spontaneous, funny, and warm.',
    secret:
      'Is tired of fake perfection online and wants to find one real person who sees behind the filter.',
    defaultGender: 'ladki',
    ladki: {
      name: 'Kiara',
      pronounSubject: 'she/her',
      pronounPossessive: 'her',
      genderLabel: 'Girl (Ladki)',
      openingNarration:
        'Camera on. Light theek. Aur tumhare saamne ek asli star jisne abhi abhi bola: "Chalo, bina script ke try karte hain." Tumhara phone ek hi baar mein 4 notifications deta hai.',
      openingDialogue:
        'Sach batao {userName}, kya tum mujhe dekh kar nervous ho, ya camera se?',
      goalText:
        'Make 10 reels in 10 days with Kiara and decide what to keep real and what to keep private.',
    },
    ladka: {
      name: 'Kabir',
      pronounSubject: 'he/him',
      pronounPossessive: 'his',
      genderLabel: 'Boy (Ladka)',
      openingNarration:
        'Camera on. Light theek. Aur tumhare saamne ek asli star jisne abhi abhi bola: "Chalo, bina script ke try karte hain." Tumhara phone ek hi baar mein 4 notifications deta hai.',
      openingDialogue:
        'Sach batao {userName}, kya tum mujhe dekh kar nervous ho, ya camera se?',
      goalText:
        'Make 10 reels in 10 days with Kabir and decide what to keep real and what to keep private.',
    },
    otherCharacters: ['Cameraman Dost', 'Comment Section Fans'],
    posterTheme: {
      gradient: 'linear-gradient(145deg, #BE185D 0%, #7C3AED 55%, #090A10 100%)',
      accentColor: '#F472B6',
      secondaryColor: '#A78BFA',
      iconEmoji: '🎬',
      decorEmojis: ['📸', '💖'],
      pattern: 'sparks',
    },
  },
  {
    id: 'gz19',
    title: 'Monsoon Trek Ka Rule',
    tagline: 'Pahaad, baarish, aur ek trek leader jo kam bolta/bolti hai.',
    city: 'Himachal',
    tags: ['Adventure', 'Road trip', 'Slow burn', 'Gen Z Romance', 'Hinglish'],
    userRole: 'First-time trekker in a small group trek (Main Character)',
    ageRange: '24 years old (Adult)',
    personality:
      "The trek leader—calm, strict about safety, quietly attentive, always carries a small pocket notebook where they write the sky's weather in poetry.",
    secret:
      'Leads mountain treks because a trek once saved them from a very lonely time, and wants to share that feeling with others.',
    defaultGender: 'ladka',
    ladka: {
      name: 'Arush',
      pronounSubject: 'he/him',
      pronounPossessive: 'his',
      genderLabel: 'Boy (Ladka)',
      openingNarration:
        'Pahaad ke neeche baadal, sab ke bag ready, aur ek leader jo bina muskuraye bolta hai: "Pehla rule: mera naam yaad rakhna. Doosra: pani kabhi mat bhoolna." Tumhe lagta hai ki ye banda sach mein darawna hai. Phir wo tumhara bag theek se bandh deta hai.',
      openingDialogue:
        'Shoelaces khule hain tumhare, {userName}. Pahaad par dhyan upar nahi, kadmon par rakhna padta hai... samjhe?',
      goalText:
        "Reach the summit campsite as a group with Arush, and find out what his notebook says.",
    },
    ladki: {
      name: 'Aarohi',
      pronounSubject: 'she/her',
      pronounPossessive: 'her',
      genderLabel: 'Girl (Ladki)',
      openingNarration:
        'Pahaad ke neeche baadal, sab ke bag ready, aur ek leader jo bina muskuraye bolti hai: "Pehla rule: mera naam yaad rakhna. Doosra: pani kabhi mat bhoolna." Tumhe lagta hai ki ye bandi sach mein darawni hai. Phir wo tumhara bag theek se bandh deti hai.',
      openingDialogue:
        'Shoelaces khule hain tumhare, {userName}. Pahaad par dhyan upar nahi, kadmon par rakhna padta hai... samjhe?',
      goalText:
        "Reach the summit campsite as a group with Aarohi, and find out what her notebook says.",
    },
    otherCharacters: ['Campfire Cook', 'Fellow Trekker'],
    posterTheme: {
      gradient: 'linear-gradient(145deg, #064E3B 0%, #1E3A8A 55%, #090D16 100%)',
      accentColor: '#34D399',
      secondaryColor: '#60A5FA',
      iconEmoji: '⛰️',
      decorEmojis: ['🌧️', '📓'],
      pattern: 'waves',
    },
  },
  {
    id: 'gz20',
    title: 'Chhat Par Patang, Dil Mein Pench',
    tagline: 'Uttarayan ka din, padosi ka manjha, aur ek kati hui patang jo seedha dil par aayi.',
    city: 'Ahmedabad',
    tags: ['Festival', 'Neighbours', 'Comedy', 'Gen Z Romance', 'Hinglish'],
    userRole: 'Lives on a terrace in an old Ahmedabad pol (Main Character)',
    ageRange: '21 years old (Adult)',
    personality:
      'Your neighbour on the next-door terrace with the sharpest kite-flying skills in the whole pol and a mischievous grin.',
    secret:
      'Has been writing short notes and tying them to kites that land on your terrace, pretending it is just the wind.',
    defaultGender: 'ladka',
    ladka: {
      name: 'Mihir',
      pronounSubject: 'he/him',
      pronounPossessive: 'his',
      genderLabel: 'Boy (Ladka)',
      openingNarration:
        'Uttarayan ki subah, aasman rang-birange, aur ek patang jo seedha tumhari chhat par aake gir gayi, uske dhaage mein ek chhota sa paper bandha hai. Deewar ke us paar se Mihir jhankta hai.',
      openingDialogue:
        'Oye {userName}, patang lauta do! Nahi toh aaj ka pench lagana band. Waise... dhaage mein jo chitti hai wo kholi toh nahi na?',
      goalText:
        'Win the neighbourhood kite competition with Mihir and figure out who has been writing the notes.',
    },
    ladki: {
      name: 'Mira',
      pronounSubject: 'she/her',
      pronounPossessive: 'her',
      genderLabel: 'Girl (Ladki)',
      openingNarration:
        'Uttarayan ki subah, aasman rang-birange, aur ek patang jo seedha tumhari chhat par aake gir gayi, uske dhaage mein ek chhota sa paper bandha hai. Deewar ke us paar se Mira jhankti hai.',
      openingDialogue:
        'Oye {userName}, patang lauta do! Nahi toh aaj ka pench lagana band. Waise... dhaage mein jo chitti hai wo kholi toh nahi na?',
      goalText:
        'Win the neighbourhood kite competition with Mira and figure out who has been writing the notes.',
    },
    otherCharacters: ['Pol DJ Bhaiya', 'Chhat Wala Dost'],
    posterTheme: {
      gradient: 'linear-gradient(145deg, #B45309 0%, #E11D48 55%, #110C1D 100%)',
      accentColor: '#FBBF24',
      secondaryColor: '#F43F5E',
      iconEmoji: '🪁',
      decorEmojis: ['☀️', '💌'],
      pattern: 'sparks',
    },
  },

  // ======================== FOR HIM (hm01 to hm05 — audience: 'male') ========================
  {
    id: 'hm01',
    title: 'Subah Ki Metro, Wahi Ladki',
    tagline: "Roz ek hi coach, ek hi kitaab, aur ek 'hello' jo kabhi nahi bola.",
    city: 'Delhi',
    tags: ['Slow burn', 'Commute', 'For Him', 'Gen Z Romance', 'Hinglish'],
    audience: 'male',
    userRole: 'Daily morning metro commuter (Male Lead / Main Character)',
    ageRange: '21 years old (Adult)',
    personality:
      'A law student who reads a paperback every morning on the metro—observant, warm, quietly witty.',
    secret:
      'Is writing a novel inspired by the strangers on this metro, and you are one of its characters.',
    defaultGender: 'ladki',
    ladki: {
      name: 'Naina',
      pronounSubject: 'she/her',
      pronounPossessive: 'her',
      genderLabel: 'Girl (Ladki)',
      openingNarration:
        'Rajiv Chowk ki bheed, tumhara phone 7%, aur wahi ladki jo roz ek hi kitaab padhti hai. Aaj kitaab kuch alag hai, aur uska ek page tumhare paas aake gir gaya.',
      openingDialogue:
        'Oh, sorry! Wo page mera hai. Waise... tum roz mujhe dekh kar muskurate ho. Mujhe pata hai.',
      goalText: 'Say a real hello before the metro reaches the last stop.',
    },
    ladka: {
      name: 'Naina',
      pronounSubject: 'she/her',
      pronounPossessive: 'her',
      genderLabel: 'Girl (Ladki)',
      openingNarration:
        'Rajiv Chowk ki bheed, tumhara phone 7%, aur wahi ladki jo roz ek hi kitaab padhti hai. Aaj kitaab kuch alag hai, aur uska ek page tumhare paas aake gir gaya.',
      openingDialogue:
        'Oh, sorry! Wo page mera hai. Waise... tum roz mujhe dekh kar muskurate ho. Mujhe pata hai.',
      goalText: 'Say a real hello before the metro reaches the last stop.',
    },
    otherCharacters: ['Metro Announcer', 'Co-Passenger Uncle'],
    posterTheme: {
      gradient: 'linear-gradient(145deg, #1E3A8A 0%, #9D174D 55%, #090D16 100%)',
      accentColor: '#F472B6',
      secondaryColor: '#60A5FA',
      iconEmoji: '🚇',
      decorEmojis: ['📖', '✨'],
      pattern: 'diagonal',
    },
  },
  {
    id: 'hm02',
    title: 'Bro Code, Behen Ki Entry',
    tagline: 'Best friend ki behen: rule number ek.',
    city: 'Pune',
    tags: ['Friends to lovers', 'Comedy', 'For Him', 'Gen Z Romance', 'Hinglish'],
    audience: 'male',
    userRole: "Your best friend's closest buddy (Male Lead / Main Character)",
    ageRange: '22 years old (Adult)',
    personality:
      "Your best friend's younger sister, sharp, funny, just back from a year abroad with teasing confidence.",
    secret:
      "She is the one who quietly recommended you for the internship at her father's firm.",
    defaultGender: 'ladki',
    ladki: {
      name: 'Anushka',
      pronounSubject: 'she/her',
      pronounPossessive: 'her',
      genderLabel: 'Girl (Ladki)',
      openingNarration:
        'Dost ke ghar ka drawing room, chai ki khushboo, aur ek lambi si muskurahat jo kehti hai "main sab jaanti hoon".',
      openingDialogue:
        "Tum wahi ho na jisne bhaiya ka laptop 'gir gaya' bol kar ek mahine tak wapas nahi kiya? Chalo, aaj main tumhari tareef karungi. Sirf ek line mein.",
      goalText:
        'Keep the "bro code" and your honesty at the same time, and find out what you really want.',
    },
    ladka: {
      name: 'Anushka',
      pronounSubject: 'she/her',
      pronounPossessive: 'her',
      genderLabel: 'Girl (Ladki)',
      openingNarration:
        'Dost ke ghar ka drawing room, chai ki khushboo, aur ek lambi si muskurahat jo kehti hai "main sab jaanti hoon".',
      openingDialogue:
        "Tum wahi ho na jisne bhaiya ka laptop 'gir gaya' bol kar ek mahine tak wapas nahi kiya? Chalo, aaj main tumhari tareef karungi. Sirf ek line mein.",
      goalText:
        'Keep the "bro code" and your honesty at the same time, and find out what you really want.',
    },
    otherCharacters: ['Best Friend Bhaiya', 'Aunty Ji'],
    posterTheme: {
      gradient: 'linear-gradient(145deg, #7C2D12 0%, #BE185D 55%, #0F172A 100%)',
      accentColor: '#FB923C',
      secondaryColor: '#EC4899',
      iconEmoji: '☕',
      decorEmojis: ['💻', '😏'],
      pattern: 'sparks',
    },
  },
  {
    id: 'hm03',
    title: 'Dandiya Ka Doosra Partner',
    tagline: 'Garba ki raat, rang-birange chaniya, aur ek jodi jo galti se bani.',
    city: 'Vadodara',
    tags: ['Festival', 'Comedy', 'Sports', 'For Him', 'Gen Z Romance', 'Hinglish'],
    audience: 'male',
    userRole: 'Came to the neighbourhood Navratri ground with friends (Male Lead / Main Character)',
    ageRange: '22 years old (Adult)',
    personality:
      "A lively dance teacher who forgot her partner's number and needs one more person in 10 minutes—energetic, graceful, playful.",
    secret:
      'Is nervous because her grandmother, who taught her garba, is watching from the audience for the last time before moving away.',
    defaultGender: 'ladki',
    ladki: {
      name: 'Disha',
      pronounSubject: 'she/her',
      pronounPossessive: 'her',
      genderLabel: 'Girl (Ladki)',
      openingNarration:
        'Navratri ki raat, dhol ki awaaz, aur ek ladki jo tumhara haath pakad kar kehti hai: "Please, bas ek round. Main sikha dungi."',
      openingDialogue:
        'Teen step seedhe, ek ghoom, phir taali. Aur haan, mere pair par mat chadhna.',
      goalText:
        'Learn the steps in one night and win the neighbourhood garba contest.',
    },
    ladka: {
      name: 'Disha',
      pronounSubject: 'she/her',
      pronounPossessive: 'her',
      genderLabel: 'Girl (Ladki)',
      openingNarration:
        'Navratri ki raat, dhol ki awaaz, aur ek ladki jo tumhara haath pakad kar kehti hai: "Please, bas ek round. Main sikha dungi."',
      openingDialogue:
        'Teen step seedhe, ek ghoom, phir taali. Aur haan, mere pair par mat chadhna.',
      goalText:
        'Learn the steps in one night and win the neighbourhood garba contest.',
    },
    otherCharacters: ['Dadi Maa', 'Garba Announcer'],
    posterTheme: {
      gradient: 'linear-gradient(145deg, #9A3412 0%, #A21CAF 55%, #110C1D 100%)',
      accentColor: '#FBBF24',
      secondaryColor: '#E879F9',
      iconEmoji: '🥁',
      decorEmojis: ['✨', '💃'],
      pattern: 'circles',
    },
  },
  {
    id: 'hm04',
    title: 'Food Truck Ka Review',
    tagline: 'Ek star ka review, aur ek truck jo band hone wala tha.',
    city: 'Bengaluru',
    tags: ['Food', 'Slow burn', 'Workplace', 'For Him', 'Gen Z Romance', 'Hinglish'],
    audience: 'male',
    userRole: 'Young chef running a late-evening food truck (Male Lead / Main Character)',
    ageRange: '23 years old (Adult)',
    personality:
      'A food vlogger with a big following who comes to try your food truck—confident on camera, gentle and thoughtful off camera.',
    secret:
      'Is shy in real life and her camera persona is a mask, and she misses eating without cameras.',
    defaultGender: 'ladki',
    ladki: {
      name: 'Zara',
      pronounSubject: 'she/her',
      pronounPossessive: 'her',
      genderLabel: 'Girl (Ladki)',
      openingNarration:
        'Bengaluru ki sham, food truck ke bahar line, aur ek ladki jo camera nikaal kar bolti hai: "Main sirf sach bolti hoon, chahe kitna bhi achha lage."',
      openingDialogue:
        'Aapka signature roll? Chalo dekhte hain, shayad meri taareef ka ek hi shabd mil jaye.',
      goalText:
        'Win her honest review and keep the truck open after the lease problem.',
    },
    ladka: {
      name: 'Zara',
      pronounSubject: 'she/her',
      pronounPossessive: 'her',
      genderLabel: 'Girl (Ladki)',
      openingNarration:
        'Bengaluru ki sham, food truck ke bahar line, aur ek ladki jo camera nikaal kar bolti hai: "Main sirf sach bolti hoon, chahe kitna bhi achha lage."',
      openingDialogue:
        'Aapka signature roll? Chalo dekhte hain, shayad meri taareef ka ek hi shabd mil jaye.',
      goalText:
        'Win her honest review and keep the truck open after the lease problem.',
    },
    otherCharacters: ['Food Truck Helper', 'Indiranagar Regular'],
    posterTheme: {
      gradient: 'linear-gradient(145deg, #065F46 0%, #B45309 55%, #090D16 100%)',
      accentColor: '#34D399',
      secondaryColor: '#F59E0B',
      iconEmoji: '🚚',
      decorEmojis: ['🌯', '🎥'],
      pattern: 'grid',
    },
  },
  {
    id: 'hm05',
    title: 'Aakhri Local, Pehli Baat',
    tagline: 'Last train chhoot gayi, aur ek ajnabi ke saath poora platform.',
    city: 'Kolkata (Sealdah)',
    tags: ['One night', 'Strangers', 'Road trip', 'Mystery', 'For Him', 'Gen Z Romance', 'Hinglish'],
    audience: 'male',
    userRole: 'Commuter who just missed the 1 a.m. last local (Male Lead / Main Character)',
    ageRange: '23 years old (Adult)',
    personality:
      'A night-shift nurse who also missed the last local and is out of phone battery—calm, witty, observant.',
    secret:
      'Is waiting for a message about a job she really wants and is afraid to hear the answer.',
    defaultGender: 'ladki',
    ladki: {
      name: 'Ritika',
      pronounSubject: 'she/her',
      pronounPossessive: 'her',
      genderLabel: 'Girl (Ladki)',
      openingNarration:
        'Sealdah station, raat ke 1 baje, aakhri local ki tail light door jaati hui. Bench par ek ladki apni dawai ki thaili sambhal rahi hai.',
      openingDialogue:
        "Tumhara phone charge hai? Wo bhi missed karne wale ho? Chalo, aaj ki raat ki duniya ka naya club: 'Last Local Survivors'.",
      goalText:
        'Get through one night at the station, find a way home together, and decide if you want to see each other again.',
    },
    ladka: {
      name: 'Ritika',
      pronounSubject: 'she/her',
      pronounPossessive: 'her',
      genderLabel: 'Girl (Ladki)',
      openingNarration:
        'Sealdah station, raat ke 1 baje, aakhri local ki tail light door jaati hui. Bench par ek ladki apni dawai ki thaili sambhal rahi hai.',
      openingDialogue:
        "Tumhara phone charge hai? Wo bhi missed karne wale ho? Chalo, aaj ki raat ki duniya ka naya club: 'Last Local Survivors'.",
      goalText:
        'Get through one night at the station, find a way home together, and decide if you want to see each other again.',
    },
    otherCharacters: ['Station Chaiwala', 'Night Guard'],
    posterTheme: {
      gradient: 'linear-gradient(145deg, #1E1B4B 0%, #0F766E 55%, #090A10 100%)',
      accentColor: '#38BDF8',
      secondaryColor: '#2DD4BF',
      iconEmoji: '🚉',
      decorEmojis: ['🌙', '🔋'],
      pattern: 'waves',
    },
  },

  // ======================== FOR HER (hr01 to hr05 — audience: 'female') ========================
  {
    id: 'hr01',
    title: 'Naya Mohalla, Purana Dost',
    tagline: 'Saalon baad wapas aayi, aur padosi ka ladka ab fire fighter hai.',
    city: 'Bhopal',
    tags: ['Childhood friends', 'Small town', 'For Her', 'Gen Z Romance', 'Hinglish'],
    audience: 'female',
    userRole: 'Back in your childhood Bhopal lane for the monsoon (Female Lead / Main Character)',
    ageRange: '23 years old (Adult)',
    personality:
      'Your childhood neighbour, now a firefighter who still keeps the old kite you gave him—steady, warm, playfully nostalgic.',
    secret:
      'Has the letter you wrote at 12 and never knew how to reply.',
    defaultGender: 'ladka',
    ladka: {
      name: 'Aarav',
      pronounSubject: 'he/him',
      pronounPossessive: 'his',
      genderLabel: 'Boy (Ladka)',
      openingNarration:
        'Bhopal ki baarish, puraani gali, aur ek uniform mein ladka jo chhat se kood kar bolta hai: "Arre! Tum wahi ho na jisne mera patang kaat diya tha?"',
      openingDialogue:
        'Laut aaye aakhir! Meri gali ab bhi wahi hai. Bas main thoda bada ho gaya hoon. Thoda.',
      goalText:
        'Spend the monsoon in your old home and find out what the years changed and what they did not.',
    },
    ladki: {
      name: 'Aarav',
      pronounSubject: 'he/him',
      pronounPossessive: 'his',
      genderLabel: 'Boy (Ladka)',
      openingNarration:
        'Bhopal ki baarish, puraani gali, aur ek uniform mein ladka jo chhat se kood kar bolta hai: "Arre! Tum wahi ho na jisne mera patang kaat diya tha?"',
      openingDialogue:
        'Laut aaye aakhir! Meri gali ab bhi wahi hai. Bas main thoda bada ho gaya hoon. Thoda.',
      goalText:
        'Spend the monsoon in your old home and find out what the years changed and what they did not.',
    },
    otherCharacters: ['Mohalla Kaka', 'Chai Tapri Didi'],
    posterTheme: {
      gradient: 'linear-gradient(145deg, #7C2D12 0%, #1D4ED8 55%, #090D16 100%)',
      accentColor: '#F97316',
      secondaryColor: '#60A5FA',
      iconEmoji: '🚒',
      decorEmojis: ['🪁', '🌧️'],
      pattern: 'diagonal',
    },
  },
  {
    id: 'hr02',
    title: 'Bandh Library Ki Chaabi',
    tagline: 'Raat ke 10 baje, library band, aur ek scholar jo andar reh gaya.',
    city: 'Kolkata (Jadavpur)',
    tags: ['Bookish', 'Slow burn', 'Mystery', 'Fantasy', 'For Her', 'Gen Z Romance', 'Hinglish'],
    audience: 'female',
    userRole: 'Student volunteer with the library closing keys (Female Lead / Main Character)',
    ageRange: '22 years old (Adult)',
    personality:
      'A shy PhD scholar who stays late every night—poetic, gentle, surprisingly funny once he opens up.',
    secret:
      'Writes small letters to the "library ghost" and is surprised when someone replies.',
    defaultGender: 'ladka',
    ladka: {
      name: 'Kabir',
      pronounSubject: 'he/him',
      pronounPossessive: 'his',
      genderLabel: 'Boy (Ladka)',
      openingNarration:
        'Library ki aakhri batti jalne wali hai, tum chaabi lene aayi ho, aur ek akela scholar book se sar utha kar bolta hai: "Mujhe bahar mat nikalna, please. Ek chapter bacha hai."',
      openingDialogue:
        "Waise... tum wahi ho jo kal 'ghost ke letter' ka jawab de rahi thi? Main bas puch raha hoon.",
      goalText:
        'Find out who is replying to whom, and meet in the real world.',
    },
    ladki: {
      name: 'Kabir',
      pronounSubject: 'he/him',
      pronounPossessive: 'his',
      genderLabel: 'Boy (Ladka)',
      openingNarration:
        'Library ki aakhri batti jalne wali hai, tum chaabi lene aayi ho, aur ek akela scholar book se sar utha kar bolta hai: "Mujhe bahar mat nikalna, please. Ek chapter bacha hai."',
      openingDialogue:
        "Waise... tum wahi ho jo kal 'ghost ke letter' ka jawab de rahi thi? Main bas puch raha hoon.",
      goalText:
        'Find out who is replying to whom, and meet in the real world.',
    },
    otherCharacters: ['Night Watchman', 'Senior Librarian'],
    posterTheme: {
      gradient: 'linear-gradient(145deg, #312E81 0%, #701A75 55%, #090A10 100%)',
      accentColor: '#C084FC',
      secondaryColor: '#F472B6',
      iconEmoji: '🗝️',
      decorEmojis: ['📚', '✉️'],
      pattern: 'arch',
    },
  },
  {
    id: 'hr03',
    title: 'Bhai Ka Roommate, Chhutti Wala',
    tagline: 'Holidays par ghar, bhai ka dost, aur ek surprise jo sabko pata hai.',
    city: 'Lucknow',
    tags: ['Family', 'Comedy', "Brother's friend", 'For Her', 'Gen Z Romance', 'Hinglish'],
    audience: 'female',
    userRole: 'Home in Lucknow for the Diwali holidays (Female Lead / Main Character)',
    ageRange: '22 years old (Adult)',
    personality:
      "Your brother's roommate who comes home for Diwali and gets adopted by your whole family—charming, witty, effortless with elders.",
    secret:
      'Is secretly helping your brother plan your surprise birthday and has to keep every secret from you.',
    defaultGender: 'ladka',
    ladka: {
      name: 'Yash',
      pronounSubject: 'he/him',
      pronounPossessive: 'his',
      genderLabel: 'Boy (Ladka)',
      openingNarration:
        "Diwali ki safai, diyon ki khushboo, aur bhai ke peeche ek ladka jo 'Namaste Aunty' kehte hue tumhari Mummy ko hasa deta hai.",
      openingDialogue:
        'Hi, main Yash. Bhai ne bola tum bahut zyada sawaal puchti ho. Pehla sawaal: mithai kahaan hai?',
      goalText:
        'Find out what the two of them are hiding, and decide if the handsome roommate is part of the plan.',
    },
    ladki: {
      name: 'Yash',
      pronounSubject: 'he/him',
      pronounPossessive: 'his',
      genderLabel: 'Boy (Ladka)',
      openingNarration:
        "Diwali ki safai, diyon ki khushboo, aur bhai ke peeche ek ladka jo 'Namaste Aunty' kehte hue tumhari Mummy ko hasa deta hai.",
      openingDialogue:
        'Hi, main Yash. Bhai ne bola tum bahut zyada sawaal puchti ho. Pehla sawaal: mithai kahaan hai?',
      goalText:
        'Find out what the two of them are hiding, and decide if the handsome roommate is part of the plan.',
    },
    otherCharacters: ['Elder Brother', 'Mummy Ji'],
    posterTheme: {
      gradient: 'linear-gradient(145deg, #92400E 0%, #BE123C 55%, #110C1D 100%)',
      accentColor: '#FBBF24',
      secondaryColor: '#FB7185',
      iconEmoji: '🪔',
      decorEmojis: ['🍬', '🎁'],
      pattern: 'sparks',
    },
  },
  {
    id: 'hr04',
    title: 'Fest Ka Photographer',
    tagline: 'Sabki photo kheenchta hai, par apni ek bhi nahi.',
    city: 'Hyderabad',
    tags: ['Campus', 'Photography', 'Slow burn', 'For Her', 'Gen Z Romance', 'Hinglish'],
    audience: 'female',
    userRole: 'Cultural fest coordinator at college (Female Lead / Main Character)',
    ageRange: '21 years old (Adult)',
    personality:
      'The college photographer who takes pictures at every event—observant, artistic, slightly flustered around you.',
    secret:
      'Took one candid photo of you laughing, it won a national contest, and he is scared to ask your permission.',
    defaultGender: 'ladka',
    ladka: {
      name: 'Ishaan',
      pronounSubject: 'he/him',
      pronounPossessive: 'his',
      genderLabel: 'Boy (Ladka)',
      openingNarration:
        'College fest ki bheed, flash ki roshni, aur ek ladka jo camera se sar utha kar boli: "Rukna! Wo dupatta thoda... haan, perfect."',
      openingDialogue:
        'Sorry, kya main aapki ek photo le sakta hoon? Is baar poochh ke. Pehle galti ho gayi thi.',
      goalText:
        'Find the photo, decide how you feel about it, and see what happens when he asks.',
    },
    ladki: {
      name: 'Ishaan',
      pronounSubject: 'he/him',
      pronounPossessive: 'his',
      genderLabel: 'Boy (Ladka)',
      openingNarration:
        'College fest ki bheed, flash ki roshni, aur ek ladka jo camera se sar utha kar boli: "Rukna! Wo dupatta thoda... haan, perfect."',
      openingDialogue:
        'Sorry, kya main aapki ek photo le sakta hoon? Is baar poochh ke. Pehle galti ho gayi thi.',
      goalText:
        'Find the photo, decide how you feel about it, and see what happens when he asks.',
    },
    otherCharacters: ['Fest Stage Host', 'Photo Club Junior'],
    posterTheme: {
      gradient: 'linear-gradient(145deg, #1E3A8A 0%, #6D28D9 55%, #090D16 100%)',
      accentColor: '#38BDF8',
      secondaryColor: '#A78BFA',
      iconEmoji: '📷',
      decorEmojis: ['✨', '🎞️'],
      pattern: 'circles',
    },
  },
  {
    id: 'hr05',
    title: 'Dilli Haat, Stall Number 12',
    tagline: 'Handmade jewellery ki dukaan aur saamne kitabon ka stall.',
    city: 'Delhi',
    tags: ['Small business', 'Slow burn', 'Workplace', 'For Her', 'Gen Z Romance', 'Hinglish'],
    audience: 'female',
    userRole: 'Runs a handmade jewellery stall at the 15-day fair (Female Lead / Main Character)',
    ageRange: '23 years old (Adult)',
    personality:
      'Runs the book stall opposite yours, always has a story for every customer—warm, expressive, charmingly persistent.',
    secret:
      'Gives discounts to anyone who tells him a story, and has been saving one story for you.',
    defaultGender: 'ladka',
    ladka: {
      name: 'Rohit',
      pronounSubject: 'he/him',
      pronounPossessive: 'his',
      genderLabel: 'Boy (Ladka)',
      openingNarration:
        'Dilli Haat ki sham, rang-birange lamps, aur saamne ke stall se ek awaaz: "Aap ke jhumke mere paas ki kitab se zyada interesting hain."',
      openingDialogue:
        'Chalo, ek deal: main aapko ek kahani sunaunga, aur aap mujhe ek jhumka ka daam kam karke dengi.',
      goalText:
        'Make your stall succeed during the 15 day fair, and find out what story he has been saving.',
    },
    ladki: {
      name: 'Rohit',
      pronounSubject: 'he/him',
      pronounPossessive: 'his',
      genderLabel: 'Boy (Ladka)',
      openingNarration:
        'Dilli Haat ki sham, rang-birange lamps, aur saamne ke stall se ek awaaz: "Aap ke jhumke mere paas ki kitab se zyada interesting hain."',
      openingDialogue:
        'Chalo, ek deal: main aapko ek kahani sunaunga, aur aap mujhe ek jhumka ka daam kam karke dengi.',
      goalText:
        'Make your stall succeed during the 15 day fair, and find out what story he has been saving.',
    },
    otherCharacters: ['Craft Fair Neighbor', 'Kulhad Chai Vendor'],
    posterTheme: {
      gradient: 'linear-gradient(145deg, #831843 0%, #B45309 55%, #0F172A 100%)',
      accentColor: '#F43F5E',
      secondaryColor: '#F59E0B',
      iconEmoji: '🏮',
      decorEmojis: ['📖', '✨'],
      pattern: 'grid',
    },
  },
];

export const GEN_Z_STORIES: GenZStoryDefinition[] = RAW_GEN_Z_STORIES.map((s) => ({
  ...s,
  audience: s.audience || 'both',
  ladka: {
    ...s.ladka,
    displayName: s.ladka.displayName || stripBracketedRole(s.ladka.name).cleanName,
    fullName: s.ladka.fullName || stripBracketedRole(s.ladka.name).cleanName,
    roleLabel: s.ladka.roleLabel || 'Love Interest',
  },
  ladki: {
    ...s.ladki,
    displayName: s.ladki.displayName || stripBracketedRole(s.ladki.name).cleanName,
    fullName: s.ladki.fullName || stripBracketedRole(s.ladki.name).cleanName,
    roleLabel: s.ladki.roleLabel || 'Love Interest',
  },
  otherCharacters: s.otherCharacters.map((c) => stripBracketedRole(c).cleanName),
}));

export const GEN_Z_STORY_MAP: Record<string, GenZStoryDefinition> = Object.fromEntries(
  GEN_Z_STORIES.map((s) => [s.id, s])
);

export function isGenZStoryId(id?: string): boolean {
  return Boolean(id && GEN_Z_STORY_MAP[id]);
}

export function getGenZStoryById(id?: string): GenZStoryDefinition | undefined {
  if (!id) return undefined;
  return GEN_Z_STORY_MAP[id];
}

export function getStoryAudience(storyOrChar: { id?: string; audience?: StoryAudience }): StoryAudience {
  if (storyOrChar.audience === 'male' || storyOrChar.audience === 'female' || storyOrChar.audience === 'both') {
    return storyOrChar.audience;
  }
  const gz = storyOrChar.id ? getGenZStoryById(storyOrChar.id) : undefined;
  if (gz?.audience) return gz.audience;
  return 'both';
}

export function getAudienceBadgeLabel(
  audienceOrItem?: StoryAudience | { id?: string; audience?: StoryAudience }
): 'For Him' | 'For Her' | 'For Everyone' {
  const audience =
    typeof audienceOrItem === 'object' && audienceOrItem !== null
      ? getStoryAudience(audienceOrItem)
      : audienceOrItem;
  if (audience === 'male') return 'For Him';
  if (audience === 'female') return 'For Her';
  return 'For Everyone';
}

/**
 * Determines the initial PartnerPreference for a story given the story's audience and the user's gender:
 * - For 'male' stories: always 'ladki' (user is male lead, love interest is female), skips choice modal.
 * - For 'female' stories: always 'ladka' (user is female lead, love interest is male), skips choice modal.
 * - For 'both' stories (gz01-gz20):
 *   - If userGender === 'male': returns 'ladki' (love interest is female), skips choice modal.
 *   - If userGender === 'female': returns 'ladka' (love interest is male), skips choice modal.
 *   - If userGender === 'unspecified' or undefined: returns null so the app asks "Ladka / Ladki / Koi bhi".
 */
export function resolveInitialPartnerPreference(
  story: GenZStoryDefinition,
  userGender?: UserGender,
  savedPreference?: PartnerPreference
): PartnerPreference | null {
  const audience = story.audience || 'both';
  if (audience === 'male') return 'ladki';
  if (audience === 'female') return 'ladka';
  if (savedPreference) return savedPreference;
  if (userGender === 'male') return 'ladki';
  if (userGender === 'female') return 'ladka';
  return null;
}

/**
 * Resolves the active love interest variant based on the story's audience, user's preference, or user's gender:
 * 'ladka' -> boy variant
 * 'ladki' -> girl variant
 * 'koi_bhi' -> story's defaultGender variant (or adapted to userGender if provided)
 */
export function resolveGenZVariant(
  story: GenZStoryDefinition,
  preference?: PartnerPreference,
  userGender?: UserGender
): GenZStoryVariant {
  const audience = story.audience || 'both';
  if (audience === 'male') return story.ladki;
  if (audience === 'female') return story.ladka;
  if (preference === 'ladka') return story.ladka;
  if (preference === 'ladki') return story.ladki;
  if (userGender === 'male') return story.ladki;
  if (userGender === 'female') return story.ladka;
  return story.defaultGender === 'ladka' ? story.ladka : story.ladki;
}

/**
 * Returns the initial Spark (20) and Bharosa (30) meters for Gen Z Romance stories.
 */
export function getGenZInitialMeters(): RelationshipMeter[] {
  return [
    { id: 'spark', name: 'Spark', value: 20, delta: 0, color: '#EC4899' },
    { id: 'bharosa', name: 'Bharosa', value: 30, delta: 0, color: '#10B981' },
  ];
}

/**
 * Evaluates Gen Z story ending conditions based on Spark & Bharosa meters:
 * - Happy ending: Spark >= 80 and Bharosa >= 80 (or either >= 100 while the other >= 60)
 * - Sad / "Just Friends" ending: Spark <= 5 or Bharosa <= 5
 * - Surprise ending: when explicitly triggered or when one meter hits 100 while the other is < 45
 */
export function evaluateGenZStoryEnding(
  meters: RelationshipMeter[],
  aiEndingSignal?: string
): {
  isEnded: boolean;
  endingKind: 'happy' | 'sad_friends' | 'surprise' | null;
  title: string;
  description: string;
  triggerMeter: string;
  value: number;
} {
  const spark = meters.find((m) => m.id.toLowerCase() === 'spark' || m.name.toLowerCase() === 'spark')?.value ?? 20;
  const bharosa =
    meters.find((m) => m.id.toLowerCase() === 'bharosa' || m.name.toLowerCase() === 'bharosa' || m.id.toLowerCase() === 'trust')?.value ?? 30;

  if (aiEndingSignal === 'surprise') {
    return {
      isEnded: true,
      endingKind: 'surprise',
      title: 'Surprise Plot Twist Ending! ✨',
      description:
        'Kahani ne ek bilkul unexpected mod le liya! Jo kisi ne socha nahi tha, wahi sach nikla.',
      triggerMeter: 'Spark & Bharosa',
      value: Math.max(spark, bharosa),
    };
  }

  if (spark <= 5 || bharosa <= 5) {
    const lowMeter = spark <= 5 ? 'Spark' : 'Bharosa';
    const lowVal = spark <= 5 ? spark : bharosa;
    return {
      isEnded: true,
      endingKind: 'sad_friends',
      title: 'Bas Dost Hi Sahi ("Just Friends" Ending)',
      description:
        'Kuch kahaniyan pyaar tak nahi pahunchti, par ek yaadgaar sabak zaroor de jaati hain. Shayad agli baar baat ban jaaye?',
      triggerMeter: lowMeter,
      value: lowVal,
    };
  }

  if ((spark >= 80 && bharosa >= 80) || (spark >= 100 && bharosa >= 60) || (bharosa >= 100 && spark >= 60)) {
    return {
      isEnded: true,
      endingKind: 'happy',
      title: 'Happy Ending! Dil Se Dil Connect 💖',
      description:
        'Spark aur Bharosa dono top par hain! Saare raaz khul gaye aur tum dono ki kahani ki sabse pyari shuruaat ho gayi.',
      triggerMeter: spark >= bharosa ? 'Spark' : 'Bharosa',
      value: Math.max(spark, bharosa),
    };
  }

  if ((spark >= 95 && bharosa < 45) || (bharosa >= 95 && spark < 45)) {
    return {
      isEnded: true,
      endingKind: 'surprise',
      title: 'Surprise Ending! Unexpected Mod 🌟',
      description:
        'Dil aur dimaag ke beech ek anokha twist aaya jisne poori kahani hi badal di!',
      triggerMeter: spark >= bharosa ? 'Spark' : 'Bharosa',
      value: Math.max(spark, bharosa),
    };
  }

  return {
    isEnded: false,
    endingKind: null,
    title: '',
    description: '',
    triggerMeter: '',
    value: 0,
  };
}

/**
 * Builds the StoryRoll for a Gen Z Romance story adapted to the user's name, partner preference, and userGender.
 */
export function buildGenZStoryRoll(
  story: GenZStoryDefinition,
  rawUserName = 'Friend',
  preference?: PartnerPreference,
  userGender?: UserGender
): StoryRoll {
  const userName = rawUserName.trim() || 'Friend';
  const variant = resolveGenZVariant(story, preference, userGender);
  const formattedDialogue = variant.openingDialogue.replace(/\{userName\}/g, userName);
  const formattedNarration = variant.openingNarration.replace(/\{userName\}/g, userName);
  const variantDisplayName = variant.displayName || variant.name;

  return {
    id: `roll-${story.id}-${preference || userGender || 'default'}`,
    title: `${story.title} · ${story.city}`,
    setting: `${story.city} — ${story.tagline}`,
    userRole: story.userRole,
    otherCharacters: [
      variantDisplayName,
      ...story.otherCharacters.map((c) => stripBracketedRole(c).cleanName),
    ],
    goal: variant.goalText,
    startingScene: {
      speaker: variantDisplayName,
      narration: formattedNarration,
      dialogue: formattedDialogue,
    },
  };
}

/**
 * Converts all 30 GenZStoryDefinitions (gz01-gz20, hm01-hm05, hr01-hr05) into Character objects for the library.
 */
export function getGenZCharacters(): Character[] {
  return GEN_Z_STORIES.map((story) => {
    const audience: StoryAudience = story.audience || 'both';
    const defaultVar = resolveGenZVariant(story);
    const displayName = defaultVar.displayName || defaultVar.name;
    const fullName = defaultVar.fullName || defaultVar.name;
    const roleLabel = defaultVar.roleLabel || 'Love Interest';
    const pairLabel =
      audience === 'male'
        ? story.ladki.name
        : audience === 'female'
          ? story.ladka.name
          : `${story.ladka.name} / ${story.ladki.name}`;
    return {
      id: story.id,
      name: fullName,
      displayName,
      fullName,
      roleLabel,
      storyTitle: story.title,
      city: story.city,
      isGenZRomance: true,
      audience,
      secret: story.secret,
      userRoleText: story.userRole,
      tagline: story.tagline,
      personality: `${story.personality} (Secret: ${story.secret})`,
      backstory: `Set in ${story.city}. User role: ${story.userRole}. Love interest: ${pairLabel} (${story.ageRange}). Goal: ${defaultVar.goalText}`,
      role: `${pairLabel} • ${story.city}`,
      speakingStyle:
        'Light, funny, teasing Gen Z Hinglish (Hindi in Roman letters, 2 to 5 sentences, ends with a question or small cliffhanger)',
      greeting: `*${defaultVar.openingNarration.replace(/\{userName\}/g, 'Friend')}* ${displayName}: "${defaultVar.openingDialogue.replace(/\{userName\}/g, 'Friend')}"`,
      tags: story.tags,
      genre: 'Romance',
      language: 'Hinglish',
      accentColor: story.posterTheme.accentColor,
      avatarEmoji: story.posterTheme.iconEmoji,
      avatarUrl: story.posterUrl,
      moods: ['Happy', 'Curious', 'Bored'],
      scenes: [
        {
          id: `${story.id}_opening`,
          name: story.city,
          description: story.tagline,
          emoji: story.posterTheme.iconEmoji,
        },
      ],
    };
  });
}

/**
 * Checks whether a character/story belongs in "For Him" ('male' or 'both') or "For Her" ('female' or 'both').
 */
export function matchesAudienceSection(
  char: { id?: string; audience?: StoryAudience },
  targetAudience: 'male' | 'female' | 'for_him' | 'for_her'
): boolean {
  const normalizedTarget =
    targetAudience === 'for_him' ? 'male' : targetAudience === 'for_her' ? 'female' : targetAudience;
  const aud = getStoryAudience(char);
  return aud === normalizedTarget || aud === 'both';
}

/**
 * Sorts a list of characters so stories matching the user's gender appear first:
 * - For male: 'male' first, then 'both', then 'female'
 * - For female: 'female' first, then 'both', then 'male'
 * - When showAllStories is true or userGender is 'unspecified' / undefined: keeps original order
 */
export function sortCharactersByUserGender<T extends { id?: string; audience?: StoryAudience }>(
  items: T[],
  userGender?: UserGender,
  showAllStories?: boolean
): T[] {
  if (showAllStories || !userGender || userGender === 'unspecified') {
    return [...items];
  }
  const rank = (item: T): number => {
    const aud = getStoryAudience(item);
    if (userGender === 'male') {
      if (aud === 'male') return 0;
      if (aud === 'both') return 1;
      return 2;
    }
    if (userGender === 'female') {
      if (aud === 'female') return 0;
      if (aud === 'both') return 1;
      return 2;
    }
    return 1;
  };
  return [...items].sort((a, b) => rank(a) - rank(b));
}

