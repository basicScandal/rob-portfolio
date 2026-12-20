import assert from "node:assert/strict";
import test from "node:test";
import { begin, chapter, choices, circuit, limit, recover, relayTiles, resolveTurn, rotate, turnsUsed } from "../src/app/galaxy/campaign.ts";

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

const tune = { ...step("contact","tune"), tiles:[10,12,9,12,3,10] };

test("every colony has a solvable, initially disconnected relay", () => {
  for (const colony of ["about","projects","hackathons","talks","writing"]) {
    const other = colony === "about" ? "talks" : "about";
    const state = play([step(colony,"scout","Industry"),step(other,"scout"),step(colony,"settle")]);
    const initial = relayTiles(state);
    assert.equal(circuit(initial).linked, false);
    let solutions = 0;
    for (let code = 0; code < 4096; code++) {
      const tiles = initial.map((tile,i) => {
        for (let n = (code >> (i*2)) & 3; n > 0; n--) tile = rotate(tile);
        return tile;
      });
      if (circuit(tiles).linked) solutions++;
    }
    assert.ok(solutions > 0, colony);
  }
  assert.equal(circuit([10,10,10,10,10,10]).linked,false,"no wrap across rows");
});

test("relay is a free, one-time reward with a validated layout and reversible save", () => {
  const start = play(forge);
  const linked = play([...forge,tune]);
  assert.equal(turnsUsed(linked),3);
  assert.equal(linked.data,start.data+5);
  assert.equal(linked.metal,start.metal);
  assert.deepEqual(recover(JSON.stringify(linked.history.slice(0,-1))),start);
  for (const invalid of [begin(),linked,play(translated)]) assert.equal(resolveTurn(invalid,tune),invalid);
  for (const tiles of [[],null,[10,10,10,10,10,10],[12,6,12,3,9,3]]) {
    assert.equal(resolveTurn(start,{...tune,tiles}),start);
  }
  const final = play([...forge,tune,decode,produce,produce,produce,produce,step("contact","escort")]);
  assert.equal(turnsUsed(final),limit);
  assert.equal(final.ending,"escort");
  assert.deepEqual(recover(JSON.stringify(final.history)),final);
  assert.equal(play([...forge,tune,...Array(6).fill(produce)]).ending,"lost");
});

test("salvage rewards new exploration only and older saves preserve original gains", () => {
  const old = play([...forge,step("writing","scout")]);
  const richer = play([...forge,step("writing","salvage")]);
  assert.deepEqual(recover(JSON.stringify(old.history)),old);
  assert.equal(richer.metal,old.metal+3);
  assert.equal(play([...forge,step("talks","salvage")]).data,old.data+3);
  for (const s of [begin(),richer]) assert.equal(resolveTurn(s,step("writing","salvage")),s);
});
