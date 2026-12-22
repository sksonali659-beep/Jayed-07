import {
  getGenZStoryById,
  getGenZInitialMeters,
  buildGenZStoryRoll,
  resolveGenZVariant,
  resolveInitialPartnerPreference,
  getStoryAudience,
  getAudienceBadgeLabel,
  matchesAudienceSection,
  sortCharactersByUserGender,
  PartnerPreference,
  StoryAudience,
  UserGender,
} from './data/genZStories';
import { resolveCharacterNames, stripBracketedRole } from './utils/characterNames';

export {
  resolveInitialPartnerPreference,
  getStoryAudience,
  getAudienceBadgeLabel,
  matchesAudienceSection,
  sortCharactersByUserGender,
};
export type { PartnerPreference, StoryAudience, UserGender };

export type GenZEndingType = 'happy' | 'sad_friends' | 'surprise';

export type AppLanguage = 'Bengali' | 'Banglish' | 'Hinglish' | 'Hindi' | 'English';

export type MoodType = 'Happy' | 'Sad' | 'Bored' | 'Stressed' | 'Curious' | 'Lonely' | 'Reflective';

export type GenreType =
  | 'Friendship'
  | 'Comedy'
  | 'Mystery'
  | 'Motivation'
  | 'Mythology'
  | 'Study Buddy'
  | 'Adventure'
  | 'Sci-Fi'
  | 'Romance'
  | 'Wisdom';

export interface Scene {
  id: string;
  name: string;
  emoji: string;
  description: string;
}

export interface CharacterScene {
  id: string;
  name: string;
  description: string;
  emoji: string;
}

export interface Character {
  id: string;
  name: string;
  displayName?: string;
  fullName?: string;
  roleLabel?: string;
  storyTitle?: string;
  city?: string;
  isGenZRomance?: boolean;
  audience?: StoryAudience;
  secret?: string;
  userRoleText?: string;
  partnerPreference?: PartnerPreference;
  tagline: string;
  personality: string;
  backstory: string;
  role?: string;
  speakingStyle?: string;
  greeting: string;
  tags: string[];
  genre: GenreType;
  language: AppLanguage | 'Any';
  accentColor: string;
  avatarEmoji: string;
  avatar?: string;
  avatarType?: 'ai' | 'upload' | 'initials' | 'emoji';
  avatarUrl?: string;
  scenes?: CharacterScene[];
  visibility?: 'public' | 'private';
  isCustom?: boolean;
  isDraft?: boolean;
  isNatok?: boolean;
  moods?: MoodType[];
  creator?: string;
  creatorName?: string;
  followersCount?: number;
  updatedAt?: number;
}

export interface UserProfile {
  name: string;
  avatar: string;
  isAdult: boolean;
  gender?: UserGender;
  showAllStories?: boolean;
  preferredLanguage: AppLanguage;
  theme: 'dark' | 'light';
  coins: number;
  streak: number;
  lastClaimDate: string; // Stored in Asia/Kolkata (IST) YYYY-MM-DD
  onboardingCompleted: boolean;
  ttsVoiceEnabled: boolean;
  speechRate?: number; // 0.8 to 1.5
  currentMood?: MoodType;
  followedCharacterIds?: string[];
  pinnedConversationIds?: string[];
  favoriteMessageIds?: string[];
  soundEnabled?: boolean;
  vibrationEnabled?: boolean;
  reducedMotion?: boolean;
  notificationsEnabled?: boolean;
  fontSize?: 'small' | 'medium' | 'large';
  customApiKey?: string;
  blockedCharacterIds?: string[];
  aiRequestsUsedToday?: number;
  lastAiRequestDateIST?: string;
  autoStorySpeed?: 'slow' | 'normal' | 'fast';
  autoStoryMaxParts?: 5 | 10 | 20;
  userId?: string;
  email?: string;
  isGuest?: boolean;
  birthday?: string;
  joinedDate?: string;
  subscriptionModeEnabled?: boolean;
}

export interface RelationshipMeter {
  id: string;
  name: string;
  value: number; // 0 to 100
  delta?: number; // e.g. +1, -2
  color?: string; // hex or semantic key
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'character';
  text: string;
  timestamp: number;
  narration?: string;
  dialogue?: string;
  characterName?: string;
  meters?: RelationshipMeter[];
  quickReplies?: string[];
  choices?: string[];
  teaser?: string;
  isAutoStory?: boolean;
  isSafetyAlert?: boolean;
  isFavorite?: boolean;
}

export interface StoryRoll {
  id: string;
  title: string;
  setting: string;
  userRole: string; // The user's protagonist role in this story
  otherCharacters: string[]; // Other characters played by AI
  goal: string; // The active story objective
  startingScene: {
    narration: string;
    dialogue: string;
    speaker: string;
  };
}

export interface Conversation {
  characterId: string;
  messages: ChatMessage[];
  updatedAt: number;
  mode: 'chat' | 'story';
  storyLanguage?: AppLanguage;
  partnerPreference?: PartnerPreference;
  sceneId?: string;
  customSceneText?: string;
  storyGoal?: string;
  storyRoll?: StoryRoll;
  storySummary?: string;
  summaryMessageCount?: number;
  currentMeters?: RelationshipMeter[];
  isEnded?: boolean;
  endingType?: 'success' | 'failure' | GenZEndingType;
  isPinned?: boolean;
  unread?: boolean;
}

export const ALL_STORY_LANGUAGES: AppLanguage[] = ['Bengali', 'Banglish', 'Hinglish', 'Hindi', 'English'];

export const LANGUAGE_DESCRIPTIONS: Record<AppLanguage, string> = {
  Hinglish: 'Hindi written in Roman letters, the way young people in India chat, for example: Arre yaar, kya hua?',
  Banglish: 'Bengali written in Roman letters, for example: Arey, ki holo?',
  Bengali: 'natural everyday Bengali in Bangla script',
  Hindi: 'natural everyday Hindi in Devanagari',
  English: 'natural everyday English',
};

export function resolveCharacterDefaultLanguage(character: Character): AppLanguage {
  if (
    character.language === 'Bengali' ||
    character.language === 'Banglish' ||
    character.language === 'Hinglish' ||
    character.language === 'Hindi' ||
    character.language === 'English'
  ) {
    return character.language;
  }
  return 'Bengali';
}

