import assert from "node:assert/strict";
import test from "node:test";
import { begin, chapter, choices, limit, recover, resolveTurn } from "../src/app/galaxy/campaign.ts";

const step = (target, order, focus = "Research") => ({ target, order, focus });
const produce = step("home", "produce");
const decode = step("contact", "decode");
const survey = [step("projects", "scout", "Industry"), step("hackathons", "scout")];
const forge = [...survey, step("projects", "settle")];
const translated = [...forge, produce, produce, decode];

function play(moves) {
  return moves.reduce((state, move) => {
    const next = resolveTurn(state, move);
    assert.equal(next.history.length, state.history.length + 1, JSON.stringify(move));
    return next;
  }, begin());
}

test("two surveys unlock settlement, which costs six alloy and pays out next turn", () => {
  const oneSurvey = play([survey[0], produce]);
  assert.equal(resolveTurn(oneSurvey, forge[2]), oneSurvey, "one survey is insufficient");
  const short = play([step("projects", "scout"), survey[1]]);
  assert.equal(resolveTurn(short, forge[2]), short, "five alloy cannot fund a settlement");
  const scanned = play(survey);
  assert.equal(chapter(scanned), 2);
  assert.deepEqual([scanned.metal, scanned.data], [6, 3]);
  const settled = play(forge);
  assert.equal(chapter(settled), 3);
  assert.deepEqual([settled.metal, settled.data], [1, 5]);
  const next = resolveTurn(settled, produce);
  assert.deepEqual([next.metal, next.data], [5, 7]);
  assert.equal(resolveTurn(next, decode), next, "cannot spend this turn's production");
  const decoded = play(translated);
  assert.equal(decoded.decoded, true);
  assert.deepEqual([decoded.metal, decoded.data], [13, 3]);
});

for (const [ending, path, balance] of [
  ["shelter", [...translated, step("hackathons", "settle")], [15, 10]],
  ["escort", [...translated, produce, produce], [11, 9]],
  ["guide", [...survey, step("hackathons", "settle"), produce, decode, produce], [5, 5]],
]) {
  test(`${ending} succeeds, pays its cost and survives save replay`, () => {
    const final = play([...path, step("contact", ending)]);
    assert.equal(final.ending, ending);
    assert.deepEqual([final.metal, final.data], balance);
    assert.deepEqual(recover(JSON.stringify(final.history)), final);
    assert.equal(resolveTurn(final, produce), final);
    assert.deepEqual(choices(final, "contact"), []);
  });
}

test("a reply on turn nine wins, but translating on turn nine is too late", () => {
  assert.equal(limit, 9);
  const path = [...translated, produce, produce];
  assert.equal(play([...path, step("contact", "escort")]).ending, "escort");
  const pending = play([...forge, ...Array(5).fill(produce)]);
  assert.equal(pending.ending, null);
  const lost = resolveTurn(pending, decode);
  assert.equal(lost.decoded, true);
  assert.equal(lost.ending, "lost");
  assert.equal(resolveTurn(lost, step("contact", "escort")), lost);
});

test("invalid orders never spend a turn or corrupt a recovered campaign", () => {
  const pending = play(translated);
  assert.deepEqual(recover(JSON.stringify(pending.history)), pending);
  for (const invalid of [
    step("missing", "scout"), step("home", "produce", "invalid"), step("home", "skip"),
    ...survey, decode, ...["shelter", "escort", "guide"].map(order => step("contact", order)),
  ]) {
    assert.equal(resolveTurn(pending, invalid), pending);
    assert.deepEqual(recover(JSON.stringify([...pending.history, invalid])), begin());
  }
  for (const raw of [null, "{", "[null]", '{"metal":999}', JSON.stringify(Array(10).fill(produce))]) {
    assert.deepEqual(recover(raw), begin());
  }
});
