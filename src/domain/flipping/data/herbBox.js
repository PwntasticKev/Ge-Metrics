// Herb box (Nightmare Zone, 9,500 points, 15 a day): rolls this table seven times.
// From https://oldschool.runescape.wiki/w/Herb_box (2026-11-28); weights out of 128.
export default Object.freeze({
  points: 9500,
  perDay: 15,
  rolls: 7,
  source: "https://oldschool.runescape.wiki/w/Herb_box",
  herbs: [
    { id: 199, name: "Grimy guam leaf", weight: 32 },
    { id: 201, name: "Grimy marrentill", weight: 24 },
    { id: 203, name: "Grimy tarromin", weight: 18 },
    { id: 205, name: "Grimy harralander", weight: 14 },
    { id: 207, name: "Grimy ranarr weed", weight: 11 },
    { id: 209, name: "Grimy irit leaf", weight: 8 },
    { id: 211, name: "Grimy avantoe", weight: 6 },
    { id: 213, name: "Grimy kwuarm", weight: 5 },
    { id: 215, name: "Grimy cadantine", weight: 4 },
    { id: 2485, name: "Grimy lantadyme", weight: 3 },
    { id: 217, name: "Grimy dwarf weed", weight: 3 }
  ]
})
