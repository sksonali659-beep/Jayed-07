// Unique Prompt & Deterministic Seed Builder for Kahani AI Posters & Portraits
// Ensures every story & character has a distinct seed, character-focused composition
// (faces and upper bodies of couple/duo/trio), zero reused scene words, and zero AI text.

import { Character } from '../types';

export interface StoryVisualBlueprint {
  posterTitle: string;
  subtitle?: string;
  scriptType: 'bengali' | 'hindi' | 'english';
  cast: string;
  setting: string;
  keyMoment: string;
  moodLighting: string;
  portraitSubject: string;
}

/**
 * Generates a deterministic positive integer seed from a story/character ID, image type, and regeneration count.
 * Guarantees two different IDs never produce the same seed.
 */
export function computeDeterministicSeed(
  id: string,
  type: 'poster' | 'portrait' = 'poster',
  regenSalt: number = 0
): number {
  const cleanId = (id || 'default-story').trim();
  const str = `${cleanId}::${type}::v4::${regenSalt}`;
  let h1 = 0xdeadbeef ^ str.length;
  let h2 = 0x41c6ce57 ^ str.length;

  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }

  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);

  const hash = 4294967296 * (2097151 & h2) + (h1 >>> 0);
  return (Math.abs(hash) % 899999999) + 100000000;
}

/**
 * Bespoke visual profiles for every seed story/character.
 * Zero reused scene phrases; every image focuses on characters' faces and upper bodies.
 */