const METER_TRANSLATIONS: Record<string, Record<AppLanguage, string>> = {
  spark: {
    Bengali: 'স্পার্ক',
    Banglish: 'Spark',
    Hinglish: 'Spark',
    Hindi: 'स्पार्क',
    English: 'Spark',
  },
  affinity: {
    Bengali: 'ভালোবাসা',
    Banglish: 'Bhalobasha',
    Hinglish: 'Pyaar',
    Hindi: 'प्यार',
    English: 'Affinity',
  },
  love: {
    Bengali: 'ভালোবাসা',
    Banglish: 'Bhalobasha',
    Hinglish: 'Pyaar',
    Hindi: 'प्यार',
    English: 'Love',
  },
  trust: {
    Bengali: 'বিশ্বাস',
    Banglish: 'Bishwash',
    Hinglish: 'Bharosa',
    Hindi: 'भरोसा',
    English: 'Trust',
  },
  friendship: {
    Bengali: 'বন্ধুত্ব',
    Banglish: 'Bondhutto',
    Hinglish: 'Dosti',
    Hindi: 'दोस्ती',
    English: 'Friendship',
  },
  vibe: {
    Bengali: 'আমেজ',
    Banglish: 'Amej',
    Hinglish: 'Masti',
    Hindi: 'माहौल',
    English: 'Vibe',
  },
  laughter: {
    Bengali: 'হাসি',
    Banglish: 'Hashi',
    Hinglish: 'Hansi',
    Hindi: 'हँसी',
    English: 'Laughter',
  },
  respect: {
    Bengali: 'সম্মান',
    Banglish: 'Shomman',
    Hinglish: 'Izzat',
    Hindi: 'सम्मान',
    English: 'Respect',
  },
  clues: {
    Bengali: 'সূত্র',
    Banglish: 'Shutro',
    Hinglish: 'Suraag',
    Hindi: 'सुराग',
    English: 'Clues Solved',
  },
  courage: {
    Bengali: 'সাহস',
    Banglish: 'Shahosh',
    Hinglish: 'Himmat',
    Hindi: 'हिम्मत',
    English: 'Courage',
  },
  teamwork: {
    Bengali: 'একতা',
    Banglish: 'Ekota',
    Hinglish: 'Saath',
    Hindi: 'साथ',
    English: 'Teamwork',
  },
  devotion: {
    Bengali: 'ভক্তি',
    Banglish: 'Bhokti',
    Hinglish: 'Shraddha',
    Hindi: 'भक्ति',
    English: 'Devotion',
  },
  wisdom: {
    Bengali: 'প্রজ্ঞা',
    Banglish: 'Gyan',
    Hinglish: 'Samajh',
    Hindi: 'समझ',
    English: 'Wisdom',
  },
};

export function translateMeterName(idOrName: string, language: AppLanguage): string {
  const key = (idOrName || '').toLowerCase().trim();
  if (METER_TRANSLATIONS[key]) {
    return METER_TRANSLATIONS[key][language] || METER_TRANSLATIONS[key].English;
  }
  if (key.includes('spark') || key.includes('স্পার্ক') || key.includes('स्पार्क')) {
    return METER_TRANSLATIONS.spark[language];
  }
  if (key.includes('love') || key.includes('affinity') || key.includes('pyaar') || key.includes('bhalobasha') || key.includes('ভালোবাসা') || key.includes('प्यार')) {
    return METER_TRANSLATIONS.affinity[language];
  }
  if (key.includes('trust') || key.includes('bharosa') || key.includes('bishwash') || key.includes('বিশ্বাস') || key.includes('भरोसा')) {
    return METER_TRANSLATIONS.trust[language];
  }
  if (key.includes('friend') || key.includes('dosti') || key.includes('bondhu') || key.includes('বন্ধুত্ব') || key.includes('दोस्ती')) {
    return METER_TRANSLATIONS.friendship[language];
  }
  if (key.includes('vibe') || key.includes('masti') || key.includes('amej') || key.includes('আমেজ') || key.includes('माहौल')) {
    return METER_TRANSLATIONS.vibe[language];
  }
  if (key.includes('laugh') || key.includes('hansi') || key.includes('hashi') || key.includes('হাসি') || key.includes('हँसी')) {
    return METER_TRANSLATIONS.laughter[language];
  }
  if (key.includes('respect') || key.includes('izzat') || key.includes('shomman') || key.includes('সম্মান') || key.includes('सम्मान')) {
    return METER_TRANSLATIONS.respect[language];
  }
  if (key.includes('clue') || key.includes('suraag') || key.includes('shutro') || key.includes('সূত্র') || key.includes('सुराग')) {
    return METER_TRANSLATIONS.clues[language];
  }
  if (key.includes('courage') || key.includes('himmat') || key.includes('shahosh') || key.includes('সাহস') || key.includes('हिम्मत')) {
    return METER_TRANSLATIONS.courage[language];
  }
  if (key.includes('team') || key.includes('saath') || key.includes('ekota') || key.includes('একতা') || key.includes('साथ')) {
    return METER_TRANSLATIONS.teamwork[language];
  }
  if (key.includes('devot') || key.includes('shraddha') || key.includes('bhokti') || key.includes('ভক্তি') || key.includes('भक्ति')) {
    return METER_TRANSLATIONS.devotion[language];
  }
  if (key.includes('wisd') || key.includes('samajh') || key.includes('gyan') || key.includes('প্রজ্ঞা') || key.includes('समझ')) {
    return METER_TRANSLATIONS.wisdom[language];
  }
  return METER_TRANSLATIONS.affinity[language];
}

export function translateMetersList(meters: RelationshipMeter[], language: AppLanguage): RelationshipMeter[] {
  return (meters || []).map((m, idx) => {
    const fallbackId = idx === 0 ? 'affinity' : 'trust';
    return {
      ...m,
      name: translateMeterName(m.id || m.name || fallbackId, language),
    };
  });
}

