import { QuizQuestion, AppLanguage } from '../types';

export const INDIA_QUIZ_QUESTIONS: QuizQuestion[] = [
  // 1. Bollywood & Cinema
  {
    id: 'bally-1',
    category: 'Bollywood & Cinema',
    question: 'Which iconic film was directed by Satyajit Ray and won the Grand Prix at the 1956 Cannes Film Festival?',
    options: ['Pather Panchali', 'Charulata', 'Nayak', 'Apur Sansar'],
    answerIndex: 0,
    explanation: 'Satyajit Ray’s masterpiece Pather Panchali (1955) won the Cannes award and put Indian cinema on the global map.',
    language: 'English',
  },
  {
    id: 'bally-2',
    category: 'Bollywood & Cinema',
    question: 'Which actor played the legendary role of "Gabbar Singh" in the movie Sholay (1975)?',
    options: ['Amrish Puri', 'Amjad Khan', 'Pran', 'Ajit'],
    answerIndex: 1,
    explanation: 'Amjad Khan immortalized Gabbar Singh with iconic dialogues written by Salim-Javed.',
    language: 'English',
  },
  {
    id: 'bally-3',
    category: 'Bollywood & Cinema',
    question: 'Kolkata-r kon historic cinema hall-e Uttam Kumar & Suchitra Sen-er chhobiprothom superhit hoyechilo?',
    options: ['Prachi Cinema', 'Globe Cinema', 'Navina Cinema', 'Minerva Cinema'],
    answerIndex: 0,
    explanation: 'Uttam-Suchitra duo created unmatched romantic history across Kolkata cinema halls like Prachi, Priya, and Radha.',
    language: 'Bengali',
  },

  // 2. Cricket & Football
  {
    id: 'sports-1',
    category: 'Cricket & Football',
    question: 'In which year did India win its first ICC Cricket World Cup under Kapil Dev’s captaincy?',
    options: ['1975', '1983', '1992', '2011'],
    answerIndex: 1,
    explanation: 'India defeated two-time champions West Indies at Lord’s on June 25, 1983.',
    language: 'English',
  },
  {
    id: 'sports-2',
    category: 'Cricket & Football',
    question: 'Which Kolkata football rivalry between two iconic clubs is known as the "Kolkata Derby"?',
    options: ['Mohun Bagan vs East Bengal', 'Mohammedan SC vs United SC', 'East Bengal vs Churchil Brothers', 'Mohun Bagan vs Bengaluru FC'],
    answerIndex: 0,
    explanation: 'Mohun Bagan vs East Bengal rivalry dates back over a century with fierce fan passion at Salt Lake Stadium.',
    language: 'Bengali',
  },

  // 3. Literature & History
  {
    id: 'lit-1',
    category: 'Literature & History',
    question: 'Who was the first Asian to win the Nobel Prize in Literature in 1913?',
    options: ['Bankim Chandra Chattopadhyay', 'Rabindranath Tagore', 'Kazi Nazrul Islam', 'Sarojini Naidu'],
    answerIndex: 1,
    explanation: 'Rabindranath Tagore won the Nobel Prize for his poetic collection "Gitanjali".',
    language: 'English',
  },
  {
    id: 'lit-2',
    category: 'Literature & History',
    question: 'Who created the famous fictional detective "Byomkesh Bakshi" in Bengali literature?',
    options: ['Satyajit Ray', 'Sharadindu Bandyopadhyay', 'Nihar Ranjan Gupta', 'Hemendra Kumar Roy'],
    answerIndex: 1,
    explanation: 'Sharadindu Bandyopadhyay created Byomkesh Bakshi ("Satyanweshi") in 1932 in Kolkata.',
    language: 'Bengali',
  },

  // 4. Geography & Festivals
  {
    id: 'geo-1',
    category: 'Geography & Festivals',
    question: 'Which UNESCO Intangible Cultural Heritage festival in West Bengal is celebrated with magnificent pandals and dhunuchi naach?',
    options: ['Poila Boishakh', 'Durga Puja', 'Kali Puja', 'Saraswati Puja'],
    answerIndex: 1,
    explanation: 'Durga Puja in Kolkata was inscribed on the UNESCO Intangible Cultural Heritage list in 2021.',
    language: 'English',
  },
  {
    id: 'geo-2',
    category: 'Geography & Festivals',
    question: 'What is the largest mangrove forest in the world, shared between West Bengal (India) and Bangladesh?',
    options: ['Sundarbans', 'Pichavaram', 'Bhitarkanika', 'Godavari Mangroves'],
    answerIndex: 0,
    explanation: 'The Sundarbans is a UNESCO World Heritage site and home to the Royal Bengal Tiger.',
    language: 'English',
  },

  // 5. Food & Culture
  {
    id: 'food-1',
    category: 'Food & Culture',
    question: 'Which sweet dish invented in 19th-century Kolkata by Nobin Chandra Das received a Geographical Indication (GI) tag for West Bengal?',
    options: ['Sandesh', 'Banglar Rosogolla', 'Mishti Doi', 'Mihidana'],
    answerIndex: 1,
    explanation: 'Nobin Chandra Das invented the soft, spongy Rosogolla in Bagbazar, North Kolkata in 1868.',
    language: 'English',
  },
  {
    id: 'food-2',
    category: 'Food & Culture',
    question: 'Which popular street food snack in Mumbai consists of a deep-fried potato dumpling inside a bread bun?',
    options: ['Pav Bhaji', 'Vada Pav', 'Misal Pav', 'Bhel Puri'],
    answerIndex: 1,
    explanation: 'Vada Pav is Mumbai’s iconic street food snack invented by Ashok Vaidya in Dadar.',
    language: 'English',
  },

  // 6. Dhadha (Bengali Riddles)
  {
    id: 'dhadha-1',
    category: 'Dhadha (Bengali Riddles)',
    question: 'ধাঁধা: "পা নেই তবু চলে, মুখ নেই তবু বলে। বাতাস পেয়ে জীবন পায়, জল পেলে সে মরে যায়।" - এটি কী?',
    options: ['আগুন', 'নদী', 'গাছ', 'মেঘ'],
    answerIndex: 0,
    explanation: 'আগুন বাতাস পেলে জ্বলে উঠে (জীবন পায়) এবং জল দিলে নিভে যায় (মরে যায়)।',
    language: 'Bengali',
  },
  {
    id: 'dhadha-2',
    category: 'Dhadha (Bengali Riddles)',
    question: 'ধাঁধা: "কাটলে ছোট হয় না, বাড়ালে শেষ হয় না। যত আলো আসে, ততই সে কাছে থাকে। অন্ধকার হলে সে কোথায় যায়?"',
    options: ['ছায়া', 'স্বপ্ন', 'হাওয়া', 'সময়'],
    answerIndex: 0,
    explanation: 'ছায়া আলো থাকলে পাশে থাকে, আর অন্ধকারে মিলিয়ে যায়।',
    language: 'Bengali',
  },

  // 7. Paheli (Hindi Riddles)
  {
    id: 'paheli-1',
    category: 'Paheli (Hindi Riddles)',
    question: 'पहेली: "एक गुफा के दो रखवाले, दोनों लंबे, दोनों काले। बताइए क्या?"',
    options: ['मूछें', 'आंखें', 'कान', 'हाथ'],
    answerIndex: 0,
    explanation: 'मूंछें नाक (गुफा) के दोनों तरफ लंबी और काली होती हैं!',
    language: 'Hindi',
  },
  {
    id: 'paheli-2',
    category: 'Paheli (Hindi Riddles)',
    question: 'पहेली: "लाल घोड़ा रुका रहे, काला घोड़ा भागता जाए। बताओ क्या?"',
    options: ['आग और धुआं', 'सूरज और चांद', 'ट्रेन और पटरी', 'रात और दिन'],
    answerIndex: 0,
    explanation: 'आग (लाल घोड़ा) वहीं जलती रहती है और धुआं (काला घोड़ा) उड़ता चला जाता है!',
    language: 'Hindi',
  },
];

