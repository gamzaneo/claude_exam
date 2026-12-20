// 2048 게임 로직과 렌더링
(function () {
  "use strict";

  // ===== 상수 =====
  const SIZE = 4;
  const WIN_VALUE = 2048;
  const BEST_SCORE_KEY = "game2048.bestScore";
  const SWIPE_THRESHOLD = 30; // px

  // ===== 상태 (함수로만 변경) =====
  let board = createEmptyBoard();
  let score = 0;
  let bestScore = loadBestScore();
  let won = false;
  let keepPlaying = false;
  let over = false;

  // ===== DOM =====
  const boardEl = document.getElementById("board");
  const tilesEl = document.getElementById("tiles");
  const scoreEl = document.getElementById("score");
  const bestScoreEl = document.getElementById("best-score");
  const overlayEl = document.getElementById("overlay");
  const overlayMessageEl = document.getElementById("overlay-message");
  const keepPlayingBtn = document.getElementById("keep-playing");
  const retryBtn = document.getElementById("retry");
  const newGameBtn = document.getElementById("new-game");

  // ===== 보드 유틸 =====

  // 4x4 빈 보드(0으로 채움)
  function createEmptyBoard() {
    const rows = [];
    for (let r = 0; r < SIZE; r++) {
      rows.push(new Array(SIZE).fill(0));
    }
    return rows;
  }

  // 빈 칸 좌표 목록
  function getEmptyCells(grid) {
    const cells = [];
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (grid[r][c] === 0) cells.push({ r, c });
      }
    }
    return cells;
  }

  // 빈 칸 하나에 새 타일(2: 90%, 4: 10%)을 만들고 위치를 반환. 빈 칸이 없으면 null
  function addRandomTile(grid) {
    const empty = getEmptyCells(grid);
    if (empty.length === 0) return null;
    const pos = empty[Math.floor(Math.random() * empty.length)];
    grid[pos.r][pos.c] = Math.random() < 0.9 ? 2 : 4;
    return pos;
  }

  // 두 보드가 같은지 비교
  function boardsEqual(a, b) {
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        if (a[r][c] !== b[r][c]) return false;
      }
    }
    return true;
  }

  // ===== 회전 / 반전 =====

  // 시계 방향 90도 회전
  function rotateClockwise(grid) {
    const out = createEmptyBoard();
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        out[c][SIZE - 1 - r] = grid[r][c];
      }
    }
    return out;
  }

  // 반시계 방향 90도 회전
  function rotateCounterClockwise(grid) {
    const out = createEmptyBoard();
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        out[SIZE - 1 - c][r] = grid[r][c];
      }
    }
    return out;
  }

  // 좌우 반전
  function flipHorizontal(grid) {
    return grid.map((row) => row.slice().reverse());
  }

  // ===== 이동 로직 =====

  // 한 줄을 왼쪽으로 민다.
  // 0 제거 → 인접 동일값을 앞에서부터 한 번씩 합치기 → 0으로 길이 채우기
  // 반환: { row: 결과 줄, gained: 점수 증가분, merged: 합쳐진 결과 칸 인덱스 목록 }
  function slideRowLeft(row) {
    const filtered = row.filter((v) => v !== 0);
    const result = [];
    const merged = [];
    let gained = 0;

    for (let i = 0; i < filtered.length; i++) {
      if (i + 1 < filtered.length && filtered[i] === filtered[i + 1]) {
        const value = filtered[i] * 2;
        result.push(value);
        merged.push(result.length - 1);
        gained += value;
        i++; // 합친 다음 타일은 건너뜀 (한 번만 합치기)
      } else {
        result.push(filtered[i]);
      }
    }

    while (result.length < SIZE) result.push(0);
    return { row: result, gained, merged };
  }

  // 보드 전체를 왼쪽으로 민다.
  // 반환: { grid, gained, merged: [{r, c}] }
  function slideBoardLeft(grid) {
    const out = [];
    const merged = [];
    let gained = 0;

    for (let r = 0; r < SIZE; r++) {
      const res = slideRowLeft(grid[r]);
      out.push(res.row);
      gained += res.gained;
      res.merged.forEach((c) => merged.push({ r, c }));
    }
    return { grid: out, gained, merged };
  }

  // 방향별로 보드를 돌려 "왼쪽으로 밀기"를 재사용한 뒤 원래 방향으로 되돌린다.
  // 반환: { grid, gained, moved, merged: [{r, c}] (원래 좌표계) }
  function move(grid, direction) {
    let working;
    let restore; // 결과 보드를 원래 방향으로 되돌리는 함수
    let mapPos; // 밀기 좌표계 → 원래 좌표계

    switch (direction) {
      case "left":
        working = grid;
        restore = (g) => g;
        mapPos = (p) => p;
        break;
      case "right":
        working = flipHorizontal(grid);
        restore = flipHorizontal;
        mapPos = (p) => ({ r: p.r, c: SIZE - 1 - p.c });
        break;
      case "up":
        // 위로 밀기 = 반시계 회전 후 왼쪽으로 밀고 시계 회전으로 복원
        working = rotateCounterClockwise(grid);
        restore = rotateClockwise;
        mapPos = (p) => ({ r: p.c, c: SIZE - 1 - p.r });
        break;
      case "down":
        // 아래로 밀기 = 시계 회전 후 왼쪽으로 밀고 반시계 회전으로 복원
        working = rotateClockwise(grid);
        restore = rotateCounterClockwise;
        mapPos = (p) => ({ r: SIZE - 1 - p.c, c: p.r });
        break;
      default:
        return { grid, gained: 0, moved: false, merged: [] };
    }

    const res = slideBoardLeft(working);
    const newGrid = restore(res.grid);
    return {
      grid: newGrid,
      gained: res.gained,
      moved: !boardsEqual(grid, newGrid),
      merged: res.merged.map(mapPos),
    };
  }

  // ===== 판정 =====

  // 보드에 2048 이상 타일이 있는지
  function hasWinningTile(grid) {
    return grid.some((row) => row.some((v) => v >= WIN_VALUE));
  }

  // 빈 칸이 없고 인접한 같은 값 쌍도 없으면 true
  function isGameOver(grid) {
    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const v = grid[r][c];
        if (v === 0) return false;
        if (c + 1 < SIZE && grid[r][c + 1] === v) return false;
        if (r + 1 < SIZE && grid[r + 1][c] === v) return false;
      }
    }
    return true;
  }

  // ===== 점수 저장 =====

  function loadBestScore() {
    try {
      const raw = localStorage.getItem(BEST_SCORE_KEY);
      const n = parseInt(raw, 10);
      return Number.isFinite(n) && n > 0 ? n : 0;
    } catch (e) {
      return 0;
    }
  }

  function saveBestScore(value) {
    try {
      localStorage.setItem(BEST_SCORE_KEY, String(value));
    } catch (e) {
      // 저장이 막힌 환경에서는 조용히 무시
    }
  }

  // ===== 렌더링 =====

  // 타일 값에 따른 보조 클래스
  function tileSizeClass(value) {
    if (value >= 1024) return "tile--big";
    if (value >= 128) return "tile--mid";
    return "";
  }

  // 타일 레이어를 모두 지우고 board 배열을 바탕으로 다시 그린다.
  function render(newPos, mergedList) {
    tilesEl.textContent = "";
    const mergedKeys = new Set((mergedList || []).map((p) => p.r + "," + p.c));
    const newKey = newPos ? newPos.r + "," + newPos.c : null;

    for (let r = 0; r < SIZE; r++) {
      for (let c = 0; c < SIZE; c++) {
        const value = board[r][c];
        if (value === 0) continue;

        const tile = document.createElement("div");
        tile.className = "tile";
        tile.dataset.value = String(value);
        tile.textContent = String(value);

        const sizeClass = tileSizeClass(value);
        if (sizeClass) tile.classList.add(sizeClass);
        if (value > WIN_VALUE) tile.classList.add("tile--super");

        const key = r + "," + c;
        if (key === newKey) tile.classList.add("tile--new");
        if (mergedKeys.has(key)) tile.classList.add("tile--merged");

        // 동적 grid 위치 (JS가 적용하는 값이므로 허용)
        tile.style.gridRowStart = String(r + 1);
        tile.style.gridColumnStart = String(c + 1);

        tilesEl.appendChild(tile);
      }
    }

    scoreEl.textContent = String(score);
    bestScoreEl.textContent = String(bestScore);
  }

  // 오버레이 표시 / 숨김
  function showOverlay(type) {
    if (type === "win") {
      overlayMessageEl.textContent = "2048 달성!";
      keepPlayingBtn.hidden = false;
    } else {
      overlayMessageEl.textContent = "게임 오버";
      keepPlayingBtn.hidden = true;
    }
    overlayEl.hidden = false;
  }

  function hideOverlay() {
    overlayEl.hidden = true;
  }

  // 오버레이가 떠 있으면 입력 무시
  function isInputLocked() {
    return !overlayEl.hidden;
  }

  // ===== 게임 흐름 =====

  function newGame() {
    board = createEmptyBoard();
    score = 0;
    won = false;
    keepPlaying = false;
    over = false;
    addRandomTile(board);
    addRandomTile(board);
    hideOverlay();
    render(null, []);
  }

  function handleMove(direction) {
    if (isInputLocked() || over) return;

    const result = move(board, direction);
    if (!result.moved) return; // 바뀌지 않은 입력은 무시

    board = result.grid;
    score += result.gained;
    if (score > bestScore) {
      bestScore = score;
      saveBestScore(bestScore);
    }

    const newPos = addRandomTile(board);
    render(newPos, result.merged);

    // 승리 판정 (한 번만)
    if (!won && !keepPlaying && hasWinningTile(board)) {
      won = true;
      showOverlay("win");
      return;
    }

    // 게임 오버 판정 (새 타일 생성 직후)
    if (isGameOver(board)) {
      over = true;
      showOverlay("over");
    }
  }

  // ===== 입력 =====

  const KEY_TO_DIRECTION = {
    ArrowUp: "up",
    ArrowDown: "down",
    ArrowLeft: "left",
    ArrowRight: "right",
  };

  // 텍스트 입력·선택 상자·편집 가능 요소에 포커스가 있으면 방향키를 가로채지 않는다
  function isTypingTarget(target) {
    if (!target || !target.tagName) return false;
    const tag = target.tagName.toLowerCase();
    return tag === "input" || tag === "textarea" || tag === "select" || target.isContentEditable === true;
  }

  window.addEventListener("keydown", (event) => {
    const direction = KEY_TO_DIRECTION[event.key];
    if (!direction) return;
    if (isTypingTarget(event.target)) return;
    event.preventDefault(); // 방향키 스크롤 방지
    handleMove(direction);
  });

  // 터치 스와이프
  let touchStartX = 0;
  let touchStartY = 0;

  boardEl.addEventListener("touchstart", (event) => {
    if (event.touches.length !== 1) return;
    touchStartX = event.touches[0].clientX;
    touchStartY = event.touches[0].clientY;
  }, { passive: true });

  boardEl.addEventListener("touchend", (event) => {
    if (event.changedTouches.length !== 1) return;
    const dx = event.changedTouches[0].clientX - touchStartX;
    const dy = event.changedTouches[0].clientY - touchStartY;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);

    if (Math.max(absX, absY) < SWIPE_THRESHOLD) return;

    if (absX > absY) {
      handleMove(dx > 0 ? "right" : "left");
    } else {
      handleMove(dy > 0 ? "down" : "up");
    }
  });

  // 버튼
  newGameBtn.addEventListener("click", newGame);
  retryBtn.addEventListener("click", newGame);
  keepPlayingBtn.addEventListener("click", () => {
    keepPlaying = true;
    hideOverlay();
    // 2048 달성과 동시에 보드가 막힌 경우: 계속하기 직후 게임 오버를 알린다
    if (isGameOver(board)) {
      over = true;
      showOverlay("over");
    }
  });

  // ===== 시작 =====
  newGame();
})();