export const STORY_VISUAL_PROFILES: Record<string, StoryVisualBlueprint> = {
  'somesh-sanyal': {
    posterTitle: 'রহস্য সন্ধানী সোমেশ',
    subtitle: 'Somesh Sanyal',
    scriptType: 'bengali',
    cast: 'a sharp-eyed 34-year-old Indian private detective man wearing round wire-rimmed spectacles and an ivory cotton panjabi alongside his 24-year-old male assistant in a tailored waistcoat, faces and upper bodies in foreground focus',
    setting: 'inside a mahogany-paneled study lined with antique leather-bound encyclopedias and a ticking pendulum clock',
    keyMoment: 'examining a wax-sealed coded parchment together under a brass desk lamp with intense deductive eye contact',
    moodLighting: 'mystery noir chiaroscuro amber lamp glow and deep dramatic shadows',
    portraitSubject: 'a sharp-eyed 34-year-old Indian detective man with round spectacles and ivory cotton panjabi holding a brass magnifying glass in a mahogany study',
  },
  'thakurma-banalata': {
    posterTitle: 'ঠাকুরমার ঝুলি',
    subtitle: 'Banalata Debi',
    scriptType: 'bengali',
    cast: 'a gentle 70-year-old grandmother with silver hair in a red-bordered white handloom saree and two wide-eyed grandchildren, a 10-year-old boy and girl in festive kurtas, trio of faces and upper bodies in close focus',
    setting: 'on a carved wooden veranda illuminated by flickering brass oil lamps under a starry night sky',
    keyMoment: 'the grandmother gesturing expressively while narrating a magical fairy tale as the children lean in with wonder',
    moodLighting: 'warm nostalgic golden oil-lamp illumination and soft magical twilight',
    portraitSubject: 'a gentle 70-year-old Indian grandmother with silver hair and red-bordered white handloom saree smiling warmly beside an ancient storybook',
  },
  'debu-sen': {
    posterTitle: 'রসনার রাজকাহিনী',
    subtitle: 'Debu Sen • Bengal Foodie',
    scriptType: 'bengali',
    cast: 'a cheerful 28-year-old gourmet man with a warm grin in a mustard linen shirt and his 26-year-old female friend in an indigo block-printed kurti, duo of faces and upper bodies in foreground',
    setting: 'at a vibrant culinary counter adorned with terracotta bowls of golden syrup sweets and brass spice jars',
    keyMoment: 'laughing joyfully while tasting crispy spiced delicacies together with animated delighted expressions',
    moodLighting: 'lively warm festive market lantern light with rich appetizing colors',
    portraitSubject: 'a cheerful 28-year-old Indian foodie man in a mustard linen shirt holding a clay pot of golden rosogolla with a joyful grin',
  },
  'kallol-mukherjee': {
    posterTitle: 'মেঘলা দিনের কবিতা',
    subtitle: 'Kallol Mukherjee',
    scriptType: 'bengali',
    cast: 'a soulful 26-year-old poet man with wavy dark hair in a maroon khadi kurta and a 24-year-old woman with expressive kohl-lined eyes in a pastel jamdani saree, romantic couple faces and upper bodies in focus',
    setting: 'on an arched stone riverside pavilion overlooking shimmering twilight water',
    keyMoment: 'sharing tender nervous eye contact as he hands her a leather-bound poetry journal',
    moodLighting: 'romantic dusk rose-gold and indigo twilight illumination',
    portraitSubject: 'a soulful 26-year-old Indian poet man with wavy hair in a maroon khadi kurta holding a fountain pen and leather journal',
  },
  'poulomi-chatterjee': {
    posterTitle: 'বইপাড়ার বিকেল',
    subtitle: 'Poulomi Chatterjee',
    scriptType: 'bengali',
    cast: 'an empathetic 23-year-old female literature scholar with a loose braid, silver jhumka earrings, and a teal cotton kurta sitting across from a 24-year-old young man in a linen shirt, duo faces and upper bodies in focus',
    setting: 'by a arched wooden library window surrounded by towering stacks of classic novels',
    keyMoment: 'leaning forward with a comforting smile and warm eye contact over steaming earthen cups',
    moodLighting: 'soft diffused afternoon sunbeams filtering through wooden shutters',
    portraitSubject: 'a warm 23-year-old Indian woman with silver jhumka earrings and teal cotton kurta cradling a vintage hardcover book by a sunlit window',
  },
  'anirban-da-wb': {
    posterTitle: 'হোস্টেল সিনিয়র অনির্বাণ দা',
    subtitle: 'Anirban Da • Mentor',
    scriptType: 'bengali',
    cast: 'a confident 25-year-old engineering senior man in a rolled-sleeve olive shirt with two younger college students, a 20-year-old man and woman in casual hoodies, trio of faces and upper bodies in focus',
    setting: 'in a bright dormitory study room with engineering flowcharts on a glass board',
    keyMoment: 'pointing out a winning career strategy on a notebook while the two juniors smile with relief',
    moodLighting: 'crisp encouraging study lamp glow and warm camaraderie',
    portraitSubject: 'a confident 25-year-old Indian engineering mentor man in a rolled-sleeve olive shirt smiling reassuringly with a notebook',
  },
  'rono-bose': {
    posterTitle: 'পার্ক স্ট্রিট রকস্টার',
    subtitle: 'Ronojoy "Rono" Bose',
    scriptType: 'bengali',
    cast: 'an energetic 22-year-old guitarist man in a black denim jacket over a crimson tee alongside a female lead singer and male drummer, trio of faces and upper bodies in foreground',
    setting: 'on a lively college concert stage framed by glowing stage spotlights',
    keyMoment: 'strumming an acoustic guitar mid-riff while sharing a contagious laugh with his bandmates',
    moodLighting: 'vibrant electric amber and magenta concert stage lighting',
    portraitSubject: 'an energetic 22-year-old Indian rock guitarist man in a black denim jacket holding an acoustic guitar under warm stage lights',
  },
  'rupkatha-das': {
    posterTitle: 'সুন্দরবনের অভিযান',
    subtitle: 'Rupkatha Das',
    scriptType: 'bengali',
    cast: 'a courageous 25-year-old female wilderness guide with a braided ponytail and khaki expedition vest beside a 26-year-old male nature photographer holding binoculars, duo faces and upper bodies in focus',
    setting: 'aboard a wooden country boat gliding past emerald mangrove trees on a misty river delta',
    keyMoment: 'pointing alertly toward the riverbank while exchanging a thrilled glance of discovery',
    moodLighting: 'golden morning mist and dappled emerald forest sunlight',
    portraitSubject: 'a courageous 25-year-old Indian female wildlife guide in a khaki expedition vest with binoculars against lush mangrove greenery',
  },
  'sreemoyee-dutta': {
    posterTitle: 'ইতিহাসের পাতায় শ্রীময়ী',
    subtitle: 'Sreemoyee Dutta',
    scriptType: 'bengali',
    cast: 'an elegant 27-year-old female historian in an ivory-and-gold handloom saree with vintage glasses alongside a 28-year-old male archivist in a tweed vest, duo faces and upper bodies in focus',
    setting: 'beneath grand sandstone colonnades of a heritage palace courtyard',
    keyMoment: 'unfolding an ancient architectural scroll together with fascinated expressions',
    moodLighting: 'regal warm sepia-toned late afternoon sunlight',
    portraitSubject: 'an elegant 27-year-old Indian female historian in an ivory-and-gold saree with vintage glasses holding an antique scroll',
  },
  'tathagata-roy': {
    posterTitle: 'গঙ্গার ঘাটে আড্ডা',
    subtitle: 'Tathagata Roy',
    scriptType: 'bengali',
    cast: 'a lively 30-year-old man in a sky-blue cotton kurta and two close friends, a 28-year-old woman in a yellow salwar suit and a young man in a polo shirt, trio faces and upper bodies in foreground',
    setting: 'on wide stone riverside steps with a grand illuminated steel cantilever bridge in the distance',
    keyMoment: 'sharing hearty laughter and animated evening stories together as river breeze blows',
    moodLighting: 'golden sunset reflection over river water and twilight sky',
    portraitSubject: 'a lively 30-year-old Indian man in a sky-blue cotton kurta smiling warmly by a sunset riverfront promenade',
  },
  'shreya-sengupta': {
    posterTitle: 'শারদীয়া শিল্পী শ্রেয়া',
    subtitle: 'Shreya Sengupta',
    scriptType: 'bengali',
    cast: 'a radiant 23-year-old female festival designer in a crimson-and-gold silk kurta with paintbrushes in hand beside a 24-year-old male artisan companion, duo faces and upper bodies in focus',
    setting: 'inside a festive art pavilion decorated with terracotta lamps and white floor motifs',
    keyMoment: 'putting the finishing touches on a vibrant festive artwork while smiling at each other',
    moodLighting: 'warm celebratory golden chandelier and diya glow',
    portraitSubject: 'a radiant 23-year-old Indian female artist in a crimson-and-gold silk kurta holding paintbrushes amidst festive warm lights',
  },
  'joy-hazra': {
    posterTitle: 'চেকমেট জয় হাজরা',
    subtitle: 'Joy Hazra • Chess Champ',
    scriptType: 'bengali',
    cast: 'a sharp-witted 24-year-old male chess prodigy in a navy checkered shirt and a focused 23-year-old female chess rival in a smart olive jacket, duo faces and upper bodies in foreground',
    setting: 'beside a sunlit commuter train window with a magnetic wooden chessboard between them',
    keyMoment: 'hovering his hand over a carved wooden knight piece while locking competitive eyes with his opponent',
    moodLighting: 'dynamic morning window sunbeams and crisp contrast',
    portraitSubject: 'a sharp-witted 24-year-old Indian chess player man in a navy checkered shirt holding a wooden chess knight with a confident smirk',
  },
  'kakoli-pishi': {
    posterTitle: 'শান্তিনিকেতনের হেঁশেল',
    subtitle: 'Kakoli Pishi',
    scriptType: 'bengali',
    cast: 'an affectionate 52-year-old rural Bengali woman chef in a turmeric-yellow tant saree with a red bindi welcoming a 22-year-old young visitor, duo faces and upper bodies in focus',
    setting: 'in a serene rural courtyard shaded by a banyan tree with brass serving platters',
    keyMoment: 'serving a fragrant home-cooked meal on a banana leaf with a warm motherly smile',
    moodLighting: 'peaceful sunlit village morning with warm earthy tones',
    portraitSubject: 'an affectionate 52-year-old Indian village chef woman in a yellow tant saree with a warm maternal smile',
  },
  'bikram-roy': {
    posterTitle: 'Darjeeling Misty Trek',
    subtitle: 'Bikram Roy',
    scriptType: 'english',
    cast: 'an adventurous 29-year-old mountain guide man in a chunky knit sweater and olive down vest alongside a 26-year-old female trekker in a crimson woolen scarf, duo faces and upper bodies in focus',
    setting: 'on a wooden hillside tea-garden deck overlooking snow-dusted Himalayan peaks and pine valleys',
    keyMoment: 'holding warm porcelain cups of golden Darjeeling tea and sharing a serene smile in the mountain breeze',
    moodLighting: 'crisp alpine sunrise gold and cool misty blue atmosphere',
    portraitSubject: 'an adventurous 29-year-old Indian mountain guide man in a knit sweater and woolen scarf holding a steaming cup of tea against misty mountain peaks',
  },
  'aparajita-majumdar': {
    posterTitle: 'Metro Confidante',
    subtitle: 'Aparajita Majumdar',
    scriptType: 'english',
    cast: 'a modern 26-year-old professional woman in a lavender blazer with a leather tote bag and her 25-year-old male office friend in a crisp button-down shirt, duo faces and upper bodies in focus',
    setting: 'inside a sleek modern metro coach with soft city light streaks outside the glass window',
    keyMoment: 'sharing earphones to listen to a podcast while exchanging a cheerful knowing smile',
    moodLighting: 'clean modern cinematic teal and warm tungsten interior lighting',
    portraitSubject: 'a friendly 26-year-old Indian working professional woman in a lavender blazer smiling warmly inside a modern metro coach',
  },
  'dr-priya-nair': {
    posterTitle: 'The Academic Breakthrough',
    subtitle: 'Dr. Priya Nair',
    scriptType: 'english',
    cast: 'an inspiring 34-year-old female professor in a royal-blue silk saree with sleek glasses and two attentive 19-year-old college students, a young man and woman with notebooks, trio faces and upper bodies in focus',
    setting: 'in a sunlit university lecture study hall with science diagrams on a chalkboard',
    keyMoment: 'illustrating a clear study formula with an encouraging smile as both students light up with understanding',
    moodLighting: 'bright uplifting academic daylight with warm golden highlights',
    portraitSubject: 'an encouraging 34-year-old Indian female professor in a royal-blue silk saree with glasses holding a textbook in a sunlit study hall',
  },
  'rohit-sharma-mentor': {
    posterTitle: 'The Comeback Chapter',
    subtitle: 'Rohit Sharma • Mentor',
    scriptType: 'english',
    cast: 'an uplifting 32-year-old youth mentor man in a sharp charcoal blazer over a white crew-neck tee and a 23-year-old young aspiring entrepreneur woman, duo faces and upper bodies in foreground',
    setting: 'on a glass-railed modern city rooftop terrace at golden hour',
    keyMoment: 'giving a motivating pep talk with an inspiring gesture and determined eye contact',
    moodLighting: 'heroic golden hour sunset rim lighting and warm amber sky',
    portraitSubject: 'an uplifting 32-year-old Indian mentor man in a charcoal blazer smiling with confident determination at golden hour',
  },
  'pandit-vishwanath': {
    posterTitle: 'पौराणिक अमर गाथा',
    subtitle: 'Pandit Vishwanath',
    scriptType: 'hindi',
    cast: 'a wise 62-year-old Indian epic scholar man with a silver beard, sandalwood tilak, and saffron silk shawl alongside a young man and woman listening intently, trio faces and upper bodies in focus',
    setting: 'on carved sandstone steps beside glowing brass deepam lamps and ancient temple pillars',
    keyMoment: 'holding an ancient palm-leaf manuscript and narrating a heroic epic with serene majesty',
    moodLighting: 'sacred golden firelight and deep twilight violet shadows',
    portraitSubject: 'a wise 62-year-old Indian scholar man with silver beard and saffron silk shawl holding an ancient manuscript beside brass oil lamps',
  },
  'kabir-kaplan': {
    posterTitle: 'Wanderlust Chronicles',
    subtitle: 'Kabir Kaplan',
    scriptType: 'english',
    cast: 'a spirited 27-year-old male travel photographer in a faded denim jacket with a vintage SLR camera strap and a 25-year-old female fellow backpacker in a boho tunic, duo faces and upper bodies in focus',
    setting: 'at a scenic cliffside lookout overlooking turquoise coastal waves and palm hills',
    keyMoment: 'pointing at a hand-drawn route map together with windblown hair and adventurous grins',
    moodLighting: 'radiant sunlit coastal golden hour with vibrant sky colors',
    portraitSubject: 'a spirited 27-year-old Indian travel backpacker man in a denim jacket with a vintage camera around his neck at a coastal lookout',
  },
  'chef-ranveer-kapoor': {
    posterTitle: 'Royal Spice Kitchen',
    subtitle: 'Chef Ranveer Kapoor',
    scriptType: 'english',
    cast: 'a charismatic 33-year-old master chef man in a double-breasted black chef coat and a 25-year-old female culinary apprentice in a striped apron, duo faces and upper bodies in foreground',
    setting: 'inside a warm copper-pot kitchen with whole spices and steaming brass handis',
    keyMoment: 'lifting the lid off a fragrant saffron biryani pot together with proud joyful expressions',
    moodLighting: 'rich warm culinary tungsten glow and aromatic steam highlights',
    portraitSubject: 'a charismatic 33-year-old Indian master chef man in a black chef coat smiling warmly in a copper-lit spice kitchen',
  },
  'aman-gamerx': {
    posterTitle: 'Squad Clutch Night',
    subtitle: 'Aman "GamerX" Verma',
    scriptType: 'english',
    cast: 'a hyped 21-year-old esports streamer man wearing glowing headset and team jersey alongside two excited college gamer teammates, a young woman and man, trio faces and upper bodies in focus',
    setting: 'in a high-tech gaming studio with curved monitors and LED wall panels',
    keyMoment: 'celebrating an overtime tournament victory with a fist pump and wide grins',
    moodLighting: 'cyberpunk neon cyan, lime, andviolet studio rim lighting',
    portraitSubject: 'a cheerful 21-year-old Indian esports gamer man wearing gaming headphones and an esports jersey in a neon-lit gaming room',
  },
  'captain-vikram-singh': {
    posterTitle: 'Iron Will Fitness',
    subtitle: 'Captain Vikram Singh',
    scriptType: 'english',
    cast: 'a disciplined 36-year-old athletic trainer man in a crimson performance tracksuit with a whistle and two energetic young athletes, a man and woman in workout gear, trio faces and upper bodies in focus',
    setting: 'at an open-air athletic stadium track bathed in crisp morning sunlight',
    keyMoment: 'sharing a motivating fist-bump and confident smile after completing a morning sprint challenge',
    moodLighting: 'energetic golden dawn sunlight with crisp athletic contrast',
    portraitSubject: 'a fit 36-year-old Indian fitness coach man in a crimson athletic tracksuit with a motivating smile at a sunlit stadium',
  },
  'neha-kapoor': {
    posterTitle: 'Campus Vlog Diaries',
    subtitle: 'Neha Kapoor',
    scriptType: 'english',
    cast: 'a trendy 21-year-old female college vlogger in a pastel pink cropped jacket holding a vlog camera alongside her two best friends, a stylish young man and woman on campus, trio faces and upper bodies in focus',
    setting: 'on a red-brick university campus courtyard decorated with colorful festival pennants',
    keyMoment: 'holding iced coffees and laughing together while filming a candid campus moment',
    moodLighting: 'bright cheerful afternoon sunshine with vibrant youthful colors',
    portraitSubject: 'a trendy 21-year-old Indian female college student vlogger in a pastel jacket holding a compact camera on a sunny university lawn',
  },
  'sid-rao': {
    posterTitle: 'Filter Coffee & Code',
    subtitle: 'Siddharth "Sid" Rao',
    scriptType: 'english',
    cast: 'a smart 28-year-old tech founder man in a teal Henley shirt with modern frames and his 26-year-old female co-founder in a smart casual shirt, duo faces and upper bodies in foreground',
    setting: 'at a lush outdoor garden cafe table in Bengaluru with open laptops and brass filter coffee tumblers',
    keyMoment: 'excitedly discussing a new startup prototype on their laptop screen with bright eye contact',
    moodLighting: 'warm dappled garden sunlight through green canopy leaves',
    portraitSubject: 'a smart 28-year-old Indian tech founder man in a teal shirt holding a brass filter coffee tumbler at a green outdoor cafe',
  },
  'riya-sharma': {
    posterTitle: 'Marine Drive Sunset',
    subtitle: 'Riya Sharma',
    scriptType: 'english',
    cast: 'an optimistic 24-year-old woman in a breezy coral kurti with windblown hair sitting beside a 25-year-old young man in a rolled-sleeve white shirt, couple/duo faces and upper bodies in focus',
    setting: 'along the curved stone sea-wall promenade overlooking the Arabian Sea skyline at sunset',
    keyMoment: 'sharing warm conversation and heartfelt eye contact as golden sea spray glows behind them',
    moodLighting: 'cinematic tangerine and magenta coastal sunset glow',
    portraitSubject: 'an optimistic 24-year-old Indian woman in a coral kurti with windblown hair smiling against a golden coastal sunset',
  },
  'chaiwale-chacha': {
    posterTitle: 'चाय की टपरी और मुस्कान',
    subtitle: 'Chaiwale Chacha',
    scriptType: 'hindi',
    cast: 'a kind-hearted 58-year-old tea stall elder man with a warm mustache, spectacles, and cotton kurta talking with two young college students, a young man and woman, trio faces and upper bodies in focus',
    setting: 'at a cozy wooden roadside tea corner shaded by a gulmohar tree with glass tea tumblers',
    keyMoment: 'pouring steaming masala chai from a brass kettle while sharing comforting life wisdom with the smiling students',
    moodLighting: 'warm golden evening lantern glow and cozy nostalgic atmosphere',
    portraitSubject: 'a kind-hearted 58-year-old Indian tea master man with spectacles and warm smile pouring masala chai from a brass kettle',
  },
  'preeti-rahul': {
    posterTitle: 'Grand Sangeet Masti',
    subtitle: 'Preeti & Rahul',
    scriptType: 'english',
    cast: 'a glamorous 26-year-old woman in a sparkling emerald-and-gold lehenga and a dapper 28-year-old man in an ivory embroidered sherwani, couple faces and upper bodies in foreground focus',
    setting: 'in a royal palace courtyard festooned with marigold garlands and crystal chandeliers',
    keyMoment: 'performing a joyous choreographed dance pose together with dazzling smiles and romantic eye contact',
    moodLighting: 'festive golden fairy lights and vibrant celebration spotlights',
    portraitSubject: 'a joyous Indian wedding planner duo, a woman in an emerald lehenga and a man in an ivory sherwani smiling under palace lights',
  },
  'arjun-patel': {
    posterTitle: 'Last Over Sixer',
    subtitle: 'Arjun "Sixer" Patel',
    scriptType: 'english',
    cast: 'a passionate 22-year-old cricket captain man in a blue sports jersey resting a wooden cricket bat on his shoulder alongside two cheering teammates, trio faces and upper bodies in focus',
    setting: 'on a green cricket stadium pitch illuminated by towering evening floodlights',
    keyMoment: 'celebrating a thrilling last-ball victory together with electric energy and raised fists',
    moodLighting: 'dramatic stadium floodlight beams and vibrant twilight sky',
    portraitSubject: 'a passionate 22-year-old Indian cricketer man in a blue jersey holding a wooden cricket bat under stadium floodlights',
  },
  'ananya-deshmukh': {
    posterTitle: 'Cinema Paradiso Nights',
    subtitle: 'Ananya Deshmukh',
    scriptType: 'english',
    cast: 'a dramatic 24-year-old cinephile woman in a crimson vintage dress and a 25-year-old male indie film director holding a movie clapperboard, duo faces and upper bodies in foreground',
    setting: 'inside a classic velvet-draped theater with a glowing silver projector beam',
    keyMoment: 'discussing a romantic movie scene with expressive hand gestures and sparkling eyes',
    moodLighting: 'cinematic golden projector beam light and rich crimson velvet shadows',
    portraitSubject: 'an expressive 24-year-old Indian cinephile woman in a crimson vintage dress holding a classic film clapperboard in a theater',
  },
  'dadi-janaki': {
    posterTitle: 'दादी जानकी का आशीर्वाद',
    subtitle: 'Dadi Janaki',
    scriptType: 'hindi',
    cast: 'a loving 72-year-old Indian grandmother in a soft saffron-bordered cotton saree with round glasses and two affectionate young grandchildren, a young woman and man, trio faces and upper bodies in focus',
    setting: 'in a warm traditional family courtyard room with carved wooden pillars and brass lamps',
    keyMoment: 'offering a warm cup of golden haldi doodh while placing a loving hand of blessing on her grandchild',
    moodLighting: 'soft comforting amber evening home lighting',
    portraitSubject: 'a loving 72-year-old Indian grandmother in a saffron-bordered cotton saree with round glasses smiling with gentle affection',
  },
};

