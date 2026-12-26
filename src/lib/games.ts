export type Measure = "time" | "count";
export type GameIconKey = "wind" | "flame" | "candy" | "gift" | "bell" | "megaphone";

export interface GameDef {
  id: string;
  title: string;
  tagline: string;
  description: string;
  icon: GameIconKey;
  who: string;
  measure: Measure;
  unit: string;
  scoring: string;
  multiplier: number;
  /** Soft time limit in seconds, shown as a cap on the stopwatch. 0 = no stopwatch. */
  limitSeconds: number;
  /** Counted games: inclusive whole-number range. */
  min?: number;
  max?: number;
  kit: string[];
  steps: string[];
  rules: string[];
  safety?: string;
}

const FLAME_SAFETY =
  "Safety first: tie hair back, keep sleeves and paper well clear, and never leave flames unattended. Prefer no flames? Use LED tealights you switch off, or paper targets on cups.";

export const GAMES: GameDef[] = [
  {
    id: "snow-blower",
    title: "Snow Blower",
    tagline: "Clear the cups. Clear the competition.",
    description: "Blow five snowballs off five cups with a party blower.",
    icon: "wind",
    who: "One player per team",
    measure: "time",
    unit: "seconds",
    scoring: "Fastest time wins",
    multiplier: 1,
    limitSeconds: 60,
    kit: ["Party blower", "5 cups", "5 cotton wool balls"],
    steps: [
      "Line up 5 upturned cups with a cotton wool ball on each.",
      "On GO, use only the party blower to knock every snowball off.",
      "Stop the clock when the last cup is clear.",
    ],
    rules: ["No hands, no huffing. Blower only.", "Fastest time wins."],
  },
  {
    id: "christmas-fanatic",
    title: "Christmas Fanatic",
    tagline: "No hands. Just flapping.",
    description: "Hold a paper plate in your teeth and fan out a tealight.",
    icon: "flame",
    who: "One player per team",
    measure: "time",
    unit: "seconds",
    scoring: "Fastest time wins",
    multiplier: 1,
    limitSeconds: 60,
    kit: ["Paper plate", "1 tealight (or a paper target)"],
    steps: [
      "Hold the paper plate between your teeth.",
      "On GO, fan the tealight until it goes out (or the paper target falls).",
      "Stop the clock the moment it's done.",
    ],
    rules: ["No hands and no blowing.", "Fastest time wins."],
    safety: FLAME_SAFETY,
  },
  {
    id: "chimney-drop",
    title: "Chimney Drop",
    tagline: "Teamwork, ribbon and nerves of steel.",
    description: "Partners lower three candy canes into a bottle on a ribbon.",
    icon: "candy",
    who: "Two players per team",
    measure: "time",
    unit: "seconds",
    scoring: "Fastest pair wins",
    multiplier: 1,
    limitSeconds: 120,
    kit: ["Ribbon", "3 candy canes", "Bottle or jar"],
    steps: [
      "Each partner holds one end of the ribbon, with a candy cane tied in the middle.",
      "Work together to lower the cane into the bottle.",
      "Re-tie and repeat until 3 canes are in. Then stop the clock.",
    ],
    rules: ["Hands stay on the ribbon ends.", "Fastest pair wins."],
  },
  {
    id: "one-armed-wrap",
    title: "One Armed Wrap",
    tagline: "Two people. Two hands. One present.",
    description: "Partners wrap a box using only one hand each.",
    icon: "gift",
    who: "Two players per team",
    measure: "time",
    unit: "seconds",
    scoring: "Fastest tidy wrap wins",
    multiplier: 1,
    limitSeconds: 180,
    kit: ["Box", "Wrapping paper", "Tape"],
    steps: [
      "Each partner puts one arm behind their back.",
      "On GO, wrap the box together, one hand each.",
      "Shout DONE when it's wrapped. The host judges whether it's tidy enough.",
    ],
    rules: ["One hand each, the whole time.", "Scruffy wraps can be ruled invalid by the host."],
  },
  {
    id: "jingle-shake",
    title: "Jingle Shake",
    tagline: "Shake what Santa gave you.",
    description: "Wiggle eight balls out of a tissue box strapped to your back.",
    icon: "bell",
    who: "One player per team",
    measure: "time",
    unit: "seconds",
    scoring: "Fastest time wins",
    multiplier: 1,
    limitSeconds: 90,
    kit: ["Tissue box", "8 bouncy balls", "Belt or strap"],
    steps: [
      "Strap the tissue box to your lower back, opening facing out.",
      "On GO, shake and wiggle until all 8 balls fall out.",
      "Stop the clock when the last ball drops.",
    ],
    rules: ["No hands.", "Prefer to sit? Hold the box and shake it instead.", "Fastest time wins."],
  },
  {
    id: "holiday-holler",
    title: "Holiday Holler",
    tagline: "One breath. Ten candles. Total glory.",
    description: "Shout MERRY CHRISTMAS at ten tealights. Most out wins.",
    icon: "megaphone",
    who: "One player per team",
    measure: "count",
    unit: "candles",
    scoring: "Most tealights out wins (0 to 10)",
    multiplier: 2,
    limitSeconds: 0,
    min: 0,
    max: 10,
    kit: ["10 tealights in a line (or 10 paper targets)", "Lighter"],
    steps: [
      "Line up 10 tealights or paper targets.",
      "Take one deep breath and shout MERRY CHRISTMAS at them.",
      "Count how many went out.",
    ],
    rules: ["One breath only.", "Most out wins.", "Double points for everyone!"],
    safety: FLAME_SAFETY,
  },
];

export const ROUND_COUNT = GAMES.length;
export const FINAL_ROUND = ROUND_COUNT - 1;
