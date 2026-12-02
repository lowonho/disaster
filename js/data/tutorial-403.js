(() => {
  "use strict";

  const id = "apartment-403";
  const version = 7;
  const clockInterval = 14000;
  const fire = { pan: 2, smoke: 5, hood: 6, doorway: 8, blocked: 10 };
  const asset = "assets/scenes/tutorial-403/";
  const scenes = {
    dinner: ["dinner.webp", "저녁 식탁 위 무늬 접시에 노릇한 만두가 놓여 있다. 접시 옆에는 젓가락이 있다."],
    phone: ["phone.webp", "만두 접시 옆 휴대폰에서 작은 고양이가 상자에 앞발을 뻗고 있다."],
    hob: ["hob-on.webp", "조리대의 검은 팬에 기름이 조금 남아 있고, 인덕션 화력 표시가 켜져 있다."],
    quiet: ["room-quiet.webp", "식탁 왼쪽에 조리대가 있고 안쪽 타일 현관까지 바닥이 트여 있다."],
    smoke: ["room-smoke.webp", "왼쪽 주방 후드 아래로 가느다란 연기가 올라온다. 현관 쪽은 맑다."],
    fire: ["living-room.webp", "왼쪽 인덕션의 프라이팬 안에서 불꽃이 올라온다. 현관까지 가는 길이 보인다."],
    layer: ["ceiling-smoke.webp", "주방 윗장을 가린 회색 연기가 천장등 쪽으로 뻗는다. 현관까지 바닥이 보인다."],
    hood: ["hood-fire.webp", "왼쪽 조리대 위 후드의 아랫면에도 불꽃이 붙었다. 오른쪽 현관까지 길이 트여 있다."],
    entryHaze: ["entry-haze.webp", "후드에서 길게 뻗은 회색 연기가 현관 손잡이 앞을 지난다. 가까운 쪽 타일은 보인다."],
    corridor: ["corridor.webp", "공용 복도 오른쪽 벽에 403호와 402호 문이 나란히 있고 왼쪽에는 바깥 난간이 있다."],
    blocked: ["entry-smoke.webp", "주방 윗장에 불꽃이 보인다. 현관문 손잡이와 신발이 짙은 연기에 가려졌다."],
    contained: ["pan-controlled.webp", "프라이팬 안을 흰 소화약제가 덮었다. 불꽃이 사라졌고 현관 앞까지 길이 보인다."],
    refuge: ["../fire-home/refuge.webp", "작은 대피공간에 방화문과 바깥을 향한 창이 있다."],
    refugeSmoke: ["refuge-smoke.webp", "닫힌 대피공간 방화문 아래로 가느다란 회색 연기가 스며든다. 무릎에 겉옷이 놓여 있다."]
  };
  const actions = {
    recall: { title: "뭘 잊었더라?", label: "잠깐 떠올려 본다", icon: "clock", cost: 0 },
    kitchen: { title: "주방에서 무엇이 보이는가", label: "주방에 가 본다", icon: "eye", cost: 1 },
    eat: { label: "만두를 한 입 더 먹는다", icon: "meal", cost: 1 },
    phone: { label: "휴대폰을 본다", icon: "screen", cost: 1 },
    video: { label: "영상을 마저 본다", icon: "play", cost: 3 },
    comments: { label: "댓글을 읽는다", icon: "screen", cost: 2 },
    reply: { label: "답글을 쓴다", icon: "screen", cost: 2 },
    lookUp: { title: "고개를 들자 무엇이 보이는가", label: "고개를 든다", icon: "eye", cost: 1 },
    switchOff: { label: "인덕션을 끈다", icon: "power", cost: 1 },
    alarm:   { title: "화재경보기가 울리는가", cost: 0 },
    notice:  { title: "식탁에서 무엇이 보이는가", label: "식탁에서 주방을 본다", icon: "eye", cost: 1 },
    egress:  { title: "나서는 길에 무엇이 보이는가", label: "주방을 보며 나간다", icon: "door", cost: 1 },
    inspect: { title: "불이 난 곳을 찾을 수 있는가", label: "주방을 더 살핀다", icon: "eye", cost: 1 },
    cabinet: { title: "수납장에 소화기가 있는가", label: "소화기를 찾는다", icon: "bag", cost: 1 },
    spread:  { title: "그사이 주방은 어떻게 변했는가", cost: 0 },
    control: { title: "팬 안의 불길이 잡히는가", label: "초기 진화를 시도한다", icon: "shield", cost: 1 },
    leave:   { label: "현관으로 나간다", icon: "door", cost: 1 },
    exit403: { title: "현관까지 빠져나갈 수 있을까?", label: "현관으로 향한다", icon: "door", cost: 1 },
    checkEntry: { title: "현관 쪽 길은 어떤가?", label: "현관 쪽을 살핀다", icon: "eye", cost: 1 },
    report:  { label: "밖에서 119에 알린다", icon: "door", cost: 1 },
    shelter: { label: "대피공간으로 간다", icon: "shield", cost: 1 },
    call119: { label: "119에 위치를 알린다", icon: "pin", cost: 1 },
    signal:  { label: "창 너머로 불빛을 보낸다", icon: "lamp", cost: 1 },
    wait:    { title: "구조대가 제때 닿을까?", label: "구조대를 기다린다", icon: "clock", cost: 1 },
    seal:    { title: "문틈을 막고 구조 때까지 버틸 수 있을까?", label: "문틈을 막고 기다린다", icon: "shield", cost: 2 }
  };
  const outcomes = {
    remembered: ["기억이 떠오름", "만두를 접시에 옮기고는 전원 버튼을 누르지 않고 식탁으로 왔다."],
    blank: ["아무 생각 없음", "잠깐 젓가락을 멈춘다. 딱히 떠오르는 게 없다."],
    ringing: ["경보 울림", "천장의 화재경보기가 울린다."],
    silent: ["경보 없음", "천장은 조용하다. 주방 쪽에서 탄 냄새가 난다."],
    fire: ["불꽃 발견", "왼쪽 인덕션 위, 프라이팬 안에서 불꽃이 올라온다."],
    smoke: ["연기만 보임", "후드 아래로 회색 연기가 올라간다. 불꽃은 보이지 않는다."],
    smell: ["냄새만 남", "기름 타는 냄새가 난다. 식탁에서는 연기나 불꽃이 보이지 않는다."],
    k: ["주방용 소화기", "현관 옆 수납장에 소화기가 있다. 표지에 ‘K급 · 주방 화재용’이라고 쓰여 있다."],
    general: ["일반 소화기", "수납장에 분말소화기가 있다. 표지에 ‘ABC’라고 쓰여 있다."],
    empty: ["소화기 없음", "수납장 안에는 접힌 장바구니와 빈 종이 상자만 있다."],
    local: ["천장은 맑음", "주방과 현관 사이의 공기는 맑다."],
    layer: ["천장으로 번진 연기", "윗장 모서리가 흐려진다. 회색 연기가 식탁 위 천장등까지 번진다. 현관 앞은 맑다."],
    hood: ["후드에 옮겨붙은 불", "팬 위로 솟은 불꽃이 후드 아랫면에 붙었다. 현관까지의 바닥은 트여 있다."],
    out: ["불꽃이 사라짐", "팬 위로 오르던 불꽃이 사라졌다. 주방에 탄 냄새가 남아 있다."],
    smaller: ["불씨가 남음", "불길이 잠시 낮아졌다. 팬 가장자리에 불꽃이 남아 있다."],
    growing: ["불길이 커짐", "팬 가장자리를 따라 불길이 다시 치솟는다. 현관까지 가는 길은 트여 있다."],
    clearExit: ["복도로 대피", "현관 앞 타일이 끝까지 보인다. 복도로 나와 등 뒤의 문을 닫고 이웃에게 불이 났다고 알린다."],
    entryOpen: ["현관까지 길이 보임", "연기가 위로 걷힌다. 문손잡이와 그 아래 신발, 문턱까지 이어진 타일이 선명하다."],
    cutOff: ["현관 통과 불가", "주방 윗장에 불꽃이 번쩍인다. 손잡이가 연기 속으로 사라지고 얼굴에 열기가 닿는다. 현관 앞에서 발을 돌린다."],
    reached: ["구조대 도착", "방화문 너머에서 403호를 부른다. 문이 열리고 공기호흡기를 쓴 소방대원이 손을 내민다."],
    delayed: ["진입 지연", "전화 너머로 대원이 다른 쪽에서 접근한다는 말이 들린다. 문틀 아래로 가느다란 연기가 스며든다."],
    overcome: ["구조 전 의식 소실", "문 아래로 들어오는 연기가 짙어진다. 전화기 너머에서 나를 부르는 소리가 차츰 멀어진다."]
  };

  const supper = {
    dinner: { scene: "dinner", line: "만두를 한 입 베어 문다. 바삭하고 속은 아직 뜨겁다. 다음 만두를 집으려는데… 뭔가 잊은 것 같다.", choices: ["recall"] },
    remembered: { scene: "dinner", line: "인덕션 안 껐다! 만두만 접시에 담고 그냥 돌아왔다.", choices: ["switchOff"] },
    blank: { scene: "dinner", line: "딱히 떠오르는 건 없다. 접시에 아직 만두가 남아 있다.", choices: ["kitchen", "eat"] },
    odor: { scene: "dinner", line: "만두를 하나 더 집는다. 방금까지 고소했는데, 주방 쪽에서 조금 매캐한 냄새가 난다.", choices: ["kitchen", "eat"] },
    phone: { scene: "phone", line: "휴대폰에서 짧은 영상이 재생된다. 고양이가 상자 안에 앞발을 밀어 넣는다.", choices: ["lookUp", "video"] },
    video: { scene: "phone", line: "고양이가 상자째 옆으로 넘어진다. 영상 끝에 댓글 몇 줄이 올라온다.", choices: ["lookUp", "comments"] },
    comments: { scene: "phone", line: "댓글을 내리던 손끝이 멎는다. 눈이 따갑고 입안에 쓴맛이 돈다.", choices: ["lookUp", "reply"] },
    stove: { scene: "hob", line: "팬에 남은 기름이 잔잔히 일렁인다. 인덕션 화력 표시가 아직 켜져 있다.", choices: ["switchOff"] },
    peaceful: { scene: "dinner", line: "전원을 끄고 식탁에 돌아온다. 아까 베어 문 만두가 아직 따뜻하다. 남은 만두를 마저 먹는다.", choices: [] }
  };

  const response = {
    hoodVisible: { scene: "hood", line: "팬 위를 벗어난 불꽃이 후드 아랫면을 핥는다. 오른쪽에는 현관까지 환한 타일 바닥이 이어진다.", choices: ["leave"] },
    entryHaze: { scene: "entryHaze", line: "후드 밑에서 솟은 연기가 현관문 앞을 지난다. 가까운 쪽 타일은 보이는데 손잡이는 보였다 가려졌다 한다.", choices: ["checkEntry", "shelter"] },
    entryOpen: { scene: "hood", line: outcomes.entryOpen[1], choices: ["leave"] },
    contained: { scene: "contained", line: "소화약제가 팬을 덮었다. 불꽃이 다시 솟지 않는다. 현관까지 트인 바닥이 보인다.", choices: ["report"] },
    reported: { scene: "corridor", ending: "초기 진화", line: "문을 닫고 밖에서 119에 주방 화재와 소화기 사용을 알렸다. 도착한 소방대원이 남은 불씨를 확인한다." },
    escaped: { scene: "corridor", ending: "세대 밖 대피", line: "문을 열자 연기 없는 4층 복도가 보인다. 밖으로 나와 문을 닫고 이웃에게 403호 상황을 알린다. 계단 쪽으로 가며 119에 신고한다." },
    blocked: { scene: "blocked", line: "현관문이 연기에 잠겼다. 등 뒤 거실을 지나 발코니 대피공간으로 가는 길은 보인다.", choices: ["shelter"] },
    refuge: { scene: "refuge", line: "거실 발코니 끝의 대피공간으로 들어와 방화문을 닫는다. 주머니에서 휴대폰을 꺼낸다.", choices: ["call119"] },
    waiting: { scene: "refuge", line: "“해솔아파트 102동 403호, 거실 발코니 대피공간에 혼자 있어요.” 119가 위치를 되짚어 준다. 창 아래로 비상등이 비친다.", choices: ["wait", "signal"] },
    delayed: { scene: "refugeSmoke", line: outcomes.delayed[1] + " 벗어 둔 겉옷이 무릎 위에 있다.", choices: ["wait", "seal"] },
    rescued: { scene: "corridor", ending: "구조대와 탈출", line: "대원의 손을 잡고 대피공간을 나왔다. 문을 지나자 4층 난간과 계단이 보인다. 대원이 곁에서 보조를 맞춘다." },
    lost: { scene: "refugeSmoke", ending: "미탈출", line: outcomes.overcome[1] }
  };

  // Widths are game balance. Each row is also used to paint the wheel and replay a save.
  function distribution(action, state) {
    switch (action) {
      case "lookUp":
      case "kitchen":
        return state.version >= 7 && state.fireAge >= fire.pan && state.fireAge < fire.hood
          ? distribution("notice", state) : [];
      case "recall": return [["remembered", 50], ["blank", 50]];
      case "checkEntry": return state.version >= 7 && state.fireAge > fire.doorway
        ? [["entryOpen", 10], ["cutOff", 90]] : [["entryOpen", 30], ["cutOff", 70]];
      // Kept for replaying an exit that was already rolled in version 5.
      case "exit403": {
        let clear = 92;
        if (state.control === "growing" || state.spread === "hood") clear = 30;
        else if (state.spread === "layer") clear = 55;
        else if (state.turn - state.fireStartTurn >= 2) clear = 75;
        return [["clearExit", clear], ["cutOff", 100 - clear]];
      }
      case "seal": return state.signaled ? [["reached", 98], ["overcome", 2]] : [["reached", 90], ["overcome", 10]];
      case "wait": {
        const late = state.response === "delayed";
        const chance = late ? (state.signaled ? 95 : 75) : (state.signaled ? 70 : 45);
        return [["reached", chance], [late ? "overcome" : "delayed", 100 - chance]];
      }
      case "alarm": return [["ringing", 65], ["silent", 35]];
      case "notice":
        if (state.version >= 7 && state.fireAge + actions.notice.cost >= fire.smoke) return [["fire", 80], ["smoke", 20]];
        return state.alarm === "ringing"
          ? [["fire", 60], ["smoke", 30], ["smell", 10]]
          : [["fire", 30], ["smoke", 45], ["smell", 25]];
      case "egress":
        if (state.spread === "layer") return [["fire", 25], ["smoke", 75]];
        return state.alarm === "ringing"
          ? [["fire", 35], ["smoke", 45], ["smell", 20]]
          : [["fire", 15], ["smoke", 40], ["smell", 45]];
      case "inspect": return state.evidence === "smoke"
        ? [["fire", 80], ["smoke", 20]]
        : [["fire", 50], ["smoke", 35], ["smell", 15]];
      case "cabinet": return state.version >= 5 ? [["k", 60], ["general", 25], ["empty", 15]] : [["k", 25], ["general", 40], ["empty", 35]];
      case "spread": return [["local", 55], ["layer", 35], ["hood", 10]];
      case "control": return (state.version >= 7 ? state.fireAge <= 4 : state.turn - state.fireStartTurn === (state.version === 2 ? 1 : 2))
        ? [["out", 65], ["smaller", 25], ["growing", 10]]
        : [["out", 40], ["smaller", 35], ["growing", 25]];
      default: return [];
    }
  }

  function begin(start) {
    const run = { id, version, turn: 0, steps: [], review: false, clockMs: 0 };
    if (start === "fire") run.start = start;
    return run;
  }

  function initial(version, start) {
    const finished = version === 1;
    return { version, turn: Number(finished), finished, meal: version >= 4 && start !== "fire" ? "dinner" : null, fireStartTurn: 0,
      fireAge: start === "fire" ? fire.pan : 0, response: null, signaled: false,
      alarm: null, evidence: null, gear: null, spread: null,
      control: null, inspected: false, history: [] };
  }

  function available(state) {
    if (state.finished) return [];
    if (state.version >= 7 && state.fireAge >= fire.pan && !state.alarm) return ["alarm"];
    if (state.version >= 7 && (state.meal === "blank" || state.meal === "odor")) return ["kitchen", "eat", "phone"];
    if (state.meal) return [...supper[state.meal].choices];
    if (state.response) return response[state.response].choices.filter(key => key !== "signal" || !state.signaled);
    if (!state.alarm) return ["alarm"];
    const exit = state.version === 5 ? "exit403" : "leave";
    if (!state.evidence) return state.version === 2 ? ["notice"] : ["notice", state.version >= 5 ? exit : "egress"];
    if (state.version >= 3 && state.turn - state.fireStartTurn >= 2 && !state.spread) return ["spread"];
    if (state.spread === "hood" || state.spread === "layer") {
      if (state.version >= 5) return [exit, "shelter"];
      return state.spread === "layer" && state.evidence !== "fire" ? ["egress", "leave"] : ["leave"];
    }
    const choices = [];
    if (state.evidence !== "fire" && !state.inspected) choices.push("inspect");
    if (!state.gear) choices.push("cabinet");
    if (state.evidence === "fire" && state.gear === "k" && !state.control) choices.push("control");
    choices.push(exit);
    if (state.version >= 5 && state.control === "growing") choices.push("shelter");
    return choices;
  }

  function holdingPhone(state) {
    return supper[state.meal]?.scene === "phone";
  }

  // Fire advances independently of where the player is looking. The doorway stays
  // usable while its floor and handle can be seen. A closed refuge has its own sequence.
  function advanceFire(state, beats, turn) {
    const before = state.fireAge;
    state.fireAge = Math.min(fire.blocked, before + beats);
    if (before < fire.pan && state.fireAge >= fire.pan) {
      state.fireStartTurn = turn;
      if (state.meal === "stove") {
        state.meal = null;
        state.evidence = "fire";
      }
    }
    if (state.meal && state.fireAge < fire.doorway) return;
    if (state.meal) {
      state.meal = null;
      state.coughed = true;
    }
    if (state.fireAge >= fire.hood) {
      state.evidence = "fire";
      state.spread = "hood";
      state.response = state.fireAge >= fire.blocked ? "blocked" : state.fireAge >= fire.doorway ? "entryHaze" : "hoodVisible";
    } else if (state.fireAge >= fire.smoke && state.evidence !== "fire") {
      state.evidence = "smoke";
    }
  }

  function fireExposed(state) {
    return state.version >= 7 && !state.finished && !["dinner", "remembered", "peaceful"].includes(state.meal) &&
      (!state.response || state.response === "hoodVisible" || state.response === "entryHaze");
  }

  function fieldClockRuns(state) {
    if (!fireExposed(state)) return false;
    const choices = available(state);
    return !choices.includes("alarm") && !choices.includes("spread");
  }

  function sceneLine(action, key, state) {
    if (action === "alarm" && holdingPhone(state)) return key === "silent"
      ? "휴대폰에서 고양이가 종이 상자를 긁는 소리만 들린다."
      : "영상 소리 위로 천장의 날카로운 경보음이 겹친다. 식탁에서 고개를 든다.";
    if (state.version >= 6 && (key === "hood" || key === "growing")) {
      const fire = key === "hood" ? "불꽃이 후드 아랫면에 붙었다." : "불꽃이 다시 솟구쳐 후드 아래까지 닿는다.";
      return fire + " 현관문 앞을 지나는 연기에 손잡이가 보였다 가려졌다 한다.";
    }
    if (action === "checkEntry" && key === "cutOff") return "연기가 문 아래까지 내려앉는다. 조금 전 보이던 신발과 타일마저 가려졌다.";
    if (state.version >= 5 && key === "hood") return "팬에서 솟은 불꽃이 후드 아랫면을 훑는다. 현관 타일에 주황빛이 어른거린다.";
    if (state.version >= 5 && key === "layer") return "회색 연기가 윗장을 가리고 식탁 위 천장등까지 번진다. 현관 앞 타일은 아직 보인다.";
    if (action === "seal") return key === "reached"
      ? "겉옷을 문 아래에 눌러 대자 연기가 옅어진다. 잠시 뒤 대원이 문을 열고 내 이름을 부른다."
      : "겉옷으로 막은 틈 위로 연기가 새어 든다. 전화기를 쥔 손에 힘이 풀린다.";
    if (state.version >= 5 && key === "growing") return "불꽃이 팬 위로 치솟는다. 현관 쪽 천장을 따라 검은 연기가 밀려간다.";
    if (state.version >= 5 && key === "k") return "수납장 맨 앞에 ‘K급 · 주방 화재용’이라고 쓰인 소화기가 있다. 손잡이를 쥔다.";
    if (action === "spread" && key === "local") {
      if (state.evidence === "fire") return "불꽃은 아직 팬 안에서만 일렁인다. 후드 밖 천장은 환하다.";
      if (state.evidence === "smoke") return "연기는 여전히 후드 바로 아래에서 가늘게 올라간다. 식탁 위 천장은 맑다.";
      return "탄 냄새가 여전히 왼쪽에서 난다. 식탁 위 천장에는 연기가 보이지 않는다.";
    }
    if (action === "egress") {
      if (key === "fire") return "냉장고 옆을 지나는 순간 팬 안의 불꽃이 눈에 들어온다. 현관을 넘어선다.";
      if (key === "smoke") return "현관을 넘기 직전, 고개를 돌리자 조리대 위로 회색 연기가 보인다.";
      return "타일 현관을 지나 복도로 나온다. 주방 쪽의 탄 냄새만 따라 나온다.";
    }
    if (action === "inspect" && key === "smell") return "조리대에서 기름 타는 냄새가 더 짙다. 어디서 나는지는 보이지 않는다.";
    return outcomes[key][1];
  }

  function checkTitle(action, state) {
    return action === "alarm" && holdingPhone(state) ? "휴대폰 너머로 무슨 소리가 들릴까?" : actions[action].title;
  }

  function checkOptions(weights, action, state) {
    let end = 0;
    return weights.map(([key, weight]) => {
      end += weight;
      const label = action === "alarm" && holdingPhone(state)
        ? (key === "silent" ? "영상 소리만" : "천장의 경보음") : outcomes[key][0];
      return { key, weight, end, label };
    });
  }

  function beforeRoll(action, state) {
    if (action === "recall") return "만두를 접시에 옮기던 순간부터 찬찬히 되짚어 본다.";
    if (action === "control") return "불꽃은 팬 안에 머물러 있다. 손에는 주방용 소화기가 있고 등 뒤로 물러설 자리가 있다.";
    if (action === "exit403") {
      if (state.spread === "hood" || state.control === "growing") return "불꽃이 팬 높이를 넘어섰다. 현관 쪽 천장 아래로 연기가 빠르게 밀려간다.";
      if (state.spread === "layer") return "주방에서 번진 연기가 천장등을 덮었다. 현관 아래쪽으로 타일이 조금 보인다.";
      return "식탁에서 현관 쪽 타일이 보인다. 그사이 주방 쪽에서 열기가 밀려온다.";
    }
    return observe(state);
  }

  function apply(state, step) {
    const { action, roll } = step;
    if (action === "elapse") {
      if (roll !== undefined || !fieldClockRuns(state)) return false;
      advanceFire(state, 1, state.turn);
      return true;
    }
    if (!available(state).includes(action)) return false;
    const exposed = fireExposed(state);
    let minimumAge = 0;
    const weights = distribution(action, state);
    const cost = action === "notice" && state.version === 2 ? 0 : actions[action].cost;
    if (weights.length) {
      if (!Number.isInteger(roll) || roll < 1 || roll > 100) return false;
      const title = checkTitle(action, state);
      const options = checkOptions(weights, action, state);
      const result = options.find(option => roll <= option.end);
      const key = result.key;
      let description = sceneLine(action, key, state);
      const lateAlarm = action === "spread" && key === "layer" && state.alarm === "silent";
      if (action === "recall") state.meal = key;
      if (action === "alarm") {
        state.alarm = key;
        if (state.version >= 7 && key === "ringing") state.meal = null;
      }
      if (action === "lookUp" || action === "kitchen") {
        state.meal = null;
        state.evidence = key;
      }
      if (action === "notice" || action === "inspect" || action === "egress") state.evidence = key;
      if (action === "inspect") state.inspected = true;
      if (action === "cabinet") state.gear = key;
      if (action === "control") {
        state.control = key;
        if (state.version >= 5 && key === "out") state.response = "contained";
        if (state.version >= 6 && key === "growing") state.response = "entryHaze";
        if (key === "growing") minimumAge = fire.doorway;
      }
      if (action === "checkEntry") state.response = key === "entryOpen" ? "entryOpen" : "blocked";
      if (action === "exit403") {
        state.response = key === "cutOff" ? "blocked" : "escaped";
        if (key === "cutOff") state.evidence = "fire";
      }
      if (action === "wait" || action === "seal") state.response = { reached: "rescued", delayed: "delayed", overcome: "lost" }[key];
      if (action === "spread") {
        state.spread = key;
        if (key === "hood") state.evidence = "fire";
        if (state.version >= 6 && key === "hood") state.response = "entryHaze";
        if (key === "hood") minimumAge = fire.doorway;
        if (key === "layer") minimumAge = fire.smoke;
        if (key === "layer" && state.evidence !== "fire") state.evidence = "smoke";
        if (lateAlarm) {
          state.alarm = "ringing";
          description += " 그때 천장 경보기가 울리기 시작한다.";
        }
      }
      if (action === "egress") state.finished = true;
      const revealedLabel = key === "remembered" ? "인덕션 안 껐다!" : result.label;
      state.history.push({ action, title, roll, options, result, revealedLabel, description, cost, lateAlarm,
        turn: state.turn + cost });
    } else {
      if (roll !== undefined) return false;
      switch (action) {
        case "lookUp":
        case "kitchen": state.meal = state.fireAge < fire.pan ? "stove" : null; break;
        case "phone": case "video": case "comments": state.meal = action; break;
        case "reply": break; // The room interrupts the reply as time advances below.
        case "eat":
          if (state.meal === "blank") state.meal = "odor";
          else {
            state.meal = null;
            if (state.version < 7) state.fireStartTurn = state.turn + cost;
          }
          break;
        case "switchOff": state.meal = "peaceful"; state.finished = true; break;
        case "leave":
          state.finished = true;
          if (state.version >= 6) state.response = "escaped";
          break;
        case "report": state.response = "reported"; break;
        case "shelter": state.response = "refuge"; break;
        case "call119": state.response = "waiting"; break;
        case "signal": state.signaled = true; break;
      }
    }
    if (response[state.response]?.ending) state.finished = true;
    state.turn += cost;
    // Stepping up to a still-lit hob reveals it before time is charged. The
    // player can turn it off immediately, or linger on that same field screen.
    if (exposed && fireExposed(state) && state.meal !== "stove") advanceFire(state, Math.max(cost, minimumAge - state.fireAge), state.turn);
    return true;
  }

  function replay(run) {
    const state = initial(run.version, run.start);
    for (const step of run.steps || []) {
      if (!step || !apply(state, step)) return null;
    }
    return state;
  }

  function restore(saved) {
    if (saved?.id !== id) return null;
    if (saved.version === 1) {
      if (saved.turn === 0) return begin();
      return saved.turn === 1 ? { id, version: 1, turn: 1 } : null;
    }
    const maxSteps = { 2: 6, 3: 7, 4: 10, 5: 16, 6: 16, 7: 32 };
    if (!Number.isInteger(saved.version) || !Object.hasOwn(maxSteps, saved.version) || !Array.isArray(saved.steps) ||
        saved.steps.length > maxSteps[saved.version] || typeof saved.review !== "boolean") return null;
    if (saved.start !== undefined && (saved.version < 5 || saved.start !== "fire")) return null;
    if (saved.version === 7 && (!Number.isInteger(saved.clockMs) || saved.clockMs < 0 || saved.clockMs >= clockInterval)) return null;
    const state = replay(saved);
    if (!state || state.turn !== saved.turn || (saved.review && saved.steps.at(-1)?.roll === undefined)) return null;
    if (saved.pending !== undefined && (saved.review || !available(state).includes(saved.pending) || !distribution(saved.pending, state).length)) return null;
    const steps = saved.steps.map(({ action, roll }) => roll === undefined ? { action } : { action, roll });
    const run = { id, version: saved.version, turn: state.turn, steps, review: saved.review };
    if (run.version === 7) run.clockMs = saved.clockMs;
    if (saved.start) run.start = saved.start;
    if (saved.pending) run.pending = saved.pending;
    // A rolled v5 exit already decided a route. An unrolled preview is still a choice.
    if (run.version === 5 && !steps.some(step => step.action === "exit403")) {
      run.version = 6;
      if (run.pending === "exit403") {
        delete run.pending;
        if (available(replay(run)).includes("checkEntry")) run.pending = "checkEntry";
      }
    }
    // An older game whose fire has already developed retains its original rules and rolls.
    if (run.version === 6 && steps.every(step => ["recall", "eat", "alarm"].includes(step.action)) &&
        !(run.start !== "fire" && steps.some(step => step.action === "alarm"))) {
      return restore({ ...run, version, clockMs: 0 });
    }
    return run;
  }

  function corridorLine(state) {
    if (state.version < 3) return "등 뒤에서 403호 현관문이 닫힌다. 왼쪽 난간 너머로 저녁 바람이 들어온다.";
    if (state.spread === "hood") return "“403호에 불이 났어요! 주방 후드까지 번졌어요!” 복도에 외침이 울리고 등 뒤로 문이 닫힌다.";
    if (state.control === "out") return "403호 문을 닫는다. 마지막으로 돌아본 팬 위에는 불꽃이 보이지 않았다. 복도에서 주방에 불이 났다고 알린다.";
    if (state.control === "smaller" || state.control === "growing") return "“403호 주방에 아직 불꽃이 있어요!” 등 뒤에서 문이 닫힌다.";
    if (state.evidence === "fire") return "“403호예요! 주방 프라이팬에 불이 났어요!” 등 뒤에서 현관문이 닫힌다.";
    if (state.evidence === "smoke") return "“403호 주방에서 연기가 나요!” 복도로 목소리가 퍼진다. 등 뒤에서 문이 닫힌다.";
    return "등 뒤에서 현관문이 닫힌다. “403호 주방에서 탄 냄새가 나요!” 목소리가 난간을 따라 울린다.";
  }

  function observe(state) {
    if (holdingPhone(state)) {
      if (state.fireAge >= fire.hood) return "휴대폰 화면이 눈물에 번져 보인다. 숨을 들이쉴 때마다 목 안쪽이 따갑다.";
      if (state.fireAge >= fire.pan) return supper[state.meal].line + " 코끝에 탄 냄새가 걸린다.";
    }
    if ((state.meal === "blank" || state.meal === "odor") && state.fireAge >= fire.hood) return "접시 무늬가 눈물에 번진다. 젓가락을 내려놓자 기침이 터진다.";
    if (state.version >= 7 && state.meal === "blank" && state.fireAge > 0) return "접시 옆에 휴대폰이 놓여 있다. 고소한 만두 냄새 사이로 매캐한 냄새가 섞여 든다.";
    if (state.meal === "odor" && state.fireAge >= fire.pan) return "젓가락 끝에 기름이 반짝인다. 코끝에 매캐한 냄새가 더 짙게 남는다.";
    if (state.meal) return supper[state.meal].line;
    if (state.response) {
      if (state.response === "entryHaze" && state.fireAge > fire.doorway) return "현관 쪽 타일이 가까운 한 줄만 남았다. 연기 사이로 문손잡이 끝이 잠깐 비친다.";
      if (state.response === "entryHaze" && state.coughed) return "기침이 터져 고개를 든다. 후드에 불이 붙었다. 현관 손잡이가 연기 사이로 보였다 사라진다.";
      if (state.version >= 6 && state.response === "blocked") return "현관문과 그 앞 바닥이 연기에 잠겼다. 거실 반대편 발코니 대피공간까지는 바닥이 보인다.";
      if (state.signaled && state.response === "waiting") return "닫힌 창 안쪽에서 휴대폰 불빛을 보낸다. 아래쪽 대원이 고개를 들고 이쪽 창을 가리킨다.";
      if (state.signaled && state.response === "delayed") return "아래쪽 대원이 내 창을 가리키지만, 119는 진입이 늦어진다고 한다. 문 아래로 연기가 스민다. 무릎에 겉옷이 있다.";
      if (state.response === "lost") return state.history.at(-1).description;
      return response[state.response].line;
    }
    if (state.finished) return corridorLine(state);
    if (state.version >= 7 && state.fireAge === fire.smoke && state.spread !== "layer") return state.evidence === "fire"
      ? "팬 안에 불꽃이 남아 있다. 후드 밑에 고인 연기가 옆으로 길게 퍼진다. 현관 앞 바닥은 보인다."
      : "후드 아래에서 연기가 옆으로 밀려 나온다. 현관 앞 타일까지는 보인다.";
    if (state.version >= 7 && state.evidence === "fire" && !state.alarm) return "기름 위에 불꽃이 피어오른다. 숫자가 켜진 인덕션 위로 팬 가장자리가 일렁인다.";
    if (state.version >= 5 && !state.alarm) return "주방에서 기름 타는 냄새가 훅 끼친다. 젓가락을 내려놓는다.";
    if (!state.history.length) return "식탁에 막 튀긴 만두가 놓여 있다. 주방 쪽에서 탄 냄새가 난다.";
    const last = state.history.at(-1);
    if (state.version >= 7 && last.action === "alarm" && state.evidence === "fire") {
      const sound = state.alarm === "ringing" ? "천장에서 경보가 울린다." : "천장은 조용하다.";
      return sound + " 팬 안으로 불꽃이 번진다. 오른쪽 현관까지 바닥이 보인다.";
    }
    if (state.version === 4 && !state.alarm) return "젓가락을 내려놓는다. 주방에서 나던 냄새가 한층 더 매캐해졌다.";
    if (state.version >= 3 && last.action === "alarm") return last.description + " 식탁 오른쪽으로 현관까지 바닥이 트여 있다.";
    if (last.action === "cabinet") {
      const cue = { fire: "팬 안에 불꽃이 보인다.", smoke: "후드 아래에 연기가 걸려 있다.", smell: "주방에서 탄 냄새가 난다." };
      return last.description + " " + cue[state.evidence];
    }
    return last.description;
  }

  function view(run) {
    const state = replay(run);
    let scene = "quiet";
    if (state.meal) scene = supper[state.meal].scene;
    else if (state.response) scene = response[state.response].scene;
    else if (state.finished) scene = "corridor";
    else if (state.spread === "layer" || state.spread === "hood") scene = state.spread;
    else if (state.control !== "out" && ["fire", "smoke"].includes(state.evidence)) scene = state.evidence;
    const [file, alt] = scenes[scene];
    const allowed = available(state);
    const automatic = allowed.length === 1 && ["alarm", "notice", "spread"].includes(allowed[0]) ? allowed[0] : null;
    const choices = run.review || run.pending ? [] : allowed;
    const chances = {};
    for (const choice of choices) {
      chances[choice] = checkOptions(distribution(choice, state), choice, state).map(({ label, weight }) => ({ label, weight }));
    }
    const places = { dinner: "403호 식탁", phone: "403호 식탁", hob: "403호 주방", corridor: "4층 공용 복도", blocked: state.version < 6 ? "403호 현관 앞" : "403호 거실", refuge: "발코니 대피공간", refugeSmoke: "발코니 대피공간" };
    const pending = run.pending ? { action: run.pending, title: checkTitle(run.pending, state),
      cost: run.pending === "notice" && state.version === 2 ? 0 : actions[run.pending].cost,
      turn: state.turn, hint: beforeRoll(run.pending, state), options: checkOptions(distribution(run.pending, state), run.pending, state), cancelable: allowed.length > 1 } : null;
    return { ...state, scene, image: asset + file, alt, description: observe(state),
      place: places[scene] || "403호 거실", endingTitle: response[state.response]?.ending || (state.meal === "peaceful" ? "평화로운 저녁" : "튜토리얼 완료"),
      sound: asset + (scene === "corridor" ? "gallery.wav" : "kitchen.wav"),
      choices, chances, automatic, pending, clockRunning: !run.review && !run.pending && fieldClockRuns(state) };
  }

  function prepare(run, action) {
    if (!run || run.review || run.pending) return false;
    const state = replay(run);
    if (!state || !available(state).includes(action) || !distribution(action, state).length) return false;
    run.pending = action;
    return true;
  }

  function cancelCheck(run) {
    if (!run?.pending || !view(run).pending.cancelable) return false;
    delete run.pending;
    return true;
  }

  function act(run, action, draw = () => 1 + Math.floor(Math.random() * 100)) {
    if (!run || ![2, 3, 4, 5, 6, 7].includes(run.version) || run.review || (run.pending && run.pending !== action)) return false;
    const state = replay(run);
    if (!state || !available(state).includes(action)) return false;
    const step = { action };
    if (distribution(action, state).length) {
      if (run.version >= 5 && run.pending !== action) return false;
      step.roll = draw();
    }
    if (!apply(state, step)) return false;
    run.steps.push(step);
    delete run.pending;
    run.turn = state.turn;
    run.review = step.roll !== undefined;
    return true;
  }

  function acknowledge(run) {
    if (!run?.review) return false;
    run.review = false;
    return true;
  }

  function elapse(run, milliseconds) {
    if (run?.version !== 7 || run.review || run.pending || !Number.isSafeInteger(milliseconds) || milliseconds <= 0) return false;
    const state = replay(run);
    if (!state || !fieldClockRuns(state)) return false;
    let remaining = run.clockMs + milliseconds;
    while (remaining >= clockInterval && fieldClockRuns(state)) {
      advanceFire(state, 1, state.turn);
      run.steps.push({ action: "elapse" });
      remaining -= clockInterval;
    }
    run.clockMs = fieldClockRuns(state) ? remaining : 0;
    return true;
  }

  globalThis.Apartment403 = { id, version, clockInterval, actions, begin, restore, view, prepare, cancelCheck, act, acknowledge, elapse };
})();