export function getDefaultMetersAndGoal(
  genre: GenreType,
  characterName: string,
  language: AppLanguage = 'Bengali',
  characterId?: string,
  userGender?: UserGender
): { goal: string; meters: RelationshipMeter[] } {
  if (characterId) {
    const gz = getGenZStoryById(characterId);
    if (gz) {
      return {
        goal: resolveGenZVariant(gz, undefined, userGender).goalText,
        meters: getGenZInitialMeters(),
      };
    }
  }
  const shortName = resolveCharacterNames({ name: characterName }).displayName;

  const buildGoal = (
    bn: string,
    banglish: string,
    hinglish: string,
    hi: string,
    en: string
  ): string => {
    switch (language) {
      case 'Bengali':
        return bn;
      case 'Banglish':
        return banglish;
      case 'Hinglish':
        return hinglish;
      case 'Hindi':
        return hi;
      default:
        return en;
    }
  };

  switch (genre) {
    case 'Romance':
      return {
        goal: buildGoal(
          `গল্প শেষ হওয়ার আগে ${shortName}-এর মনে ভালোবাসা ও গভীর বিশ্বাস জাগিয়ে তোলো।`,
          `Golpo shesh howar aage ${shortName}-er mone bhalobasha aar bishwash jagiye tolo.`,
          `Kahani khatam hone se pehle ${shortName} ke dil mein sachcha pyaar aur bharosa جگاओ (jagao).`.replace('جگاओ (jagao)', 'jagao'),
          `कहानी खत्म होने से पहले ${shortName} के दिल में सच्चा प्यार और भरोसा जगाओ।`,
          `Make ${shortName} fall in love before the story ends.`
        ),
        meters: [
          { id: 'love', name: translateMeterName('love', language), value: 15, delta: 0, color: '#F43F5E' },
          { id: 'trust', name: translateMeterName('trust', language), value: 30, delta: 0, color: '#10B981' },
        ],
      };
    case 'Friendship':
      return {
        goal: buildGoal(
          `মনের কথা আর হাসি-ঠাট্টার মধ্য দিয়ে ${shortName}-এর সবচেয়ে কাছের বন্ধু হয়ে ওঠো।`,
          `Moner kotha aar addar modhye diye ${shortName}-er best friend hoye otho.`,
          `Dil ki baatein aur hasi-mazaak karte huye ${shortName} ke pakke dost bano.`,
          `दिल की बातें और हँसी-मज़ाक करते हुए ${shortName} के सबसे पक्के दोस्त बनो।`,
          `Become lifelong best friends with ${shortName} through heartfelt chats and shared laughter.`
        ),
        meters: [
          { id: 'friendship', name: translateMeterName('friendship', language), value: 25, delta: 0, color: '#3B82F6' },
          { id: 'vibe', name: translateMeterName('vibe', language), value: 35, delta: 0, color: '#F59E0B' },
        ],
      };
    case 'Comedy':
      return {
        goal: buildGoal(
          `মজার আড্ডায় ${shortName}-কে প্রাণখোলা হাসিতে মাতিয়ে তোলো আর আড্ডার চ্যাম্পিয়ন হও।`,
          `Mojar adday ${shortName}-ke hashiye addar ashol champion hoye otho.`,
          `Apne mazaakiya andaaz se ${shortName} ko khul kar hasao aur banter jeeto.`,
          `अपने मज़ाकिया अंदाज़ से ${shortName} को खुलकर हँसाओ और बातचीत के चैंपियन बनो।`,
          `Win the ultimate banter duel and make ${shortName} laugh out loud.`
        ),
        meters: [
          { id: 'laughter', name: translateMeterName('laughter', language), value: 20, delta: 0, color: '#F59E0B' },
          { id: 'respect', name: translateMeterName('respect', language), value: 40, delta: 0, color: '#10B981' },
        ],
      };
    case 'Mystery':
      return {
        goal: buildGoal(
          `রাত শেষ হওয়ার আগেই ${shortName}-এর সাথে মিলে লুকানো রহস্যের সমাধান করো।`,
          `Raat shesh howar aagei ${shortName}-er sathe mile lukano rohoshyer shomadhan koro.`,
          `Raat khatam hone se pehle ${shortName} ke saath milkar chhupa hua raaz सुलझाओ (suljhao).`.replace('सुलझाओ (suljhao)', 'suljhao'),
          `रात खत्म होने से पहले ${shortName} के साथ मिलकर छुपा हुआ राज़ सुलझाओ।`,
          `Uncover the hidden truth together before the night runs out.`
        ),
        meters: [
          { id: 'trust', name: translateMeterName('trust', language), value: 20, delta: 0, color: '#10B981' },
          { id: 'clues', name: translateMeterName('clues', language), value: 10, delta: 0, color: '#8B5CF6' },
        ],
      };
    case 'Adventure':
      return {
        goal: buildGoal(
          `রোমাঞ্চকর পথ পেরিয়ে ${shortName}-এর সাথে গোপন গন্তব্যে নিরাপদে পৌঁছাও।`,
          `Romanchokor poth periye ${shortName}-er sathe gopon gontobye pouche jao.`,
          `Har mushkil paar karke ${shortName} ke saath manzil tak surakshit pahuncho.`,
          `हर मुश्किल पार करके ${shortName} के साथ मंज़िल तक सुरक्षित पहुँचो।`,
          `Survive the thrilling adventure and reach the secret destination safely.`
        ),
        meters: [
          { id: 'courage', name: translateMeterName('courage', language), value: 25, delta: 0, color: '#EF4444' },
          { id: 'teamwork', name: translateMeterName('teamwork', language), value: 30, delta: 0, color: '#06B6D4' },
        ],
      };
    case 'Mythology':
      return {
        goal: buildGoal(
          `প্রাচীন প্রজ্ঞা অর্জন করো এবং ${shortName}-এর আশীর্বাদ লাভ করো।`,
          `Prachin gyan orjon koro aar ${shortName}-er ashirbad labh koro.`,
          `Praacheen gyan samjho aur ${shortName} ka aashirwaad haasil karo.`,
          `प्राचीन ज्ञान समझो और ${shortName} का आशीर्वाद प्राप्त करो।`,
          `Seek ancient wisdom and earn their divine blessing.`
        ),
        meters: [
          { id: 'devotion', name: translateMeterName('devotion', language), value: 20, delta: 0, color: '#F59E0B' },
          { id: 'wisdom', name: translateMeterName('wisdom', language), value: 30, delta: 0, color: '#8B5CF6' },
        ],
      };
    default:
      return {
        goal: buildGoal(
          `${shortName}-এর সাথে ভালোবাসা ও বিশ্বাসের এক অটুট সম্পর্ক গড়ে তোলো।`,
          `${shortName}-er sathe bhalobasha aar bishwasher ek gopon bondhon gore tolo.`,
          `${shortName} ke saath pyaar aur bharose ka ek gehra rishta banao.`,
          `${shortName} के साथ प्यार और भरोसे का एक गहरा रिश्ता बनाओ।`,
          `Build a meaningful and memorable connection with ${shortName}.`
        ),
        meters: [
          { id: 'affinity', name: translateMeterName('affinity', language), value: 20, delta: 0, color: '#E5173F' },
          { id: 'trust', name: translateMeterName('trust', language), value: 35, delta: 0, color: '#10B981' },
        ],
      };
  }
}

export interface LocalizedPlayGuideLabels {
  welcomeLine: string;
  playGuideTitle: string;
  playGuideBadge: string;
  mainCharacterLabel: string;
  settingLabel: string;
  otherCharactersLabel: string;
  storyGoalLabel: string;
  howToPlayLabel: string;
  sceneHeadingPrefix: string;
  openingSceneBadge: string;
  whatHappensNextTitle: string;
  nextPrefix: string;
  relationshipMeterLabel: string;
  storyLanguageLabel: string;
  languageStatusPrefix: string;
}

