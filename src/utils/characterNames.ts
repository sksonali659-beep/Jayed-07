export interface CharacterNameSource {
  id?: string;
  name?: string;
  displayName?: string;
  fullName?: string;
  roleLabel?: string;
  role?: string;
  storyTitle?: string;
  isNatok?: boolean;
  isGenZRomance?: boolean;
}

export interface ResolvedCharacterNames {
  displayName: string;
  fullName: string;
  roleLabel: string;
  storyTitle: string;
}

export interface CleanDialogueTurn {
  speaker: string;
  dialogue: string;
  isNarrator: boolean;
}

export interface SpeakerCleanContext {
  displayName: string;
  fullName?: string;
  characterName?: string;
  storyTitle?: string;
  storyRollTitle?: string;
  isNatok?: boolean;
  knownSpeakers?: Array<{
    displayName: string;
    fullName?: string;
    name?: string;
  }>;
}

const HONORIFIC_PREFIXES = new Set([
  'dr',
  'dr.',
  'prof',
  'prof.',
  'professor',
  'chef',
  'captain',
  'capt',
  'capt.',
  'pandit',
  'pt',
  'pt.',
  'shri',
  'sri',
  'smt',
  'smt.',
  'mr',
  'mr.',
  'mrs',
  'mrs.',
  'ms',
  'ms.',
  'miss',
]);

const NARRATOR_ALIASES = new Set([
  'narrator',
  'the narrator',
  'sutradhar',
  'sutrodhar',
  'storyteller',
  'stage narrator',
  'voiceover',
  'সূত্রধার',
  'কথক',
  'सूत्रधार',
  'कथावाचक',
]);

/**
 * Strips any parenthetical or bracketed role from a character name, e.g.:
 * "Dr. Priya Nair (Pan-India Study Coach)" -> { cleanName: "Dr. Priya Nair", extractedRole: "Pan-India Study Coach" }
 */
export function stripBracketedRole(raw: string): {
  cleanName: string;
  extractedRole?: string;
} {
  const trimmed = (raw || '').trim();
  if (!trimmed) return { cleanName: '' };

  const extractedParts: string[] = [];
  const cleanName = trimmed
    .replace(/\s*\(([^)]+)\)\s*/g, (_match, inner) => {
      const part = String(inner || '').trim();
      if (part) extractedParts.push(part);
      return ' ';
    })
    .replace(/\s*\[([^\]]+)\]\s*/g, (_match, inner) => {
      const part = String(inner || '').trim();
      if (part) extractedParts.push(part);
      return ' ';
    })
    .replace(/\s{2,}/g, ' ')
    .trim();

  return {
    cleanName: cleanName || trimmed,
    extractedRole: extractedParts.length > 0 ? extractedParts.join(' · ') : undefined,
  };
}

/**
 * Extracts the first word of a name for auto-filling Studio's "Short name for chat" field.
 */
export function getFirstWord(rawName: string): string {
  const { cleanName } = stripBracketedRole(rawName || '');
  const trimmed = cleanName.trim();
  if (!trimmed) return '';
  return trimmed.split(/\s+/)[0] || '';
}

/**
 * Derives a sensible short displayName from a full name if no explicit displayName exists.
 */
export function deriveDefaultDisplayName(rawName: string): string {
  const { cleanName } = stripBracketedRole(rawName || '');
  if (!cleanName) return 'Friend';

  // Quoted nickname like Debabrata "Debu" Sen -> Debu
  const quotedNickname = cleanName.match(/"([^"]+)"/);
  if (quotedNickname && quotedNickname[1]) {
    return quotedNickname[1].trim();
  }

  // Pair names like "Preeti & Rahul" -> keep pair
  if (cleanName.includes('&')) {
    return cleanName;
  }

  const tokens = cleanName.split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return 'Friend';
  if (tokens.length > 1 && HONORIFIC_PREFIXES.has(tokens[0].toLowerCase())) {
    return tokens[1];
  }
  return tokens[0];
}

/**
 * Resolves displayName, fullName, roleLabel, and storyTitle cleanly with zero bracketed roles.
 */
