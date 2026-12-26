import { strict as assert } from "node:assert";
import { test } from "node:test";
import { FINAL_ROUND, GAMES } from "../src/lib/games";
import {
  STEPS,
  averagedPoints,
  demoResults,
  generateTeams,
  maxTeamsFor,
  scoreRound,
  shuffle,
  standings,
  teamSizes,
  totals,
} from "../src/lib/logic";
import type { GameState, RoundResult, Team } from "../src/lib/types";

const mkTeams = (n: number): Team[] =>
  Array.from({ length: n }, (_, i) => ({ id: `t${i + 1}`, name: `T${i + 1}`, icon: "gift", color: "#000", fg: "#fff", playerIds: [], jokerRound: null }));
const players = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}` }));
const st = (teams: Team[], results: Record<number, RoundResult>) => ({ teams, results }) as Pick<GameState, "teams" | "results">;
const pts = (s: ReturnType<typeof scoreRound>) => Object.fromEntries(s.map((x) => [x.teamId, x.points]));

test("teams: every player assigned exactly once and sizes differ by at most one", () => {
  for (let n = 4; n <= 30; n++) {
    for (let t = 2; t <= maxTeamsFor(n); t++) {
      const teams = generateTeams(players(n), t);
      const all = teams.flatMap((x) => x.playerIds);
      assert.equal(all.length, n);
      assert.equal(new Set(all).size, n);
      const sizes = teams.map((x) => x.playerIds.length);
      assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1, `n=${n} t=${t}`);
      assert.ok(Math.min(...sizes) >= 2, `min size n=${n} t=${t}`);
      assert.deepEqual([...sizes].sort(), [...teamSizes(n, t)].sort());
    }
  }
});

test("maxTeamsFor keeps at least two players per team", () => {
  assert.equal(maxTeamsFor(4), 2);
  assert.equal(maxTeamsFor(7), 3);
  assert.equal(maxTeamsFor(12), 6);
  assert.equal(maxTeamsFor(40), 6);
});

test("shuffle is a permutation and roughly uniform", () => {
  const counts = [0, 0, 0, 0];
  for (let i = 0; i < 8000; i++) counts[shuffle([0, 1, 2, 3]).indexOf(0)]++;
  for (const c of counts) assert.ok(c > 1700 && c < 2300, `bias ${counts}`);
});

test("4 teams fastest time: 4/3/2/1", () => {
  const teams = mkTeams(4);
  const s = scoreRound(st(teams, { 0: { values: { t1: 9000, t2: 5000, t3: 7000, t4: 12000 }, confirmed: true } }), 0);
  assert.deepEqual(pts(s), { t1: 2, t2: 4, t3: 3, t4: 1 });
});

test("3 teams: 3/2/1", () => {
  const teams = mkTeams(3);
  const s = scoreRound(st(teams, { 0: { values: { t1: 1000, t2: 2000, t3: 3000 }, confirmed: true } }), 0);
  assert.deepEqual(pts(s), { t1: 3, t2: 2, t3: 1 });
});

test("ties average occupied positions", () => {
  const teams = mkTeams(4);
  const s = scoreRound(st(teams, { 0: { values: { t1: 5000, t2: 5000, t3: 7000, t4: 8000 }, confirmed: true } }), 0);
  assert.deepEqual(pts(s), { t1: 3.5, t2: 3.5, t3: 2, t4: 1 });
  assert.equal(averagedPoints(4, 2, 3), 2);
});

test("highest score wins, final doubles after averaging", () => {
  const teams = mkTeams(4);
  const s = scoreRound(st(teams, { [FINAL_ROUND]: { values: { t1: 7, t2: 9, t3: 5, t4: 9 }, confirmed: true } }), FINAL_ROUND);
  assert.deepEqual(pts(s), { t1: 4, t2: 7, t3: 2, t4: 7 });
  const plain = scoreRound(st(teams, { [FINAL_ROUND]: { values: { t1: 10, t2: 8, t3: 6, t4: 2 }, confirmed: true } }), FINAL_ROUND);
  assert.deepEqual(pts(plain), { t1: 8, t2: 6, t3: 4, t4: 2 });
});

test("double points apply only to the final", () => {
  GAMES.forEach((g, i) => assert.equal(g.multiplier, i === FINAL_ROUND ? 2 : 1));
});

test("invalid results score zero and don't take a place", () => {
  const teams = mkTeams(4);
  const s = scoreRound(st(teams, { 0: { values: { t1: 5000, t2: null, t3: 7000, t4: 8000 }, confirmed: true } }), 0);
  assert.deepEqual(pts(s), { t1: 4, t2: 0, t3: 3, t4: 2 });
});

test("manual ranking with ties and adjustments", () => {
  const teams = mkTeams(4);
  const res: RoundResult = { values: {}, mode: "manual", manualPlaces: { t1: 2, t2: 1, t3: 2, t4: null }, adjustments: { t4: 1 }, confirmed: true };
  assert.deepEqual(pts(scoreRound(st(teams, { 0: res }), 0)), { t1: 2.5, t2: 4, t3: 2.5, t4: 1 });
});

test("joker doubles a normal round but not the final", () => {
  const teams = mkTeams(2);
  teams[0].jokerRound = 0;
  assert.equal(pts(scoreRound(st(teams, { 0: { values: { t1: 1, t2: 2 }, confirmed: true } }), 0)).t1, 4);
  teams[0].jokerRound = FINAL_ROUND;
  assert.equal(pts(scoreRound(st(teams, { [FINAL_ROUND]: { values: { t1: 5, t2: 2 }, confirmed: true } }), FINAL_ROUND)).t1, 4);
});

test("totals only count confirmed rounds, recalc on edit, never double count", () => {
  const teams = mkTeams(2);
  const results: Record<number, RoundResult> = {
    0: { values: { t1: 1000, t2: 2000 }, confirmed: true },
    1: { values: { t1: 3000, t2: 2000 }, confirmed: false },
  };
  assert.deepEqual(Object.fromEntries(totals(st(teams, results), 5)), { t1: 2, t2: 1 });
  results[1].confirmed = true;
  results[1].confirmed = true; // confirming twice
  assert.deepEqual(Object.fromEntries(totals(st(teams, results), 5)), { t1: 3, t2: 3 });
  results[0].values.t1 = 9000; // edit an earlier result
  assert.deepEqual(Object.fromEntries(totals(st(teams, results), 5)), { t1: 2, t2: 4 });
});

test("standings rank, movement and winner over a full demo championship", () => {
  const teams = mkTeams(4);
  const results = demoResults(teams);
  Object.values(results).forEach((r) => (r.confirmed = true));
  const final = standings(st(teams, results), FINAL_ROUND);
  const tot = Object.fromEntries(final.map((s) => [s.team.id, s.total]));
  // Hand-checked: R1 4,2,3,1  R2 3,4,1,2  R3 3,4,1,2  R4 3,2,4,1  R5 3,1,4,2  R6 (7,9,5,8) x2 = 4,8,2,6
  assert.deepEqual(tot, { t1: 20, t2: 21, t3: 15, t4: 14 });
  assert.equal(final[0].team.id, "t2");
  assert.equal(final[1].team.id, "t1");
  assert.equal(final[3].team.id, "t4");
  assert.equal(final.find((s) => s.team.id === "t2")!.latest, 8);
});

test("running order has six rounds, a finale intro and ends with the winner", () => {
  assert.equal(STEPS.filter((s) => s.stage === "play").length, 6);
  assert.equal(STEPS.filter((s) => s.stage === "finale-intro").length, 1);
  assert.equal(STEPS.at(-1)!.stage, "winner");
});
