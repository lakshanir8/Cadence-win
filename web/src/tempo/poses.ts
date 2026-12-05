// Generated from Sources/CadenceUI/Tempo/TempoPose.swift (49 poses). Field for field.
export type PoseName = 'hello' | 'sync' | 'learn' | 'stretch' | 'ponder' | 'clipboard' | 'walk' | 'brisk' | 'mug' | 'lantern' | 'tada' | 'bell' | 'sleep' | 'peek' | 'lookback' | 'headset' | 'lounge' | 'sick' | 'party' | 'read' | 'meditate' | 'lookout' | 'shrug' | 'scratch' | 'worried' | 'welcome' | 'lock' | 'plug' | 'laptop' | 'carry' | 'raise' | 'reviewer' | 'tick' | 'parcel' | 'friend' | 'chat' | 'scroll' | 'stack' | 'calendar' | 'metronome' | 'stamp' | 'twoMugs' | 'cards' | 'blanket' | 'broom' | 'chart' | 'wrench' | 'icon' | 'conduct';
export interface PoseData { moment: string; l: [number, number, boolean]; r: [number, number, boolean]; hl?: string; hr?: string; head?: string; front?: string; legs: string; eyes: string; mouth: string; badge?: string; surface?: string; tilt: number; level: number }
export const POSES: Record<PoseName, PoseData> = {
 "hello": {
  "moment": "dayState",
  "l": [
   62.0,
   -112.0,
   false
  ],
  "r": [
   150.0,
   18.0,
   false
  ],
  "legs": "stand",
  "eyes": "happy",
  "mouth": "grin",
  "tilt": 0,
  "level": 0.0
 },
 "sync": {
  "moment": "dayState",
  "l": [
   -36.0,
   -58.0,
   true
  ],
  "r": [
   -36.0,
   -58.0,
   true
  ],
  "front": "hourglass",
  "legs": "sit",
  "eyes": "open",
  "mouth": "o",
  "surface": "dotted",
  "tilt": 0,
  "level": 0.3
 },
 "learn": {
  "moment": "dayState",
  "l": [
   24.0,
   8.0,
   false
  ],
  "r": [
   -96.0,
   -26.0,
   true
  ],
  "hr": "magnifier",
  "legs": "stand",
  "eyes": "wide",
  "mouth": "o",
  "badge": "question",
  "tilt": -5.0,
  "level": 0.3
 },
 "stretch": {
  "moment": "dayState",
  "l": [
   166.0,
   6.0,
   false
  ],
  "r": [
   166.0,
   6.0,
   false
  ],
  "legs": "tiptoe",
  "eyes": "closed",
  "mouth": "yawn",
  "badge": "sun",
  "tilt": 0,
  "level": 0.0
 },
 "ponder": {
  "moment": "dayState",
  "l": [
   24.0,
   8.0,
   false
  ],
  "r": [
   -60.0,
   -88.0,
   true
  ],
  "legs": "stand",
  "eyes": "aside",
  "mouth": "smile",
  "badge": "sun",
  "tilt": 4.0,
  "level": 0.0
 },
 "clipboard": {
  "moment": "dayState",
  "l": [
   -30.0,
   -62.0,
   true
  ],
  "r": [
   -64.0,
   -10.0,
   true
  ],
  "hl": "clipboard",
  "legs": "stand",
  "eyes": "open",
  "mouth": "smile",
  "surface": "calm",
  "tilt": 3.0,
  "level": 0.0
 },
 "walk": {
  "moment": "dayState",
  "l": [
   22.0,
   10.0,
   false
  ],
  "r": [
   22.0,
   10.0,
   false
  ],
  "legs": "stride",
  "eyes": "open",
  "mouth": "smile",
  "tilt": 0,
  "level": 0.55
 },
 "brisk": {
  "moment": "dayState",
  "l": [
   46.0,
   62.0,
   false
  ],
  "r": [
   46.0,
   62.0,
   false
  ],
  "legs": "stride",
  "eyes": "happy",
  "mouth": "smile",
  "surface": "choppy",
  "tilt": 0,
  "level": 0.7
 },
 "mug": {
  "moment": "dayState",
  "l": [
   22.0,
   8.0,
   false
  ],
  "r": [
   20.0,
   -120.0,
   true
  ],
  "hr": "mug",
  "legs": "stride",
  "eyes": "calm",
  "mouth": "smile",
  "surface": "calm",
  "tilt": 0,
  "level": 0.4
 },
 "lantern": {
  "moment": "dayState",
  "l": [
   70.0,
   -30.0,
   false
  ],
  "r": [
   22.0,
   8.0,
   false
  ],
  "hl": "lantern",
  "legs": "stride",
  "eyes": "calm",
  "mouth": "smile",
  "surface": "calm",
  "tilt": 0,
  "level": 0.4
 },
 "tada": {
  "moment": "dayState",
  "l": [
   138.0,
   -12.0,
   false
  ],
  "r": [
   138.0,
   -12.0,
   false
  ],
  "legs": "hop",
  "eyes": "happy",
  "mouth": "grin",
  "tilt": 0,
  "level": 1.0
 },
 "bell": {
  "moment": "dayState",
  "l": [
   24.0,
   8.0,
   false
  ],
  "r": [
   124.0,
   34.0,
   false
  ],
  "hr": "bell",
  "legs": "stand",
  "eyes": "open",
  "mouth": "o",
  "tilt": 0,
  "level": 0.6
 },
 "sleep": {
  "moment": "dayState",
  "l": [
   6.0,
   0.0,
   false
  ],
  "r": [
   6.0,
   0.0,
   false
  ],
  "legs": "lie",
  "eyes": "closed",
  "mouth": "rest",
  "badge": "z",
  "surface": "still",
  "tilt": 0,
  "level": 1.0
 },
 "peek": {
  "moment": "dayState",
  "l": [
   6.0,
   0.0,
   false
  ],
  "r": [
   150.0,
   8.0,
   false
  ],
  "hr": "note",
  "legs": "lie",
  "eyes": "one",
  "mouth": "smile",
  "surface": "still",
  "tilt": 0,
  "level": 1.0
 },
 "lookback": {
  "moment": "dayState",
  "l": [
   58.0,
   30.0,
   false
  ],
  "r": [
   22.0,
   8.0,
   false
  ],
  "hl": "page",
  "legs": "stand",
  "eyes": "aside",
  "mouth": "o",
  "tilt": -9.0,
  "level": 0.0
 },
 "headset": {
  "moment": "dayState",
  "l": [
   30.0,
   10.0,
   false
  ],
  "r": [
   146.0,
   -96.0,
   false
  ],
  "head": "headset",
  "legs": "tiptoe",
  "eyes": "open",
  "mouth": "o",
  "tilt": 0,
  "level": 0.5
 },
 "lounge": {
  "moment": "dayState",
  "l": [
   150.0,
   -128.0,
   false
  ],
  "r": [
   10.0,
   -120.0,
   true
  ],
  "hr": "drink",
  "legs": "sit",
  "eyes": "shades",
  "mouth": "grin",
  "tilt": -6.0,
  "level": 0.0
 },
 "sick": {
  "moment": "dayState",
  "l": [
   -34.0,
   -50.0,
   true
  ],
  "r": [
   -34.0,
   -50.0,
   true
  ],
  "head": "thermometer",
  "front": "scarf",
  "legs": "sit",
  "eyes": "droopy",
  "mouth": "rest",
  "tilt": 0,
  "level": 0.0
 },
 "party": {
  "moment": "dayState",
  "l": [
   156.0,
   0.0,
   false
  ],
  "r": [
   156.0,
   0.0,
   false
  ],
  "head": "hat",
  "legs": "hop",
  "eyes": "happy",
  "mouth": "grin",
  "badge": "confetti",
  "tilt": 0,
  "level": 0.0
 },
 "read": {
  "moment": "dayState",
  "l": [
   -40.0,
   -46.0,
   true
  ],
  "r": [
   -40.0,
   -46.0,
   true
  ],
  "front": "book",
  "legs": "sit",
  "eyes": "down",
  "mouth": "smile",
  "tilt": 0,
  "level": 0.0
 },
 "meditate": {
  "moment": "dayState",
  "l": [
   58.0,
   -70.0,
   false
  ],
  "r": [
   58.0,
   -70.0,
   false
  ],
  "legs": "cross",
  "eyes": "closed",
  "mouth": "rest",
  "badge": "pause",
  "surface": "still",
  "tilt": 0,
  "level": 0.5
 },
 "lookout": {
  "moment": "dayState",
  "l": [
   24.0,
   8.0,
   false
  ],
  "r": [
   168.0,
   62.0,
   true
  ],
  "legs": "tiptoe",
  "eyes": "aside",
  "mouth": "o",
  "tilt": 6.0,
  "level": 0.5
 },
 "shrug": {
  "moment": "dayState",
  "l": [
   104.0,
   -96.0,
   false
  ],
  "r": [
   104.0,
   -96.0,
   false
  ],
  "legs": "stand",
  "eyes": "down",
  "mouth": "rest",
  "tilt": 0,
  "level": 0.0
 },
 "scratch": {
  "moment": "dayState",
  "l": [
   24.0,
   8.0,
   false
  ],
  "r": [
   175.0,
   40.0,
   false
  ],
  "legs": "stand",
  "eyes": "calm",
  "mouth": "o",
  "tilt": 7.0,
  "level": 0.0
 },
 "worried": {
  "moment": "dayState",
  "l": [
   -120.0,
   40.0,
   true
  ],
  "r": [
   -120.0,
   40.0,
   true
  ],
  "legs": "tiptoe",
  "eyes": "worried",
  "mouth": "worry",
  "badge": "bang",
  "surface": "still",
  "tilt": 0,
  "level": 0.0
 },
 "welcome": {
  "moment": "firstRun",
  "l": [
   112.0,
   6.0,
   false
  ],
  "r": [
   112.0,
   6.0,
   false
  ],
  "legs": "stand",
  "eyes": "happy",
  "mouth": "grin",
  "tilt": 0,
  "level": 0.2
 },
 "lock": {
  "moment": "firstRun",
  "l": [
   -40.0,
   -50.0,
   true
  ],
  "r": [
   -40.0,
   -50.0,
   true
  ],
  "front": "lock",
  "legs": "stand",
  "eyes": "open",
  "mouth": "smile",
  "tilt": 0,
  "level": 0.2
 },
 "plug": {
  "moment": "firstRun",
  "l": [
   24.0,
   8.0,
   false
  ],
  "r": [
   96.0,
   20.0,
   false
  ],
  "hr": "plug",
  "legs": "stride",
  "eyes": "open",
  "mouth": "smile",
  "tilt": 0,
  "level": 0.2
 },
 "laptop": {
  "moment": "firstRun",
  "l": [
   -44.0,
   -42.0,
   true
  ],
  "r": [
   -44.0,
   -42.0,
   true
  ],
  "front": "laptop",
  "legs": "sit",
  "eyes": "down",
  "mouth": "smile",
  "tilt": 0,
  "level": 0.2
 },
 "carry": {
  "moment": "firstRun",
  "l": [
   -26.0,
   -66.0,
   true
  ],
  "r": [
   -26.0,
   -66.0,
   true
  ],
  "front": "box",
  "legs": "stride",
  "eyes": "open",
  "mouth": "o",
  "tilt": 0,
  "level": 0.2
 },
 "raise": {
  "moment": "firstRun",
  "l": [
   -50.0,
   -60.0,
   true
  ],
  "r": [
   172.0,
   0.0,
   false
  ],
  "legs": "stand",
  "eyes": "open",
  "mouth": "smile",
  "tilt": 0,
  "level": 0.2
 },
 "reviewer": {
  "moment": "recap",
  "l": [
   -56.0,
   -40.0,
   true
  ],
  "r": [
   24.0,
   8.0,
   false
  ],
  "hl": "paper",
  "head": "glasses",
  "legs": "stand",
  "eyes": "open",
  "mouth": "smile",
  "tilt": 0,
  "level": 0.5
 },
 "tick": {
  "moment": "recap",
  "l": [
   -30.0,
   -62.0,
   true
  ],
  "r": [
   -70.0,
   -24.0,
   true
  ],
  "hl": "clipboard",
  "hr": "pencil",
  "legs": "stand",
  "eyes": "down",
  "mouth": "smile",
  "tilt": 0,
  "level": 0.78
 },
 "parcel": {
  "moment": "recap",
  "l": [
   -34.0,
   -56.0,
   true
  ],
  "r": [
   -34.0,
   -56.0,
   true
  ],
  "front": "parcel",
  "legs": "stride",
  "eyes": "happy",
  "mouth": "smile",
  "tilt": 0,
  "level": 0.6
 },
 "friend": {
  "moment": "recap",
  "l": [
   150.0,
   14.0,
   false
  ],
  "r": [
   150.0,
   14.0,
   false
  ],
  "legs": "stand",
  "eyes": "happy",
  "mouth": "grin",
  "badge": "heart",
  "tilt": 0,
  "level": 0.6
 },
 "chat": {
  "moment": "recap",
  "l": [
   24.0,
   8.0,
   false
  ],
  "r": [
   76.0,
   -60.0,
   false
  ],
  "legs": "stand",
  "eyes": "open",
  "mouth": "o",
  "badge": "bubble",
  "tilt": 0,
  "level": 0.6
 },
 "scroll": {
  "moment": "recap",
  "l": [
   -30.0,
   -64.0,
   true
  ],
  "r": [
   24.0,
   8.0,
   false
  ],
  "hl": "scroll",
  "legs": "stand",
  "eyes": "wide",
  "mouth": "o",
  "tilt": 0,
  "level": 0.84
 },
 "stack": {
  "moment": "recap",
  "l": [
   -20.0,
   -74.0,
   true
  ],
  "r": [
   -20.0,
   -74.0,
   true
  ],
  "front": "stack",
  "legs": "tiptoe",
  "eyes": "open",
  "mouth": "o",
  "tilt": 0,
  "level": 0.7
 },
 "calendar": {
  "moment": "recap",
  "l": [
   24.0,
   8.0,
   false
  ],
  "r": [
   96.0,
   4.0,
   false
  ],
  "front": "calendar",
  "legs": "stand",
  "eyes": "happy",
  "mouth": "smile",
  "tilt": 0,
  "level": 0.9
 },
 "metronome": {
  "moment": "recap",
  "l": [
   24.0,
   8.0,
   false
  ],
  "r": [
   24.0,
   8.0,
   false
  ],
  "front": "metronome",
  "legs": "stand",
  "eyes": "calm",
  "mouth": "smile",
  "tilt": 0,
  "level": 0.84
 },
 "stamp": {
  "moment": "recap",
  "l": [
   24.0,
   8.0,
   false
  ],
  "r": [
   -20.0,
   -40.0,
   true
  ],
  "hr": "stamp",
  "front": "seal",
  "legs": "stand",
  "eyes": "open",
  "mouth": "smile",
  "tilt": 0,
  "level": 0.7
 },
 "twoMugs": {
  "moment": "recap",
  "l": [
   20.0,
   -120.0,
   true
  ],
  "r": [
   20.0,
   -120.0,
   true
  ],
  "hl": "mug",
  "hr": "mug2",
  "legs": "stand",
  "eyes": "happy",
  "mouth": "smile",
  "tilt": 0,
  "level": 0.5
 },
 "cards": {
  "moment": "recap",
  "l": [
   24.0,
   8.0,
   false
  ],
  "r": [
   -60.0,
   -50.0,
   true
  ],
  "hr": "cards",
  "legs": "stand",
  "eyes": "open",
  "mouth": "smile",
  "tilt": -4.0,
  "level": 0.5
 },
 "blanket": {
  "moment": "other",
  "l": [
   -44.0,
   -60.0,
   true
  ],
  "r": [
   -44.0,
   -60.0,
   true
  ],
  "front": "blanket",
  "legs": "sit",
  "eyes": "closed",
  "mouth": "smile",
  "surface": "still",
  "tilt": 0,
  "level": 1.0
 },
 "broom": {
  "moment": "other",
  "l": [
   -46.0,
   -26.0,
   true
  ],
  "r": [
   -22.0,
   -30.0,
   true
  ],
  "front": "broom",
  "legs": "stride",
  "eyes": "happy",
  "mouth": "smile",
  "tilt": 0,
  "level": 0.3
 },
 "chart": {
  "moment": "other",
  "l": [
   -30.0,
   -62.0,
   true
  ],
  "r": [
   24.0,
   8.0,
   false
  ],
  "hl": "chart",
  "legs": "stand",
  "eyes": "wide",
  "mouth": "smile",
  "tilt": 0,
  "level": 0.25
 },
 "wrench": {
  "moment": "other",
  "l": [
   24.0,
   8.0,
   false
  ],
  "r": [
   96.0,
   -40.0,
   false
  ],
  "hr": "wrench",
  "legs": "stand",
  "eyes": "open",
  "mouth": "smile",
  "tilt": 0,
  "level": 0.5
 },
 "icon": {
  "moment": "other",
  "l": [
   24.0,
   8.0,
   false
  ],
  "r": [
   24.0,
   8.0,
   false
  ],
  "legs": "stand",
  "eyes": "open",
  "mouth": "smile",
  "tilt": 0,
  "level": 0.55
 },
 "conduct": {
  "moment": "other",
  "l": [
   60.0,
   -30.0,
   false
  ],
  "r": [
   130.0,
   26.0,
   false
  ],
  "hr": "baton",
  "legs": "tiptoe",
  "eyes": "happy",
  "mouth": "smile",
  "tilt": 0,
  "level": 0.55
 }
};