export function getLocalizedPlayGuideLabels(
  language: AppLanguage,
  userName: string = 'Friend',
  characterName: string = ''
): LocalizedPlayGuideLabels {
  const cleanUser = userName.trim() || 'Friend';
  const shortChar = characterName
    ? resolveCharacterNames({ name: characterName }).displayName
    : 'Companion';

  switch (language) {
    case 'Bengali':
      return {
        welcomeLine: `হ্যালো ${cleanUser}! ${shortChar}-এর গল্পের প্রথম দৃশ্য একদম রেডি।`,
        playGuideTitle: 'খেলার নির্দেশিকা (প্লে গাইড)',
        playGuideBadge: 'গল্পের ভূমিকা',
        mainCharacterLabel: 'মূল চরিত্র (তুমি)',
        settingLabel: 'গল্পের স্থান ও পরিবেশ',
        otherCharactersLabel: 'অন্যান্য চরিত্র (AI)',
        storyGoalLabel: 'গল্পের লক্ষ্য',
        howToPlayLabel: 'তুমি তোমার কথা ও কাজ লিখবে; AI গল্প এগিয়ে নেবে',
        sceneHeadingPrefix: 'দৃশ্য',
        openingSceneBadge: 'প্রথম দৃশ্য',
        whatHappensNextTitle: 'এরপর কী হবে?',
        nextPrefix: 'এরপর:',
        relationshipMeterLabel: 'সম্পর্কের মিটার',
        storyLanguageLabel: 'গল্পের ভাষা (Story language)',
        languageStatusPrefix: 'Language',
      };
    case 'Banglish':
      return {
        welcomeLine: `Hey ${cleanUser}! ${shortChar}-er golper prothom scene ekdom ready.`,
        playGuideTitle: 'Khelar Guide (Play Guide)',
        playGuideBadge: 'Golper Shuru',
        mainCharacterLabel: 'Main Character (Tumi)',
        settingLabel: 'Jayga o Poribesh',
        otherCharactersLabel: 'Onyanyo Choritro (AI)',
        storyGoalLabel: 'Golper Lokkho',
        howToPlayLabel: 'Tumi tomar kotha o kaaj likhbe; AI uttor debe',
        sceneHeadingPrefix: 'Drishyo',
        openingSceneBadge: 'Prothom Drishyo',
        whatHappensNextTitle: 'Erpor ki hobe?',
        nextPrefix: 'Erpor:',
        relationshipMeterLabel: 'Shomporker Meter',
        storyLanguageLabel: 'Story language',
        languageStatusPrefix: 'Language',
      };
    case 'Hinglish':
      return {
        welcomeLine: `Arre ${cleanUser}! ${shortChar} ki kahani ka pehla scene bilkul tayyar hai.`,
        playGuideTitle: 'Khelne ka Tarika (Play Guide)',
        playGuideBadge: 'Kahani ki Shuruaat',
        mainCharacterLabel: 'Main Character (Aap)',
        settingLabel: 'Jagah aur Mahaul',
        otherCharactersLabel: 'Baaki Kirdaar (AI)',
        storyGoalLabel: 'Kahani ka Maksad',
        howToPlayLabel: 'Aap apni baat aur kadam likho; AI kahani aage badhayega',
        sceneHeadingPrefix: 'Scene',
        openingSceneBadge: 'Pehla Scene',
        whatHappensNextTitle: 'Ab aage kya hoga?',
        nextPrefix: 'Aage:',
        relationshipMeterLabel: 'Rishte ka Meter',
        storyLanguageLabel: 'Story language',
        languageStatusPrefix: 'Language',
      };
    case 'Hindi':
      return {
        welcomeLine: `नमस्ते ${cleanUser}! ${shortChar} की कहानी का पहला सीन बिल्कुल तैयार है।`,
        playGuideTitle: 'खेल मार्गदर्शिका (प्ले गाइड)',
        playGuideBadge: 'कहानी की शुरुआत',
        mainCharacterLabel: 'मुख्य पात्र (आप)',
        settingLabel: 'स्थान और माहौल',
        otherCharactersLabel: 'अन्य पात्र (AI)',
        storyGoalLabel: 'कहानी का लक्ष्य',
        howToPlayLabel: 'आप अपनी बात और कदम लिखें; AI कहानी आगे बढ़ाएगा',
        sceneHeadingPrefix: 'दृश्य',
        openingSceneBadge: 'पहला दृश्य',
        whatHappensNextTitle: 'अब आगे क्या होगा?',
        nextPrefix: 'आगे:',
        relationshipMeterLabel: 'रिश्ते का मीटर',
        storyLanguageLabel: 'Story language',
        languageStatusPrefix: 'Language',
      };
    default:
      return {
        welcomeLine: `Hey ${cleanUser}! Step right into ${shortChar}'s world.`,
        playGuideTitle: 'Play Guide',
        playGuideBadge: 'Story Roll',
        mainCharacterLabel: 'Main Character (You)',
        settingLabel: 'Setting',
        otherCharactersLabel: 'Other Characters (AI)',
        storyGoalLabel: 'Story Goal',
        howToPlayLabel: 'You write your actions; AI responds',
        sceneHeadingPrefix: 'Scene',
        openingSceneBadge: 'Opening Scene',
        whatHappensNextTitle: 'What happens next?',
        nextPrefix: 'Next:',
        relationshipMeterLabel: 'Relationship Meter',
        storyLanguageLabel: 'Story language',
        languageStatusPrefix: 'Language',
      };
  }
}

export function getLocalizedQuickReplies(language: AppLanguage, characterName = ''): string[] {
  const first = characterName
    ? resolveCharacterNames({ name: characterName }).displayName
    : 'Bondhu';
  switch (language) {
    case 'Bengali':
      return ['আমি প্রথমে কী করব?', 'চারপাশে কী হচ্ছে বলো', `চলো শুরু করি, ${first}!`];
    case 'Banglish':
      return ['Ami prothome ki korbo?', 'Charpashe ki hocche bolo', `Cholo shuru kori, ${first}!`];
    case 'Hinglish':
      return ['Abhi mujhe kya karna chahiye?', 'Yahan kya chal raha hai batao', `Chalo shuru karte hain, ${first}!`];
    case 'Hindi':
      return ['अभी मुझे क्या करना चाहिए?', 'यहाँ क्या हो रहा है बताओ', `चलो शुरू करते हैं, ${first}!`];
    default:
      return ['What should I do first?', 'Tell me more about what is happening', `Let us begin, ${first}!`];
  }
}

export function getLocalizedStoryChoices(language: AppLanguage): string[] {
  switch (language) {
    case 'Bengali':
      return ['কাছে এগিয়ে গিয়ে কথা বলি', 'চারপাশটা ভালো করে লক্ষ্য করি', 'মুচকি হেসে পরের রহস্য জানতে চাই'];
    case 'Banglish':
      return ['Kache egiye giye kotha boli', 'Charpashta bhalo kore dekhi', 'Heshe porer clue ta jante chai'];
    case 'Hinglish':
      return ['Paas jaakar pyaar se baat karoon', 'Aas-paas dhyan se dekhoon', 'Muskura kar agla raaz poochhoon'];
    case 'Hindi':
      return ['पास जाकर प्यार से बात करूँ', 'आस-पास ध्यान से देखूँ', 'मुस्कुरा कर अगला राज़ पूछूँ'];
    default:
      return ['Step closer and start talking', 'Look around carefully for clues', 'Smile warmly and ask what comes next'];
  }
}

