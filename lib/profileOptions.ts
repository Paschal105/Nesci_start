// ─── PROFILE OPTIONS ────────────────────────────────────────────────────────
//
// The "About you" questions: goals, relationship status, relationship with
// God, and the 5-year vision. Each answer comes with the words Nesci looks for
// in event titles and descriptions when recommending (see lib/recommend.ts).
// ────────────────────────────────────────────────────────────────────────────

import type { InterestId } from "./interests";

export interface Goal {
  id: string;
  emoji: string;
  label: string;
  // Event words that fit this goal
  match: RegExp;
  // Event categories that usually fit this goal
  categories?: InterestId[];
}

export const GOALS: Goal[] = [
  {
    id: "career",
    emoji: "📈",
    label: "Grow my career",
    match: /career|network|professional|mixer|job|hiring|industry|panel|leadership|mentor|workshop|conference|summit/i,
    categories: ["networking"],
  },
  {
    id: "business",
    emoji: "🚀",
    label: "Start or grow a business",
    match: /startup|founder|entrepreneur|business|pitch|investor|small business|venture|innovation|market(ing)?\b|pop-?up/i,
    categories: ["networking"],
  },
  {
    id: "friends",
    emoji: "🤝",
    label: "Meet new people",
    match: /meetup|social|mixer|community|club|trivia|game night|open mic|block party|festival|hangout/i,
  },
  {
    id: "love",
    emoji: "💘",
    label: "Find love",
    match: /singles|speed dating|dating|mixer|social|salsa|bachata|dance night/i,
  },
  {
    id: "faith",
    emoji: "🙏",
    label: "Grow in my faith",
    match: /worship|gospel|church|bible|prayer|ministry|faith|christian|praise|fellowship|sermon|revival|devotional|choir/i,
  },
  {
    id: "health",
    emoji: "💪",
    label: "Get healthy and active",
    match: /yoga|fitness|run\b|5k|10k|hike|walk|workout|bootcamp|cycling|wellness|pilates|zumba|climb/i,
    categories: ["sports"],
  },
  {
    id: "creative",
    emoji: "🎨",
    label: "Be more creative",
    match: /art|paint|draw|craft|design|photograph|poetry|writing|film|gallery|exhibit|studio|maker/i,
    categories: ["arts"],
  },
  {
    id: "learn",
    emoji: "📚",
    label: "Learn new things",
    match: /lecture|talk\b|class|workshop|seminar|course|lesson|book|author|reading|museum|tour|history|science/i,
  },
  {
    id: "giveback",
    emoji: "💛",
    label: "Give back",
    match: /volunteer|charity|fundraiser|benefit|donat|service|clean-?up|food drive|nonprofit|community garden/i,
  },
  {
    id: "fun",
    emoji: "🎉",
    label: "Just have fun",
    match: /party|comedy|concert|festival|night|live|dj\b|show\b|celebration/i,
    categories: ["music", "underground"],
  },
];

export const RELATIONSHIP_OPTIONS = [
  { id: "single", label: "Single" },
  { id: "dating", label: "Dating / in a relationship" },
  { id: "married", label: "Married" },
  { id: "private", label: "Prefer not to say" },
] as const;

export const FAITH_OPTIONS = [
  { id: "central", label: "It's at the center of my life" },
  { id: "growing", label: "I'm growing in it" },
  { id: "exploring", label: "I'm curious / exploring" },
  { id: "not_much", label: "It's not a big part of my life" },
  { id: "private", label: "Prefer not to say" },
] as const;

export type RelationshipId = (typeof RELATIONSHIP_OPTIONS)[number]["id"];
export type FaithId = (typeof FAITH_OPTIONS)[number]["id"];

export const FAITH_EVENT = GOALS.find((g) => g.id === "faith")!.match;

// Themes picked out of the free-text 5-year vision.
// `said` = words in the person's answer; `match` = event words that fit it.
export const VISION_THEMES: { label: string; said: RegExp; match: RegExp }[] = [
  {
    label: "business owner",
    said: /business|entrepreneur|company|ceo|founder|startup|own my own|boss/i,
    match: /startup|founder|entrepreneur|business|pitch|investor|venture/i,
  },
  { label: "tech", said: /tech|software|engineer|developer|coding|\bai\b|data/i, match: /tech|software|developer|coding|hackathon|\bai\b|data|startup/i },
  { label: "fashion", said: /fashion|model|stylist|clothing|designer/i, match: /fashion|runway|style|clothing|designer|model/i },
  { label: "music", said: /music|artist|singer|rapper|producer|\bdj\b|band/i, match: /music|concert|open mic|producer|\bdj\b|jam|studio/i },
  { label: "art", said: /artist|painter|creative|design|photograph/i, match: /art|gallery|exhibit|paint|design|photograph|studio/i },
  { label: "film and media", said: /film|actor|actress|director|media|content creator|youtube|influencer/i, match: /film|screening|media|content|creator|acting|theat/i },
  { label: "writing", said: /writ|author|book|journalist|poet/i, match: /writ|author|book|poetry|reading/i },
  { label: "health", said: /health|fit|athlete|healthy|nurse|doctor|medic/i, match: /health|fitness|wellness|yoga|run\b|medical|nurs/i },
  { label: "faith and ministry", said: /god|ministry|pastor|church|faith|christ|worship|purpose/i, match: FAITH_EVENT },
  { label: "family", said: /family|married|kids|children|wife|husband|parent/i, match: /family|kids|couples|parent|marriage/i },
  { label: "money", said: /money|wealth|financ|invest|real estate|rich|millionaire/i, match: /financ|invest|money|real estate|wealth|crypto|stock/i },
  { label: "community", said: /community|nonprofit|help people|give back|volunteer|change the world/i, match: /community|volunteer|nonprofit|charity|service|civic/i },
  { label: "travel", said: /travel|world|abroad|countries/i, match: /travel|culture|international|world|heritage/i },
  { label: "education", said: /teach|professor|degree|school|graduate|master'?s|phd|study/i, match: /lecture|class|workshop|seminar|education|graduate|info session/i },
  { label: "law and politics", said: /law|lawyer|attorney|politic|government|policy/i, match: /law|legal|politic|policy|civic|government/i },
];