// Multilingual Word Chain Dictionary
export const WORD_CHAIN_STARTERS: Record<AppLanguage, { word: string; meaning: string }[]> = {
  Bengali: [
    { word: 'গল্প', meaning: 'Story / Tale' },
    { word: 'বন্ধু', meaning: 'Friend / Companion' },
    { word: 'আনন্দ', meaning: 'Joy / Happiness' },
    { word: 'আড্ডা', meaning: 'Friendly gathering' },
  ],
  Banglish: [
    { word: 'Golpo', meaning: 'Story' },
    { word: 'Bondhu', meaning: 'Friend' },
    { word: 'Anando', meaning: 'Happiness' },
    { word: 'Adda', meaning: 'Casual banter' },
  ],
  Hinglish: [
    { word: 'Kahani', meaning: 'Story' },
    { word: 'Dosti', meaning: 'Friendship' },
    { word: 'Khushi', meaning: 'Joy' },
    { word: 'Safar', meaning: 'Travel' },
  ],
  Hindi: [
    { word: 'कहानी', meaning: 'Story' },
    { word: 'दोस्ती', meaning: 'Friendship' },
    { word: 'सफ़र', meaning: 'Travel' },
    { word: 'आनंद', meaning: 'Joy' },
  ],
  English: [
    { word: 'Friend', meaning: 'Companion' },
    { word: 'Story', meaning: 'Tale' },
    { word: 'Quest', meaning: 'Adventure' },
    { word: 'Wisdom', meaning: 'Knowledge' },
  ],
};