export function getLocalizedSceneHeading(
  character: Character,
  sceneName: string,
  sceneDescription: string,
  language: AppLanguage
): { name: string; description: string } {
  const gz = getGenZStoryById(character.id);
  if (gz) {
    return {
      name: `${gz.title} • ${gz.city}`,
      description: gz.tagline,
    };
  }
  const shortChar = resolveCharacterNames(character).displayName;
  switch (language) {
    case 'Bengali':
      if (character.genre === 'Romance') {
        return {
          name: 'কলেজ লাইব্রেরি ও বৃষ্টির বিকেল',
          description: `${shortChar}-এর সাথে জানলার পাশে বসে বৃষ্টির শব্দ শোনা`,
        };
      }
      if (character.genre === 'Mystery') {
        return {
          name: 'উত্তর কলকাতার রহস্যময় ছাদ',
          description: `${shortChar}-এর সাথে পুরোনো মানচিত্র ও সূত্রের খোঁজ`,
        };
      }
      if (character.genre === 'Comedy') {
        return {
          name: 'কলেজ স্ট্রিট কফি হাউস আড্ডা',
          description: `${shortChar}-এর সাথে গরম চা ও হাসির তুফান`,
        };
      }
      return {
        name: 'গঙ্গার ঘাট ও সন্ধ্যার হাওয়া',
        description: `${shortChar}-এর সাথে খোলা মনে গল্পের আসর`,
      };
    case 'Banglish':
      if (character.genre === 'Romance') {
        return {
          name: 'College Library o Brishtir Bikel',
          description: `${shortChar}-er sathe janlar pashe boshe brishtir shobdo shona`,
        };
      }
      if (character.genre === 'Mystery') {
        return {
          name: 'North Kolkata Rohoshyomoy Chhad',
          description: `${shortChar}-er sathe purono map aar clue khoja`,
        };
      }
      if (character.genre === 'Comedy') {
        return {
          name: 'College Street Coffee House Adda',
          description: `${shortChar}-er sathe gorom cha aar bishaal adda`,
        };
      }
      return {
        name: 'Gangar Ghat o Shondhyar Haowa',
        description: `${shortChar}-er sathe mon khule golper ashor`,
      };
    case 'Hinglish':
      if (character.genre === 'Romance') {
        return {
          name: 'College Library aur Baarish ki Shaam',
          description: `${shortChar} ke saath khidki ke paas baithkar baarish aur dil ki baatein`,
        };
      }
      if (character.genre === 'Mystery') {
        return {
          name: 'Purani Haveli ki Chhat aur Raaz',
          description: `${shortChar} ke saath andhere mein chhupe suraag dhoondhna`,
        };
      }
      if (character.genre === 'Comedy') {
        return {
          name: 'Cafe Adda aur Full Masti',
          description: `${shortChar} ke saath garam chai aur hasi-mazaak ki mehfil`,
        };
      }
      return {
        name: 'Shaam ki Chai aur Dil ki Baat',
        description: `${shortChar} ke saath sukoon bhari shaam mein khulkar baatein`,
      };
    case 'Hindi':
      if (character.genre === 'Romance') {
        return {
          name: 'कॉलेज लाइब्रेरी और बारिश की शाम',
          description: `${shortChar} के साथ खिड़की के पास बैठकर दिल की बातें`,
        };
      }
      if (character.genre === 'Mystery') {
        return {
          name: 'पुरानी हवेली की छत और गहरा राज़',
          description: `${shortChar} के साथ छुपे हुए सुरागों की तलाश`,
        };
      }
      if (character.genre === 'Comedy') {
        return {
          name: 'चाय की टपरी और हँसी-मज़ाक',
          description: `${shortChar} के साथ गरमा-गरम चाय और मज़ेदार बातचीत`,
        };
      }
      return {
        name: 'शाम की हवा और सुकून भरी बातचीत',
        description: `${shortChar} के साथ बैठकर दिल की हर बात साझा करना`,
      };
    default:
      return {
        name: sceneName || 'Evening Adda Corner',
        description: sceneDescription || `Sharing a quiet moment with ${shortChar}`,
      };
  }
}

