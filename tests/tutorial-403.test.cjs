const { test } = require("node:test");
const assert = require("node:assert/strict");
require("../js/data/tutorial-403.js");
require("../js/save-file.js");

const episode = globalThis.Apartment403;
const files = globalThis.DisasterSaveFile;
const last = run => episode.view(run).history.at(-1);
const never = () => assert.fail("이 행동에는 무작위 판정이 없어야 합니다.");

function roll(run, action, number) {
  if (run.version >= 5 && !run.pending) assert.ok(episode.prepare(run, action));
  assert.equal(episode.act(run, action, () => number), true);
  const entry = last(run);
  assert.equal(episode.acknowledge(run), true);
  return entry;
}

function oldRun() {
  return episode.restore({ id: episode.id, version: 2, turn: 0, steps: [], review: false });
}
function previousSupper() {
  return episode.restore({ id: episode.id, version: 4, turn: 0, steps: [], review: false });
}

function opening(alarm, notice) {
  const run = oldRun();
  roll(run, "alarm", alarm);
  roll(run, "notice", notice);
  return run;
}

test("성패는 행동의 목표로 정하고, 같은 성패 안에서도 발견한 단서와 물건은 구분한다", () => {
  const start = episode.begin("fire");
  roll(start, "alarm", 100);
  for (const [number, key, verdict] of [[30, "fire", "성공"], [31, "smoke", "실패"], [76, "smell", "실패"]]) {
    const run = episode.restore(start);
    const { result } = roll(run, "notice", number);
    assert.deepEqual([result.key, result.verdict], [key, verdict]);
    assert.equal(last(files.decode(files.encode(run)).run).result.verdict, verdict);
  }

  roll(start, "notice", 1);
  for (const [number, key, verdict] of [[60, "k", "성공"], [61, "general", "실패"], [86, "empty", "실패"]]) {
    const { result } = roll(episode.restore(start), "cabinet", number);
    assert.deepEqual([result.key, result.verdict], [key, verdict]);
  }
});

test("이전 세이브 · 첫 장면의 경보와 화재 발견은 각각 굴리며 읽는 동안은 0턴이다", () => {
  const run = oldRun();
  assert.equal(episode.view(run).scene, "quiet");
  assert.deepEqual(episode.view(run).choices, ["alarm"]);
  assert.equal(episode.act(run, "leave", never), false);
  assert.equal(episode.act(run, "alarm", () => 66), true);
  assert.equal(last(run).result.key, "silent");
  assert.deepEqual(episode.view(run).choices, []);
  assert.equal(episode.act(run, "notice", never), false);
  assert.equal(episode.acknowledge(run), true);
  assert.equal(episode.acknowledge(run), false);
  assert.equal(roll(run, "notice", 95).result.key, "smell");
  assert.equal(run.turn, 0);
  assert.deepEqual(episode.view(run).choices, ["inspect", "cabinet", "leave"]);
  assert.equal(episode.act(run, "leave", never), true);
  assert.equal(episode.view(run).place, "4층 공용 복도");
  assert.equal(run.turn, 1);
  assert.equal(episode.act(run, "leave", never), false);
});

test("이전 세이브 · 경보와 시야 단서가 실제 룰렛 칸의 넓이, 배경, 다음 행동을 바꾼다", () => {
  const ringing = opening(65, 43), silent = opening(66, 43);
  assert.equal(episode.view(ringing).scene, "fire");
  assert.equal(episode.view(silent).scene, "smoke");
  assert.deepEqual(last(ringing).options.map(x => x.weight), [60, 30, 10]);
  assert.deepEqual(last(silent).options.map(x => x.weight), [30, 45, 25]);
  assert.deepEqual(episode.view(ringing).choices, ["cabinet", "leave"]);
  assert.equal(episode.act(ringing, "inspect", never), false);
  assert.equal(roll(silent, "inspect", 75).result.key, "fire");
  const smell = opening(90, 95);
  const inspected = roll(smell, "inspect", 75);
  assert.equal(inspected.result.key, "smoke");
  assert.deepEqual(inspected.options.map(x => x.weight), [50, 35, 15]);
  assert.equal(episode.act(smell, "inspect", never), false);
});

test("이전 세이브 · 수납장을 여는 순간에만 비치 여부를 판정하고 장비를 찾은 순서도 보존한다", () => {
  for (const [number, key] of [[1, "k"], [25, "k"], [26, "general"], [65, "general"], [66, "empty"], [100, "empty"]]) {
    const run = opening(10, 95);
    assert.equal(episode.view(run).gear, null);
    assert.equal(roll(run, "cabinet", number).result.key, key);
    assert.equal(run.turn, 1);
    assert.equal(episode.act(run, "cabinet", never), false);
    assert.equal(episode.view(run).choices.includes("control"), false);
    roll(run, "inspect", 1);
    assert.equal(episode.view(run).choices.includes("control"), key === "k");
    assert.equal(episode.view(run).gear, key);
    assert.equal(episode.view(run).choices.includes("leave"), true);
  }
});

test("이전 세이브 · 발견한 소화기와 경과 턴에 따라 초기 진화 결과와 잔불 그림이 달라진다", () => {
  const early = opening(1, 1), later = opening(1, 100);
  roll(early, "cabinet", 1);
  roll(later, "inspect", 1);
  roll(later, "cabinet", 1);
  assert.equal(roll(early, "control", 58).result.key, "out");
  assert.equal(roll(later, "control", 58).result.key, "smaller");
  assert.equal(episode.view(early).scene, "quiet");
  assert.equal(episode.view(later).scene, "fire");
  for (const run of [early, later]) {
    assert.deepEqual(episode.view(run).choices, ["leave"]);
    assert.equal(episode.act(run, "leave", never), true);
    assert.ok(episode.view(run).finished);
    assert.deepEqual(files.decode(files.encode(run)).run, run);
  }
  assert.equal(early.turn, 3);
  assert.equal(later.turn, 4);
});

test("이전 세이브 · 판정 종류별 1~100 모든 눈의 빈도가 화면 백분율과 일치한다", () => {
  const fast = opening(1, 1), slow = opening(100, 100);
  roll(fast, "cabinet", 25);
  roll(slow, "cabinet", 20);
  roll(slow, "inspect", 10);
  const alert = oldRun(), silent = oldRun();
  roll(alert, "alarm", 1);
  roll(silent, "alarm", 100);
  const cases = [
    [oldRun(), "alarm"], [alert, "notice"], [silent, "notice"],
    [opening(1, 65), "inspect"], [opening(1, 97), "inspect"],
    [opening(1, 1), "cabinet"], [fast, "control"], [slow, "control"]
  ];
  for (const [base, action] of cases) {
    const counts = new Map();
    let options;
    for (let n = 1; n <= 100; n++) {
      const entry = roll(episode.restore(base), action, n);
      counts.set(entry.result.key, (counts.get(entry.result.key) || 0) + 1);
      options = entry.options;
      assert.equal(entry.roll, n);
    }
    assert.deepEqual([...counts], options.map(x => [x.key, x.weight]));
  }
});

