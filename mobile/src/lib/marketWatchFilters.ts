// Category filters for Market watch, ported from the website's
// src/utils/market-watch-filters.js (keep the two in step). Pure.

export interface Named { name: string }

const includesAny = (name: string, words: readonly string[]) => words.some(w => name.includes(w))

const FOOD_INCLUDE = [
  'shrimp', 'herring', 'sardine', 'trout', 'pike', 'salmon', 'tuna', 'lobster', 'bass',
  'swordfish', 'monkfish', 'shark', 'sea turtle', 'manta ray', 'dark crab', 'karambwan', 'anglerfish',
  'cooked meat', 'cooked chicken', 'ugthanki kebab',
  'bread', 'cake', 'chocolate', 'pie', 'pizza',
  'potato', 'chilli potato', 'cheese potato', 'egg potato', 'mushroom potato', 'tuna potato',
  'cabbage', 'onion', 'tomato', 'banana', 'orange', 'strawberry', 'apple', 'peach',
  'stew', 'curry', 'wine', 'brew', 'sweets', 'anchov', 'kebab', 'guthix rest'
]
const FOOD_EXCLUDE = [
  'burnt', 'raw', 'ashes', 'seed', 'uncooked', 'potion', 'vial', 'log', 'plank',
  'ore', 'bar', 'gem', 'herb', 'grimy', 'feather', 'bait', 'compost', 'supercompost',
  'arrow', 'bolt', 'javelin', 'dart', '(unf)', ' unfinished', 'teleport', 'essence',
  'eye of newt', 'bucket of milk'
]
export const foodFilter = ({ name }: Named) => {
  const n = name.toLowerCase()
  return !includesAny(n, FOOD_EXCLUDE) && includesAny(n, FOOD_INCLUDE)
}

const POTION_INCLUDE = [
  'attack', 'strength', 'defence', 'ranging', 'magic', 'combat',
  'restore', 'prayer', 'energy', 'antipoison', 'superantipoison',
  'stamina', 'antifire', 'extended antifire', 'anti-venom', 'serum',
  'brew', 'guthix rest'
]
const POTION_EXCLUDE = ['(unf)', 'unfinished', 'empty', 'vial', 'flask', 'recipe', 'herb', 'seed', 'tar', 'barbarian', 'mix', 'secondary']
export const potionsFilter = ({ name }: Named) => {
  const n = name.toLowerCase()
  return !includesAny(n, POTION_EXCLUDE) && /\(\d\)/.test(n) && includesAny(n, POTION_INCLUDE)
}

const HERB_INCLUDE = [
  'guam leaf', 'marrentill', 'tarromin', 'harralander', 'ranarr weed', 'toadflax',
  'irit leaf', 'avantoe', 'kwuarm', 'snapdragon', 'cadantine', 'lantadyme',
  'dwarf weed', 'torstol'
]
const HERB_EXCLUDE = ['grimy', 'seed', 'potion', '(unf)', 'vial', 'tar', 'sapling', 'leaf tea']
export const herbsFilter = ({ name }: Named) => {
  const n = name.toLowerCase()
  return !includesAny(n, HERB_EXCLUDE) && includesAny(n, HERB_INCLUDE)
}

const RUNE_INCLUDE = [
  'air rune', 'water rune', 'earth rune', 'fire rune', 'mind rune', 'body rune',
  'cosmic rune', 'chaos rune', 'nature rune', 'law rune', 'death rune', 'astral rune',
  'blood rune', 'soul rune', 'wrath rune'
]
const RUNE_EXCLUDE = ['talisman', 'tiara', 'staff', 'essence', 'temple', 'guardian']
export const runesFilter = ({ name }: Named) => {
  const n = name.toLowerCase()
  return !includesAny(n, RUNE_EXCLUDE) && includesAny(n, RUNE_INCLUDE)
}

export const logsFilter = ({ name }: Named) => {
  const n = name.toLowerCase()
  return n.endsWith(' logs') && !n.includes('basket') && !n.includes('pyre')
}

const METAL_EXCLUDE = ['cannonball', 'key', 'certificate', 'armour', 'arrowtips', 'javelin heads', 'dart tip', 'bolts (unf)', ' nails', 'crossbow limb', 'grapple']
export const oresAndBarsFilter = ({ name }: Named) => {
  const n = name.toLowerCase()
  return !includesAny(n, METAL_EXCLUDE) && includesAny(n, [' ore', ' bar'])
}

const exactNameFilter = (names: readonly string[]) => {
  const wanted = new Set(names.map(n => n.toLowerCase()))
  return ({ name }: Named) => wanted.has(name.toLowerCase())
}

/** Major raid uniques: Chambers of Xeric, Theatre of Blood, Tombs of Amascut. */
export const RAIDS_INDEX_ITEMS: readonly string[] = [
  'Twisted bow', 'Kodai insignia', 'Elder maul', 'Dragon claws', 'Ancestral hat',
  'Ancestral robe top', 'Ancestral robe bottom', "Dinh's bulwark", 'Dragon hunter crossbow',
  'Twisted buckler', 'Dexterous prayer scroll', 'Arcane prayer scroll',
  'Scythe of Vitur (uncharged)', 'Ghrazi rapier', 'Sanguinesti staff (uncharged)',
  'Justiciar faceguard', 'Justiciar chestguard', 'Justiciar legguards', 'Avernic defender hilt',
  "Tumeken's shadow (uncharged)", "Osmumten's fang", 'Lightbearer', "Elidinis' ward",
  'Masori mask', 'Masori body', 'Masori chaps'
]

/** Resources farmed heavily by bots. */
export const BOT_FARM_INDEX_ITEMS: readonly string[] = [
  "Zulrah's scales", 'Blue dragonhide', 'Green dragonhide', 'Black dragonhide', 'Dragon bones',
  'Wine of Zamorak', 'Yew logs', 'Magic logs', 'Raw shark', 'Raw anglerfish', 'Raw karambwan',
  'Raw lobster', 'Coal', 'Iron ore', 'Gold ore', 'Runite ore', 'Amethyst', 'Red chinchompa',
  'Black chinchompa', 'Snape grass', 'Limpwurt root', 'Cowhide', 'Flax', 'Bow string',
  'Pure essence', 'Grimy ranarr weed', 'Grimy snapdragon', 'Big bones', 'Feather'
]

export const raidsFilter = exactNameFilter(RAIDS_INDEX_ITEMS)
export const botFarmFilter = exactNameFilter(BOT_FARM_INDEX_ITEMS)
