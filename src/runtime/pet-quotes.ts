// What the pet says. The random lines are a selection of zcode-fox-widget's fox quote pack
// (QUOTE_PACK_FOX) with its weights, without the group that showed spending; the mood lines and
// the speed words are Canvas's own. Every line exists in English and Russian.
import type { Lang } from "../shared/i18n.ts";
import type { PetMood } from "../shared/pet-state.ts";

/** "A": regular size, wraps; "B": large, one line. Mirrors the fox widget's two type sizes. */
export type PetLine = { text: string; size: "A" | "B" };

interface QuotePack {
  pick: readonly string[];
  quotes: readonly string[];
  tail: readonly string[];
  ohh: string;
}

const PACKS: Record<Lang, QuotePack> = {
  en: {
    pick: ["Good model... ↓", "Good girl... ↓"],
    quotes: [
      "Do you want a free egg too?",
      "I'm off to sleep, call me when the test is done",
      "Stressing out a little black fox girl?!",
      "Zzzzzzz...",
      "The tokens are about to escape!",
    ],
    tail: ["Congrats on token freedom! All the tokens ran away!", "Do you really think I come cheap..."],
    ohh: "Oh whaley... ",
  },
  ru: {
    pick: ["Хорошая модель... ↓", "Хорошая девочка... ↓"],
    quotes: [
      "Тебе тоже бесплатное яичко?",
      "Я пошла спать, позови, когда закончится тест",
      "Довести маленькую чёрную лисичку до стресса?!",
      "Zzzzzzz...",
      "Токены сейчас убегут!",
    ],
    tail: ["Поздравляю, свобода токенов! Все токены разбежались!", "Ты правда считаешь меня дешёвкой..."],
    ohh: "Ой, китик... ",
  },
};

const pickOne = (lines: readonly string[], random: () => number) => lines[Math.floor(random() * lines.length)] ?? lines[0]!;

const GROUPS: ReadonlyArray<{ weight: number; line: (pack: QuotePack, random: () => number) => PetLine }> = [
  { weight: 7, line: (pack, random) => ({ text: pickOne(pack.pick, random), size: "B" }) },
  { weight: 10, line: (pack, random) => ({ text: pickOne(pack.quotes, random), size: "A" }) },
  { weight: 5, line: (pack, random) => ({ text: pickOne(pack.tail, random), size: "A" }) },
  { weight: 1, line: (pack) => ({ text: pack.ohh, size: "B" }) },
];

export function randomLine(lang: Lang = "en", random: () => number = Math.random): PetLine {
  const pack = PACKS[lang];
  const total = GROUPS.reduce((sum, group) => sum + group.weight, 0);
  let roll = random() * total;
  for (const group of GROUPS) {
    roll -= group.weight;
    if (roll < 0) return group.line(pack, random);
  }
  return GROUPS[0]!.line(pack, random);
}

const MOOD_LINES: Record<Lang, Partial<Record<PetMood, readonly string[]>>> = {
  en: {
    waiting: ["Master, your turn!", "There's a question for you~", "Waiting for your nod..."],
    done: ["All done! Come check it out~", "Finished! Praise me!", "Okay, okay, call me when the test is done"],
    error: ["Wuwu... something went wrong...", "Oh no... I think I messed up", "N-not me! I didn't do it!"],
  },
  ru: {
    waiting: ["Хозяин, твой ход!", "Есть вопросик к тебе~", "Жду, когда кивнёшь..."],
    done: ["Готово! Приходи принимать работу~", "Сделано! Хвали меня!", "Всё-всё, позови, когда закончится тест"],
    error: ["Ууу... что-то пошло не так...", "Ой-ой... кажется, я всё сломала", "Э-это не я! Я ничего не делала!"],
  },
};

/** The line announcing a mood, or null for moods the pet only shows, never says. */
export function moodLine(mood: PetMood, lang: Lang = "en", random: () => number = Math.random): PetLine | null {
  const lines = MOOD_LINES[lang][mood];
  return lines ? { text: pickOne(lines, random), size: "A" } : null;
}

/**
 * The speed readout's tiers: below how many tokens per second, and what she makes of it. Cut on a
 * roughly logarithmic scale from speeds seen in model_usage (late 2026): GLM-5.3 writes around
 * 80–120, Claude Opus 100–200, DeepSeek V4 Flash 160–210, Haiku and GLM-5.3 highspeed 300–450.
 * (Figures past 600 are not shown: they come from requests not seen writing, see pet-tps.ts.)
 */
const SPEEDS: ReadonlyArray<readonly [number, Record<Lang, string>]> = [
  [40, { en: "Slowpoke~", ru: "Медленно~" }],
  [80, { en: "Steady~", ru: "Ровненько~" }],
  [150, { en: "Swish swish swish!", ru: "Вжик-вжик-вжик!" }],
  [300, { en: "Zoom zoom zoom!", ru: "Вжух-вжух-вжух!" }],
  [1000, { en: "Light-speed fox!", ru: "Лисичка на скорости света!" }],
  [Infinity, { en: "Off the charts!", ru: "Зашкалило!" }],
];

const WARMUP: Record<Lang, string> = { en: "Warming up~", ru: "Разогреваюсь~" };

/** Said while the turn's first request is still under way. */
export function warmupWord(lang: Lang = "en"): string {
  return WARMUP[lang];
}

/** 0 (slow) to 5 (past 1000 tokens per second). */
export function speedTier(value: number): number {
  const tier = SPEEDS.findIndex(([below]) => value < below);
  return tier < 0 ? SPEEDS.length - 1 : tier;
}

export function speedWord(value: number, lang: Lang = "en"): string {
  return SPEEDS[speedTier(value)]![1][lang];
}