test("이전 세이브 · 저장은 회전 중 확정된 눈과 확인 대기를 보존하고 읽거나 복원해도 다시 굴리지 않는다", t => {
  let count = 0;
  t.mock.method(Math, "random", () => { count++; return .73; });
  const run = oldRun();
  assert.ok(episode.act(run, "alarm"));
  assert.equal(count, 1);
  const loaded = files.decode(files.encode(run)).run;
  assert.deepEqual(loaded, run);
  assert.equal(loaded.review, true);
  assert.equal(last(loaded).roll, 74);
  assert.equal(episode.act(loaded, "alarm"), false);
  episode.acknowledge(loaded);
  assert.deepEqual(episode.view(loaded).choices, ["notice"]);
  assert.equal(count, 1);
  assert.ok(episode.act(loaded, "notice"));
  assert.equal(count, 2);
});

test("이전 세이브 · 이전 0턴 세이브는 첫 판정에서 시작하고 완료 기록은 이력 추가 없이 열린다", () => {
  const old = turn => ({ id: episode.id, version: 1, turn });
  assert.deepEqual(episode.restore(old(0)), episode.begin());
  const done = files.decode(files.encode(old(1))).run;
  assert.equal(episode.view(done).finished, true);
  assert.deepEqual(episode.view(done).history, []);
  assert.equal(episode.act(done, "alarm", never), false);
  assert.equal(episode.restore(old(2)), null);
});

test("이전 세이브 · 중복 행동, 불가능한 순서, 잘못된 눈, 조작된 턴과 잘못된 완료 세이브는 거절한다", () => {
  const run = opening(66, 95), file = JSON.parse(files.encode(run));
  for (const change of [
    { id: "fire" }, { turn: 2 }, { turn: "0" }, { version: 3 }, { review: "yes" },
    { steps: [], review: true }, { steps: [{ action: "leave" }] },
    { steps: [{ action: "alarm", roll: 0 }] }, { steps: [{ action: "alarm", roll: 101 }] },
    { steps: [{ action: "alarm", roll: "11" }] }, { steps: [...run.steps, run.steps[0]] },
    { steps: [...run.steps, { action: "control", roll: 17 }], turn: 1 },
    { steps: [...run.steps, { action: "leave", roll: 17 }], turn: 1 },
    { steps: [...run.steps, { action: "leave" }], turn: 1, review: true }
  ]) {
    const invalid = { ...run, ...change };
    assert.equal(episode.restore(invalid), null);
    assert.throws(() => files.decode(JSON.stringify({ ...file, run: invalid })));
  }
});

function previousEvening() {
  return episode.restore({ id: episode.id, version: 3, turn: 0, steps: [], review: false });
}

function evening(alarm, notice) {
  const run = previousEvening();
  roll(run, "alarm", alarm);
  if (notice) roll(run, "notice", notice);
  return run;
}

test("식탁에서 살필지 빠지는 길에 볼지는 첫 경보 뒤 플레이어가 고른다", () => {
  for (const [alarm, staying, moving] of [[1, 60, 35], [100, 30, 15]]) {
    const before = evening(alarm);
    const scene = episode.view(before);
    assert.equal(scene.automatic, null);
    assert.deepEqual(scene.choices, ["notice", "egress"]);
    assert.equal(scene.chances.notice[0].weight, staying);
    assert.equal(scene.chances.egress[0].weight, moving);
    const stay = episode.restore(before), escape = episode.restore(before);
    roll(stay, "notice", moving + 1);
    assert.equal(episode.view(stay).scene, "fire");
    assert.equal(stay.turn, 1);
    assert.ok(episode.act(escape, "egress", () => moving + 1));
    assert.equal(last(escape).result.key, "smoke");
    const saved = files.decode(files.encode(escape)).run;
    assert.deepEqual(saved, escape);
    assert.ok(episode.view(saved).finished && saved.review);
    assert.ok(episode.acknowledge(saved));
    assert.equal(saved.turn, 1);
    assert.equal(episode.view(saved).scene, "corridor");
    assert.match(episode.view(saved).description, /연기/);
    assert.doesNotMatch(episode.view(saved).description, /프라이팬/);
  }
});

test("수납장을 연 같은 자리에서 2턴의 연기와 불길이 서로 다른 선택을 연다", () => {
  const base = evening(100, 80);
  roll(base, "cabinet", 25);
  assert.equal(base.turn, 2);
  assert.equal(episode.view(base).automatic, "spread");
  assert.equal(episode.act(base, "leave", never), false);
  for (const [number, branch, choices] of [
    [55, "local", ["inspect", "leave"]], [56, "layer", ["egress", "leave"]],
    [90, "layer", ["egress", "leave"]], [91, "hood", ["leave"]]
  ]) {
    const run = episode.restore(base), entry = roll(run, "spread", number);
    const scene = episode.view(run);
    assert.equal(entry.cost, 0);
    assert.equal(run.turn, 2);
    assert.equal(scene.spread, branch);
    assert.deepEqual(scene.choices, choices);
    assert.equal(scene.gear, "k");
    assert.equal(episode.act(run, "spread", never), false);
    if (branch === "layer") {
      assert.ok(entry.lateAlarm);
      assert.equal(scene.alarm, "ringing");
      assert.equal(scene.scene, "layer");
      assert.equal(scene.evidence, "smoke");
      assert.deepEqual(scene.chances.egress.map(o => o.weight), [25, 75]);
      assert.match(scene.description, /울리기 시작한다/);
    } else if (branch === "hood") {
      assert.equal(scene.scene, "hood");
      assert.equal(episode.act(run, "control", never), false);
      assert.ok(episode.act(run, "leave", never));
      assert.match(episode.view(run).description, /후드/);
    }
  }
});

test("초기 진화는 팬에 머문 불과 주방용 소화기가 겹쳐야 열리고, 조사 순서가 남은 시간을 바꾼다", () => {
  const early = evening(1, 1), late = evening(1, 77);
  for (const run of [early, late]) {
    roll(run, "cabinet", 1);
    roll(run, "spread", 10);
  }
  assert(!episode.view(late).choices.includes("control"));
  roll(late, "inspect", 1);
  assert.equal(roll(early, "control", 60).result.key, "out");
  assert.equal(roll(late, "control", 60).result.key, "smaller");
  for (const run of [early, late]) assert.ok(episode.act(run, "leave", never));
  assert.equal(early.turn, 4);
  assert.equal(late.turn, 5);
  assert.match(episode.view(early).description, /불꽃이 보이지/);
  assert.match(episode.view(late).description, /아직 불꽃/);
});

