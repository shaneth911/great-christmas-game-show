export type Measure = "time" | "count";

export interface GameDef {
  id: string;
  title: string;
  tagline: string;
  who: string;
  measure: Measure;
  unit: string;
  /** Soft time limit in seconds, shown as a cap on the stopwatch. 0 = no stopwatch. */
  limitSeconds: number;
  kit: string[];
  steps: string[];
  rules: string[];
}

export const GAMES: GameDef[] = [
  {
    id: "snow-blower",
    title: "Snow Blower",
    tagline: "Clear the cups. Clear the competition.",
    who: "One player per team",
    measure: "time",
    unit: "seconds",
    limitSeconds: 60,
    kit: ["Party blower", "5 red cups", "5 cotton wool balls"],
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
    who: "One player per team",
    measure: "time",
    unit: "seconds",
    limitSeconds: 60,
    kit: ["Paper plate", "1 lit tealight"],
    steps: [
      "Hold the paper plate in your teeth.",
      "On GO, fan the tealight until it goes out.",
      "Stop the clock the moment the flame dies.",
    ],
    rules: ["No hands and no blowing.", "Hair tied back, hats off near the flame.", "Fastest time wins."],
  },
  {
    id: "chimney-drop",
    title: "Chimney Drop",
    tagline: "Teamwork, ribbon and nerves of steel.",
    who: "Two players per team",
    measure: "time",
    unit: "seconds",
    limitSeconds: 120,
    kit: ["Ribbon", "3 candy canes", "Wide necked bottle or jar"],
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
    who: "Two players per team",
    measure: "time",
    unit: "seconds",
    limitSeconds: 180,
    kit: ["Box to wrap", "Pre-cut wrapping paper", "Sticky tape"],
    steps: [
      "Each partner puts one arm behind their back.",
      "On GO, wrap the box together, one hand each.",
      "Shout DONE when it's fully wrapped. The host judges tidiness.",
    ],
    rules: ["One hand each, the whole time.", "Fastest tidy wrap wins. Scruffy wraps get 10 seconds added."],
  },
  {
    id: "jingle-shake",
    title: "Jingle Shake",
    tagline: "Shake what Santa gave you.",
    who: "One player per team",
    measure: "time",
    unit: "seconds",
    limitSeconds: 90,
    kit: ["Tissue box with 8 balls inside", "Belt, cord or scarf"],
    steps: [
      "Strap the tissue box to your lower back, opening facing out.",
      "On GO, wiggle until all 8 balls fall out.",
      "Stop the clock when the last ball drops.",
    ],
    rules: ["No hands.", "Prefer to sit? Hold the box and shake it instead.", "Fastest time wins."],
  },
  {
    id: "holiday-holler",
    title: "Holiday Holler",
    tagline: "One breath. Ten candles. Total glory.",
    who: "One player per team",
    measure: "count",
    unit: "candles",
    limitSeconds: 0,
    kit: ["10 tealights in a line", "Lighter"],
    steps: [
      "Light a line of 10 tealights.",
      "Take one deep breath and shout MERRY CHRISTMAS at them.",
      "Count how many candles went out.",
    ],
    rules: ["One breath only.", "Most candles out wins.", "Tie at the top? Settle it with a Snow Blower race."],
  },
];

export const ROUND_COUNT = GAMES.length;
export const FINAL_ROUND = ROUND_COUNT - 1;