export function resolveCharacterNames(
  char: CharacterNameSource | null | undefined,
  overrideDisplayName?: string
): ResolvedCharacterNames {
  const storyTitle = (char?.storyTitle || '').trim();
  const rawNameObj = stripBracketedRole(char?.fullName || char?.name || '');
  const rawNameClean = rawNameObj.cleanName;

  const fallbackRoleFromName = stripBracketedRole(char?.name || '').extractedRole;
  const roleLabel =
    (char?.roleLabel || '').trim() ||
    fallbackRoleFromName ||
    (char?.role || '').trim() ||
    '';

  const cleanOverride = overrideDisplayName
    ? stripBracketedRole(overrideDisplayName).cleanName
    : '';

  const explicitDisplayName = char?.displayName
    ? stripBracketedRole(char.displayName).cleanName
    : '';

  // Guard against legacy Gen Z objects where character.name was set to storyTitle
  const nameIsStoryTitle =
    Boolean(storyTitle) &&
    rawNameClean.toLowerCase() === storyTitle.toLowerCase();

  let fullName = rawNameClean;
  if (!fullName || nameIsStoryTitle) {
    fullName = cleanOverride || explicitDisplayName || rawNameClean || 'Companion';
  }

  let displayName = cleanOverride || explicitDisplayName;
  if (!displayName || (storyTitle && displayName.toLowerCase() === storyTitle.toLowerCase())) {
    displayName = deriveDefaultDisplayName(fullName);
  }

  return {
    displayName: displayName || 'Companion',
    fullName: fullName || displayName || 'Companion',
    roleLabel,
    storyTitle,
  };
}

/**
 * Checks whether a speaker label represents the narrator / Sutradhar.
 */