test("2턴째 이미 나온 사람에게 실내 사건이 붙지 않고 기존 경보는 두 번 울리지 않는다", () => {
  const escaped = evening(66, 98);
  assert.ok(episode.act(escaped, "leave", never));
  assert.equal(escaped.turn, 2);
  assert.equal(episode.view(escaped).automatic, null);
  assert.equal(episode.view(escaped).history.length, 2);
  assert.doesNotMatch(episode.view(escaped).description, /불꽃|프라이팬|후드/);
  const present = evening(10, 1);
  roll(present, "cabinet", 1);
  assert.equal(roll(present, "spread", 70).lateAlarm, false);
  assert.equal(episode.view(present).evidence, "fire");
  assert.deepEqual(episode.view(present).choices, ["leave"]);
});

test("403호의 모든 선택과 룰렛 결과는 기록한 턴과 단서를 보존하고 세대 밖에서 끝난다", () => {
  const turns = new Set(), counts = new Set(), events = new Set();
  function visit(run) {
    assert.deepEqual(files.decode(files.encode(run)).run, run);
    const state = episode.view(run);
    if (state.finished) {
      assert.equal(state.place, "4층 공용 복도");
      assert.deepEqual(state.choices, []);
      turns.add(run.turn);
      counts.add(state.history.length);
      return;
    }
    assert(state.choices.length && run.steps.length < 7);
    for (const action of state.choices) {
      const options = state.chances[action];
      let edge = 0;
      for (const option of options.length ? options : [null]) {
        const next = episode.restore(run);
        if (option) {
          edge += option.weight;
          assert.ok(episode.act(next, action, () => edge));
          assert.deepEqual(files.decode(files.encode(next)).run, next);
          events.add(last(next).result.key);
          assert.ok(episode.acknowledge(next));
        } else assert.ok(episode.act(next, action, never));
        visit(next);
      }
      if (options.length) assert.equal(edge, 100);
    }
  }
  visit(previousEvening());
  assert.deepEqual([...turns].sort(), [1,2,3,4,5]);
  assert.deepEqual([...counts].sort(), [2,4,5,6]);
  for (const key of ["local", "layer", "hood", "out", "smaller", "growing"]) assert(events.has(key));
});

test("현장 분기를 건너뛰거나 완료한 뒤에 임의로 판정한 저장은 거절한다", () => {
  const run = evening(1, 1);
  roll(run, "cabinet", 1);
  for (const step of [{ action: "control", roll: 1 }, { action: "leave" }]) {
    assert.equal(episode.restore({ ...run, turn: 3, steps: [...run.steps, step] }), null);
  }
  const done = evening(80);
  roll(done, "egress", 99);
  assert.equal(episode.restore({ ...done, steps: [...done.steps, { action: "spread", roll: 1 }] }), null);
});

test("만두를 먹는 첫 장면과 기억 룰렛에는 잊은 일의 정답이 드러나지 않는다", () => {
  const run = episode.begin(), field = episode.view(run);
  assert.equal(field.place, "403호 식탁");
  assert.equal(field.fireAge, 2);
  assert.equal(field.automatic, null);
  assert.deepEqual(field.choices, ["recall"]);
  assert.match(field.description, /만두.*잊은 것 같다/);
  assert.doesNotMatch([field.alt, field.description, JSON.stringify(field.chances)].join(" "), /인덕션|연기|경보|탄 냄새|불꽃/);
  assert.ok(episode.prepare(run, "recall"));
  assert.ok(episode.act(run, "recall", () => 50));
  assert.equal(run.turn, 0);
  assert.deepEqual(last(run).options.map(o => o.label), ["기억이 떠오름", "아무 생각 없음"]);
  assert.equal(last(run).revealedLabel, "인덕션 안 껐다!");
  assert.ok(run.review);
  const saved = files.decode(files.encode(run)).run;
  assert.deepEqual(saved, run);
  assert.deepEqual(episode.view(saved).resultChoices, ["turnToPan"]);
  assert.equal(episode.act(saved, "switchOff", never), false);
  assert.ok(episode.acknowledge(saved));
  assert.deepEqual(episode.view(saved).choices, ["turnToPan"]);
  assert.equal(episode.prepare(saved, "turnToPan"), false);
  assert.ok(episode.act(saved, "turnToPan", never));
  const pan = episode.view(saved);
  assert.equal(pan.finished, false);
  assert.equal(pan.scene, "panLid");
  assert.equal(pan.fireAge, field.fireAge);
  assert.equal(pan.clockRunning, true);
  assert.deepEqual(pan.choices, ["coverPan", "cabinet", "leave"]);
  assert.deepEqual(pan.history.map(e => e.action), ["recall"]);
  assert.equal(saved.turn, 0);
  assert.deepEqual(files.decode(files.encode(saved)).run, saved);
  assert.equal(episode.act(saved, "switchOff", never), false);
});

test("기억이 나지 않아도 팬은 타고 있다. 바로 살피면 발견 판정, 한 입 더 먹으면 냄새와 경보 판정이 온다", () => {
  const run = episode.begin();
  const entry = roll(run, "recall", 51);
  assert.equal(entry.revealedLabel, "아무 생각 없음");
  assert.deepEqual(episode.view(run).choices, ["kitchen", "eat", "phone"]);
  assert.doesNotMatch(episode.view(run).description + entry.description, /인덕션|탄 냄새|불꽃/);
  const early = rollCopy(run, "kitchen", 1);
  assert.equal(episode.view(early).scene, "panLid");
  assert.equal(episode.view(early).fireAge, 3);
  assert.deepEqual(episode.view(early).choices, ["coverPan", "cabinet", "leave"]);
  assert.ok(episode.act(run, "eat", never));
  assert.match(episode.view(run).description, /매캐한 냄새/);
  assert.equal(episode.view(run).automatic, "alarm");
  roll(run, "alarm", 100);
  assert.deepEqual(episode.view(run).choices, ["kitchen", "eat", "phone"]);
  assert.ok(episode.prepare(run, "kitchen"));
  assert.deepEqual(files.decode(files.encode(run)).run, run);
});

test("아직 기억 결과를 보지 않은 저장은 새 도입을 쓰고, 이미 지난 옛 저녁과 결말은 그대로 복원한다", () => {
  const old = { ...episode.begin(), version: 10 };
  assert.ok(episode.prepare(old, "recall"));
  const fresh = files.decode(files.encode(old)).run;
  assert.equal(fresh.version, episode.version);
  assert.equal(fresh.pending, "recall");
  assert.equal(episode.view(fresh).fireAge, 2);
  roll(old, "recall", 50);
  const remembered = files.decode(files.encode(old)).run;
  assert.equal(remembered.version, 10);
  assert.deepEqual(episode.view(remembered).choices, ["switchOff"]);
  assert.ok(episode.act(remembered, "switchOff", never));
  assert.deepEqual(files.decode(files.encode(remembered)).run, remembered);
  assert.equal(episode.view(remembered).endingTitle, "평화로운 저녁");
});