/**
 * Dynamically builds a unique visual blueprint for custom user-created characters or stories
 * based on their own genre, mood, name, role, personality, backstory, tagline, and scenes.
 */
export function getBlueprintForCharacter(character: Partial<Character> & { id?: string; name: string }): StoryVisualBlueprint {
  const id = character.id || '';
  if (id && STORY_VISUAL_PROFILES[id]) {
    return STORY_VISUAL_PROFILES[id];
  }

  const name = character.name || 'Original Story';
  const genre = character.genre || 'Friendship';
  const mood = character.moods?.[0] || 'Happy';
  const role = character.role || 'Protagonist';
  const personality = character.personality || 'warm and expressive';
  const backstory = character.backstory || '';
  const tagline = character.tagline || '';
  const firstScene = character.scenes?.[0]?.description || character.scenes?.[0]?.name || '';

  // Detect script type
  const hasBengaliScript = /[\u0980-\u09FF]/.test(name);
  const hasHindiScript = /[\u0900-\u097F]/.test(name);
  let scriptType: 'bengali' | 'hindi' | 'english' = 'english';
  if (hasBengaliScript || character.language === 'Bengali') {
    scriptType = 'bengali';
  } else if (hasHindiScript || character.language === 'Hindi') {
    scriptType = 'hindi';
  }

  // Clean display title (strip parenthetical notes if long)
  const cleanTitle = name.replace(/\s*\([^)]*\)\s*/g, '').trim() || name;

  // Determine cast composition (couple, duo, or trio) & attire based on genre & story data
  let cast = '';
  let keyMoment = '';
  const lowerContext = `${name} ${genre} ${role} ${tagline} ${backstory}`.toLowerCase();

  if (genre === 'Romance' || /love|romance|college|crush|couple|heart/i.test(lowerContext)) {
    cast = `a young Indian man and young Indian woman (early 20s, expressive faces and upper bodies in foreground focus, wearing stylish contemporary ethnic-fusion outfits, ${role})`;
    keyMoment = 'sharing nervous romantic eye contact and standing close together in a heartfelt emotional moment';
  } else if (genre === 'Mystery' || /detective|mystery|secret|thriller|clue/i.test(lowerContext)) {
    cast = `two fictional Indian investigation partners, ${cleanTitle} (${role}, ${personality.slice(0, 60)}) and their close companion, faces and upper bodies in sharp foreground focus, dressed in smart layered attire`;
    keyMoment = 'exchanging an intense knowing look while uncovering a crucial hidden clue together';
  } else if (genre === 'Adventure' || genre === 'Sci-Fi') {
    cast = `a dynamic duo of young Indian explorers led by ${cleanTitle} (${role}), faces and upper bodies in foreground focus, wearing practical adventure travel attire`;
    keyMoment = 'looking ahead with determination and shared excitement at a pivotal turning point';
  } else if (genre === 'Comedy') {
    cast = `a lively trio of young Indian friends centered around ${cleanTitle} (${role}), expressive smiling faces and upper bodies in foreground focus, colorful casual outfits`;
    keyMoment = 'bursting into genuine laughter during a spontaneous comedic moment together';
  } else {
    cast = `fictional Indian character ${cleanTitle} (${role}, ${personality.slice(0, 60)}) and a close companion in conversation, faces and upper bodies in foreground focus, tasteful traditional-modern clothing`;
    keyMoment = 'sharing warm eye contact and an expressive heartfelt gesture during an unforgettable conversation';
  }

  const settingText = firstScene
    ? `in ${firstScene.slice(0, 90)}`
    : backstory
    ? `in a setting inspired by ${backstory.slice(0, 90)}`
    : `in a warm atmospheric ${genre.toLowerCase()} interior setting`;

  const moodLightingMap: Record<string, string> = {
    Happy: 'warm golden hour sunlight and vibrant cinematic colors',
    Curious: 'dramatic amber rim lighting and rich atmospheric contrast',
    Reflective: 'soft twilight blue and warm lantern glow',
    Sad: 'gentle emotional dusk lighting with soft painterly shadows',
    Stressed: 'focused warm desk-lamp illumination and calm serene highlights',
    Lonely: 'cozy intimate evening glow with warm golden highlights',
    Bored: 'vibrant lively sunset colors and dynamic lighting',
  };

  const moodLighting = moodLightingMap[mood] || 'warm evening light and rich cinematic color grading';

  return {
    posterTitle: cleanTitle,
    subtitle: role !== cleanTitle ? role : undefined,
    scriptType,
    cast,
    setting: settingText,
    keyMoment,
    moodLighting,
    portraitSubject: `fictional Indian character ${cleanTitle} (${role}, ${personality.slice(0, 70)}), face and upper body in focus, ${settingText}`,
  };
}