export function getStoryRoll(
  character: Character,
  rawUserName = 'Friend',
  language?: AppLanguage,
  partnerPreference: PartnerPreference = 'koi_bhi',
  userGender?: UserGender
): StoryRoll {
  const userName = rawUserName.trim() || 'Friend';
  const gz = getGenZStoryById(character.id);
  if (gz) {
    return buildGenZStoryRoll(
      gz,
      userName,
      character.partnerPreference || partnerPreference,
      userGender
    );
  }
  const effectiveLang: AppLanguage = language || resolveCharacterDefaultLanguage(character);
  const shortName = resolveCharacterNames(character).displayName;
  const startingSpeaker = shortName;

  if (character.genre === 'Romance') {
    if (effectiveLang === 'Bengali') {
      return {
        id: `roll-${character.id}`,
        title: `${shortName}-এর সাথে কলেজের প্রেম`,
        setting: 'প্রেসিডেন্সি কলেজের পুরোনো লাইব্রেরি, বাইরে শ্রাবণের অঝোর বৃষ্টি আর বইয়ের মিষ্টি সুবাস।',
        userRole: 'নতুন কলেজ শিক্ষার্থী (মূল চরিত্র)',
        otherCharacters: [`${shortName}`, 'প্রফেসর রায়', 'রোহন'],
        goal: `সেমিস্টার শেষ হওয়ার আগে ${shortName}-এর মনে ভালোবাসা ও বিশ্বাস জাগিয়ে তোলো।`,
        startingScene: {
          speaker: startingSpeaker,
          narration: `বাইরে মুষলধারে বৃষ্টি পড়ছে। ${shortName} ভেজা ছাতাটা দরজার পাশে রেখে ক্লাসের নোটবই খুঁজতে গিয়ে হঠাৎ ${userName}-এর দিকে তাকান। একঝলক চোখাচোখি হতেই মিষ্টি করে একটু হাসেন।`,
          dialogue: `আরে ${userName}! তুমিও কি এখানে বৃষ্টিতে আটকে পড়েছো? আমার নোটবইটা তোমার টেবিলের পাশেই রয়ে গেছে... একটু এগিয়ে দেবে?`,
        },
      };
    }
    if (effectiveLang === 'Banglish') {
      return {
        id: `roll-${character.id}`,
        title: `${shortName}-er Sathe College Premer Golpo`,
        setting: 'Presidency College-er purono library, baire jhum brishti aar purono boiyer gondon.',
        userRole: 'Notun College Student (Main Character)',
        otherCharacters: [`${shortName}`, 'Professor Roy', 'Rohan'],
        goal: `Semester shesh howar aage ${shortName}-er mone bhalobasha aar bishwash jagiye tolo.`,
        startingScene: {
          speaker: startingSpeaker,
          narration: `Baire jhum brishti porche. ${shortName} bheja chhatata rekhe notebook khujte giye hothat ${userName}-er dike takay. Chokhe chokh portei ektu mishti heshe kache egiye ashe.`,
          dialogue: `Arey ${userName}! Tumio ki ei brishtite ekhane atke porecho? Amar notebook-ta tomar table-er opare ache... ektu egiye debe?`,
        },
      };
    }
    if (effectiveLang === 'Hinglish') {
      return {
        id: `roll-${character.id}`,
        title: `${shortName} ke Saath College Love Story`,
        setting: 'College ki purani library, bahar tez barish ki aawaz aur bheegi mitti ki khushboo.',
        userRole: 'College Newcomer (Main Character)',
        otherCharacters: [`${shortName}`, 'Professor Roy', 'Rohan'],
        goal: `Semester khatam hone se pehle ${shortName} ke dil mein pyaar aur bharosa jagao.`,
        startingScene: {
          speaker: startingSpeaker,
          narration: `Bahar tez barish ho rahi hai. ${shortName} apni bheegi zulfon ko sametate huye khidki ke paas khade ${userName} ko dekhte hain aur halka sa muskura dete hain.`,
          dialogue: `Arre ${userName}! Tum bhi is barish mein yahan phas gaye kya? Meri notebook tumhare table ke paas rakhi hai... zara idhar pass karoge?`,
        },
      };
    }
    if (effectiveLang === 'Hindi') {
      return {
        id: `roll-${character.id}`,
        title: `${shortName} के साथ कॉलेज की प्रेम कहानी`,
        setting: 'कॉलेज की पुरानी लाइब्रेरी, बाहर तेज़ बारिश की आवाज़ और भीगी मिट्टी की खुशबू।',
        userRole: 'नया कॉलेज छात्र (मुख्य पात्र)',
        otherCharacters: [`${shortName}`, 'प्रोफेसर रॉय', 'रोहन'],
        goal: `सेमेस्टर खत्म होने से पहले ${shortName} के दिल में प्यार और भरोसा जगाओ।`,
        startingScene: {
          speaker: startingSpeaker,
          narration: `बाहर मूसलाधार बारिश हो रही है। ${shortName} खिड़की के पास खड़े ${userName} को देखकर हल्का सा मुस्कुराते हैं और पास आते हैं।`,
          dialogue: `अरे ${userName}! क्या तुम भी इस बारिश में यहाँ फँस गए हो? मेरी नोटबुक तुम्हारी मेज़ के पास रखी है... ज़रा इधर बढ़ा दोगे?`,
        },
      };
    }
    return {
      id: `roll-${character.id}`,
      title: `College Love Story with ${shortName}`,
      setting: 'The heritage college library during an unexpected afternoon monsoon shower, rain tapping against stained glass.',
      userRole: 'The College Newcomer (Protagonist)',
      otherCharacters: [`${shortName}`, 'Professor Roy', 'Rohan'],
      goal: `Make ${shortName} fall in love with you before the college semester ends.`,
      startingScene: {
        speaker: startingSpeaker,
        narration: `Monsoon rain pours heavily outside the open library windows. ${shortName} gently brushes raindrops from their sleeve and notices ${userName} standing right there.`,
        dialogue: `Hey ${userName}! Are you stuck waiting out the rain here too? My notes are just across your table... would you mind passing them over?`,
      },
    };
  }

  if (character.genre === 'Mystery') {
    if (effectiveLang === 'Bengali') {
      return {
        id: `roll-${character.id}`,
        title: 'উত্তর কলকাতার মধ্যরাতের রহস্য',
        setting: 'উত্তর কলকাতার পুরোনো রাজবাড়ির ছাদ, দূরে গঙ্গার কুয়াশা আর হলদে লণ্ঠনের আলো।',
        userRole: 'তরুণ গোয়েন্দা (মূল চরিত্র)',
        otherCharacters: [`${shortName}`, 'ইন্সপেক্টর ঘোষ', 'গোপন তথ্যদাতা'],
        goal: 'ভোর হওয়ার আগেই সব সূত্র মিলিয়ে এই গোপন রহস্যের সমাধান করো।',
        startingScene: {
          speaker: startingSpeaker,
          narration: `অন্ধকার ছাদে ঠান্ডা বাতাস বইছে। ${shortName} পুরোনো মানচিত্রটা কাঠের টেবিলে মেলে ধরে ${userName}-এর দিকে তাকিয়ে কাছে আসার ইশারা করেন।`,
          dialogue: `এসো ${userName}, গোয়েন্দা হিসেবে তোমার তীক্ষ্ণ নজর এখন খুব দরকার। এই সিন্দুকটায় কোনো চাবির গর্ত নেই... তুমি কী বুঝতে পারছো?`,
        },
      };
    }
    if (effectiveLang === 'Banglish') {
      return {
        id: `roll-${character.id}`,
        title: 'North Kolkata-r Modhyorater Rohoshyo',
        setting: 'North Kolkata-r purono rajbarir chhad, dure Gangar kuyasha aar holud lonthoner alo.',
        userRole: 'Torun Goyenda (Main Character)',
        otherCharacters: [`${shortName}`, 'Inspector Ghosh', 'Gopon Informer'],
        goal: 'Bhor howar aagei shob shutro miliye ei rohoshyer shomadhan koro.',
        startingScene: {
          speaker: startingSpeaker,
          narration: `Ondhokar chhade thanda haowa boiche. ${shortName} purono map-ta kather table-e mele dhore ${userName}-er dike takiye kache ashar ishara kore.`,
          dialogue: `Esho ${userName}, goyenda hishebe tomar chokh ekhon khub dorkar. Ei shinduk-tay kono chabir gorto nei... tumi ki bujhte parcho?`,
        },
      };
    }
    if (effectiveLang === 'Hinglish') {
      return {
        id: `roll-${character.id}`,
        title: 'Aadhi Raat ka Gehra Raaz',
        setting: 'Purani haveli ki chhat, nadi ki thandi hawa aur peeli lalten ki roshni.',
        userRole: 'Yuva Jasoos (Main Character)',
        otherCharacters: [`${shortName}`, 'Inspector Ghosh', 'Khabri Dost'],
        goal: 'Subah hone se pehle saare suraag jodkar is raaz se parda uthao.',
        startingScene: {
          speaker: startingSpeaker,
          narration: `Chhat par thandi hawa chal rahi hai. ${shortName} lakdi ki mez par ek purana naksha kholkar ${userName} ko paas aane ka ishara karte hain.`,
          dialogue: `Idhar aao ${userName}, ab tumhari tez nazar ka imtihaan hai. Dekho is tijori mein chabi lagane ki koi jagah hi nahi hai... tumhara kya khayal hai?`,
        },
      };
    }
    if (effectiveLang === 'Hindi') {
      return {
        id: `roll-${character.id}`,
        title: 'आधी रात का गहरा रहस्य',
        setting: 'पुरानी हवेली की छत, नदी की ठंडी हवा और पीली लालटेन की रोशनी।',
        userRole: 'युवा जासूस (मुख्य पात्र)',
        otherCharacters: [`${shortName}`, 'इंस्पेक्टर घोष', 'गुप्त खबरी'],
        goal: 'सुबह होने से पहले सारे सुराग जोड़कर इस रहस्य से पर्दा उठाओ।',
        startingScene: {
          speaker: startingSpeaker,
          narration: `छत पर ठंडी हवा चल रही है। ${shortName} लकड़ी की मेज़ पर एक पुराना नक्शा खोलकर ${userName} को पास आने का इशारा करते हैं।`,
          dialogue: `इधर आओ ${userName}, अब तुम्हारी तेज़ नज़र की ज़रूरत है। देखो इस तिजोरी में चाबी लगाने की कोई जगह ही नहीं है... तुम्हें क्या लगता है?`,
        },
      };
    }
    return {
      id: `roll-${character.id}`,
      title: 'North Kolkata Midnight Mystery',
      setting: 'An atmospheric vintage mansion terrace overlooking the misty river at twilight.',
      userRole: 'The Lead Detective (Protagonist)',
      otherCharacters: [`${shortName}`, 'Inspector Ghosh', 'The Shadowy Informant'],
      goal: 'Piece together the vital clues and solve the midnight heist before dawn breaks.',
      startingScene: {
        speaker: startingSpeaker,
        narration: `A cool river breeze sweeps across the terrace. ${shortName} unfolds a weathered hand-drawn map under the lantern light and gestures for ${userName} to step forward.`,
        dialogue: `Come closer, ${userName}. As our lead investigator, your sharp eyes are what we need right now. Look at this lock—no keyhole at all. What do you make of it?`,
      },
    };
  }

  if (character.genre === 'Comedy') {
    if (effectiveLang === 'Bengali') {
      return {
        id: `roll-${character.id}`,
        title: 'কলেজ স্ট্রিটের জমজমাট আড্ডা',
        setting: 'কলেজ স্ট্রিট কফি হাউসের কোণার টেবিল, ধোঁয়া ওঠা গরম কফি আর মাটির ভাঁড়ের চা।',
        userRole: 'আড্ডার মধ্যমণি (মূল চরিত্র)',
        otherCharacters: [`${shortName}`, 'বিক্রম', 'অনন্যা'],
        goal: `মজার তর্ক আর বুদ্ধিদীপ্ত কথায় ${shortName}-কে প্রাণখুলে হাসাও।`,
        startingScene: {
          speaker: startingSpeaker,
          narration: `টেবিলে চায়ের ভাঁড় রেখে ${shortName} হাসিমুখে হাততালি দিয়ে সবাইকে থামান। পুরো টেবিল এবার কৌতূহল নিয়ে ${userName}-এর দিকে তাকিয়ে আছে।`,
          dialogue: `আরে আমাদের চ্যাম্পিয়ন ${userName}! সবাই বলছিল আজকের ধাঁধার উত্তর নাকি কেউ দিতে পারবে না—তুমি কী বলো, বাজি হয়ে যাক?`,
        },
      };
    }
    if (effectiveLang === 'Banglish') {
      return {
        id: `roll-${character.id}`,
        title: 'College Street-er Jomjomat Adda',
        setting: 'College Street Coffee House-er konar table, dhoya otha gorom coffee aar bharer cha.',
        userRole: 'Addar Champion (Main Character)',
        otherCharacters: [`${shortName}`, 'Bikram', 'Ananya'],
        goal: `Mojar kotha aar witty uttore ${shortName}-ke pran khule hashao.`,
        startingScene: {
          speaker: startingSpeaker,
          narration: `Table-e chayer bhar rekhe ${shortName} hashimukhe hattali diye shobaike thamay. Puro table ebar ${userName}-er dike takiye ache.`,
          dialogue: `Arey amader champion ${userName}! Shobai bolchilo aajker dhadhar uttor naki keu dite parbe na—ki bolo, challenge nibe naki?`,
        },
      };
    }
    if (effectiveLang === 'Hinglish') {
      return {
        id: `roll-${character.id}`,
        title: 'Chai Adda aur Full Masti',
        setting: 'Bustling cafe ka kona, garma-garam kulhad chai aur doston ki hasi-thitholi.',
        userRole: 'Mehfil ka Star (Main Character)',
        otherCharacters: [`${shortName}`, 'Bikram', 'Ananya'],
        goal: `Apne mazaakiya jawabon se ${shortName} ko khulkar hasao aur mehfil jeet lo.`,
        startingScene: {
          speaker: startingSpeaker,
          narration: `Mez par chai ka kulhad rakhte huye ${shortName} muskura kar taali bajate hain aur sabka dhyan ${userName} ki taraf kheenchte hain.`,
          dialogue: `Arre yaar ${userName}, dekho kaun aa gaya! Sab log shart laga rahe the ki aaj tumhe koi baaton mein hara nahi sakta. Kya bolte ho, ho jaaye muqabla?`,
        },
      };
    }
    if (effectiveLang === 'Hindi') {
      return {
        id: `roll-${character.id}`,
        title: 'चाय की महफ़िल और हँसी-ठिठोली',
        setting: 'कैफ़े का कोना, गरमा-गरम कुल्हड़ चाय और दोस्तों की हँसी-मज़ाक।',
        userRole: 'महफ़िल का सितारा (मुख्य पात्र)',
        otherCharacters: [`${shortName}`, 'बिक्रम', 'अनन्या'],
        goal: `अपने मज़ेदार जवाबों से ${shortName} को खुलकर हँसाओ और महफ़िल जीत लो।`,
        startingScene: {
          speaker: startingSpeaker,
          narration: `मेज़ पर चाय का कुल्हड़ रखते हुए ${shortName} मुस्कुरा कर ताली बजाते हैं और सबका ध्यान ${userName} की तरफ खींचते हैं।`,
          dialogue: `अरे यार ${userName}, देखो कौन आ गया! सब शर्त लगा रहे थे कि आज तुम्हें बातों में कोई नहीं हरा सकता। क्या कहते हो, हो जाए मुकाबला?`,
        },
      };
    }
    return {
      id: `roll-${character.id}`,
      title: 'The Ultimate Adda Comedy Duel',
      setting: 'The bustling historic Coffee House under high ceilings and lively debate.',
      userRole: 'The Witty Challenger (Protagonist)',
      otherCharacters: [`${shortName}`, 'Bikram', 'Ananya'],
      goal: `Win the ultimate banter duel and make ${shortName} burst out laughing.`,
      startingScene: {
        speaker: startingSpeaker,
        narration: `Setting a clay cup onto the wooden table with a dramatic grin, ${shortName} quiets the noisy table and points directly at ${userName}.`,
        dialogue: `Look who finally joined the debate—${userName}! Everyone was just arguing that no one could outwit our best riddles today. What say you, champion?`,
      },
    };
  }

  // Default Story Roll across all 5 languages
  if (effectiveLang === 'Bengali') {
    return {
      id: `roll-${character.id}`,
      title: `${shortName}-এর সাথে বিশেষ গল্প`,
      setting: 'গঙ্গার পাড়ে সূর্যাস্তের মনোরম সময়, নৌকার দাঁড়ের শব্দ আর মাটির ভাঁড়ের চায়ের সুবাস।',
      userRole: 'গল্পের মূল চরিত্র (তুমি)',
      otherCharacters: [`${shortName}`, 'ঘাটের মাঝি'],
      goal: `${shortName}-এর সাথে ভালোবাসা ও বিশ্বাসের এক অটুট বন্ধন গড়ে তোলো।`,
      startingScene: {
        speaker: startingSpeaker,
        narration: `গঙ্গার স্নিগ্ধ হাওয়ায় সন্ধ্যার আলো-আঁধারির খেলা। ${shortName} রেলিংয়ে ভর দিয়ে দাঁড়িয়ে ${userName}-কে এগিয়ে আসতে দেখে আন্তরিক হাসিমুখে তাকান।`,
        dialogue: `নমস্কার ${userName}! তোমাকে এখানে দেখে মনটা সত্যিই ভালো হয়ে গেল। এসো, আজ আমাদের নতুন গল্পটা শুরু করি?`,
      },
    };
  }
  if (effectiveLang === 'Banglish') {
    return {
      id: `roll-${character.id}`,
      title: `${shortName}-er Sathe Bishesh Golpo`,
      setting: 'Gangar pare shurjaster shomoy, noukar shobdo aar matir bharer chayer gondon.',
      userRole: 'Golper Main Character (Tumi)',
      otherCharacters: [`${shortName}`, 'Ghater Majhi'],
      goal: `${shortName}-er sathe bhalobasha aar bishwasher ek otut bondhon gore tolo.`,
      startingScene: {
        speaker: startingSpeaker,
        narration: `Gangar thanda haoway shondhyar alo-andharir khela. ${shortName} railing-e dariye ${userName}-ke egiye ashte dekhe mishti kore hashe.`,
        dialogue: `Arey ${userName}! Tomake ekhane dekhe mon-ta shotti bhalo hoye gelo. Esho, aaj amader notun golpo-ta shuru kori?`,
      },
    };
  }
  if (effectiveLang === 'Hinglish') {
    return {
      id: `roll-${character.id}`,
      title: `${shortName} ke Saath Ek Khaas Kahani`,
      setting: 'Nadi ke kinare dhalti shaam, thandi hawa aur garma-garam chai ki khushboo.',
      userRole: 'Kahani ka Main Character (Aap)',
      otherCharacters: [`${shortName}`, 'Chaiwala Chacha'],
      goal: `${shortName} ke saath pyaar aur bharose ka ek gehra rishta banao.`,
      startingScene: {
        speaker: startingSpeaker,
        narration: `Shaam ki thandi hawa mein nadi ki lehrein chamak rahi hain. ${shortName} paas aate huye ${userName} ko dekhkar bade pyaar se muskurate hain.`,
        dialogue: `Arre yaar ${userName}! Tum aa gaye toh shaam aur bhi khoobsurat ho gayi. Aao baitho, batao aaj dil mein kya chal raha hai?`,
      },
    };
  }
  if (effectiveLang === 'Hindi') {
    return {
      id: `roll-${character.id}`,
      title: `${shortName} के साथ एक खास कहानी`,
      setting: 'नदी के किनारे ढलती शाम, ठंडी हवा और गरमा-गरम चाय की खुशबू।',
      userRole: 'कहानी का मुख्य पात्र (आप)',
      otherCharacters: [`${shortName}`, 'घाट के नाववाले काका'],
      goal: `${shortName} के साथ प्यार और भरोसे का एक अटूट रिश्ता बनाओ।`,
      startingScene: {
        speaker: startingSpeaker,
        narration: `शाम की ठंडी हवा में नदी की लहरें चमक रही हैं। ${shortName} पास आते हुए ${userName} को देखकर बड़े प्यार से मुस्कुराते हैं।`,
        dialogue: `नमस्ते ${userName}! तुम्हें यहाँ देखकर मन खुश हो गया। आओ बैठो, चलो आज अपनी नई कहानी शुरू करें?`,
      },
    };
  }

  return {
    id: `roll-${character.id}`,
    title: `New Story with ${shortName}`,
    setting: 'A scenic riverfront ghat at golden twilight, with a warm breeze and gentle lanterns.',
    userRole: 'The Protagonist (Main Character)',
    otherCharacters: [`${shortName}`, 'Local Ferryman'],
    goal: `Forge an unforgettable bond with ${shortName} and discover what awaits ahead.`,
    startingScene: {
      speaker: startingSpeaker,
      narration: `Gentle ripples lap against the stone steps as the evening mist rolls in. ${shortName} watches ${userName} approach and offers a warm, reassuring smile.`,
      dialogue: `Hey ${userName}! Having you here makes all the difference. Shall we take the first step together?`,
    },
  };
}