test("이전 저녁 세이브 · 냄새가 난 뒤에도 먹어야 발화하며 화재 경과 턴은 그 순간부터 센다", () => {
  const run = previousSupper();
  roll(run, "recall", 100);
  assert.ok(episode.act(run, "eat", never));
  assert.equal(episode.act(run, "alarm", never), false);
  assert.ok(episode.act(run, "eat", never));
  assert.equal(episode.view(run).fireStartTurn, 2);
  assert.equal(episode.view(run).automatic, "alarm");
  assert.equal(episode.act(run, "switchOff", never), false);
  roll(run, "alarm", 1);
  roll(run, "notice", 1);
  assert.equal(run.turn, 3);
  assert.deepEqual(episode.view(run).choices, ["cabinet", "leave"]);
  roll(run, "cabinet", 1);
  assert.equal(episode.view(run).automatic, "spread");
  assert.equal(run.turn, 4);
  roll(run, "spread", 1);
  assert.equal(episode.view(run).chances.control[0].weight, 65);
  roll(run, "control", 1);
  assert.ok(episode.act(run, "leave", never));
  assert.equal(episode.view(run).place, "4층 공용 복도");
  assert.deepEqual(files.decode(files.encode(run)).run, run);
});

test("이전 저녁 세이브의 모든 분기는 집 안의 평온 또는 세대 밖 대피로 끝난다", () => {
  const endings = new Set(), turns = new Set();
  function visit(run) {
    const state = episode.view(run);
    assert.deepEqual(files.decode(files.encode(run)).run, run);
    if (state.finished) {
      endings.add(state.scene); turns.add(run.turn);
      assert.deepEqual(state.choices, []);
      return;
    }
    assert.ok(state.choices.length && run.steps.length < 10);
    for (const action of state.choices) {
      const options = state.chances[action];
      if (!options.length) {
        const next = episode.restore(run);
        assert.ok(episode.act(next, action, never));
        assert.equal(episode.restore({ ...next, review: true }), null);
        visit(next);
        continue;
      }
      let upper = 0;
      for (const option of options) {
        upper += option.weight;
        const next = episode.restore(run);
        roll(next, action, upper);
        visit(next);
      }
      assert.equal(upper, 100);
    }
  }
  visit(previousSupper());
  assert.deepEqual([...endings].sort(), ["corridor", "dinner"]);
  assert.deepEqual([...turns].sort(), [1, 2, 3, 4, 5, 6, 7]);
});

test("돌리기 전에는 추첨·턴 소비가 없고, 저장·취소·재개·연타에도 같은 판정을 한 번만 적용한다", t => {
  let draws = 0;
  t.mock.method(Math, "random", () => { draws++; return .5; });
  const run = episode.begin("fire");
  assert.equal(episode.act(run, "alarm"), false);
  assert.ok(episode.prepare(run, "alarm"));
  assert.equal(episode.cancelCheck(run), false);
  const loaded = files.decode(files.encode(run)).run;
  assert.equal(loaded.pending, "alarm");
  assert.equal(loaded.turn, 0);
  assert.deepEqual(loaded.steps, []);
  assert.deepEqual(episode.view(loaded).pending.options.map(o => o.weight), [65, 35]);
  assert.equal(episode.act(loaded, "notice"), false);
  assert.equal(draws, 0);
  assert.ok(episode.act(loaded, "alarm"));
  assert.equal(episode.act(loaded, "alarm"), false);
  assert.equal(draws, 1);
  assert.equal(files.decode(files.encode(loaded)).run.review, true);
  episode.acknowledge(loaded);
  assert.ok(episode.prepare(loaded, "notice"));
  assert.equal(episode.prepare(loaded, "notice"), false);
  assert.ok(episode.cancelCheck(loaded));
  assert.deepEqual(episode.view(loaded).choices, ["notice", "leave"]);
  assert.equal(draws, 1);
  for (const change of [{pending:"wait"}, {pending:"notice",review:true}, {start:"other"}]) {
    assert.equal(episode.restore({...loaded,...change}), null);
  }
});

test("팬의 불을 보고 K급 소화기로 잡으면 독립적인 초기 진화 결말이고 확산 후에는 소화를 재시도할 수 없다", () => {
  const base = episode.begin("fire");
  roll(base, "alarm", 1); roll(base, "notice", 1); roll(base, "cabinet", 60);
  assert.equal(episode.view(base).automatic, null);
  assert.equal(episode.view(base).scene, "extinguisher");
  const early = episode.restore(base);
  assert.deepEqual(episode.view(early).choices, ["control", "leave"]);
  assert.equal(episode.prepare(early, "spread"), false);
  roll(early, "control", 65);
  assert.equal(episode.view(early).response, "panSaved");
  assert.equal(episode.view(early).scene, "contained");
  assert.deepEqual(episode.view(early).choices, []);
  assert.equal(episode.view(early).finished, true);
  assert.match(episode.view(early).description, /엄마/);
  assert.equal(episode.view(early).endingTitle, "초기 진화");
  const expanded = episode.restore(base);
  assert.ok(episode.elapse(expanded, 4 * episode.clockInterval));
  assert.equal(episode.prepare(expanded, "control"), false);
  assert.deepEqual(episode.view(expanded).choices, ["checkEntry", "shelter"]);
  assert.equal(episode.view(expanded).chances.checkEntry[0].weight, 30);
  const retreat = episode.restore(expanded);
  assert.ok(episode.prepare(retreat, "checkEntry"));
  assert.ok(episode.cancelCheck(retreat));
  assert.ok(episode.act(retreat, "shelter", never));
  assert.equal(episode.view(retreat).response, "refuge");
  roll(expanded, "checkEntry", 31);
  assert.equal(episode.view(expanded).scene, "blocked");
  assert.deepEqual(episode.view(expanded).choices, ["shelter"]);
});

function rollCopy(base, action, n) {
  const run = episode.restore(base);
  roll(run, action, n);
  return run;
}

test("식탁에서 연기만 보고 주방용 소화기를 먼저 찾으면, 불꽃을 확인한 뒤 직접 진화하거나 대피한다", () => {
  const run = episode.begin();
  roll(run, "recall", 51);
  roll(run, "kitchen", 60);
  roll(run, "alarm", 100);
  roll(run, "cabinet", 60);
  assert.deepEqual(episode.view(run).choices, ["inspect", "leave"]);
  assert.equal(episode.view(run).scene, "smoke");
  assert.equal(episode.prepare(run, "control"), false);
  roll(run, "inspect", 1);
  assert.deepEqual(episode.view(run).choices, ["control", "leave"]);
  assert.ok(episode.prepare(run, "control"));
  const saved = files.decode(files.encode(run)).run;
  assert.equal(saved.pending, "control");
  assert.equal(episode.elapse(saved, 3 * episode.clockInterval), false);
  assert.ok(episode.cancelCheck(saved));
  assert.ok(episode.act(saved, "leave", never));
  assert.equal(episode.view(saved).endingTitle, "세대 밖 대피");
  roll(run, "control", 1);
  assert.equal(episode.act(run, "report", never), false);
  assert.equal(episode.view(run).endingTitle, "초기 진화");
});

