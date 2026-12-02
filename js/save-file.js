(() => {
  "use strict";
  const game = globalThis.DisasterGame, maps = globalThis.DisasterMaps;
  const tutorial = globalThis.Apartment403;
  const format = "disaster-escape-save";
  const maxBytes = 256 * 1024;

  function encode(run, date = new Date(), nextSettings = run.settings) {
    const record = tutorial && run.id === tutorial.id ? tutorial.restore(run) : game.snapshot(run);
    if (!record) throw new Error("저장할 진행을 확인할 수 없습니다.");
    return JSON.stringify({ format, version: 1, savedAt: date.toISOString(), run: record, nextSettings }, null, 2);
  }

  function decode(text) {
    let file;
    try {
      file = JSON.parse(text.trimStart());
    } catch {
      throw new Error("파일 내용을 읽을 수 없습니다. 저장한 JSON 파일을 선택하세요.");
    }
    if (file?.format !== format) throw new Error("재난 시뮬레이터에서 저장한 파일을 선택하세요.");
    if (file.version !== 1) throw new Error("이 게임 버전에서 지원하지 않는 세이브 파일입니다.");
    const saved = file.run;
    const stamp = typeof file.savedAt === "string" ? new Date(file.savedAt) : null;
    const date = stamp && Number.isFinite(stamp.getTime()) ? stamp : null;
    if (tutorial && saved?.id === tutorial.id) {
      const run = tutorial.restore(saved);
      if (!run) throw new Error("403호의 진행 기록을 읽을 수 없습니다.");
      return { run, date };
    }
    if (!game || !maps) throw new Error("이 튜토리얼에서는 ‘403호의 저녁’ 세이브 파일을 불러올 수 있습니다.");
    if (saved?.version > 6) throw new Error("이 게임 버전에서 지원하지 않는 세이브 파일입니다.");
    if (![4, 5, 6].includes(saved?.version) || typeof saved.id !== "string" || typeof saved.venue !== "string" || !maps.validSettings(saved.settings)) {
      throw new Error("세이브 파일의 맵 또는 난이도 정보를 확인할 수 없습니다.");
    }
    // Rebuild each decision and observation from its versioned journal.
    const run = game.restore(saved.id, { ...saved, settings: { layout: saved.settings.layout, supplies: saved.settings.supplies } });
    if (!run) throw new Error("행동 기록이 손상되어 이 파일을 불러올 수 없습니다.");
    const next = file.nextSettings === undefined ? run.settings : file.nextSettings;
    if (!maps.validSettings(next)) throw new Error("다음 판의 난이도 설정을 읽을 수 없습니다.");
    return { run, nextSettings: { layout: next.layout, supplies: next.supplies }, date };
  }

  function download(run) {
    const date = new Date(), pad = n => String(n).padStart(2, "0");
    const day = [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join("-");
    const time = [date.getHours(), date.getMinutes(), date.getSeconds()].map(pad).join("");
    const isTutorial = tutorial && run.id === tutorial.id;
    const turn = isTutorial ? run.turn : run.elapsed + Number(run.status === "playing");
    const place = isTutorial ? "403호의저녁" : maps.of(run).short + "_" + maps.venues[run.venue].name;
    const filename = ["재난시뮬레이터", place, turn + "턴", day, time].join("_") + ".json";
    const next = isTutorial ? undefined : globalThis.DisasterStorage.settingsFor(run.id, run.venue);
    const url = URL.createObjectURL(new Blob([encode(run, date, next)], { type: "application/json;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.append(link);
    try { link.click(); }
    finally {
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    }
    return filename;
  }
  globalThis.DisasterSaveFile = { encode, decode, download, maxBytes };
})();
