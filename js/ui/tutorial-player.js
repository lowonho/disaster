(() => {
  "use strict";

  const episode = globalThis.Apartment403;
  const storage = globalThis.DisasterStorage;
  const files = globalThis.DisasterSaveFile;
  const byId = id => document.getElementById(id);
  const title = byId("title-screen");
  const game = byId("game-screen");
  const art = globalThis.DisasterArt;
  const check = byId("check-dialog");
  const rollButton = byId("check-roll");
  const reconsider = byId("check-back");
  const next = byId("check-next");
  const alternate = byId("check-alternate");
  const wheel = byId("wheel");
  const pointer = check.querySelector(".wheel-pointer");
  const pegCount = 10;
  const pegSpacing = 360 / pegCount;
  const verdictColors = { 성공: "#82b5a1", 실패: "#d28c78" };
  const newGame = byId("new-game");
  const resume = byId("continue-game");
  const dialog = byId("game-dialog");
  const fieldClock = byId("field-clock");
  const clockCaption = byId("clock-caption");
  const clockSeconds = byId("clock-seconds");
  const clockFill = byId("clock-fill");
  const ambience = byId("ambience");
  const sound = byId("sound-option");
  const picker = byId("file-input");
  const menuStatus = byId("menu-status");
  let run = null;
  let soundOn = storage.readPref("sound") === true;
  let pendingLoad = null;
  let presentAfterMenu = false;
  let previewRevision;
  let readSequence = 0;
  let spin = null;
  let pegFrame = 0;
  let gameAudio = null;
  let tickBuffer = null;
  let fieldTimer = null;
  let fieldStarted = null;

  const revision = record => JSON.stringify(record);
  function describe(record, state = episode.view(record)) {
    return state.place + " · " + state.turn + "턴" + (state.finished ? " · " + state.endingTitle : "");
  }

  function syncAmbience(state) {
    if (!run || !soundOn || document.hidden) {
      ambience.pause();
      return;
    }
    const source = (state || episode.view(run)).sound;
    if (ambience.getAttribute("src") !== source) ambience.src = source;
    if (ambience.paused) ambience.play().catch(() => {});
  }

  function enableGameAudio() {
    if (!soundOn || document.hidden || !globalThis.AudioContext) return null;
    try {
      gameAudio ||= new AudioContext();
      if (gameAudio.state === "suspended") gameAudio.resume().catch(() => {});
      return gameAudio;
    } catch { return null; }
  }

  function playAlarm() {
    const audio = enableGameAudio();
    if (!audio) return;
    try {
      const start = audio.currentTime;
      for (const offset of [0, .26, .52]) {
        const tone = audio.createOscillator(), volume = audio.createGain();
        tone.frequency.value = 860;
        volume.gain.setValueAtTime(0, start + offset);
        volume.gain.linearRampToValueAtTime(.055, start + offset + .025);
        volume.gain.linearRampToValueAtTime(0, start + offset + .15);
        tone.connect(volume).connect(audio.destination);
        tone.start(start + offset);
        tone.stop(start + offset + .16);
      }
    } catch { /* The same alarm is shown in the scene text. */ }
  }

  function playPegTick() {
    if (!soundOn || document.hidden || dialog.open || gameAudio?.state !== "running") return;
    if (!tickBuffer) {
      const rate = gameAudio.sampleRate;
      tickBuffer = gameAudio.createBuffer(1, Math.ceil(rate * .017), rate);
      const samples = tickBuffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) {
        const t = i / rate;
        samples[i] = .12 * Math.exp(-t * 420) * (Math.sin(t * 8200) + .4 * Math.sin(t * 19600));
      }
    }
    const click = gameAudio.createBufferSource();
    click.buffer = tickBuffer;
    click.connect(gameAudio.destination);
    click.start();
    click.onended = () => click.disconnect();
  }

  function refreshTitle() {
    const saved = storage.readTutorial();
    const inRoom = saved && (saved.pending || saved.review || !episode.view(saved).finished);
    const currentPlay = inRoom && saved.version === episode.version;
    newGame.querySelector("span").textContent = saved ? "새로 시작" : "튜토리얼 시작";
    newGame.className = currentPlay ? "secondary-button" : "primary-button";
    resume.hidden = !saved;
    resume.className = currentPlay ? "primary-button" : "secondary-button";
    resume.querySelector("span").textContent = inRoom ? (currentPlay ? "이어하기" : "이전 판 이어하기") : "완료 기록 보기";
  }

  function refreshMenu() {
    const record = run || storage.readTutorial();
    const visible = record && episode.view(spin && run ? { ...record, steps: record.steps.slice(0, -1) } : record);
    showFieldClock(run ? visible.clockKind : null);
    byId("dialog-title").textContent = run ? "게임 메뉴" : "환경 설정";
    byId("menu-place").hidden = !record;
    byId("menu-place").textContent = record ? describe(record, visible) : "";
    byId("save-file").hidden = !record;
    byId("menu-home").hidden = !run;
    sound.checked = soundOn;
    const log = visible?.history || [];
    byId("check-log").hidden = !log.length;
    const list = byId("check-log-list");
    list.replaceChildren();
    for (const entry of log) {
      const li = document.createElement("li"), outcome = document.createElement("strong");
      outcome.textContent = entry.result.verdict + " · " + entry.revealedLabel;
      li.append(entry.turn + "턴 · " + entry.title, document.createElement("br"), outcome);
      list.append(li);
    }
  }

  function drawScene(state, focus = false) {
    const place = byId("current-place"), counter = byId("turn-counter");
    const image = byId("scene-image"), buttons = byId("field-actions");
    const focusedAction = document.activeElement?.dataset.action;
    const previousLine = byId("scene-description").textContent;
    showFieldClock(state.clockKind);
    place.textContent = state.place;
    counter.textContent = state.turn + "턴";
    counter.setAttribute("aria-label", "경과 " + state.turn + "턴");
    if (image.getAttribute("src") !== state.image) image.src = state.image;
    image.alt = state.alt;
    byId("scene-description").textContent = state.description;
    byId("ending").hidden = !state.finished;
    byId("completion").textContent = state.endingTitle;
    buttons.classList.toggle("table-choices", state.choices.includes("phone"));
    buttons.classList.toggle("refuge-choices", state.version >= 9 && (state.response === "refuge" || state.response === "delayed"));
    buttons.classList.toggle("outside-choices", state.version >= 9 && state.response === "escaped");
    buttons.replaceChildren();
    if (!run.review) for (const key of state.choices) {
      const action = episode.actions[key];
      if (!action.label) continue;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "field-action action-" + key;
      if (key === "egress" && state.spread === "layer") button.classList.add("along-kitchen");
      if (key === "wait" && state.response === "delayed") button.classList.add("away-from-door");
      if (key === "shelter" && state.choices.length > 1) button.classList.add("from-kitchen");
      button.dataset.action = key;
      if (key === "leave") button.id = "leave-home";
      const label = document.createElement("strong"), cost = document.createElement("small");
      label.textContent = episode.actionLabel(key, state);
      cost.textContent = key === "recall" ? "기억 판정" : episode.actionCost(key, state) + "턴";
      button.append(art.icon(action.icon), label, cost);
      buttons.append(button);
    }
    if (focus) {
      (state.finished ? byId("completion") : place).focus({ preventScroll: true });
      byId("announcement").textContent = state.place + ". " + state.description;
    } else if (!check.open && !dialog.open && !run.pending && !run.review) {
      if (focusedAction) (Array.from(buttons.children).find(button => button.dataset.action === focusedAction) || place).focus({ preventScroll: true });
      if (state.description !== previousLine) byId("announcement").textContent = state.description;
    }
    syncAmbience(state);
  }

  function stopSpin() {
    cancelAnimationFrame(pegFrame);
    pointer.style.removeProperty("--bend");
    if (spin) spin.cancel();
    spin = null;
  }

  // The fixed pointer lands halfway inside the rolled percentile.
  function angleAtPointer(roll) {
    return roll === undefined ? 0 : (100.5 - roll) * 3.6;
  }

  function rotate(angle) {
    return "rotate(" + angle + "deg)";
  }

  function addWheelPegs() {
    const marks = document.createDocumentFragment();
    for (let i = 0; i < pegCount; i++) {
      const peg = document.createElement("span");
      peg.className = "wheel-peg";
      peg.style.transform = rotate(i * pegSpacing);
      marks.append(peg);
    }
    wheel.append(marks);
  }

  function followPegs(animation, start, travel) {
    let lastPeg = Math.floor(start / pegSpacing);
    let lastAngle = start, lastTime = 0, struckAt = -100;
    function frame() {
      if (spin !== animation) return;
      const time = animation.currentTime || 0;
      // The compositor's eased progress drives both the visible pins and their clicks.
      const progress = animation.effect.getComputedTiming().progress || 0;
      const angle = start + travel * progress;
      const peg = Math.floor(angle / pegSpacing);
      if (peg > lastPeg && time - lastTime < 100) {
        const passed = (angle - peg * pegSpacing) / (angle - lastAngle);
        struckAt = time - passed * (time - lastTime);
        playPegTick();
      }
      const recoil = Math.max(0, Math.min(1, 1 - (time - struckAt) / 75));
      pointer.style.setProperty("--bend", (-31 * recoil * recoil).toFixed(2) + "deg");
      lastTime = time;
      lastAngle = angle;
      lastPeg = peg;
      pegFrame = requestAnimationFrame(frame);
    }
    pegFrame = requestAnimationFrame(frame);
  }

  function animateWheel(start, stop) {
    const clockwise = (stop - start + 360) % 360;
    const travel = 8 * 360 + clockwise;
    const animation = wheel.animate([
      { transform: rotate(start) },
      { transform: rotate(start + travel) }
    ], { duration: 3600, easing: "cubic-bezier(.018, 0, .43, 1)", fill: "both" });
    enableGameAudio();
    followPegs(animation, start, travel);
    return animation;
  }

  function showCheck(animate) {
    stopSpin();
    const state = episode.view(run), entry = state.pending || state.history.at(-1);
    const field = animate ? episode.view({ ...run, steps: run.steps.slice(0, -1) }) : state;
    drawScene(field);
    const kind = entry.action === "recall" ? "기억 판정" : (entry.cost ? "행동 판정" : "현장 판정");
    byId("check-kind").textContent = kind + " · " + (state.pending ? entry.cost + "턴 소요" : entry.turn + "턴");
    byId("check-title").textContent = entry.title;
    const legend = byId("wheel-key");
    legend.replaceChildren();
    const verdictItems = new Map();
    const sectors = entry.options.map(option => {
      const color = verdictColors[option.verdict];
      if (!verdictItems.has(option.verdict)) {
        const item = document.createElement("li");
        item.textContent = option.verdict;
        item.style.setProperty("--slice", color);
        legend.append(item);
        verdictItems.set(option.verdict, item);
      }
      return color + " " + (option.end - option.weight) + "% " + option.end + "%";
    });
    wheel.style.background = "conic-gradient(" + sectors.join(", ") + ")";
    const preparing = !!state.pending;
    check.dataset.phase = preparing ? "ready" : "spinning";
    rollButton.hidden = !preparing;
    rollButton.disabled = !preparing;
    if (preparing || !animate) reconsider.hidden = !state.pending?.cancelable;
    reconsider.disabled = !preparing;
    next.hidden = preparing;
    next.disabled = true;
    next.dataset.action = "";
    alternate.hidden = true;
    alternate.disabled = true;
    alternate.dataset.action = "";
    byId("spoken-verdict").textContent = "";
    byId("wheel-verdict").textContent = preparing ? "준비" : "···";
    byId("result-label").textContent = preparing ? "" : "판정 중…";
    byId("result-description").textContent = preparing ? entry.hint : "";
    if (!check.open) check.showModal();
    if (!dialog.open) byId("check-title").focus({ preventScroll: true });
    if (preparing) {
      wheel.style.transform = rotate(angleAtPointer(state.history.at(-1)?.roll));
      return;
    }
    const stop = angleAtPointer(entry.roll);
    let nextLabel = "다음 행동 고르기";
    const [nextAction, otherAction] = state.resultChoices;
    if (state.automatic === "notice") nextLabel = "주방 쪽을 돌아본다";
    if (state.automatic === "spread") nextLabel = "고개를 들어 주방을 본다";
    if (state.response === "blocked") nextLabel = state.version >= 6 ? "대피공간 쪽을 본다" : "현관에서 물러난다";
    if (state.response === "contained") nextLabel = "주방을 돌아본다";
    if (state.finished) nextLabel = state.version >= 5 ? "결말 보기" : "4층 공용 복도로";
    if (nextAction) nextLabel = episode.actionLabel(nextAction, state);
    next.querySelector("span").textContent = "다음";

    function settle() {
      wheel.style.transform = rotate(stop);
      drawScene(state);
      check.dataset.phase = "result";
      byId("wheel-verdict").textContent = entry.result.verdict;
      byId("spoken-verdict").textContent = entry.result.verdict + ". ";
      byId("result-label").textContent = entry.revealedLabel;
      byId("result-description").textContent = entry.description;
      verdictItems.get(entry.result.verdict).setAttribute("aria-current", "true");
      next.querySelector("span").textContent = nextLabel;
      next.dataset.action = nextAction || "";
      next.disabled = false;
      if (otherAction) {
        reconsider.hidden = true;
        alternate.querySelector("span").textContent = episode.actionLabel(otherAction, state);
        alternate.dataset.action = otherAction;
        alternate.hidden = false;
        alternate.disabled = false;
      }
      if (dialog.open) refreshMenu();
      else if (document.activeElement !== byId("check-menu")) next.focus({ preventScroll: true });
      if (animate && (entry.result.key === "ringing" || entry.lateAlarm)) playAlarm();
    }
    if (!animate || !wheel.animate) {
      settle();
      return;
    }
    const start = angleAtPointer(state.history.at(-2)?.roll);
    const animation = animateWheel(start, stop);
    spin = animation;
    animation.finished.then(() => {
      if (spin !== animation) return;
      stopSpin();
      settle();
    }, () => {});
  }

  function remainingFieldMs() {
    const liveMs = fieldStarted === null ? 0 : Math.floor(performance.now()) - fieldStarted;
    return Math.max(0, episode.clockInterval - run.clockMs - liveMs);
  }

  function paintFieldTime(remaining) {
    const text = Math.ceil(remaining / 1000) + "초";
    if (clockSeconds.textContent !== text) clockSeconds.textContent = text;
    clockFill.style.transform = "scaleX(" + remaining / episode.clockInterval + ")";
    fieldClock.classList.toggle("clock-soon", fieldStarted !== null && remaining <= 3000);
  }

  function showFieldClock(kind = fieldClock.dataset.kind) {
    fieldClock.dataset.kind = kind || "";
    fieldClock.hidden = !run || !kind;
    if (fieldClock.hidden) return;
    const anchor = dialog.open ? dialog.querySelector(".dialog-head button")
      : run.pending || run.review ? byId("check-menu") : byId("turn-counter");
    if (fieldClock.nextElementSibling !== anchor) anchor.before(fieldClock);
    const paused = fieldStarted === null;
    fieldClock.toggleAttribute("data-paused", paused);
    const caption = kind === "fire" ? "화재 진행" : "현장 시간";
    clockCaption.textContent = paused ? "일시정지" : caption;
    fieldClock.title = (kind === "fire" ? "다음 화재 진행" : "다음 현장 진행") + "까지 남은 시간" + (paused ? " · 일시정지" : "");
    fieldClock.setAttribute("aria-label", fieldClock.title);
    paintFieldTime(remainingFieldMs());
  }

  // Only foreground field time is chargeable. Save the partial interval before
  // opening a modal, choosing an action or leaving the page.
  function clearFieldTimer() {
    clearTimeout(fieldTimer);
    fieldTimer = null;
    fieldStarted = null;
  }

  function settleFieldTime() {
    const started = fieldStarted;
    clearFieldTimer();
    if (started === null || !run || revision(run) !== revision(storage.readTutorial())) return false;
    const previousSteps = run.steps.length;
    if (episode.elapse(run, Math.floor(performance.now()) - started)) storage.saveTutorial(run);
    return previousSteps !== run.steps.length;
  }

  function tickFieldClock() {
    if (fieldStarted === null) return;
    const remaining = remainingFieldMs();
    if (remaining > 0) {
      paintFieldTime(remaining);
      fieldTimer = setTimeout(tickFieldClock, Math.min(100, remaining));
      return;
    }
    if (!currentRecord()) return;
    if (settleFieldTime()) present(false);
    else resumeFieldTime();
  }

  function resumeFieldTime(state) {
    if (run && fieldStarted === null && !check.open && !dialog.open && !document.hidden && document.hasFocus() &&
        (state || episode.view(run)).clockRunning) {
      fieldStarted = Math.floor(performance.now());
      tickFieldClock();
    }
    showFieldClock();
  }

  function present(focus = true) {
    if (run.pending || run.review) { showCheck(false); return; }
    stopSpin();
    if (check.open) check.close();
    const state = episode.view(run);
    if (state.automatic) {
      takeAction(state.automatic);
      return;
    }
    drawScene(state, focus && !dialog.open);
    resumeFieldTime(state);
  }

  // A second tab can change the journal without changing the turn counter.
  function currentRecord() {
    const latest = storage.readTutorial();
    if (revision(run) === revision(latest)) return true;
    if (latest) enter(latest, false);
    else showTitle();
    return false;
  }

  function takeAction(key) {
    if (!currentRecord()) return;
    const changed = settleFieldTime();
    const state = episode.view(run);
    if (changed && !state.choices.includes(key)) { present(); return; }
    const rolling = state.chances[key]?.length;
    if (!(rolling ? episode.prepare(run, key) : episode.act(run, key))) { resumeFieldTime(state); return; }
    storage.saveTutorial(run);
    present();
  }

  function enter(record, save) {
    if (!record) return;
    clearFieldTimer();
    presentAfterMenu = false;
    if (dialog.open) dialog.close();
    run = record;
    if (save) storage.saveTutorial(run);
    title.hidden = true;
    game.hidden = false;
    present();
  }

  function showTitle() {
    settleFieldTime();
    presentAfterMenu = false;
    stopSpin();
    if (dialog.open) dialog.close();
    if (check.open) check.close();
    run = null;
    showFieldClock(null);
    syncAmbience();
    game.hidden = true;
    title.hidden = false;
    byId("announcement").textContent = "";
    refreshTitle();
    (resume.hidden ? newGame : resume).focus({ preventScroll: true });
  }

  function clearPreview() {
    pendingLoad = null;
    byId("import-preview").hidden = true;
    byId("import-detail").textContent = "";
  }

  function showMenu() {
    if (settleFieldTime()) presentAfterMenu = true;
    clearPreview();
    menuStatus.textContent = storage.canSave() ? "" : "현재 창에만 저장됐습니다. 세이브 파일로 진행을 보관할 수 있습니다.";
    byId("check-log").open = false;
    dialog.showModal();
    refreshMenu();
  }

  async function previewFile() {
    const request = ++readSequence;
    const file = picker.files[0];
    picker.value = "";
    clearPreview();
    menuStatus.textContent = "";
    if (!file) return;
    if (file.size > files.maxBytes) {
      menuStatus.textContent = "파일이 너무 큽니다. 게임에서 저장한 JSON 파일을 선택하세요.";
      return;
    }
    menuStatus.textContent = "파일을 읽는 중입니다.";
    try {
      const text = await file.text();
      if (request !== readSequence || !dialog.open) return;
      pendingLoad = files.decode(text).run;
      previewRevision = revision(storage.readTutorial());
      byId("import-detail").textContent = "403호의 저녁 · " + describe(pendingLoad);
      byId("import-preview").hidden = false;
      menuStatus.textContent = previewRevision !== "null" && previewRevision !== revision(pendingLoad)
        ? "불러오면 이 기기의 튜토리얼 기록이 바뀝니다." : "";
      byId("confirm-load").focus();
    } catch (error) {
      if (request !== readSequence || !dialog.open) return;
      clearPreview();
      menuStatus.textContent = error.message || "세이브 파일을 읽을 수 없습니다.";
    }
  }

  newGame.addEventListener("click", () => enter(episode.begin(), true));
  byId("fire-start").addEventListener("click", () => enter(episode.begin("fire"), true));
  resume.addEventListener("click", () => enter(storage.readTutorial(), false));
  byId("field-actions").addEventListener("click", event => {
    const button = event.target.closest("button[data-action]");
    if (button && !dialog.open && !check.open) takeAction(button.dataset.action);
  });
  function chooseAfterResult(event) {
    const button = event.currentTarget;
    if (event.detail > 1 || button.disabled || dialog.open || !currentRecord() || !episode.acknowledge(run)) return;
    const action = button.dataset.action;
    if (action && !episode.prepare(run, action)) episode.act(run, action);
    storage.saveTutorial(run);
    present();
  }
  next.addEventListener("click", chooseAfterResult);
  alternate.addEventListener("click", chooseAfterResult);
  rollButton.addEventListener("click", event => {
    if (!run?.pending || event.detail > 1 || rollButton.disabled || dialog.open || !currentRecord()) return;
    if (!episode.act(run, run.pending)) return;
    rollButton.disabled = true;
    storage.saveTutorial(run);
    showCheck(true);
  });
  function changeAction() {
    if (dialog.open || !currentRecord() || !episode.cancelCheck(run)) return;
    storage.saveTutorial(run);
    present();
  }
  reconsider.addEventListener("click", changeAction);
  check.addEventListener("cancel", event => {
    event.preventDefault();
    if (!reconsider.hidden && !reconsider.disabled) changeAction();
  });
  check.addEventListener("keydown", event => {
    if (event.repeat && (event.key === "Enter" || event.key === " ")) event.preventDefault();
  });
  byId("check-menu").addEventListener("click", showMenu);
  byId("ending-home").addEventListener("click", showTitle);
  byId("menu-home").addEventListener("click", showTitle);
  byId("game-menu").addEventListener("click", showMenu);
  byId("title-settings").addEventListener("click", showMenu);
  byId("title-load").addEventListener("click", () => {
    showMenu();
    picker.click();
  });
  byId("load-file").addEventListener("click", () => picker.click());
  picker.addEventListener("change", previewFile);
  byId("confirm-load").addEventListener("click", () => {
    if (!pendingLoad) return;
    const latest = revision(storage.readTutorial());
    if (latest !== previewRevision) {
      previewRevision = latest;
      menuStatus.textContent = "다른 창에서 저장 기록이 바뀌었습니다. 불러올 기록을 다시 확인하세요.";
      return;
    }
    enter(pendingLoad, true);
  });
  byId("save-file").addEventListener("click", () => {
    const record = run || storage.readTutorial();
    if (!record) return;
    try {
      files.download(record);
      menuStatus.textContent = record.turn + "턴 세이브 파일 다운로드를 시작했습니다.";
    } catch {
      menuStatus.textContent = "세이브 파일을 저장할 수 없습니다. 다시 시도하세요.";
    }
  });
  sound.addEventListener("change", () => {
    soundOn = sound.checked;
    storage.writePref("sound", soundOn);
    if (soundOn && spin) enableGameAudio();
    syncAmbience();
  });
  dialog.addEventListener("close", () => {
    readSequence++;
    clearPreview();
    if (presentAfterMenu && run && !dialog.open) {
      presentAfterMenu = false;
      present();
    } else resumeFieldTime();
  });
  function pauseFieldTime() {
    if (settleFieldTime()) {
      presentAfterMenu = true;
      showFieldClock(episode.view(run).clockKind);
    } else showFieldClock();
  }
  function returnToField() {
    if (!run || document.hidden || dialog.open || !document.hasFocus() || !currentRecord()) return;
    if (presentAfterMenu) { presentAfterMenu = false; present(false); }
    else resumeFieldTime();
  }
  window.addEventListener("blur", pauseFieldTime);
  window.addEventListener("focus", returnToField);
  window.addEventListener("pagehide", pauseFieldTime);
  window.addEventListener("pageshow", returnToField);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pauseFieldTime();
    else returnToField();
    syncAmbience();
  });
  storage.syncTutorial(() => {
    const latest = storage.readTutorial();
    if (run && !latest) showTitle();
    else if (run && revision(run) !== revision(latest)) {
      clearFieldTimer();
      run = latest;
      if (dialog.open) {
        presentAfterMenu = true;
        stopSpin();
        if (check.open) check.close();
      } else present();
    } else if (!run) refreshTitle();
    if (dialog.open) refreshMenu();
  }, () => {
    soundOn = storage.readPref("sound") === true;
    sound.checked = soundOn;
    syncAmbience();
  });

  document.querySelectorAll("i[data-icon]").forEach(art.paint);
  addWheelPegs();
  refreshTitle();
})();