test("식탁에서 불꽃을 두 번 놓쳐도 K급을 찾은 자리에서 한 번 더 살피고 직접 진화할 수 있다", () => {
  const run = episode.begin("fire");
  roll(run, "alarm", 100);
  roll(run, "notice", 60);
  roll(run, "inspect", 100);
  roll(run, "spread", 1);
  assert.ok(episode.elapse(run, episode.clockInterval - 1));
  assert.ok(episode.prepare(run, "cabinet"));
  assert.ok(episode.act(run, "cabinet", () => 1));
  assert.deepEqual(episode.view(run).resultChoices, ["inspect", "leave"]);
  assert.equal(episode.view(run).fireAge, 5);
  assert.equal(episode.elapse(run, 50000), false);
  const saved = files.decode(files.encode(run)).run;
  assert.ok(episode.acknowledge(saved));
  assert.equal(episode.prepare(saved, "control"), false);
  assert.ok(episode.prepare(saved, "inspect"));
  assert.equal(episode.view(saved).pending.cost, 0);
  assert.ok(episode.cancelCheck(saved));
  assert.deepEqual(episode.view(saved).choices, ["inspect", "leave"]);
  const missed = structuredClone(saved);
  assert.ok(episode.prepare(saved, "inspect"));
  assert.ok(episode.act(saved, "inspect", () => 1));
  assert.equal(saved.turn, run.turn);
  assert.equal(episode.view(saved).fireAge, 5);
  assert.deepEqual(episode.view(saved).resultChoices, ["control", "leave"]);
  assert.ok(episode.acknowledge(saved));
  assert.equal(episode.act(saved, "control", never), false);
  assert.ok(episode.prepare(saved, "control"));
  assert.equal(episode.elapse(saved, episode.clockInterval), false);
  assert.equal(saved.clockMs, episode.clockInterval - 1);
  roll(saved, "control", 1);
  assert.equal(episode.view(saved).endingTitle, "초기 진화");

  assert.ok(episode.prepare(missed, "inspect"));
  assert.ok(episode.act(missed, "inspect", () => 100));
  assert.deepEqual(episode.view(missed).resultChoices, ["leave"]);
  assert.ok(episode.acknowledge(missed));
  assert.deepEqual(episode.view(missed).choices, ["leave"]);
  assert.ok(episode.act(missed, "leave", never));
  assert.equal(episode.view(missed).endingTitle, "세대 밖 대피");
});

test("구버전의 수납장 앞 세이브는 놓친 시야를 복구하고, 이미 굴린 확인의 턴과 결과는 보존한다", () => {
  const old = { ...episode.begin("fire"), version: 9, clockMs: 2500 };
  roll(old, "alarm", 100);
  roll(old, "notice", 60);
  const fromCabinet = structuredClone(old);
  roll(old, "inspect", 100);
  roll(old, "spread", 1);
  roll(old, "cabinet", 1);
  assert.deepEqual(episode.view(old).choices, ["leave"]);
  const resumed = files.decode(files.encode(old)).run;
  assert.deepEqual(resumed, { ...old, version: episode.version });
  assert.deepEqual(episode.view(resumed).choices, ["inspect", "leave"]);

  roll(fromCabinet, "cabinet", 1);
  assert.ok(episode.prepare(fromCabinet, "inspect"));
  const undrawn = files.decode(files.encode(fromCabinet)).run;
  assert.equal(episode.view(undrawn).pending.cost, 0);
  assert.ok(episode.act(fromCabinet, "inspect", () => 1));
  const drawn = files.decode(files.encode(fromCabinet)).run;
  assert.deepEqual(drawn, fromCabinet);
  assert.equal(last(drawn).cost, 1);
  assert.deepEqual(episode.view(drawn).resultChoices, ["control", "leave"]);
});

test("부적합한 소화기를 찾아도 초기에는 뚜껑을 쓸 수 있다. 후드까지 번지거나 분사가 끝나면 물러난다", () => {
  const run = episode.begin("fire");
  roll(run, "alarm", 1); roll(run, "notice", 1);
  for (const number of [61, 100]) {
    const search = rollCopy(run, "cabinet", number);
    assert.equal(last(search).result.verdict, "실패");
    assert.deepEqual(episode.view(search).choices, ["coverPan", "leave"]);
    assert.equal(episode.prepare(search, "control"), false);
  }
  const ready = rollCopy(run, "cabinet", 1);
  roll(ready, "control", 66);
  assert.equal(last(ready).result.key, "smaller");
  assert.deepEqual(episode.view(ready).choices, ["leave"]);
  assert.equal(episode.prepare(ready, "control"), false);
  assert.ok(episode.elapse(run, 2 * episode.clockInterval));
  assert.ok(episode.prepare(run, "cabinet"));
  assert.ok(episode.act(run, "cabinet", () => 1));
  assert.match(last(run).description, /K급.*소화기를 꺼내는 사이.*후드.*현관/);
  assert.deepEqual(episode.view(run).resultChoices, ["leave"]);
  assert.ok(episode.acknowledge(run));
  assert.equal(episode.view(run).scene, "hood");
  assert.deepEqual(episode.view(run).choices, ["leave"]);
  assert.equal(episode.prepare(run, "control"), false);
});

test("이전 403호 세이브의 미추첨 확산은 소화기 선택으로 돌아오고 이미 굴린 확산과 장비는 보존한다", () => {
  const old = { ...episode.begin("fire"), version: 7, clockMs: 2500 };
  roll(old, "alarm", 1); roll(old, "notice", 1);
  const ordinary = structuredClone(old);
  roll(ordinary, "cabinet", 61);
  const savedABC = files.decode(files.encode(ordinary)).run;
  assert.equal(last(savedABC).result.verdict, "성공");
  assert.equal(episode.view(savedABC).gear, "general");
  roll(old, "cabinet", 1);
  assert.ok(episode.prepare(old, "spread"));
  const restored = files.decode(files.encode(old)).run;
  assert.equal(restored.version, episode.version);
  assert.deepEqual(restored.steps, old.steps);
  assert.equal(restored.clockMs, 2500);
  assert.equal(restored.pending, undefined);
  assert.deepEqual(episode.view(restored).choices, ["control", "leave"]);
  roll(old, "spread", 100);
  const savedSpread = files.decode(files.encode(old)).run;
  assert.deepEqual(savedSpread, old);
  assert.equal(episode.view(savedSpread).scene, "entryHaze");
});