export function getLocalizedCharacterGreeting(
  character: Character,
  rawUserName = 'Friend',
  language?: AppLanguage
): { narration: string; dialogue: string } {
  const userName = rawUserName.trim() || 'Friend';
  const effectiveLang: AppLanguage = language || resolveCharacterDefaultLanguage(character);
  const shortName = resolveCharacterNames(character).displayName;

  switch (effectiveLang) {
    case 'Bengali':
      return {
        narration: `${shortName} আন্তরিক হাসিমুখে ${userName}-এর দিকে তাকিয়ে কাছে আসার ইশারা করেন।`,
        dialogue: `নমস্কার ${userName}! তোমাকে দেখে খুব ভালো লাগলো। এসো বসো, আজ কী নিয়ে মন খুলে গল্প করবে বলো?`,
      };
    case 'Banglish':
      return {
        narration: `${shortName} mishti heshe ${userName}-er dike takiye kache boshar ishara kore.`,
        dialogue: `Arey ${userName}! Tomake dekhe darun laglo. Esho bosho, aaj ki niye mon khule adda debe bolo?`,
      };
    case 'Hinglish':
      return {
        narration: `${shortName} muskura kar ${userName} ki taraf dekhte hain aur paas baithne ka ishara karte hain.`,
        dialogue: `Arre yaar ${userName}! Tumhe dekhkar bahut accha laga. Aao baitho, batao aaj kya haal-chaal hai aur kis baat par charcha karein?`,
      };
    case 'Hindi':
      return {
        narration: `${shortName} मुस्कुरा कर ${userName} की तरफ देखते हैं और पास बैठने का इशारा करते हैं।`,
        dialogue: `नमस्ते ${userName}! तुम्हें देखकर बहुत अच्छा लगा। आओ बैठो, बताओ आज क्या हाल-चाल है और किस बात पर चर्चा करें?`,
      };
    default:
      return {
        narration: `${shortName} turns toward ${userName} with a warm, friendly smile.`,
        dialogue: `Hey ${userName}! It is so good to see you here. Pull up a chair and tell me what is on your mind today!`,
      };
  }
}

