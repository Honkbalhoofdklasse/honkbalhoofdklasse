// Nicknames show up on the public Pick'em leaderboard, on the site and in the iOS app.
// App Store review requires a filter for user-chosen names. This blocks slurs, swearing,
// sexual terms, hate codes, links and fake staff names, in Dutch and English, also when
// written with digits (k4nk3r), spaces (k a n k e r) or repeated letters (fuuuck).
// A name that still slips through can be changed or removed in Supabase:
// table pickem_picks, column nickname.

export const NICKNAME_NOT_ALLOWED = 'Nickname not allowed'

// Blocked anywhere in the name, also glued to other words (kankerlijer, fuckface)
const ANYWHERE = [
  'kanker',
  'kenker',
  'tyfus',
  'tiefus',
  'typhus',
  'nigger',
  'nigga',
  'nikker',
  'flikker',
  'mongool',
  'fuck',
  'cunt',
  'bitch',
  'whore',
  'faggot',
  'retard',
  'hitler',
  'siegheil',
  'pedofiel',
  'dildo',
  'pornhub',
  'bullshit',
]

// Blocked when a word starts with it (hoerenjong, neuken), not inside ordinary names
const WORD_START = [
  'hoer',
  'neuk',
  'tering',
  'klere',
  'kut',
  'slut',
  'penis',
  'vagina',
  'sperm',
  'porn',
  'pedo',
  'neger',
  'spast',
  'shit',
]

// Blocked only as a whole word: inside other names these are harmless (Lulu, Nazih)
const WHOLE_WORD = [
  'lul',
  'pik',
  'nazi',
  'rape',
  'fag',
  'sex',
  'seks',
  'cock',
  'pussy',
  'anus',
  'mongol',
  'kkk',
  'admin',
  'moderator',
  'beheer',
  'beheerder',
  'knbsb',
]

// Checked on the raw text: hate codes and links
const RAW = [/1488/, /https?:/, /www\./, /\.(com|nl|net|org|io|be|eu)\b/]

const LEET: Record<string, string> = {
  '0': 'o',
  '1': 'i',
  '3': 'e',
  '4': 'a',
  '5': 's',
  '7': 't',
  '8': 'b',
  '@': 'a',
  $: 's',
  '!': 'i',
  '|': 'i',
  '€': 'e',
}

const normalize = (s: string) =>
  s
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[0134578@$!|€]/g, (c) => LEET[c] ?? c)

const hasDouble = (w: string) => /(.)\1/.test(w)

export function isNicknameAllowed(nickname: string): boolean {
  const raw = nickname.toLowerCase()
  if (RAW.some((re) => re.test(raw))) return false

  const text = normalize(nickname)
  const compact = text.replace(/[^a-z]/g, '')
  const collapsed = compact.replace(/(.)\1+/g, '$1')
  const words = text.split(/[^a-z]+/).filter(Boolean)

  // Words without a double letter are also checked with repeats collapsed (fuuuck)
  if (ANYWHERE.some((w) => compact.includes(w) || (!hasDouble(w) && collapsed.includes(w)))) {
    return false
  }
  if (words.some((word) => WORD_START.some((w) => word.startsWith(w)))) return false
  if (words.some((word) => WHOLE_WORD.includes(word))) return false
  return true
}