test("현관까지 보이면 초반, 조사 뒤, 천장에 연기가 번진 뒤에도 한 번에 나간다", () => {
  function leaveWithoutRoll(base) {
    const run = episode.restore(base), field = episode.view(run);
    assert.deepEqual(field.chances.leave, []);
    assert.equal(episode.prepare(run, "leave"), false);
    assert.equal(episode.prepare(run, "checkEntry"), false);
    assert.equal(episode.act(run, "exit403", never), false);
    assert.ok(episode.act(run, "leave", never));
    assert.equal(run.review, false);
    assert.equal(run.turn, base.turn + 1);
    assert.deepEqual(run.steps.at(-1), { action: "leave" });
    const outside = episode.view(files.decode(files.encode(run)).run);
    assert.equal(outside.place, "4층 공용 복도");
    assert.equal(outside.endingTitle, "세대 밖 대피");
    assert.deepEqual(outside.history, field.history);
  }
  for (const n of [1, 100]) {
    const run = episode.begin("fire");
    roll(run, "alarm", n);
    leaveWithoutRoll(run);
    for (const sight of [1, 65, 100]) {
      const noticed = rollCopy(run, "notice", sight);
      leaveWithoutRoll(noticed);
      roll(noticed, "cabinet", 1);
      leaveWithoutRoll(noticed);
    }
  }
  const ceilingSmoke = episode.begin("fire");
  roll(ceilingSmoke, "alarm", 100); roll(ceilingSmoke, "notice", 65); roll(ceilingSmoke, "inspect", 1);
  leaveWithoutRoll(rollCopy(ceilingSmoke, "spread", 90));
  const run = episode.begin();
  roll(run, "recall", 100);
  assert.ok(episode.act(run, "eat", never));
  roll(run, "alarm", 1);
  leaveWithoutRoll(run);
});

test("현관 손잡이가 가려진 동안만 길을 확인한다. 보이면 다음 대피는 확정이고 완전히 막히면 대피공간만 남는다", () => {
  const run = episode.begin("fire");
  roll(run, "alarm", 100);
  roll(run, "notice", 1);
  roll(run, "cabinet", 1);
  const growing = rollCopy(run, "control", 100);
  assert.deepEqual(episode.view(growing).choices, ["checkEntry", "shelter"]);
  assert.ok(episode.elapse(run, 4 * episode.clockInterval));
  assert.equal(episode.view(run).scene, "entryHaze");
  assert.equal(episode.act(run, "leave", never), false);
  assert.deepEqual(episode.view(run).chances.checkEntry.map(o=>o.weight), [30, 70]);
  const open = rollCopy(run, "checkEntry", 30);
  assert.equal(episode.view(open).finished, false);
  assert.deepEqual(episode.view(open).choices, ["leave"]);
  assert.equal(episode.prepare(open, "checkEntry"), false);
  assert.ok(episode.act(open, "leave", never));
  assert.equal(episode.view(open).endingTitle, "세대 밖 대피");
  roll(run, "checkEntry", 31);
  assert.equal(episode.view(run).finished, false);
  assert.match(episode.view(run).image, /entry-smoke/);
  assert.deepEqual(episode.view(run).choices, ["shelter"]);
  assert.equal(episode.act(run, "leave", never), false);
  assert.equal(episode.prepare(run, "checkEntry"), false);
  assert.ok(episode.act(run, "shelter", never)); roll(run, "call119", 1);
  for (const signal of [false, true]) {
    const waiting = episode.restore(run);
    if (signal) assert.ok(episode.act(waiting, "signal", never));
    const immediate = signal ? 70 : 45;
    assert.equal(episode.view(rollCopy(waiting, "wait", immediate)).endingTitle, "구조대와 탈출");
    roll(waiting, "wait", immediate + 1);
    assert.equal(episode.view(waiting).scene, "refugeSmoke");
    assert.deepEqual(episode.view(waiting).choices, ["wait", "seal"]);
    for (const [choice,chance] of [["wait", signal ? 95 : 75], ["seal", signal ? 98 : 90]]) {
      const success = rollCopy(waiting, choice, chance), failure = rollCopy(waiting, choice, chance + 1);
      assert.equal(episode.view(success).endingTitle, "구조대와 탈출");
      assert.equal(episode.view(failure).endingTitle, "미탈출");
      assert.match(episode.view(failure).description, /전화기/);
      assert.equal(success.turn - waiting.turn, choice === "seal" ? 2 : 1);
    }
  }
});

test("이전 세이브의 열린 현관 미추첨은 선택으로 돌아오고 이미 나온 통과·차단 결과는 유지된다", () => {
  const steps = [{action: "alarm", roll: 1}];
  const early = {id: episode.id, version: 5, start: "fire", steps, turn: 0, review: false};
  const pending = episode.restore({...early, pending: "exit403"});
  assert.equal(pending.version, episode.version);
  assert.equal(pending.pending, undefined);
  assert.deepEqual(pending.steps, steps);
  assert.ok(episode.act(pending, "leave", never));
  const obscured = { ...early, turn: 2, steps: [...steps, {action:"notice",roll:1}, {action:"cabinet",roll:1}, {action:"spread",roll:91}], pending:"exit403" };
  const loaded = episode.restore(obscured);
  assert.equal(loaded.pending, "checkEntry");
  assert.deepEqual(files.decode(files.encode(loaded)).run, loaded);
  const ceiling = episode.restore({...obscured, steps: [...obscured.steps.slice(0,-1), {action:"spread",roll:90}]});
  assert.equal(ceiling.pending, undefined);
  assert.ok(episode.act(ceiling, "leave", never));
  for (const [n, expected] of [[92,"escaped"], [93,"blocked"]]) {
    const resolved = { ...early, turn: 1, steps: [...steps, {action:"exit403",roll:n}], review: true };
    assert.deepEqual(files.decode(files.encode(resolved)).run, resolved);
    assert.equal(episode.view(resolved).response, expected);
    assert.equal(last(resolved).roll, n);
    assert.equal(episode.view(resolved).history.length, 2);
  }
});

test("두 시작점 각각 항상 불이 난 상태에서 네 결말에 도달하고, 모든 행동과 판정을 복원한다", () => {
  const endings = new Set();
  function visit(run) {
    const state = episode.view(run);
    assert.ok(state.fireAge >= 2);
    assert.ok(!["stove", "peaceful"].includes(state.meal));
    assert.ok(!state.choices.includes("switchOff"));
    assert.deepEqual(files.decode(files.encode(run)).run, run);
    if (state.finished) {
      endings.add(state.endingTitle);
      if (!state.choices.length) return;
      assert.equal(state.response, "escaped");
      assert.ok(state.choices.every(key => key === "call119" || key === "text119"));
    }
    assert.ok(state.choices.length && run.steps.length < 24);
    for (const key of state.choices) {
      const next = episode.restore(run), options = state.chances[key];
      if (!options.length) {
        assert.ok(episode.act(next, key, never));
        visit(next);
        continue;
      }
      assert.ok(episode.prepare(next, key));
      assert.deepEqual(files.decode(files.encode(next)).run, next);
      assert.equal(episode.view(next).pending.options.reduce((a,o)=>a+o.weight,0), 100);
      for (const option of episode.view(next).pending.options) {
        const result = episode.restore(next);
        assert.ok(episode.act(result, key, () => option.end));
        assert.equal(last(result).result.key, option.key);
        assert.deepEqual(files.decode(files.encode(result)).run, result);
        episode.acknowledge(result);
        visit(result);
      }
    }
  }
  for (const start of ["fire", "dinner"]) {
    endings.clear();
    visit(episode.begin(start));
    assert.deepEqual(endings, new Set(["초기 진화","세대 밖 대피","구조대와 탈출","미탈출"]));
  }
});