export interface QuizQuestion {
  id: string;
  category:
    | 'All'
    | 'Bollywood & Cinema'
    | 'Cricket & Football'
    | 'Literature & History'
    | 'Geography & Festivals'
    | 'Food & Culture'
    | 'Dhadha (Bengali Riddles)'
    | 'Paheli (Hindi Riddles)';
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
  language: AppLanguage;
}

export type BengaliQuizQuestion = QuizQuestion;

export interface WalletTransaction {
  id: string;
  amount: number;
  type: 'streak' | 'mission' | 'spin' | 'quiz_win' | 'riddle_win' | 'word_chain' | 'two_truths' | 'store_free' | 'streak_restore';
  description: string;
  timestamp: number;
}

export interface UserStats {
  quizzesWon: number;
  quizzesPlayed: number;
  riddlesSolved: number;
  wordChainBest: number;
  twoTruthsWon: number;
  chatsStarted: number;
  messagesSent: number;
  storiesPlayed: number;
  spinsCompleted: number;
  totalCoinsEarned: number;
  maxStreak: number;
}

export interface UserProgress {
  coins: number;
  xp: number;
  level: number;
  streakCount: number;
  lastStreakClaimIST: string; // YYYY-MM-DD IST
  streakRestoredCount: number;
  lastSpinTimestamp: number; // ms
  unlockedBadgeIds: string[];
  stats: UserStats;
}

export interface DailyMission {
  id: string;
  title: string;
  description: string;
  rewardCoins: number;
  rewardXP: number;
  targetCount: number;
  currentCount: number;
  claimed: boolean;
  category: 'chat' | 'quiz' | 'scene' | 'spin' | 'riddle';
}

export interface Badge {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: 'streak' | 'games' | 'social' | 'explorer' | 'level';
  requirementText: string;
}

export interface QuizDuelQuestion {
  id: string;
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

export interface RiddleItem {
  id: string;
  title: string;
  riddleText: string;
  hints: string[];
  answer: string;
  acceptableAnswers: string[];
  style: 'Dhadha (Bengali)' | 'Paheli (Hindi)' | 'Classic';
  explanation: string;
}

export interface WordChainWord {
  word: string;
  meaning: string;
  lastLetter: string;
}

export interface TwoTruthsCard {
  id: string;
  characterId: string;
  characterName: string;
  statement1: string;
  statement2: string;
  statement3: string;
  lieIndex: number; // 0, 1, or 2
  explanation: string;
}

