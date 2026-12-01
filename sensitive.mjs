// A hard stop for the topics RULES.md says are never posted, whatever the AI judged.
const ENGLISH = /\b(deaths?|dead|dies|died|killed|kills?|murder\w*|suicide|rape[ds]?|sexual\w*|assault\w*|arrest\w*|jail\w*|prison\w*|police|accused|crime\w*|criminal\w*|accidents?|drown\w*|shot dead|stabb\w*|theft|robber\w*|abduct\w*|kidnap\w*|body found|riots?|communal|casteis\w*|caste (clash|violence)|elections?|by-?polls?|exit polls?)\b/i;
const TAMIL = /உயிரிழ|பலி|கொலை|தற்கொலை|பாலியல்|கைது|சிறை|கைதி|போலீஸ|குற்றவாளி|விபத்து|மரணம்|சடலம்|திருட்|திருடர்|கொள்ளை|கடத்தல்|கடத்தப்|ஜாதி|சாதிய|தேர்தல்/;
export const sensitive = (...texts) => texts.flat().some(t => ENGLISH.test(String(t || "")) || TAMIL.test(String(t || "")));

// An allegation may be posted only when the headline itself shows that someone is alleging it.
const ALLEGATION = /\b(alleg\w*|accus\w*)\b|குற்றச்சாட்டு|குற்றம்\s?சாட்ட|புகார்/i;
const ATTRIBUTED = /\b(alleg\w*|accus\w*|claim(s|ed)?|says?|said|complain\w*)\b/i;
export const unattributed = (head, ...texts) => texts.flat().some(t => ALLEGATION.test(String(t || ""))) && !ATTRIBUTED.test([head].flat().join(" "));

const COMMON = new Set(["minister", "chennai", "tamil", "nadu", "tomorrow", "today", "likely", "union", "india", "indias", "state", "leader", "chief", "news", "from", "with", "this", "that", "over", "after"]);
const words = text => new Set(String(text).toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(w => w.length > 3 && !COMMON.has(w)));
// two telling words in common with a recent headline means it is most likely the same story under another name
export const sameStory = (head, earlier) => [...words(head)].filter(w => words(earlier).has(w)).length >= 2;