test("경보가 조용하면 영상을 보며 팬의 발화를 놓친다. 고개를 드는 시점이 대피로를 바꾼다", () => {
  const run = episode.begin();
  roll(run, "recall", 51);
  assert.ok(episode.act(run, "phone", never));
  const warned = rollCopy(run, "alarm", 65);
  assert.deepEqual(episode.view(warned).choices, ["notice", "leave"]);
  assert.equal(episode.view(warned).meal, null);
  assert.ok(episode.prepare(run, "alarm"));
  assert.equal(episode.view(run).pending.title, "휴대폰 너머로 무슨 소리가 들릴까?");
  assert.doesNotMatch(episode.view(run).pending.hint, /불꽃|후드/);
  roll(run, "alarm", 66);
  assert.equal(last(run).revealedLabel, "영상 소리만");
  assert.deepEqual(episode.view(run).choices, ["lookUp", "video"]);
  assert.match(episode.view(run).image, /phone\.webp$/);
  assert.doesNotMatch(episode.view(run).description + last(run).description, /불꽃|후드|현관/);
  const noticed = rollCopy(run, "lookUp", 30);
  assert.equal(episode.view(noticed).evidence, "fire");
  assert.ok(episode.act(run, "video", never));
  assert.equal(run.turn, 4);
  const absorbed = episode.view(run);
  assert.equal(absorbed.scene, "phone");
  assert.equal(absorbed.evidence, null);
  assert.match(absorbed.description, /눈물|따갑/);
  assert.deepEqual(files.decode(files.encode(run)).run, run);
  const sawHood = episode.restore(run);
  assert.ok(episode.act(sawHood, "lookUp", never));
  assert.equal(episode.view(sawHood).scene, "hood");
  assert.deepEqual(episode.view(sawHood).choices, ["leave"]);
  assert.ok(episode.act(sawHood, "leave", never));
  assert.equal(episode.view(sawHood).endingTitle, "세대 밖 대피");

  assert.ok(episode.act(run, "comments", never));
  assert.equal(episode.view(run).scene, "entryHaze");
  assert.match(episode.view(run).description, /기침이 터져 고개를 든다/);
  assert.deepEqual(episode.view(run).chances.checkEntry.map(o => o.weight), [30, 70]);
  assert.ok(episode.elapse(run, episode.clockInterval));
  assert.deepEqual(episode.view(run).chances.checkEntry.map(o => o.weight), [10, 90]);
  assert.ok(episode.elapse(run, episode.clockInterval));
  assert.deepEqual(episode.view(run).choices, ["shelter"]);
  assert.equal(episode.act(run, "control", never), false);
  assert.ok(episode.act(run, "shelter", never));
  assert.equal(episode.elapse(run, 999999), false);
});

test("현장 시계는 불꽃을 발견한 뒤에만 화재 진행을 표시하고 대피하거나 진화하면 사라진다", () => {
  const dinner = episode.begin();
  assert.equal(episode.view(dinner).clockKind, null);
  roll(dinner, "recall", 100);
  assert.equal(episode.view(dinner).clockKind, "scene");

  const run = episode.begin("fire");
  roll(run, "alarm", 100);
  roll(run, "notice", 60);
  assert.equal(episode.view(run).clockKind, "scene");
  roll(run, "cabinet", 1);
  assert.ok(episode.prepare(run, "inspect"));
  assert.equal(episode.view(run).clockKind, "scene");
  assert.equal(episode.view(run).clockRunning, false);
  assert.ok(episode.act(run, "inspect", () => 1));
  assert.equal(episode.view(run).clockKind, "fire");
  assert.equal(episode.view(run).clockRunning, false);
  assert.ok(episode.acknowledge(run));
  assert.equal(episode.view(run).clockRunning, true);
  const escaped = episode.restore(run);
  assert.ok(episode.act(escaped, "leave", never));
  assert.equal(episode.view(escaped).clockKind, null);
  roll(run, "control", 1);
  assert.equal(episode.view(run).clockKind, null);
  assert.equal(episode.view(oldRun()).clockKind, null);
});

test("현장 시간은 턴과 별개로 저장된다. 룰렛의 준비·회전·결과에서는 시간을 쓰거나 추첨하지 않는다", () => {
  const beat = episode.clockInterval, run = episode.begin();
  assert.equal(episode.elapse(run, beat), false);
  roll(run, "recall", 100);
  assert.ok(episode.elapse(run, beat - 1));
  const copy = files.decode(files.encode(run)).run;
  assert.equal(copy.clockMs, beat - 1);
  assert.ok(episode.elapse(copy, 1));
  assert.equal(episode.view(copy).fireAge, 3);
  assert.equal(copy.clockMs, 0);
  assert.match(episode.view(copy).description, /매캐한 냄새/);
  assert.equal(episode.elapse(copy, 10 * beat), false);
  assert.equal(episode.view(copy).automatic, "alarm");
  assert.equal(copy.turn, 0);
  assert.ok(episode.prepare(copy, "alarm"));
  assert.equal(episode.elapse(copy, 10 * beat), false);
  assert.deepEqual(files.decode(files.encode(copy)).run, copy);
  assert.ok(episode.act(copy, "alarm", () => 100));
  assert.equal(episode.elapse(copy, 10 * beat), false);
  assert.ok(episode.acknowledge(copy));
  assert.ok(episode.elapse(copy, beat * 4));
  assert.equal(episode.view(copy).scene, "dinner");
  assert.deepEqual(episode.view(copy).history.map(x => x.roll), [100, 100]);
  assert.ok(episode.elapse(copy, beat * 5));
  assert.equal(episode.view(copy).scene, "blocked");
  assert.equal(episode.view(copy).finished, false);
  assert.equal(copy.turn, 0);
  assert.deepEqual(files.decode(files.encode(copy)).run, copy);
});

test("시간이 차오른 상태로 판정을 열었다가 취소해도 남은 시간과 원판 비율을 유지한다", () => {
  const run = episode.begin("fire"), beat = episode.clockInterval;
  roll(run, "alarm", 1);
  assert.ok(episode.elapse(run, beat - 1200));
  assert.ok(episode.prepare(run, "notice"));
  const pending = files.decode(files.encode(run)).run;
  assert.equal(episode.elapse(pending, 60000), false);
  assert.deepEqual(episode.view(pending).pending.options.map(o => o.weight), [60, 30, 10]);
  assert.ok(episode.cancelCheck(pending));
  assert.ok(episode.elapse(pending, 1200));
  assert.equal(episode.view(pending).fireAge, 3);
  assert.equal(pending.clockMs, 0);
  for (const clockMs of [-1, beat, 1.5, null]) assert.equal(episode.restore({ ...pending, clockMs }), null);
  assert.equal(episode.act(pending, "elapse", never), false);
  const old = { ...run, version: 6, steps: [...run.steps, { action: "notice", roll: 1 }], pending: undefined, turn: 1 };
  delete old.clockMs;
  const previous = episode.restore(old);
  assert.equal(previous.version, 6);
  assert.equal(episode.elapse(previous, beat), false);
  assert.deepEqual(previous.steps, old.steps);
});