export function isNarratorSpeaker(rawSpeaker: string): boolean {
  const { cleanName } = stripBracketedRole(
    (rawSpeaker || '').replace(/[:*"']/g, '').trim()
  );
  return NARRATOR_ALIASES.has(cleanName.toLowerCase());
}

/**
 * Normalizes any speaker label from AI output or old stored chats so ONLY displayName
 * (or "Sutradhar" for natok narrator) is returned — never roles, brackets, full names, or story title.
 */
export function cleanSpeakerName(
  rawSpeaker: string,
  ctx: SpeakerCleanContext
): string {
  const primaryDisplay = stripBracketedRole(ctx.displayName || '').cleanName || 'Companion';
  let candidate = (rawSpeaker || '').trim();
  if (!candidate) return primaryDisplay;

  // Strip trailing colon, surrounding quotes/asterisks
  candidate = candidate.replace(/^[*_"'`\s]+|[*_"'`:\s]+$/g, '').trim();
  if (!candidate) return primaryDisplay;

  if (isNarratorSpeaker(candidate)) {
    return ctx.isNatok ? 'Sutradhar' : primaryDisplay;
  }

  const { cleanName } = stripBracketedRole(candidate);
  const stripped = (cleanName || candidate).trim();
  if (!stripped) return primaryDisplay;

  const lowerStripped = stripped.toLowerCase();
  const lowerCandidate = candidate.toLowerCase();

  const matchesTitle = (title?: string): boolean => {
    const t = (title || '').trim().toLowerCase();
    if (!t) return false;
    if (lowerStripped === t || lowerCandidate === t) return true;
    // Also match "Story Title · City" or "Story Title (Character)"
    const baseTitle = t.split('·')[0].trim();
    if (baseTitle && (lowerStripped === baseTitle || lowerStripped.startsWith(`${baseTitle} ·`))) {
      return true;
    }
    return false;
  };

  if (matchesTitle(ctx.storyTitle) || matchesTitle(ctx.storyRollTitle)) {
    return primaryDisplay;
  }

  const primaryFullClean = stripBracketedRole(ctx.fullName || '').cleanName.toLowerCase();
  const primaryRawClean = stripBracketedRole(ctx.characterName || '').cleanName.toLowerCase();
  const primaryDispLower = primaryDisplay.toLowerCase();

  if (
    lowerStripped === primaryDispLower ||
    (primaryFullClean && lowerStripped === primaryFullClean) ||
    (primaryRawClean && lowerStripped === primaryRawClean)
  ) {
    return primaryDisplay;
  }

  // Check known cast speakers (e.g., natok cast or storyRoll.otherCharacters)
  if (Array.isArray(ctx.knownSpeakers)) {
    for (const known of ctx.knownSpeakers) {
      const kDisp = stripBracketedRole(known.displayName || '').cleanName;
      const kFull = stripBracketedRole(known.fullName || known.name || '').cleanName;
      if (
        (kDisp && lowerStripped === kDisp.toLowerCase()) ||
        (kFull && lowerStripped === kFull.toLowerCase())
      ) {
        return kDisp || deriveDefaultDisplayName(kFull);
      }
    }
  }

  return stripped;
}

/**
 * Strips outer quotes from a dialogue string while preserving inner quotes.
 */
function stripOuterQuotes(text: string): string {
  let s = (text || '').trim();
  if (
    (s.startsWith('"') && s.endsWith('"') && s.length >= 2) ||
    (s.startsWith("'") && s.endsWith("'") && s.length >= 2) ||
    (s.startsWith('“') && s.endsWith('”') && s.length >= 2)
  ) {
    s = s.slice(1, -1).trim();
  }
  return s;
}

/**
 * Matches a "SpeakerName: dialogue" prefix at the start of a line while avoiding URLs and timestamps.
 */
function matchSpeakerPrefix(line: string): { speaker: string; rest: string } | null {
  const trimmed = line.trim();
  if (!trimmed) return null;

  // Allow Unicode letters, spaces, dots, quotes, parentheses, brackets, &, -, digits inside speaker label
  const match = trimmed.match(/^([^\n:]{1,75}):\s*(.+)$/s);
  if (!match) return null;

  const candidateSpeaker = match[1].trim();
  const rest = match[2].trim();

  // Reject URLs (http:, https:) or pure numbers/times (e.g. 10:30) or sentence clauses
  if (/^https?$/i.test(candidateSpeaker)) return null;
  if (/^\d+$/.test(candidateSpeaker)) return null;
  if (!/[\p{L}]/u.test(candidateSpeaker)) return null;

  // Reject normal sentences containing ":" if the part before ":" is too long (> 5 words unless bracketed)
  const { cleanName } = stripBracketedRole(candidateSpeaker);
  const wordCount = cleanName.split(/\s+/).filter(Boolean).length;
  if (wordCount > 6) return null;

  return { speaker: candidateSpeaker, rest };
}

const NON_SPEAKER_PREFIXES = new Set([
  'rule',
  'note',
  'tip',
  'warning',
  'update',
  'step',
  'part',
  'chapter',
  'scene',
  'ps',
  'p.s',
  'nb',
  'n.b',
  'breaking',
  'alert',
  'reminder',
  'question',
  'answer',
  'hint',
]);

function isLikelySpeakerPrefix(
  candidateSpeaker: string,
  rest: string,
  ctx: SpeakerCleanContext
): boolean {
  const trimmed = candidateSpeaker.trim();
  const { cleanName, extractedRole } = stripBracketedRole(trimmed);
  const lowerClean = cleanName.toLowerCase();
  const firstWordLower = lowerClean.split(/\s+/)[0] || '';

  if (NON_SPEAKER_PREFIXES.has(lowerClean) || NON_SPEAKER_PREFIXES.has(firstWordLower)) {
    return false;
  }

  // Explicitly matches narrator, story title, character, or known cast
  if (isNarratorSpeaker(trimmed)) return true;
  if (extractedRole) return true;

  const matchesExact = (val?: string) => {
    const v = stripBracketedRole(val || '').cleanName.trim().toLowerCase();
    return Boolean(v && (lowerClean === v || trimmed.toLowerCase() === v));
  };

  if (
    matchesExact(ctx.displayName) ||
    matchesExact(ctx.fullName) ||
    matchesExact(ctx.characterName) ||
    matchesExact(ctx.storyTitle) ||
    matchesExact(ctx.storyRollTitle?.split('·')[0])
  ) {
    return true;
  }

  if (Array.isArray(ctx.knownSpeakers)) {
    for (const k of ctx.knownSpeakers) {
      if (matchesExact(k.displayName) || matchesExact(k.fullName) || matchesExact(k.name)) {
        return true;
      }
    }
  }

  // Quoted dialogue format: Speaker: "line"
  if (/^["“]/.test(rest.trim())) {
    return true;
  }

  // In natoks, multi-speaker stage format often omits quotes on short name: line
  if (ctx.isNatok) {
    const words = cleanName.split(/\s+/).filter(Boolean);
    if (words.length >= 1 && words.length <= 3) {
      return true;
    }
  }

  return false;
}

/**
 * Strips an accidental speaker prefix (like "Dr. Priya Nair (Coach):" or story title) from a dialogue string.
 */
export function sanitizeDialogueText(
  rawDialogue: string,
  ctx: SpeakerCleanContext
): { speaker: string; dialogue: string; isNarrator: boolean } {
  const defaultSpeaker = stripBracketedRole(ctx.displayName || '').cleanName || 'Companion';
  const trimmed = (rawDialogue || '').trim();
  const matched = matchSpeakerPrefix(trimmed);
  if (matched && isLikelySpeakerPrefix(matched.speaker, matched.rest, ctx)) {
    const narrator = isNarratorSpeaker(matched.speaker);
    return {
      speaker: cleanSpeakerName(matched.speaker, ctx),
      dialogue: stripOuterQuotes(matched.rest),
      isNarrator: Boolean(ctx.isNatok && narrator),
    };
  }
  return {
    speaker: defaultSpeaker,
    dialogue: stripOuterQuotes(trimmed),
    isNarrator: false,
  };
}

/**
 * Parses a ChatMessage (including legacy stored chats or multi-speaker natok replies)
 * into clean narration + dialogue turns where every speaker is strictly displayName
 * (or "Sutradhar" for natok narrator).
 */
export function parseMessageToCleanParts(
  msg: {
    text?: string;
    narration?: string;
    dialogue?: string;
    characterName?: string;
  },
  ctx: SpeakerCleanContext
): {
  narration: string;
  turns: CleanDialogueTurn[];
  primarySpeaker: string;
  primaryDialogue: string;
} {
  let narration = (msg.narration || '').replace(/^\*+|\*+$/g, '').trim();
  let rawDialogueBlock = (msg.dialogue || '').trim();

  if (!rawDialogueBlock) {
    const text = (msg.text || '').trim();
    const asteriskMatch = text.match(/^\*([^*]+)\*\s*(.*)/s);
    if (asteriskMatch) {
      if (!narration) narration = asteriskMatch[1].trim();
      rawDialogueBlock = asteriskMatch[2].trim();
    } else {
      rawDialogueBlock = text;
    }
  }

  // Clean narrator prefix inside narration for natoks
  if (ctx.isNatok && narration) {
    const narPrefix = matchSpeakerPrefix(narration);
    if (narPrefix && isNarratorSpeaker(narPrefix.speaker)) {
      narration = narPrefix.rest;
    }
  }

  const lines = rawDialogueBlock
    .split(/\r?\n+/)
    .map((l) => l.trim())
    .filter(Boolean);

  const fallbackSpeaker = cleanSpeakerName(msg.characterName || ctx.displayName, ctx);
  const turns: CleanDialogueTurn[] = [];

  if (lines.length > 1) {
    for (const line of lines) {
      const matched = matchSpeakerPrefix(line);
      if (matched && isLikelySpeakerPrefix(matched.speaker, matched.rest, ctx)) {
        const narrator = Boolean(ctx.isNatok && isNarratorSpeaker(matched.speaker));
        turns.push({
          speaker: narrator ? 'Sutradhar' : cleanSpeakerName(matched.speaker, ctx),
          dialogue: stripOuterQuotes(matched.rest),
          isNarrator: narrator,
        });
      } else if (turns.length > 0) {
        const last = turns[turns.length - 1];
        last.dialogue = `${last.dialogue} ${stripOuterQuotes(line)}`.trim();
      } else {
        turns.push({
          speaker: fallbackSpeaker,
          dialogue: stripOuterQuotes(line),
          isNarrator: false,
        });
      }
    }
  } else if (lines.length === 1) {
    const matched = matchSpeakerPrefix(lines[0]);
    if (matched && isLikelySpeakerPrefix(matched.speaker, matched.rest, ctx)) {
      const narrator = Boolean(ctx.isNatok && isNarratorSpeaker(matched.speaker));
      turns.push({
        speaker: narrator ? 'Sutradhar' : cleanSpeakerName(matched.speaker, ctx),
        dialogue: stripOuterQuotes(matched.rest),
        isNarrator: narrator,
      });
    } else {
      turns.push({
        speaker: fallbackSpeaker,
        dialogue: stripOuterQuotes(lines[0]),
        isNarrator: false,
      });
    }
  } else {
    turns.push({
      speaker: fallbackSpeaker,
      dialogue: '',
      isNarrator: false,
    });
  }

  const nonEmptyTurns = turns.filter((t) => t.dialogue.length > 0);
  const finalTurns = nonEmptyTurns.length > 0 ? nonEmptyTurns : turns;

  return {
    narration,
    turns: finalTurns,
    primarySpeaker: finalTurns[0]?.speaker || fallbackSpeaker,
    primaryDialogue: finalTurns.map((t) => t.dialogue).filter(Boolean).join(' '),
  };
}