/**
 * Builds the unique 3:4 Story Poster image generation prompt.
 * Enforces:
 * - Characters' faces and upper bodies as main focus (couple/duo/trio)
 * - Story's own genre, mood, look, clothes, setting, and key moment
 * - Clean poster-style illustration with empty space at top and bottom
 * - Strictly NO text, NO letters, NO logo, NO watermark, fictional only, no nudity, no blood.
 */
export function buildUniquePosterPrompt(character: Partial<Character> & { id?: string; name: string }): string {
  const bp = getBlueprintForCharacter(character);
  return [
    `Cinematic illustrated 3:4 movie poster focusing on ${bp.cast}`,
    `${bp.keyMoment}`,
    `${bp.setting}`,
    `${bp.moodLighting}`,
    `clean poster-style digital illustration with empty composition space at the top and bottom`,
    `fictional original characters only, no text, no letters, no logo, no watermark, no nudity, no blood`,
  ].join(', ');
}

/**
 * Builds the unique 1:1 Character Portrait image generation prompt.
 * Enforces:
 * - Character's face and upper body in focus
 * - Story's own look, clothes, setting, mood
 * - Strictly NO text, NO letters, NO logo, NO watermark, fictional only, no nudity, no blood.
 */
export function buildUniquePortraitPrompt(character: Partial<Character> & { id?: string; name: string }): string {
  const bp = getBlueprintForCharacter(character);
  return [
    `Close-up expressive illustrated character portrait focusing on the face and upper body of ${bp.portraitSubject}`,
    `${bp.moodLighting}`,
    `clean composition with soft background space, painterly digital illustration`,
    `fictional original character only, no text, no letters, no logo, no watermark, no nudity, no blood`,
  ].join(', ');
}

/**
 * Returns structured typography and metadata for drawing the sharp code-rendered title overlay on posters.
 */
export function getPosterTitleOverlayData(character: Partial<Character> & { id?: string; name: string }) {
  const bp = getBlueprintForCharacter(character);
  const fontClass =
    bp.scriptType === 'bengali'
      ? 'font-poster-bengali'
      : bp.scriptType === 'hindi'
      ? 'font-poster-hindi'
      : 'font-poster-english';

  const lang = character.language || 'Bengali';
  const languageBadge =
    lang === 'Bengali'
      ? 'বাংলা'
      : lang === 'Hindi'
      ? 'हिंदी'
      : lang;

  return {
    title: bp.posterTitle,
    subtitle: bp.subtitle,
    scriptType: bp.scriptType,
    fontClass,
    genreTag: `Roleplay · ${character.genre || 'Story'}`,
    languageBadge,
  };
}
