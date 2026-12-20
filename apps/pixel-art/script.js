/* 픽셀 아트 에디터 */
(function () {
  "use strict";

  // ----- 상수 -----
  const GRID_SIZE = 16;
  const CELL_COUNT = GRID_SIZE * GRID_SIZE;
  const STORAGE_KEY = "pixelArt.pixels";
  const MAX_UNDO = 50;

  // 고정 팔레트 16색 (PICO-8 계열)
  const PALETTE = [
    { name: "검정", color: "#000000" },
    { name: "흰색", color: "#ffffff" },
    { name: "밝은 회색", color: "#c2c3c7" },
    { name: "어두운 회색", color: "#5f574f" },
    { name: "빨강", color: "#ff004d" },
    { name: "주황", color: "#ffa300" },
    { name: "노랑", color: "#ffec27" },
    { name: "초록", color: "#00e436" },
    { name: "진초록", color: "#008751" },
    { name: "하늘색", color: "#29adff" },
    { name: "남색", color: "#1d2b53" },
    { name: "자주", color: "#7e2553" },
    { name: "분홍", color: "#ff77a8" },
    { name: "살구색", color: "#ffccaa" },
    { name: "갈색", color: "#ab5236" },
    { name: "연보라", color: "#83769c" },
  ];

  // ----- 상태 (함수로만 변경) -----
  let pixels = new Array(CELL_COUNT).fill(null); // 색 문자열 또는 null(투명)
  let currentTool = "pen"; // "pen" | "eraser" | "fill"
  let currentColor = "#000000";
  let undoStack = []; // pixels 복사본, 최대 MAX_UNDO개
  let isDrawing = false;
  let lastIndex = -1;
  let strokeChanged = false; // 이번 스트로크에서 변경이 있었는지
  let activePointerId = null;
  let cursorIndex = 0; // 키보드 조작용 현재 칸

  // ----- DOM -----
  const grid = document.getElementById("grid");
  const swatchesEl = document.getElementById("swatches");
  const customColorInput = document.getElementById("custom-color");
  const customColorLabel = document.getElementById("custom-color-label");
  const currentSwatch = document.getElementById("current-swatch");
  const currentCode = document.getElementById("current-code");
  const toolButtons = Array.from(document.querySelectorAll(".tool[data-tool]"));
  const clearAllBtn = document.getElementById("clear-all");
  const undoBtn = document.getElementById("undo");
  const savePngBtn = document.getElementById("save-png");
  const exportScaleSelect = document.getElementById("export-scale");
  const exportCanvas = document.getElementById("export-canvas");
  let cells = [];
  let swatchButtons = [];

  // ----- 초기 DOM 생성 -----

  // 16행 x 16칸을 DocumentFragment로 만들어 격자에 넣는다
  // 행 래퍼(role="row")는 보조기기용 구조이며 display: contents라 배치에는 영향이 없다
  function buildGrid() {
    const fragment = document.createDocumentFragment();
    cells = [];
    for (let row = 0; row < GRID_SIZE; row++) {
      const rowEl = document.createElement("div");
      rowEl.className = "grid__row";
      rowEl.setAttribute("role", "row");
      for (let col = 0; col < GRID_SIZE; col++) {
        const i = row * GRID_SIZE + col;
        const cell = document.createElement("div");
        cell.className = "cell";
        cell.id = "cell-" + i;
        cell.dataset.index = String(i);
        cell.setAttribute("role", "gridcell");
        rowEl.appendChild(cell);
        cells.push(cell);
      }
      fragment.appendChild(rowEl);
    }
    grid.appendChild(fragment);
  }

  // 팔레트 16색 버튼을 만든다
  function buildPalette() {
    const fragment = document.createDocumentFragment();
    swatchButtons = [];
    PALETTE.forEach(function (entry) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "swatch";
      button.dataset.color = entry.color;
      button.title = entry.name + " " + entry.color;
      button.setAttribute("aria-label", entry.name);
      button.style.backgroundColor = entry.color;
      fragment.appendChild(button);
      swatchButtons.push(button);
    });
    swatchesEl.appendChild(fragment);
  }

  // ----- 렌더링 -----

  // 칸 하나만 다시 칠한다
  function renderCell(index) {
    const cell = cells[index];
    const color = pixels[index];
    if (color) {
      cell.style.backgroundColor = color;
      cell.classList.add("is-filled");
    } else {
      cell.style.backgroundColor = "";
      cell.classList.remove("is-filled");
    }
    const row = Math.floor(index / GRID_SIZE) + 1;
    const col = (index % GRID_SIZE) + 1;
    cell.setAttribute("aria-label", row + "행 " + col + "열, " + (color ? color : "비어 있음"));
  }

  // 키보드 커서 위치를 화면과 보조기기에 반영한다
  function renderCursor() {
    cells.forEach(function (cell, index) {
      cell.classList.toggle("is-cursor", index === cursorIndex);
    });
    grid.setAttribute("aria-activedescendant", "cell-" + cursorIndex);
  }

  function setCursor(index) {
    if (index < 0 || index >= CELL_COUNT || index === cursorIndex) return;
    cursorIndex = index;
    renderCursor();
  }

  // 256칸 전부 다시 칠한다 (채우기·전체 지우기·undo 뒤)
  function renderAll() {
    for (let i = 0; i < CELL_COUNT; i++) {
      renderCell(i);
    }
  }

  // 도구·색 선택 상태와 실행 취소 버튼을 갱신한다
  function renderToolbar() {
    toolButtons.forEach(function (button) {
      const active = button.dataset.tool === currentTool;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", active ? "true" : "false");
    });

    let matchedPalette = false;
    swatchButtons.forEach(function (button) {
      const active = button.dataset.color === currentColor;
      if (active) matchedPalette = true;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", active ? "true" : "false");
    });
    customColorLabel.classList.toggle("is-active", !matchedPalette);

    currentSwatch.style.backgroundColor = currentColor;
    currentCode.textContent = currentColor;
    undoBtn.disabled = undoStack.length === 0;
  }

  // ----- 상태 변경 -----

  // 칸 하나의 색을 바꾼다. 실제로 바뀌었으면 true
  function setPixel(index, color) {
    if (pixels[index] === color) return false;
    pixels[index] = color;
    renderCell(index);
    return true;
  }

  function setTool(tool) {
    currentTool = tool;
    renderToolbar();
  }

  function setColor(color) {
    currentColor = String(color).toLowerCase();
    // 색상 선택기도 현재 색과 맞춰 둔다
    if (customColorInput.value !== currentColor) {
      customColorInput.value = currentColor;
    }
    renderToolbar();
  }

  // 현재 배열 복사본을 undo 스택에 넣는다. 개수 제한은 변경이 확정된 뒤 trimUndo()에서 적용한다
  function pushUndo() {
    undoStack.push(pixels.slice());
  }

  // 변경이 확정됐을 때 가장 오래된 항목부터 버려 최대 MAX_UNDO개로 맞춘다
  // (변경 없는 스트로크가 pushUndo→discardLastUndo로 끝날 때 오래된 항목을 잃지 않게 하려고 분리)
  function trimUndo() {
    while (undoStack.length > MAX_UNDO) {
      undoStack.shift();
    }
  }

  // 방금 넣은 undo 항목을 버린다 (변경이 없었을 때)
  function discardLastUndo() {
    undoStack.pop();
  }

  function undo() {
    if (undoStack.length === 0) return;
    pixels = undoStack.pop();
    renderAll();
    save();
    renderToolbar();
  }

  // 클릭한 칸과 상하좌우로 이어진 같은 색 영역을 newColor로 바꾼다 (BFS)
  function floodFill(startIndex, newColor) {
    const targetColor = pixels[startIndex];
    if (targetColor === newColor) return false;

    const visited = new Array(CELL_COUNT).fill(false);
    const queue = [startIndex];
    visited[startIndex] = true;

    while (queue.length > 0) {
      const index = queue.shift();
      pixels[index] = newColor;

      const row = Math.floor(index / GRID_SIZE);
      const col = index % GRID_SIZE;
      const neighbors = [];
      if (row > 0) neighbors.push(index - GRID_SIZE);
      if (row < GRID_SIZE - 1) neighbors.push(index + GRID_SIZE);
      if (col > 0) neighbors.push(index - 1);
      if (col < GRID_SIZE - 1) neighbors.push(index + 1);

      neighbors.forEach(function (next) {
        if (!visited[next] && pixels[next] === targetColor) {
          visited[next] = true;
          queue.push(next);
        }
      });
    }

    renderAll();
    return true;
  }

  // 전체 지우기 (확인 창 뒤)
  function clearAll() {
    if (!window.confirm("그림을 모두 지울까요?")) return;
    const hasAny = pixels.some(function (color) {
      return color !== null;
    });
    if (!hasAny) return; // 이미 비어 있으면 기록할 것이 없다
    pushUndo();
    trimUndo();
    pixels = new Array(CELL_COUNT).fill(null);
    renderAll();
    save();
    renderToolbar();
  }

  // ----- 자동 저장 -----

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(pixels));
    } catch (error) {
      // 저장 공간이 없거나 접근이 막힌 경우에는 조용히 넘어간다
    }
  }

  // 저장된 값이 길이 256 배열이면 복원한다
  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed) || parsed.length !== CELL_COUNT) return;
      pixels = parsed.map(function (value) {
        return typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value)
          ? value.toLowerCase()
          : null;
      });
    } catch (error) {
      pixels = new Array(CELL_COUNT).fill(null);
    }
  }

  // ----- 포인터 입력 -----

  // 포인터 좌표를 칸 인덱스로 바꾼다. 범위 밖이면 -1
  function indexFromEvent(event) {
    const rect = grid.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return -1;
    const col = Math.floor(((event.clientX - rect.left) / rect.width) * GRID_SIZE);
    const row = Math.floor(((event.clientY - rect.top) / rect.height) * GRID_SIZE);
    if (col < 0 || col >= GRID_SIZE || row < 0 || row >= GRID_SIZE) return -1;
    return row * GRID_SIZE + col;
  }

  // 펜/지우개를 칸 하나에 적용한다. 바뀌었으면 true
  function applyTool(index) {
    if (currentTool === "pen") return setPixel(index, currentColor);
    if (currentTool === "eraser") return setPixel(index, null);
    return false;
  }

  // 현재 도구를 칸 하나에 한 번 적용하고 undo·저장까지 마무리한다 (채우기 클릭, 키보드 Enter/Space)
  function applyOnce(index) {
    pushUndo();
    const changed = currentTool === "fill" ? floodFill(index, currentColor) : applyTool(index);
    if (changed) {
      trimUndo();
      save();
    } else {
      discardLastUndo();
    }
    renderToolbar();
  }

  // 빠르게 드래그할 때 건너뛴 칸이 생기지 않도록 직전 칸과 현재 칸 사이를 채운다
  function applyToolAlong(fromIndex, toIndex) {
    let changed = false;
    const fromRow = Math.floor(fromIndex / GRID_SIZE);
    const fromCol = fromIndex % GRID_SIZE;
    const toRow = Math.floor(toIndex / GRID_SIZE);
    const toCol = toIndex % GRID_SIZE;
    const steps = Math.max(Math.abs(toRow - fromRow), Math.abs(toCol - fromCol));
    for (let step = 1; step <= steps; step++) {
      const row = Math.round(fromRow + ((toRow - fromRow) * step) / steps);
      const col = Math.round(fromCol + ((toCol - fromCol) * step) / steps);
      if (applyTool(row * GRID_SIZE + col)) changed = true;
    }
    return changed;
  }

  function onPointerDown(event) {
    // 마우스는 왼쪽 버튼만 그리기에 쓴다
    if (event.pointerType === "mouse" && event.button !== 0) return;
    if (isDrawing) return;

    const index = indexFromEvent(event);
    if (index < 0) return;
    event.preventDefault();
    setCursor(index); // 키보드 조작이 이어질 때 여기서 시작하도록

    // 채우기는 클릭 한 번만 반응한다
    if (currentTool === "fill") {
      applyOnce(index);
      return;
    }

    isDrawing = true;
    strokeChanged = false;
    activePointerId = event.pointerId;
    lastIndex = index;
    try {
      grid.setPointerCapture(event.pointerId);
    } catch (error) {
      // 캡처가 불가능한 환경에서도 그리기는 계속한다
    }

    pushUndo();
    if (applyTool(index)) strokeChanged = true;
  }

  function onPointerMove(event) {
    if (!isDrawing || event.pointerId !== activePointerId) return;
    const index = indexFromEvent(event);
    if (index < 0 || index === lastIndex) return;
    if (applyToolAlong(lastIndex, index)) strokeChanged = true;
    lastIndex = index;
  }

  // 스트로크 종료: 변경이 없었으면 undo 항목을 버린다
  function endStroke(event) {
    if (!isDrawing) return;
    if (event && event.pointerId !== undefined && event.pointerId !== activePointerId) return;

    isDrawing = false;
    lastIndex = -1;
    if (grid.hasPointerCapture && activePointerId !== null && grid.hasPointerCapture(activePointerId)) {
      try {
        grid.releasePointerCapture(activePointerId);
      } catch (error) {
        // 이미 해제된 경우
      }
    }
    activePointerId = null;

    if (strokeChanged) {
      trimUndo();
      save();
    } else {
      discardLastUndo();
    }
    strokeChanged = false;
    renderToolbar();
  }

  // ----- PNG 내보내기 -----

  function pad2(value) {
    return String(value).padStart(2, "0");
  }

  // pixel-art-{크기}px-{YYYYMMDD}-{HHMMSS}.png
  function buildFileName(size) {
    const now = new Date();
    const date = String(now.getFullYear()) + pad2(now.getMonth() + 1) + pad2(now.getDate());
    const time = pad2(now.getHours()) + pad2(now.getMinutes()) + pad2(now.getSeconds());
    return "pixel-art-" + size + "px-" + date + "-" + time + ".png";
  }

  // pixels 배열만 읽어 캔버스에 그리고 내려받는다 (빈 칸은 투명)
  function exportPng(scale) {
    const size = GRID_SIZE * scale;
    exportCanvas.width = size;
    exportCanvas.height = size;
    const ctx = exportCanvas.getContext("2d");
    ctx.clearRect(0, 0, size, size);

    for (let i = 0; i < CELL_COUNT; i++) {
      const color = pixels[i];
      if (!color) continue;
      const col = i % GRID_SIZE;
      const row = Math.floor(i / GRID_SIZE);
      ctx.fillStyle = color;
      ctx.fillRect(col * scale, row * scale, scale, scale);
    }

    const fileName = buildFileName(size);
    exportCanvas.toBlob(function (blob) {
      if (!blob) {
        window.alert("PNG 파일을 만들지 못했습니다.");
        return;
      }
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 1000);
    }, "image/png");
  }

  // ----- 키보드 단축키 -----

  function isTypingTarget(target) {
    if (!target || !target.tagName) return false;
    const tag = target.tagName.toLowerCase();
    return tag === "input" || tag === "select" || tag === "textarea";
  }

  function onKeyDown(event) {
    if (isTypingTarget(event.target)) return;

    // Ctrl+Z / Cmd+Z: 실행 취소
    if ((event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey && event.key.toLowerCase() === "z") {
      event.preventDefault();
      undo();
      return;
    }

    if (event.ctrlKey || event.metaKey || event.altKey) return;

    switch (event.key.toLowerCase()) {
      case "p":
        setTool("pen");
        break;
      case "e":
        setTool("eraser");
        break;
      case "f":
        setTool("fill");
        break;
      default:
        break;
    }
  }

  // 격자에 포커스가 있을 때: 방향키로 칸 이동, Home/End로 행 처음/끝, Enter/Space로 현재 도구 적용
  function onGridKeyDown(event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const row = Math.floor(cursorIndex / GRID_SIZE);
    const col = cursorIndex % GRID_SIZE;
    let next = cursorIndex;

    switch (event.key) {
      case "ArrowUp":
        if (row > 0) next = cursorIndex - GRID_SIZE;
        break;
      case "ArrowDown":
        if (row < GRID_SIZE - 1) next = cursorIndex + GRID_SIZE;
        break;
      case "ArrowLeft":
        if (col > 0) next = cursorIndex - 1;
        break;
      case "ArrowRight":
        if (col < GRID_SIZE - 1) next = cursorIndex + 1;
        break;
      case "Home":
        next = row * GRID_SIZE;
        break;
      case "End":
        next = row * GRID_SIZE + GRID_SIZE - 1;
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        applyOnce(cursorIndex);
        return;
      default:
        return;
    }
    event.preventDefault(); // 방향키·Space로 페이지가 스크롤되지 않게
    setCursor(next);
  }

  // ----- 이벤트 연결 -----

  function bindEvents() {
    grid.addEventListener("pointerdown", onPointerDown);
    grid.addEventListener("pointermove", onPointerMove);
    grid.addEventListener("pointerup", endStroke);
    grid.addEventListener("pointercancel", endStroke);
    grid.addEventListener("lostpointercapture", endStroke);
    grid.addEventListener("contextmenu", function (event) {
      event.preventDefault();
    });
    grid.addEventListener("keydown", onGridKeyDown);

    toolButtons.forEach(function (button) {
      button.addEventListener("click", function () {
        setTool(button.dataset.tool);
      });
    });
    clearAllBtn.addEventListener("click", clearAll);

    swatchesEl.addEventListener("click", function (event) {
      const button = event.target.closest(".swatch");
      if (!button) return;
      setColor(button.dataset.color);
    });
    customColorInput.addEventListener("input", function () {
      setColor(customColorInput.value);
    });

    undoBtn.addEventListener("click", undo);
    savePngBtn.addEventListener("click", function () {
      const scale = parseInt(exportScaleSelect.value, 10) || 16;
      exportPng(scale);
    });

    document.addEventListener("keydown", onKeyDown);
  }

  // ----- 시작 -----

  function init() {
    buildGrid();
    buildPalette();
    load();
    renderAll();
    renderCursor();
    renderToolbar();
    bindEvents();
  }

  init();
})();
