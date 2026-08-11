// Lightweight profanity filter (EN + RO) — no external dependency.
const WORDS = [
  "fuck", "shit", "bitch", "cunt", "dick", "cock", "pussy", "asshole", "bastard",
  "whore", "slut", "nigger", "nigga", "faggot", "retard", "rape", "nazi", "hitler",
  "penis", "vagina", "wanker", "twat", "motherfucker", "jerkoff", "porn", "sex",
  "pula", "pizda", "muie", "coaie", "curva", "futu", "fut", "cacat", "bulan",
  "sugi", "tigan", "jegos", "handicapat", "prost", "dracu", "pula",
];

const LEET: Record<string, string> = {
  "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", "$": "s", "!": "i",
};

function normalize(input: string) {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split("")
    .map((c) => LEET[c] ?? c)
    .join("")
    .replace(/[^a-z0-9]+/g, " ");
}

/** Returns true when the text contains offensive language. */
export function containsProfanity(text: string | null | undefined): boolean {
  if (!text) return false;
  const normalized = normalize(text);
  const collapsed = normalized.replace(/\s+/g, "");
  return WORDS.some((w) => {
    if (collapsed.includes(w)) return true;
    return new RegExp(`\\b${w}\\b`).test(normalized);
  });
}

export const USERNAME_REGEX = /^[a-z0-9_]{3,24}$/;

/** Returns an error message for an invalid username, or null when valid. */
export function validateUsernameFormat(username: string): string | null {
  if (!username) return null;
  if (username.length < 3) return "Username must be at least 3 characters.";
  if (username.length > 24) return "Username must be at most 24 characters.";
  if (!USERNAME_REGEX.test(username))
    return "Only lowercase letters, numbers and underscores are allowed.";
  return null;
}