test("이전 저장의 켜진 팬은 지켜보면 발화한다. 같은 턴과 소화기를 가진 두 판도 대응 시간에 따라 진화 가능성이 달라진다", () => {
  const watching = { ...episode.begin(), version: 10 };
  roll(watching, "recall", 100);
  assert.ok(episode.act(watching, "kitchen", never));
  assert.ok(episode.elapse(watching, 2 * episode.clockInterval));
  assert.equal(episode.view(watching).automatic, null);
  assert.equal(episode.view(watching).scene, "panLid");
  assert.deepEqual(episode.view(watching).choices, ["coverPan", "cabinet", "leave"]);
  assert.match(episode.view(watching).description, /불꽃/);
  assert.equal(episode.act(watching, "switchOff", never), false);

  const early = episode.begin("fire");
  for (const action of ["alarm", "notice", "cabinet"]) roll(early, action, 1);
  const late = episode.restore(early);
  assert.equal(episode.view(early).chances.control[0].weight, 65);
  assert.ok(episode.elapse(late, episode.clockInterval));
  assert.equal(late.turn, early.turn);
  assert.equal(episode.view(late).chances.control[0].weight, 40);
  assert.ok(episode.elapse(late, episode.clockInterval));
  assert.equal(episode.view(late).response, "hoodVisible");
  assert.deepEqual(episode.view(late).choices, ["leave"]);
});

test("인덕션을 제때 떠올리면 이미 붙은 불에 바로 대응한다. 진화에 실패하면 불길과 현관 시야가 달라진다", () => {
  const run = episode.begin();
  roll(run, "recall", 1);
  assert.ok(episode.act(run, "turnToPan", never));
  const earliest = episode.view(run);
  assert.match(earliest.description, /불꽃.*뚜껑.*문턱/);
  assert.deepEqual(earliest.choices, ["coverPan", "cabinet", "leave"]);
  assert.ok(episode.prepare(run, "coverPan"));
  const pending = files.decode(files.encode(run)).run;
  assert.equal(episode.elapse(pending, episode.clockInterval), false);
  assert.ok(episode.cancelCheck(pending));
  const success = rollCopy(pending, "coverPan", 1);
  assert.equal(episode.view(success).endingTitle, "초기 진화");
  assert.equal(episode.view(success).scene, "lidOn");
  assert.match(episode.view(success).description, /엄마/);
  assert.deepEqual(episode.view(success).choices, []);
  const growing = rollCopy(pending, "coverPan", 100);
  assert.equal(episode.view(growing).scene, "hood");
  assert.deepEqual(episode.view(growing).choices, ["leave"]);
  assert.ok(episode.elapse(growing, 2 * episode.clockInterval));
  assert.deepEqual(episode.view(growing).choices, ["checkEntry", "shelter"]);
  assert.ok(episode.elapse(growing, 2 * episode.clockInterval));
  assert.deepEqual(episode.view(growing).choices, ["shelter"]);
});

test("403호 위치 신고는 대피와 별개이고 기침에 말이 막혀도 문자를 보내거나 구조를 기다릴 수 있다", () => {
  const early = episode.begin("fire");
  roll(early, "alarm", 1);
  assert.ok(episode.act(early, "leave", never));
  assert.equal(episode.view(early).endingTitle, "세대 밖 대피");
  assert.equal(episode.view(early).contact, null);
  assert.ok(episode.act(early, "call119", never));
  assert.equal(episode.view(early).contact, "voice");
  assert.match(episode.view(early).description, /403호.*밖/);
  const late = episode.begin("fire");
  roll(late, "alarm", 1);
  assert.ok(episode.elapse(late, 6 * episode.clockInterval));
  const corridor = rollCopy(late, "checkEntry", 1);
  assert.ok(episode.act(corridor, "leave", never));
  assert.ok(episode.prepare(corridor, "call119"));
  assert.ok(episode.cancelCheck(corridor));
  roll(corridor, "call119", 100);
  assert.deepEqual(episode.view(corridor).choices, ["text119"]);
  assert.ok(episode.act(corridor, "text119", never));
  assert.equal(episode.view(corridor).endingTitle, "세대 밖 대피");
  assert.match(episode.view(corridor).description, /문자.*밖/);

  assert.ok(episode.act(late, "shelter", never));
  assert.deepEqual(episode.view(late).choices, ["call119", "signal", "wait"]);
  const spoken = rollCopy(late, "call119", 1);
  const stalled = rollCopy(late, "call119", 100);
  const waitingChance = record => episode.view(record).chances.wait[0].weight;
  assert.ok(waitingChance(spoken) > waitingChance(stalled));
  const saved = files.decode(files.encode(stalled)).run;
  assert.deepEqual(episode.view(saved).choices, ["text119", "signal", "wait"]);
  assert.ok(episode.act(saved, "text119", never));
  assert.equal(waitingChance(saved), waitingChance(spoken));
  assert.match(episode.view(saved).description, /문자.*대피공간/);
  assert.ok(episode.act(stalled, "signal", never));
  assert.ok(waitingChance(stalled) > waitingChance(late));
  roll(stalled, "wait", 100);
  assert.equal(episode.view(stalled).response, "delayed");
  assert.ok(episode.act(stalled, "text119", never));
  assert.equal(episode.view(stalled).response, "delayed");
  assert.equal(episode.view(rollCopy(stalled, "seal", 1)).endingTitle, "구조대와 탈출");
  assert.equal(episode.view(rollCopy(stalled, "wait", 100)).endingTitle, "미탈출");
  assert.equal(episode.view(rollCopy(late, "wait", 1)).endingTitle, "구조대와 탈출");
});

test("이미 신고한 8판 기록은 그대로 재생하고 진화 후 신고만 남은 8판은 결말로 이어진다", () => {
  const old = { ...episode.begin("fire"), version: 8 };
  for (const action of ["alarm", "notice", "cabinet", "control"]) roll(old, action, 1);
  const updated = files.decode(files.encode(old)).run;
  assert.equal(episode.view(updated).endingTitle, "초기 진화");
  assert.deepEqual(updated.steps, old.steps);
  assert.deepEqual(episode.view(old).choices, ["report"]);
  assert.ok(episode.act(old, "report", never));
  assert.deepEqual(files.decode(files.encode(old)).run, old);
  const previous = { ...episode.begin("fire"), version: 8 };
  roll(previous, "alarm", 1);
  episode.elapse(previous, 8 * episode.clockInterval);
  assert.ok(episode.act(previous, "shelter", never));
  assert.ok(episode.act(previous, "call119", never));
  assert.deepEqual(files.decode(files.encode(previous)).run, previous);
  assert.equal(episode.view(rollCopy(previous, "wait", 45)).endingTitle, "구조대와 탈출");
});
