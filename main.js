/* ============================================================
   ANSI COLORS
   ============================================================ */
const ANSI_COLORS = [
  { code: '30', css: '#000000', name: 'Чёрный' },
  { code: '31', css: '#cc0000', name: 'Красный' },
  { code: '32', css: '#4e9a06', name: 'Зелёный' },
  { code: '33', css: '#c4a000', name: 'Жёлтый' },
  { code: '34', css: '#3465a4', name: 'Синий' },
  { code: '35', css: '#75507b', name: 'Пурпурный' },
  { code: '36', css: '#06989a', name: 'Циан' },
  { code: '37', css: '#d3d7cf', name: 'Белый' },
  { code: '90', css: '#555753', name: 'Тёмно-серый' },
  { code: '91', css: '#ef2929', name: 'Ярко-красный' },
  { code: '92', css: '#8ae234', name: 'Ярко-зелёный' },
  { code: '93', css: '#fce94f', name: 'Ярко-жёлтый' },
  { code: '94', css: '#729fcf', name: 'Ярко-синий' },
  { code: '95', css: '#ad7fa8', name: 'Ярко-пурпурный' },
  { code: '96', css: '#34e2e2', name: 'Ярко-циан' },
  { code: '97', css: '#eeeeec', name: 'Ярко-белый' },
];
const ANSI_BY_CODE = Object.fromEntries(ANSI_COLORS.map(c => [c.code, c]));

/* ============================================================
   SHAPES
   ============================================================ */
const SHAPE_DEFS = [
  { id: 'line', name: 'Линия', svg: '<line x1="5" y1="19" x2="19" y2="5"/>' },
  { id: 'rect', name: 'Прямоугольник', svg: '<rect x="4" y="5" width="16" height="14" rx="1"/>' },
  { id: 'rect-filled', name: 'Прямоугольник (заливка)', svg: '<rect x="4" y="5" width="16" height="14" rx="1" style="fill:currentColor"/>' },
  { id: 'ellipse', name: 'Эллипс', svg: '<circle cx="12" cy="12" r="8"/>' },
  { id: 'ellipse-filled', name: 'Эллипс (заливка)', svg: '<circle cx="12" cy="12" r="8" style="fill:currentColor"/>' },
  { id: 'triangle', name: 'Треугольник', svg: '<polygon points="12 4, 20 20, 4 20"/>' },
  { id: 'triangle-filled', name: 'Треугольник (заливка)', svg: '<polygon points="12 4, 20 20, 4 20" style="fill:currentColor"/>' },
  { id: 'diamond', name: 'Ромб', svg: '<polygon points="12 3, 21 12, 12 21, 3 12"/>' },
  { id: 'diamond-filled', name: 'Ромб (заливка)', svg: '<polygon points="12 3, 21 12, 12 21, 3 12" style="fill:currentColor"/>' },
  { id: 'hexagon', name: 'Шестиугольник', svg: '<polygon points="12 3, 20 7.5, 20 16.5, 12 21, 4 16.5, 4 7.5"/>' },
  { id: 'hexagon-filled', name: 'Шестиугольник (заливка)', svg: '<polygon points="12 3, 20 7.5, 20 16.5, 12 21, 4 16.5, 4 7.5" style="fill:currentColor"/>' },
  { id: 'plus', name: 'Крест', svg: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" style="fill:currentColor"/>' },
  { id: 'star', name: 'Звезда', svg: '<polygon points="12 2, 15 9, 22 9.5, 17 14.5, 18.5 22, 12 18.5, 5.5 22, 7 14.5, 2 9.5, 9 9"/>' },
  { id: 'arrow', name: 'Стрелка', svg: '<polygon points="3 10, 15 10, 15 5, 22 12, 15 19, 15 14, 3 14"/>' },
];
const SHAPE_TOOLS = new Set(SHAPE_DEFS.map(s => s.id));

/* ============================================================
   STATE
   ============================================================ */
const state = {
  name: 'untitled.rosb',
  width: 32, height: 24,
  grid: [],
  colors: [],
  currentChar: '@',
  currentColor: '37',
  colorMode: false,
  tool: 'pencil',
  selection: null,
  selectedCells: [],
  _prevSelection: null,
  clipboard: null,
  undoStack: [],
  redoStack: [],
  dragStart: null,
  shapeStart: null,
  shapeOriginal: null,
  moving: false,
  moveStart: null,
  moveStartFloating: null,
  moveOriginal: null,
  moveOriginalSelection: null,
  moveHistoryPushed: false,
  previewTab: 'terminal',
  hoverCell: null,
  floating: null,
  floatingBase: null,
};

const $ = id => document.getElementById(id);
const gridEl = $('grid');
const symbolGrid = $('symbol-grid');
const symbolCategories = $('symbol-categories');
const symbolSearch = $('symbol-search');
const currentCharInput = $('current-char');
const statusText = $('status-text');
const coordsEl = $('coords');
const selInfo = $('sel-info');
const previewTerminal = $('preview-terminal');
const previewArray = $('preview-array');

/* ============================================================
   HELPERS
   ============================================================ */
function makeGrid(w, h) { return Array.from({length: h}, () => Array(w).fill(' ')); }
function makeColorGrid(w, h) { return Array.from({length: h}, () => Array(w).fill(null)); }
function escapeHtml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function firstGrapheme(str) {
  if (window.Intl && Intl.Segmenter) {
    const seg = new Intl.Segmenter();
    for (const s of seg.segment(str)) return s.segment;
  }
  return Array.from(str)[0] || '';
}

/* ============================================================
   GRID
   ============================================================ */
function initGrid(w, h) {
  state.width = w; state.height = h;
  state.grid = makeGrid(w, h);
  state.colors = makeColorGrid(w, h);
  state.selection = null;
  state._prevSelection = null;
  state.selectedCells = [];
  state.undoStack = []; state.redoStack = [];
  state.hoverCell = null;
  state.floating = null;
  state.floatingBase = null;
  state.moveStartFloating = null;
  renderGrid();
  updateStatus();
  updateUndoRedoButtons();
}

function renderGrid() {
  gridEl.innerHTML = '';
  gridEl.style.gridTemplateColumns = `repeat(${state.width}, 26px)`;
  for (let y = 0; y < state.height; y++) {
    for (let x = 0; x < state.width; x++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.dataset.x = x;
      cell.dataset.y = y;
      gridEl.appendChild(cell);
    }
  }
  refreshGridCells();
}

function getCellEl(x, y) {
  if (y < 0 || y >= state.height || x < 0 || x >= state.width) return null;
  return gridEl.children[y * state.width + x];
}

function updateCellDisplay(x, y) {
  const el = getCellEl(x, y);
  if (!el) return;
  const ch = state.grid[y][x];
  if (ch === ' ') {
    el.textContent = '';
    el.classList.remove('filled');
  } else {
    el.textContent = ch;
    el.classList.add('filled');
  }
  if (state.colorMode) {
    const c = state.colors[y][x];
    const info = c ? ANSI_BY_CODE[c] : null;
    el.style.color = info ? info.css : '';
  } else {
    el.style.color = '';
  }
}

function refreshGridCells() {
  for (let y = 0; y < state.height; y++)
    for (let x = 0; x < state.width; x++)
      updateCellDisplay(x, y);
  applySelectionVisual();
  updatePreview();
  updateArrayPreview();
}

function setCell(x, y, ch, color = null) {
  if (x < 0 || y < 0 || x >= state.width || y >= state.height) return;
  state.grid[y][x] = ch;
  state.colors[y][x] = (ch === ' ') ? null : color;
  updateCellDisplay(x, y);
  updatePreview();
}

/* ============================================================
   HISTORY
   ============================================================ */
function snapshot() {
  return {
    grid: state.grid.map(r => r.slice()),
    colors: state.colors.map(r => r.slice()),
  };
}
function pushHistory() {
  state.undoStack.push(snapshot());
  if (state.undoStack.length > 100) state.undoStack.shift();
  state.redoStack = [];
  updateUndoRedoButtons();
}
function undo() {
  if (!state.undoStack.length) return;
  state.floating = null;
  state.floatingBase = null;
  state.moveStartFloating = null;
  state.redoStack.push(snapshot());
  const snap = state.undoStack.pop();
  state.grid = snap.grid;
  state.colors = snap.colors;
  refreshGridCells();
  updateStatus();
  updateUndoRedoButtons();
}
function redo() {
  if (!state.redoStack.length) return;
  state.floating = null;
  state.floatingBase = null;
  state.moveStartFloating = null;
  state.undoStack.push(snapshot());
  const snap = state.redoStack.pop();
  state.grid = snap.grid;
  state.colors = snap.colors;
  refreshGridCells();
  updateStatus();
  updateUndoRedoButtons();
}
function updateUndoRedoButtons() {
  $('btn-undo').style.opacity = state.undoStack.length ? 1 : 0.35;
  $('btn-redo').style.opacity = state.redoStack.length ? 1 : 0.35;
}

/* ============================================================
   SELECTION
   ============================================================ */
function setSelection(x1, y1, x2, y2) {
  // clamp to grid
  const sx = Math.max(0, Math.min(x1, x2));
  const sy = Math.max(0, Math.min(y1, y2));
  const ex = Math.min(state.width - 1, Math.max(x1, x2));
  const ey = Math.min(state.height - 1, Math.max(y1, y2));
  if (sx > ex || sy > ey) { clearSelection(); return; }
  state.selection = { x1: sx, y1: sy, x2: ex, y2: ey };
  state.selectedCells = [];
  for (let y = sy; y <= ey; y++) {
    for (let x = sx; x <= ex; x++) {
      if (state.grid[y][x] !== ' ') {
        state.selectedCells.push({
          xp: x - sx, yp: y - sy,
          char: state.grid[y][x],
          color: state.colors[y][x],
        });
      }
    }
  }
  applySelectionVisual();
  updateSelectionInfo();
}

function clearSelection() {
  state.selection = null;
  state.selectedCells = [];
  applySelectionVisual();
  updateSelectionInfo();
}

function applySelectionVisual() {
  if (state._prevSelection) {
    const {x1, y1, x2, y2} = state._prevSelection;
    for (let y = y1; y <= y2; y++)
      for (let x = x1; x <= x2; x++) {
        const el = getCellEl(x, y);
        if (el) el.classList.remove('in-selection');
      }
  }
  if (state.selection) {
    const {x1, y1, x2, y2} = state.selection;
    for (let y = y1; y <= y2; y++)
      for (let x = x1; x <= x2; x++) {
        const el = getCellEl(x, y);
        if (el) el.classList.add('in-selection');
      }
  }
  state._prevSelection = state.selection ? {...state.selection} : null;
}

function updateSelectionInfo() {
  if (!state.selection) { selInfo.textContent = ''; return; }
  const {x1, y1, x2, y2} = state.selection;
  const w = x2 - x1 + 1, h = y2 - y1 + 1;
  selInfo.textContent = `Выделено: ${w}×${h} (${state.selectedCells.length} симв.)`;
}

function isInsideSelection(x, y) {
  if (!state.selection) return false;
  const {x1, y1, x2, y2} = state.selection;
  return x >= x1 && x <= x2 && y >= y1 && y <= y2;
}

/* ============================================================
   SHAPE GEOMETRY
   ============================================================ */
function pointInPolygon(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, yi = poly[i].y;
    const xj = poly[j].x, yj = poly[j].y;
    const intersect = ((yi > py) !== (yj > py)) &&
      (px < (xj - xi) * (py - yi) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}
function shapeFromInsideFn(insideFn, x0, y0, x1, y1, filled) {
  const sx = Math.min(x0, x1), sy = Math.min(y0, y1);
  const ex = Math.max(x0, x1), ey = Math.max(y0, y1);
  const points = [];
  for (let y = sy; y <= ey; y++) {
    for (let x = sx; x <= ex; x++) {
      if (!insideFn(x, y)) continue;
      if (filled) points.push({x, y});
      else if (!insideFn(x - 1, y) || !insideFn(x + 1, y) ||
               !insideFn(x, y - 1) || !insideFn(x, y + 1)) points.push({x, y});
    }
  }
  return points;
}
function shapeFromPolygon(poly, x0, y0, x1, y1, filled) {
  const sx = Math.min(x0, x1), sy = Math.min(y0, y1);
  const ex = Math.max(x0, x1), ey = Math.max(y0, y1);
  const inside = (x, y) => pointInPolygon(x + 0.5, y + 0.5, poly);
  const points = [];
  for (let y = sy; y <= ey; y++)
    for (let x = sx; x <= ex; x++) {
      if (!inside(x, y)) continue;
      if (filled) points.push({x, y});
      else if (!inside(x - 1, y) || !inside(x + 1, y) ||
               !inside(x, y - 1) || !inside(x, y + 1)) points.push({x, y});
    }
  return points;
}

function shapeLine(x0, y0, x1, y1) {
  const points = [];
  let dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1;
  let dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let x = x0, y = y0;
  while (true) {
    points.push({x, y});
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x += sx; }
    if (e2 <= dx) { err += dx; y += sy; }
  }
  return points;
}
function shapeRect(x0, y0, x1, y1, filled) {
  const sx = Math.min(x0, x1), sy = Math.min(y0, y1);
  const ex = Math.max(x0, x1), ey = Math.max(y0, y1);
  const points = [];
  for (let y = sy; y <= ey; y++)
    for (let x = sx; x <= ex; x++)
      if (filled || x === sx || x === ex || y === sy || y === ey)
        points.push({x, y});
  return points;
}
function shapeEllipse(x0, y0, x1, y1, filled) {
  const sx = Math.min(x0, x1), sy = Math.min(y0, y1);
  const ex = Math.max(x0, x1), ey = Math.max(y0, y1);
  const w = ex - sx, h = ey - sy;
  if (w === 0 && h === 0) return [{x: sx, y: sy}];
  if (w <= 1 && h <= 1) return shapeRect(sx, sy, ex, ey, filled);
  const cx = (sx + ex) / 2, cy = (sy + ey) / 2;
  const rx = w / 2, ry = h / 2;
  const inside = (x, y) => {
    const dx = (x - cx) / rx, dy = (y - cy) / ry;
    return dx * dx + dy * dy <= 1.0001;
  };
  return shapeFromInsideFn(inside, sx, sy, ex, ey, filled);
}
function shapeTriangle(x0, y0, x1, y1, filled) {
  const sx = Math.min(x0, x1), sy = Math.min(y0, y1);
  const ex = Math.max(x0, x1), ey = Math.max(y0, y1);
  const w = ex - sx, h = ey - sy;
  if (h === 0) return shapeLine(sx, sy, ex, ey);
  if (w === 0) return shapeLine(sx, sy, sx, ey);
  const apexX = (sx + ex) / 2, apexY = sy, baseY = ey;
  const inside = (x, y) => {
    if (y < apexY || y > baseY) return false;
    const t = (y - apexY) / (baseY - apexY);
    const lx = apexX + (sx - apexX) * t;
    const rx2 = apexX + (ex - apexX) * t;
    return x >= lx - 0.5 && x <= rx2 + 0.5;
  };
  return shapeFromInsideFn(inside, sx, sy, ex, ey, filled);
}
function shapeDiamond(x0, y0, x1, y1, filled) {
  const sx = Math.min(x0, x1), sy = Math.min(y0, y1);
  const ex = Math.max(x0, x1), ey = Math.max(y0, y1);
  const cx = (sx + ex) / 2, cy = (sy + ey) / 2;
  const rx = (ex - sx) / 2 + 0.5, ry = (ey - sy) / 2 + 0.5;
  const inside = (x, y) => Math.abs(x - cx) / rx + Math.abs(y - cy) / ry <= 1.0001;
  return shapeFromInsideFn(inside, sx, sy, ex, ey, filled);
}
function shapeHexagon(x0, y0, x1, y1, filled) {
  const sx = Math.min(x0, x1), sy = Math.min(y0, y1);
  const ex = Math.max(x0, x1), ey = Math.max(y0, y1);
  const cx = (sx + ex + 1) / 2, cy = (sy + ey + 1) / 2;
  const rx = (ex - sx + 1) / 2, ry = (ey - sy + 1) / 2;
  const poly = [30, 90, 150, 210, 270, 330].map(a => {
    const rad = a * Math.PI / 180;
    return { x: cx + rx * Math.cos(rad), y: cy + ry * Math.sin(rad) };
  });
  return shapeFromPolygon(poly, sx, sy, ex, ey, filled);
}
function shapeStar(x0, y0, x1, y1, filled) {
  const sx = Math.min(x0, x1), sy = Math.min(y0, y1);
  const ex = Math.max(x0, x1), ey = Math.max(y0, y1);
  const cx = (sx + ex + 1) / 2, cy = (sy + ey + 1) / 2;
  const rx = (ex - sx + 1) / 2, ry = (ey - sy + 1) / 2;
  const poly = [];
  for (let i = 0; i < 10; i++) {
    const ang = (-90 + i * 36) * Math.PI / 180;
    const rad = i % 2 === 0 ? 1 : 0.42;
    poly.push({ x: cx + rx * Math.cos(ang) * rad, y: cy + ry * Math.sin(ang) * rad });
  }
  return shapeFromPolygon(poly, sx, sy, ex, ey, filled);
}
function shapePlus(x0, y0, x1, y1) {
  const sx = Math.min(x0, x1), sy = Math.min(y0, y1);
  const ex = Math.max(x0, x1), ey = Math.max(y0, y1);
  const w = ex - sx + 1, h = ey - sy + 1;
  const tw = Math.max(1, Math.round(w / 3));
  const th = Math.max(1, Math.round(h / 3));
  const cx0 = sx + Math.floor((w - tw) / 2);
  const cy0 = sy + Math.floor((h - th) / 2);
  const points = [];
  for (let y = sy; y <= ey; y++)
    for (let x = sx; x <= ex; x++) {
      const inV = x >= cx0 && x < cx0 + tw;
      const inH = y >= cy0 && y < cy0 + th;
      if (inV || inH) points.push({x, y});
    }
  return points;
}
function shapeArrow(x0, y0, x1, y1) {
  const sx = Math.min(x0, x1), sy = Math.min(y0, y1);
  const ex = Math.max(x0, x1), ey = Math.max(y0, y1);
  const w = ex - sx + 1, h = ey - sy + 1;
  const headW = Math.max(2, Math.round(w * 0.4));
  const shaftH = Math.max(1, Math.round(h / 3));
  const headStartX = ex - headW + 1;
  const cy = sy + Math.floor((h - 1) / 2);
  const points = [];
  const seen = new Set();
  for (let y = sy; y <= ey; y++) {
    for (let x = sx; x <= ex; x++) {
      let include = false;
      if (x < headStartX) {
        if (Math.abs(y - cy) <= Math.floor((shaftH - 1) / 2)) include = true;
      } else {
        const t = (x - headStartX + 1) / headW;
        const halfH = (h / 2) * (1 - t);
        if (Math.abs(y - cy) <= halfH) include = true;
      }
      if (include) {
        const key = x + ',' + y;
        if (!seen.has(key)) { seen.add(key); points.push({x, y}); }
      }
    }
  }
  return points;
}

function getShapePoints(tool, x0, y0, x1, y1) {
  switch (tool) {
    case 'line': return shapeLine(x0, y0, x1, y1);
    case 'rect': return shapeRect(x0, y0, x1, y1, false);
    case 'rect-filled': return shapeRect(x0, y0, x1, y1, true);
    case 'ellipse': return shapeEllipse(x0, y0, x1, y1, false);
    case 'ellipse-filled': return shapeEllipse(x0, y0, x1, y1, true);
    case 'triangle': return shapeTriangle(x0, y0, x1, y1, false);
    case 'triangle-filled': return shapeTriangle(x0, y0, x1, y1, true);
    case 'diamond': return shapeDiamond(x0, y0, x1, y1, false);
    case 'diamond-filled': return shapeDiamond(x0, y0, x1, y1, true);
    case 'hexagon': return shapeHexagon(x0, y0, x1, y1, false);
    case 'hexagon-filled': return shapeHexagon(x0, y0, x1, y1, true);
    case 'plus': return shapePlus(x0, y0, x1, y1);
    case 'star': return shapeStar(x0, y0, x1, y1, false);
    case 'arrow': return shapeArrow(x0, y0, x1, y1);
    default: return [];
  }
}

/* ============================================================
   MOUSE
   ============================================================ */
let isMouseDown = false;
let lastCell = null;

gridEl.addEventListener('mousedown', (e) => {
  const cell = e.target.closest('.cell');
  if (!cell) return;
  e.preventDefault();
  const x = +cell.dataset.x;
  const y = +cell.dataset.y;
  isMouseDown = true;
  lastCell = {x, y};
  state.hoverCell = {x, y};

  if (state.floating && state.tool !== 'move') commitFloating();

  if (state.tool === 'pencil') {
    pushHistory();
    setCell(x, y, state.currentChar, state.colorMode ? state.currentColor : null);
    updateStatus();
    return;
  }
  if (state.tool === 'eraser') {
    pushHistory();
    setCell(x, y, ' ', null);
    updateStatus();
    return;
  }
  if (state.tool === 'eyedropper') {
    const ch = state.grid[y][x];
    const c = state.colors[y][x];
    if (ch !== ' ') {
      selectChar(ch);
      if (state.colorMode && c) selectColor(c);
      toast('Взят символ: ' + ch + (c && state.colorMode ? ' (цвет ' + c + ')' : ''));
    }
    return;
  }
  if (state.tool === 'select') {
    state.dragStart = {x, y};
    setSelection(x, y, x, y);
    return;
  }
  if (state.tool === 'move') {
    if (state.selection && isInsideSelection(x, y)) {
      state.moving = true;
      state.moveStart = {x, y};
      state.moveHistoryPushed = false;
      if (state.floating) {
        state.moveStartFloating = {x: state.floating.x, y: state.floating.y};
      } else {
        state.moveOriginal = snapshot();
        state.moveOriginalSelection = {...state.selection};
      }
    } else if (state.floating) {
      commitFloating();
    }
    return;
  }
  if (SHAPE_TOOLS.has(state.tool)) {
    state.shapeStart = {x, y};
    state.shapeOriginal = snapshot();
    applyShapePreview(x, y);
    return;
  }
});

gridEl.addEventListener('mousemove', (e) => {
  const cell = e.target.closest('.cell');
  if (!cell) return;
  const x = +cell.dataset.x;
  const y = +cell.dataset.y;
  state.hoverCell = {x, y};
  coordsEl.textContent = `x: ${x}, y: ${y}`;
  if (!isMouseDown) return;

  if (state.tool === 'pencil' || state.tool === 'eraser') {
    if (lastCell && (lastCell.x !== x || lastCell.y !== y)) {
      const ch = state.tool === 'pencil' ? state.currentChar : ' ';
      const color = state.tool === 'pencil' && state.colorMode ? state.currentColor : null;
      setCell(x, y, ch, color);
      lastCell = {x, y};
      updateStatus();
    }
    return;
  }
  if (state.tool === 'select' && state.dragStart) {
    setSelection(state.dragStart.x, state.dragStart.y, x, y);
    return;
  }
  if (state.tool === 'move' && state.moving) {
    if (state.floating && state.moveStartFloating) {
      const totalDx = x - state.moveStart.x;
      const totalDy = y - state.moveStart.y;
      if (totalDx !== 0 || totalDy !== 0) {
        if (!state.moveHistoryPushed) {
          pushHistory();
          state.moveHistoryPushed = true;
        }
        moveFloatingTo(state.moveStartFloating.x + totalDx,
                       state.moveStartFloating.y + totalDy);
      }
      return;
    }
    if (state.moveOriginalSelection) {
      const totalDx = x - state.moveStart.x;
      const totalDy = y - state.moveStart.y;
      if (totalDx !== 0 || totalDy !== 0) {
        if (!state.moveHistoryPushed) {
          pushHistory();
          state.moveHistoryPushed = true;
        }
        applyMoveDrag(totalDx, totalDy);
      }
    }
    return;
  }
  if (SHAPE_TOOLS.has(state.tool) && state.shapeStart) {
    applyShapePreview(x, y);
    return;
  }
});

document.addEventListener('mouseup', () => {
  if (isMouseDown) {
    if (state.shapeStart && state.shapeOriginal) {
      state.undoStack.push(state.shapeOriginal);
      if (state.undoStack.length > 100) state.undoStack.shift();
      state.redoStack = [];
      state.shapeStart = null;
      state.shapeOriginal = null;
      refreshGridCells();
      updateStatus();
      updateUndoRedoButtons();
    }
    if (state.moving) {
      refreshGridCells();
      updateStatus();
    }
    if (state.tool === 'pencil' || state.tool === 'eraser') {
      updateArrayPreview();
    }
  }
  isMouseDown = false;
  state.moving = false;
  state.moveStart = null;
  state.moveStartFloating = null;
  state.moveOriginal = null;
  state.moveOriginalSelection = null;
  state.moveHistoryPushed = false;
  state.dragStart = null;
  state.shapeStart = null;
  state.shapeOriginal = null;
});

gridEl.addEventListener('contextmenu', e => e.preventDefault());

/* ============================================================
   SHAPE PREVIEW
   ============================================================ */
function applyShapePreview(x, y) {
  const oldGrid = state.grid.map(r => r.slice());
  const oldColors = state.colors.map(r => r.slice());
  state.grid = state.shapeOriginal.grid.map(r => r.slice());
  state.colors = state.shapeOriginal.colors.map(r => r.slice());
  const points = getShapePoints(state.tool, state.shapeStart.x, state.shapeStart.y, x, y);
  for (const p of points) {
    if (p.x >= 0 && p.y >= 0 && p.x < state.width && p.y < state.height) {
      state.grid[p.y][p.x] = state.currentChar;
      state.colors[p.y][p.x] = state.colorMode ? state.currentColor : null;
    }
  }
  for (let gy = 0; gy < state.height; gy++) {
    for (let gx = 0; gx < state.width; gx++) {
      if (oldGrid[gy][gx] !== state.grid[gy][gx] ||
          oldColors[gy][gx] !== state.colors[gy][gx]) {
        updateCellDisplay(gx, gy);
      }
    }
  }
  updatePreview();
}

/* ============================================================
   MOVE DRAG
   ============================================================ */
function applyMoveDrag(totalDx, totalDy) {
  const {x1, y1, x2, y2} = state.moveOriginalSelection;
  const dx = Math.max(-x1, Math.min(state.width - 1 - x2, totalDx));
  const dy = Math.max(-y1, Math.min(state.height - 1 - y2, totalDy));

  state.grid = state.moveOriginal.grid.map(r => r.slice());
  state.colors = state.moveOriginal.colors.map(r => r.slice());
  for (let y = y1; y <= y2; y++)
    for (let x = x1; x <= x2; x++) {
      state.grid[y][x] = ' ';
      state.colors[y][x] = null;
    }

  for (const c of state.selectedCells) {
    const nx = x1 + dx + c.xp;
    const ny = y1 + dy + c.yp;
    if (nx >= 0 && ny >= 0 && nx < state.width && ny < state.height) {
      state.grid[ny][nx] = c.char;
      state.colors[ny][nx] = c.color || null;
    }
  }

  state.selection = {x1: x1 + dx, y1: y1 + dy, x2: x2 + dx, y2: y2 + dy};

  for (let gy = 0; gy < state.height; gy++)
    for (let gx = 0; gx < state.width; gx++)
      updateCellDisplay(gx, gy);
  applySelectionVisual();
  updatePreview();
  updateStatus();
}

/* ============================================================
   FLOATING LAYER (paste / duplicate)
   ============================================================ */
function commitFloating() {
  if (!state.floating) return;
  state.floating = null;
  state.floatingBase = null;
  state.moveStartFloating = null;
}

function renderFloating() {
  const f = state.floating;
  const base = state.floatingBase;
  if (!f || !base) return;
  state.grid = base.grid.map(r => r.slice());
  state.colors = base.colors.map(r => r.slice());
  for (const c of f.cells) {
    const nx = f.x + c.xp;
    const ny = f.y + c.yp;
    if (nx >= 0 && ny >= 0 && nx < state.width && ny < state.height) {
      state.grid[ny][nx] = c.char;
      state.colors[ny][nx] = c.color || null;
    }
  }
}

function moveFloatingTo(nx, ny) {
  const f = state.floating;
  if (!f) return;
  nx = Math.max(0, Math.min(Math.max(0, state.width - f.w), nx));
  ny = Math.max(0, Math.min(Math.max(0, state.height - f.h), ny));
  f.x = nx;
  f.y = ny;
  renderFloating();
  setSelection(nx, ny, nx + f.w - 1, ny + f.h - 1);
  refreshGridCells();
  updateStatus();
}

/* ============================================================
   OPERATIONS
   ============================================================ */
function deleteSelection() {
  if (!state.selection) return;
  pushHistory();
  if (state.floating) {
    const base = state.floatingBase;
    state.floating = null;
    state.floatingBase = null;
    state.moveStartFloating = null;
    if (base) {
      state.grid = base.grid.map(r => r.slice());
      state.colors = base.colors.map(r => r.slice());
    }
    clearSelection();
    refreshGridCells();
    updateStatus();
    return;
  }
  const {x1, y1, x2, y2} = state.selection;
  for (let y = y1; y <= y2; y++)
    for (let x = x1; x <= x2; x++)
      setCell(x, y, ' ', null);
  clearSelection();
  updateStatus();
  updateArrayPreview();
}

function copySelection() {
  if (!state.selection) return;
  state.clipboard = state.selectedCells.map(c => ({...c}));
  toast('Скопировано: ' + state.clipboard.length + ' симв.');
}

function pasteAtCursor() {
  if (!state.clipboard || !state.clipboard.length) { toast('Буфер пуст'); return; }
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const c of state.clipboard) {
    minX = Math.min(minX, c.xp); maxX = Math.max(maxX, c.xp);
    minY = Math.min(minY, c.yp); maxY = Math.max(maxY, c.yp);
  }
  const w = maxX - minX + 1, h = maxY - minY + 1;
  const cells = state.clipboard.map(c => ({
    xp: c.xp - minX,
    yp: c.yp - minY,
    char: c.char,
    color: c.color || null,
  }));
  const target = state.hoverCell || {x: Math.floor(state.width / 2), y: Math.floor(state.height / 2)};
  let ox = target.x - Math.floor((w - 1) / 2);
  let oy = target.y - Math.floor((h - 1) / 2);
  ox = Math.max(0, Math.min(Math.max(0, state.width - w), ox));
  oy = Math.max(0, Math.min(Math.max(0, state.height - h), oy));
  commitFloating();
  pushHistory();
  state.floatingBase = snapshot();
  state.floating = { cells, w, h, x: ox, y: oy };
  renderFloating();
  setSelection(ox, oy, ox + w - 1, oy + h - 1);
  refreshGridCells();
  updateStatus();
  toast('Вставлено - можно перетаскивать, старые символы не пострадают');
}

function duplicateSelection() {
  if (!state.selection) { toast('Нет выделения'); return; }
  const sourceCells = state.selectedCells.map(c => ({...c}));
  if (!sourceCells.length) { toast('Выделение пустое'); return; }
  const {x1, y1, x2, y2} = state.selection;
  const w = x2 - x1 + 1, h = y2 - y1 + 1;
  commitFloating();
  let dx, dy;
  if (state.hoverCell) {
    dx = state.hoverCell.x - Math.floor((w - 1) / 2) - x1;
    dy = state.hoverCell.y - Math.floor((h - 1) / 2) - y1;
  } else {
    dx = 1; dy = 1;
  }
  dx = Math.max(-x1, Math.min(state.width - 1 - x2, dx));
  dy = Math.max(-y1, Math.min(state.height - 1 - y2, dy));
  if (dx === 0 && dy === 0) {
    const candidates = [[1, 1], [1, 0], [0, 1], [-1, 1], [1, -1], [-1, -1], [-1, 0], [0, -1]];
    for (const [cx, cy] of candidates) {
      const ndx = Math.max(-x1, Math.min(state.width - 1 - x2, cx));
      const ndy = Math.max(-y1, Math.min(state.height - 1 - y2, cy));
      if (ndx !== 0 || ndy !== 0) { dx = ndx; dy = ndy; break; }
    }
  }
  const nx = x1 + dx, ny = y1 + dy;
  pushHistory();
  state.clipboard = sourceCells.map(c => ({...c}));
  state.floatingBase = snapshot();
  state.floating = {
    cells: sourceCells.map(c => ({
      xp: c.xp, yp: c.yp, char: c.char, color: c.color || null,
    })),
    w, h, x: nx, y: ny,
  };
  renderFloating();
  setTool('move');
  setSelection(nx, ny, nx + w - 1, ny + h - 1);
  refreshGridCells();
  updateStatus();
  toast('Дублировано - перетащите мышью, оригинал останется на месте');
}

function rotateSelection(dir = 'right') {
  if (!state.selection) { toast('Нет выделения'); return; }
  pushHistory();
  if (state.floating) {
    const f = state.floating;
    const w = f.w, h = f.h;
    f.cells = f.cells.map(c => dir === 'right'
      ? { xp: h - 1 - c.yp, yp: c.xp, char: c.char, color: c.color }
      : { xp: c.yp, yp: w - 1 - c.xp, char: c.char, color: c.color });
    f.w = h;
    f.h = w;
    f.x = Math.max(0, Math.min(Math.max(0, state.width - f.w), f.x));
    f.y = Math.max(0, Math.min(Math.max(0, state.height - f.h), f.y));
    renderFloating();
    setSelection(f.x, f.y, f.x + f.w - 1, f.y + f.h - 1);
    refreshGridCells();
    updateStatus();
    return;
  }
  const {x1, y1, x2, y2} = state.selection;
  const w = x2 - x1 + 1, h = y2 - y1 + 1;
  const block = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      block.push({
        xp: x, yp: y,
        char: state.grid[y1 + y][x1 + x],
        color: state.colors[y1 + y][x1 + x],
      });
  for (let y = y1; y <= y2; y++)
    for (let x = x1; x <= x2; x++) {
      state.grid[y][x] = ' '; state.colors[y][x] = null;
    }
  let rotated;
  if (dir === 'right') {
    rotated = block.map(c => ({xp: h - 1 - c.yp, yp: c.xp, char: c.char, color: c.color}));
  } else {
    rotated = block.map(c => ({xp: c.yp, yp: w - 1 - c.xp, char: c.char, color: c.color}));
  }
  for (const c of rotated) {
    const nx = x1 + c.xp, ny = y1 + c.yp;
    if (nx >= 0 && ny >= 0 && nx < state.width && ny < state.height) {
      state.grid[ny][nx] = c.char;
      state.colors[ny][nx] = c.color;
    }
  }
  const nw = h, nh = w;
  setSelection(x1, y1, x1 + nw - 1, y1 + nh - 1);
  refreshGridCells();
  updateStatus();
}

function flipSelection(dir) {
  if (!state.selection) { toast('Нет выделения'); return; }
  pushHistory();
  if (state.floating) {
    const f = state.floating;
    f.cells = f.cells.map(c => dir === 'h'
      ? { xp: f.w - 1 - c.xp, yp: c.yp, char: c.char, color: c.color }
      : { xp: c.xp, yp: f.h - 1 - c.yp, char: c.char, color: c.color });
    renderFloating();
    setSelection(f.x, f.y, f.x + f.w - 1, f.y + f.h - 1);
    refreshGridCells();
    updateStatus();
    return;
  }
  const {x1, y1, x2, y2} = state.selection;
  const w = x2 - x1 + 1, h = y2 - y1 + 1;
  const block = [];
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      block.push({
        xp: x, yp: y,
        char: state.grid[y1 + y][x1 + x],
        color: state.colors[y1 + y][x1 + x],
      });
  for (let y = y1; y <= y2; y++)
    for (let x = x1; x <= x2; x++) {
      state.grid[y][x] = ' '; state.colors[y][x] = null;
    }
  for (const c of block) {
    let nx, ny;
    if (dir === 'h') { nx = w - 1 - c.xp; ny = c.yp; }
    else { nx = c.xp; ny = h - 1 - c.yp; }
    const gx = x1 + nx, gy = y1 + ny;
    if (gx >= 0 && gy >= 0 && gx < state.width && gy < state.height) {
      state.grid[gy][gx] = c.char;
      state.colors[gy][gx] = c.color;
    }
  }
  setSelection(x1, y1, x2, y2);
  refreshGridCells();
  updateStatus();
}

function centerModel() {
  commitFloating();
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let y = 0; y < state.height; y++)
    for (let x = 0; x < state.width; x++)
      if (state.grid[y][x] !== ' ') {
        minX = Math.min(minX, x); maxX = Math.max(maxX, x);
        minY = Math.min(minY, y); maxY = Math.max(maxY, y);
      }
  if (!isFinite(minX)) { toast('Холст пуст'); return; }
  const bw = maxX - minX + 1, bh = maxY - minY + 1;
  const dx = Math.floor((state.width - bw) / 2) - minX;
  const dy = Math.floor((state.height - bh) / 2) - minY;
  if (dx === 0 && dy === 0) { toast('Уже по центру'); return; }
  pushHistory();
  const oldGrid = state.grid.map(r => r.slice());
  const oldColors = state.colors.map(r => r.slice());
  for (let y = 0; y < state.height; y++)
    for (let x = 0; x < state.width; x++) {
      state.grid[y][x] = ' '; state.colors[y][x] = null;
    }
  for (let y = 0; y < state.height; y++)
    for (let x = 0; x < state.width; x++) {
      if (oldGrid[y][x] !== ' ') {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < state.width && ny < state.height) {
          state.grid[ny][nx] = oldGrid[y][x];
          state.colors[ny][nx] = oldColors[y][x];
        }
      }
    }
  clearSelection();
  refreshGridCells();
  updateStatus();
  toast('Отцентрировано');
}

/* ============================================================
   SYMBOLS
   ============================================================ */
const SYMBOL_CATEGORIES = {
  'Базовые': ' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~',
  'Стрелки': '←↑→↓↔↕↖↗↘↙↚↛↜↝↞↟↠↡↢↣↤↥↦↧↨↩↪↫↬↭↮↯↰↱↲↳↴↵↶↷↸↹↺↻',
  'Блоки': '█▉▊▋▌▍▎▏░▒▓▔▕▖▗▘▙▚▛▜▝▞▟■□▪▫▬▭▮▯',
  'Рамки': '─│┌┐└┘├┤┬┴┼═║╔╗╚╝╠╣╦╩╬╭╮╯╰',
  'Математика': '±×÷≠≈∞√∑∏∫∂∆∇∈∉∋∌∍∎∏∐∑−∓∔∕∖∗∘∙√∛∜∝∞∟∠∡∢∣∤∥∦∧∨∩∪∫∬∭∮∯∰∱∲∳',
  'Геометрия': '■□▢▣▤▥▦▧▨▩▪▫▬▭▮▯▲△▶▷▼▽◀◁◆◇◈◉◊○●◐◑◒◓◔◕◖◗',
  'Прочее': '☀☁☂☃☄★☆☎☏☐☑☒✓✔✕✖✗✘✙✚✛✜✝✞✟✠✡✢✣✤✥✦✧✨✩✪✫✬✭✮✯✰',
};
let currentCategory = 'Базовые';
let allSymbols = [];

function buildAllSymbols() {
  const set = new Set();
  for (const chars of Object.values(SYMBOL_CATEGORIES))
    for (const ch of chars) set.add(ch);
  allSymbols = Array.from(set);
}
function renderCategories() {
  symbolCategories.innerHTML = '';
  for (const cat of Object.keys(SYMBOL_CATEGORIES)) {
    const btn = document.createElement('button');
    btn.className = 'cat-btn' + (cat === currentCategory ? ' active' : '');
    btn.textContent = cat;
    btn.addEventListener('click', () => {
      currentCategory = cat;
      renderCategories();
      renderSymbols();
    });
    symbolCategories.appendChild(btn);
  }
}
function renderSymbols() {
  const q = symbolSearch.value.toLowerCase();
  const chars = q ? allSymbols.filter(ch => ch.toLowerCase().includes(q))
                  : Array.from(SYMBOL_CATEGORIES[currentCategory] || '');
  symbolGrid.innerHTML = '';
  for (const ch of chars) {
    const el = document.createElement('div');
    el.className = 'sym-item' + (ch === state.currentChar ? ' active' : '');
    el.textContent = ch;
    el.addEventListener('click', () => selectChar(ch));
    symbolGrid.appendChild(el);
  }
}
function selectChar(ch) {
  state.currentChar = ch;
  currentCharInput.value = ch;
  renderSymbols();
}
currentCharInput.addEventListener('input', () => {
  const v = currentCharInput.value;
  if (!v) return;
  const g = firstGrapheme(v);
  if (g) { state.currentChar = g; renderSymbols(); }
});
symbolSearch.addEventListener('input', renderSymbols);

/* ============================================================
   COLORS
   ============================================================ */
function renderColorPalette() {
  const grid = $('color-grid');
  grid.innerHTML = '';
  for (const c of ANSI_COLORS) {
    const el = document.createElement('div');
    el.className = 'color-item' + (c.code === state.currentColor ? ' active' : '');
    el.style.background = c.css;
    el.title = c.name + ' (' + c.code + ')';
    el.addEventListener('click', () => selectColor(c.code));
    grid.appendChild(el);
  }
}
function selectColor(code) {
  state.currentColor = code;
  renderColorPalette();
  if (state.selection && state.colorMode) {
    commitFloating();
    pushHistory();
    const {x1, y1, x2, y2} = state.selection;
    for (let y = y1; y <= y2; y++)
      for (let x = x1; x <= x2; x++)
        if (state.grid[y][x] !== ' ') state.colors[y][x] = code;
    setSelection(x1, y1, x2, y2);
    refreshGridCells();
    updateStatus();
  }
}

$('color-mode').addEventListener('change', (e) => {
  state.colorMode = e.target.checked;
  $('color-panel').style.display = state.colorMode ? 'block' : 'none';
  refreshGridCells();
  updateStatus();
});

/* ============================================================
   TOOLS
   ============================================================ */
function setTool(name) {
  if (state.floating && name !== 'move') commitFloating();
  state.tool = name;
  document.querySelectorAll('.tool-btn[data-tool]').forEach(b => {
    b.classList.toggle('active', b.dataset.tool === name);
  });
  const isShape = SHAPE_TOOLS.has(name);
  $('shape-btn').classList.toggle('active', isShape);
  if (isShape) setShapeIcon(name);
  if (name !== 'select' && name !== 'move') clearSelection();
}
document.querySelectorAll('.tool-btn[data-tool]').forEach(btn => {
  btn.addEventListener('click', () => setTool(btn.dataset.tool));
});

/* ============================================================
   SHAPE FLYOUT
   ============================================================ */
function setShapeIcon(shapeId) {
  const def = SHAPE_DEFS.find(s => s.id === shapeId) || SHAPE_DEFS[0];
  $('shape-btn').innerHTML = `<svg viewBox="0 0 24 24">${def.svg}</svg>`;
}
function buildShapeFlyout() {
  const fly = $('shape-flyout');
  fly.innerHTML = '';
  for (const def of SHAPE_DEFS) {
    const b = document.createElement('button');
    b.className = 'shape-item';
    b.dataset.shape = def.id;
    b.title = def.name;
    b.innerHTML = `<svg viewBox="0 0 24 24">${def.svg}</svg>`;
    b.addEventListener('click', () => {
      setTool(def.id);
      fly.classList.remove('open');
      updateFlyoutActive();
    });
    fly.appendChild(b);
  }
  setShapeIcon('line');
  updateFlyoutActive();
}
function updateFlyoutActive() {
  document.querySelectorAll('.shape-item').forEach(b => {
    b.classList.toggle('active', b.dataset.shape === state.tool);
  });
}
$('shape-btn').addEventListener('click', (e) => {
  e.stopPropagation();
  const fly = $('shape-flyout');
  if (fly.classList.contains('open')) { fly.classList.remove('open'); return; }
  const rect = $('shape-btn').getBoundingClientRect();
  fly.style.left = (rect.right + 6) + 'px';
  fly.style.top = rect.top + 'px';
  fly.classList.add('open');
  updateFlyoutActive();
});
document.addEventListener('mousedown', (e) => {
  const fly = $('shape-flyout');
  if (!fly.classList.contains('open')) return;
  if (fly.contains(e.target)) return;
  if ($('shape-btn').contains(e.target)) return;
  fly.classList.remove('open');
});

/* ============================================================
   THEME
   ============================================================ */
let currentTheme = document.documentElement.dataset.theme || 'dark';
function updateThemeIcon() {
  document.querySelectorAll('.theme-btn').forEach(btn => {
    if (currentTheme === 'dark') {
      btn.innerHTML = `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>`;
    } else {
      btn.innerHTML = `<svg viewBox="0 0 24 24"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
    }
  });
}
document.querySelectorAll('.theme-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    currentTheme = currentTheme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = currentTheme;
    try { localStorage.setItem('trosob-theme', currentTheme); } catch(e) {}
    updateThemeIcon();
  });
});

/* ============================================================
   EXPORT / IMPORT
   ============================================================ */
function buildRosbData() {
  const arr = [];
  for (let y = 0; y < state.height; y++)
    for (let x = 0; x < state.width; x++) {
      if (state.grid[y][x] !== ' ') {
        const item = { xp: x, yp: y, char: state.grid[y][x] };
        if (state.colorMode) {
          const c = state.colors[y][x];
          if (c) item.color = '\x1b[' + c + 'm';
        }
        arr.push(item);
      }
    }
  return arr;
}

function parseColorCode(colorStr) {
  if (!colorStr) return null;
  let m = /^\x1b\[(\d+)m$/.exec(colorStr);
  if (m) return m[1];
  m = /^\\033\[(\d+)m$/.exec(colorStr);
  if (m) return m[1];
  m = /^\\x1b\[(\d+)m$/.exec(colorStr);
  if (m) return m[1];
  m = /^\\u001b\[(\d+)m$/.exec(colorStr);
  if (m) return m[1];
  return null;
}

function getExportFilename() {
  let n = (state.name || 'sprite').trim() || 'sprite';
  if (!/\.(rosb|json)$/i.test(n)) n += '.rosb';
  return n;
}

$('btn-export').addEventListener('click', () => {
  const data = buildRosbData();
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], {type: 'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = getExportFilename();
  a.click();
  toast('Экспортировано: ' + data.length + ' клеток → ' + getExportFilename());
});

$('btn-import').addEventListener('click', () => {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.rosb,.json';
  input.onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result);
        if (!Array.isArray(data)) throw new Error('Не массив');
        let maxX = 0, maxY = 0;
        let hasColor = false;
        for (const p of data) {
          maxX = Math.max(maxX, p.xp);
          maxY = Math.max(maxY, p.yp);
          if (p.color) hasColor = true;
        }
        const w = Math.max(maxX + 1, 8);
        const h = Math.max(maxY + 1, 8);
        initGrid(w, h);
        $('grid-width').value = w;
        $('grid-height').value = h;
        if (hasColor) {
          state.colorMode = true;
          $('color-mode').checked = true;
          $('color-panel').style.display = 'block';
        }
        for (const p of data) {
          if (p.yp >= 0 && p.yp < h && p.xp >= 0 && p.xp < w) {
            state.grid[p.yp][p.xp] = p.char || '@';
            state.colors[p.yp][p.xp] = parseColorCode(p.color);
          }
        }
        state.name = file.name || state.name;
        $('file-name').value = state.name;
        refreshGridCells();
        updateStatus();
        toast('Импортировано: ' + data.length + ' клеток');
      } catch (err) {
        alert('Ошибка импорта: ' + err.message);
      }
    };
    reader.readAsText(file);
  };
  input.click();
});

/* ============================================================
   SERIALIZE / DESERIALIZE
   ============================================================ */
function serializeState() {
  return {
    name: state.name,
    width: state.width,
    height: state.height,
    colorMode: state.colorMode,
    cells: buildRosbData(),
  };
}

function loadStateData(data) {
  initGrid(data.width, data.height);
  state.name = data.name || 'untitled.rosb';
  state.colorMode = !!data.colorMode;
  $('color-mode').checked = state.colorMode;
  $('color-panel').style.display = state.colorMode ? 'block' : 'none';
  $('file-name').value = state.name;
  $('grid-width').value = data.width;
  $('grid-height').value = data.height;
  for (const p of data.cells || []) {
    if (p.yp >= 0 && p.yp < state.height && p.xp >= 0 && p.xp < state.width) {
      state.grid[p.yp][p.xp] = p.char || '@';
      state.colors[p.yp][p.xp] = parseColorCode(p.color);
    }
  }
  refreshGridCells();
  updateStatus();
  updateArrayPreview();
}

/* ============================================================
   CURRENT SESSION AUTOSAVE
   ============================================================ */
let saveTimer = null;
function scheduleCurrentSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    try {
      localStorage.setItem('trosob-current', JSON.stringify(serializeState()));
    } catch(e) {}
  }, 400);
}

/* ============================================================
   BACKUPS
   ============================================================ */
function loadBackups() {
  try { return JSON.parse(localStorage.getItem('trosob-backups') || '[]'); }
  catch(e) { return []; }
}
function saveBackups(list) {
  try { localStorage.setItem('trosob-backups', JSON.stringify(list)); } catch(e) {}
}
function addBackup() {
  const cells = buildRosbData();
  if (!cells.length) return;
  const list = loadBackups();
  const sig = JSON.stringify(cells);
  if (list.length && JSON.stringify(list[0].cells) === sig) return;
  list.unshift({
    ts: Date.now(),
    name: state.name,
    width: state.width,
    height: state.height,
    colorMode: state.colorMode,
    cells,
  });
  if (list.length > 30) list.length = 30;
  saveBackups(list);
}
function renderBackups() {
  const list = loadBackups();
  const countEl = $('backups-count');
  if (countEl) countEl.textContent = 'Бекапы: ' + list.length;
  const el = $('backups-list');
  el.innerHTML = '';
  if (!list.length) {
    el.innerHTML = '<div class="backups-empty">Пока нет бекапов. Бекап создаётся автоматически каждые 5 минут работы в редакторе.</div>';
    return;
  }
  for (let i = 0; i < list.length; i++) {
    const b = list[i];
    const item = document.createElement('div');
    item.className = 'backup-item';
    const d = new Date(b.ts);
    const time = d.toLocaleTimeString('ru-RU', {hour: '2-digit', minute: '2-digit'});
    const date = d.toLocaleDateString('ru-RU', {day: '2-digit', month: '2-digit'});
    item.innerHTML =
      '<div class="backup-meta">' +
        '<div class="backup-name">' + escapeHtml(b.name || 'sprite.rosb') + '</div>' +
        '<div class="backup-sub">' + date + ' ' + time + ' · ' + b.width + '×' + b.height + ' · ' + b.cells.length + ' клеток</div>' +
      '</div>' +
      '<button class="mini-btn" data-act="restore">Восстановить</button>' +
      '<button class="mini-btn" data-act="delete">✕</button>';
    item.querySelector('[data-act="restore"]').addEventListener('click', () => {
      loadStateData(b);
      showPage('page-editor');
      toast('Восстановлен бекап от ' + date + ' ' + time);
    });
    item.querySelector('[data-act="delete"]').addEventListener('click', () => {
      const l = loadBackups();
      l.splice(i, 1);
      saveBackups(l);
      renderBackups();
    });
    el.appendChild(item);
  }
}
$('backups-clear').addEventListener('click', () => {
  if (!confirm('Удалить все бекапы?')) return;
  saveBackups([]);
  renderBackups();
  toast('Бекапы очищены');
});

/* ============================================================
   PAGE NAVIGATION
   ============================================================ */
function showPage(id) {
  document.querySelectorAll('.page').forEach(p => {
    p.classList.toggle('active', p.id === id);
  });
  if (id === 'page-home') {
    renderBackups();
    updateHomeButtons();
  }
  if (id === 'page-editor') {
    scheduleCurrentSave();
  }
}

function updateHomeButtons() {
  let hasCurrent = false;
  try { hasCurrent = !!localStorage.getItem('trosob-current'); } catch(e) {}
  $('home-continue').style.display = hasCurrent ? '' : 'none';
}

$('btn-home').addEventListener('click', () => {
  try {
    localStorage.setItem('trosob-current', JSON.stringify(serializeState()));
  } catch(e) {}
  showPage('page-home');
});

$('home-new').addEventListener('click', () => {
  state.name = 'untitled.rosb';
  $('file-name').value = state.name;
  state.colorMode = false;
  $('color-mode').checked = false;
  $('color-panel').style.display = 'none';
  initGrid(32, 24);
  $('grid-width').value = 32;
  $('grid-height').value = 24;
  showPage('page-editor');
});

$('home-import').addEventListener('click', () => {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.rosb,.json';
  input.onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result);
        if (!Array.isArray(data)) throw new Error('Не массив');
        let maxX = 0, maxY = 0, hasColor = false;
        for (const p of data) {
          maxX = Math.max(maxX, p.xp);
          maxY = Math.max(maxY, p.yp);
          if (p.color) hasColor = true;
        }
        const w = Math.max(maxX + 1, 8), h = Math.max(maxY + 1, 8);
        initGrid(w, h);
        $('grid-width').value = w;
        $('grid-height').value = h;
        state.colorMode = hasColor;
        $('color-mode').checked = hasColor;
        $('color-panel').style.display = hasColor ? 'block' : 'none';
        for (const p of data) {
          if (p.yp >= 0 && p.yp < h && p.xp >= 0 && p.xp < w) {
            state.grid[p.yp][p.xp] = p.char || '@';
            state.colors[p.yp][p.xp] = parseColorCode(p.color);
          }
        }
        state.name = file.name || 'untitled.rosb';
        $('file-name').value = state.name;
        refreshGridCells();
        updateStatus();
        showPage('page-editor');
        toast('Импортировано: ' + data.length + ' клеток');
      } catch (err) {
        alert('Ошибка импорта: ' + err.message);
      }
    };
    reader.readAsText(file);
  };
  input.click();
});

$('home-continue').addEventListener('click', () => {
  try {
    const data = JSON.parse(localStorage.getItem('trosob-current'));
    loadStateData(data);
    showPage('page-editor');
    toast('Продолжено');
  } catch(e) {
    alert('Не удалось загрузить последнюю сессию');
  }
});

/* ============================================================
   FILE NAME
   ============================================================ */
$('file-name').addEventListener('input', (e) => {
  state.name = e.target.value || 'untitled.rosb';
  scheduleCurrentSave();
});

/* ============================================================
   BUTTONS
   ============================================================ */
$('btn-delete').addEventListener('click', deleteSelection);
$('btn-copy').addEventListener('click', copySelection);
$('btn-paste').addEventListener('click', pasteAtCursor);
$('btn-rot-left').addEventListener('click', () => rotateSelection('left'));
$('btn-rot-right').addEventListener('click', () => rotateSelection('right'));
$('btn-flip-h').addEventListener('click', () => flipSelection('h'));
$('btn-flip-v').addEventListener('click', () => flipSelection('v'));
$('btn-undo').addEventListener('click', undo);
$('btn-redo').addEventListener('click', redo);
$('btn-center').addEventListener('click', centerModel);

$('btn-apply-size').addEventListener('click', () => {
  const w = Math.max(1, Math.min(120, parseInt($('grid-width').value) || 32));
  const h = Math.max(1, Math.min(80, parseInt($('grid-height').value) || 24));
  $('grid-width').value = w;
  $('grid-height').value = h;
  initGrid(w, h);
});

/* ============================================================
   PREVIEWS
   ============================================================ */
function updatePreview() {
  if (!state.colorMode) {
    previewTerminal.textContent = state.grid.map(r => r.join('')).join('\n');
    return;
  }
  const lines = [];
  for (let y = 0; y < state.height; y++) {
    let line = '';
    for (let x = 0; x < state.width; x++) {
      const ch = state.grid[y][x];
      const c = state.colors[y][x];
      const safeCh = escapeHtml(ch);
      if (ch === ' ' || !c) {
        line += safeCh;
      } else {
        const info = ANSI_BY_CODE[c];
        const css = info ? info.css : 'inherit';
        line += `<span style="color:${css}">${safeCh}</span>`;
      }
    }
    lines.push(line);
  }
  previewTerminal.innerHTML = lines.join('\n');
}

function getArrayPlainText() {
  const data = buildRosbData();
  if (!data.length) return 'sprite = []';
  const lines = data.map(p => {
    const ch = p.char.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    let parts = [`{'xp': ${p.xp}, 'yp': ${p.yp}, 'char': '${ch}'`];
    if (p.color !== undefined) {
      const m = /^\x1b\[(\d+)m$/.exec(p.color);
      const code = m ? m[1] : null;
      if (code) parts.push(`, 'color': '\\033[${code}m'`);
    }
    parts.push('},');
    return '    ' + parts.join('');
  });
  return 'sprite = [\n' + lines.join('\n') + '\n]';
}

function updateArrayPreview() {
  const data = buildRosbData();
  if (!data.length) {
    previewArray.innerHTML =
      `<span class="code-var">sprite</span> <span class="code-punct">=</span> <span class="code-punct">[]</span>`;
    return;
  }
  const parts = [];
  parts.push(`<span class="code-var">sprite</span> <span class="code-punct">=</span> <span class="code-punct">[</span>`);
  for (const p of data) {
    const chEsc = p.char.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
    const safeCh = escapeHtml(chEsc);
    let colorPart = '';
    if (p.color !== undefined) {
      const m = /^\x1b\[(\d+)m$/.exec(p.color);
      const code = m ? m[1] : null;
      if (code) {
        colorPart = `, <span class="code-key">'color'</span><span class="code-punct">:</span> <span class="code-str">'\\033[${code}m'</span>`;
      }
    }
    parts.push(
      `\n    <span class="code-punct">{</span>` +
      `<span class="code-key">'xp'</span><span class="code-punct">:</span> ` +
      `<span class="code-num">${p.xp}</span><span class="code-punct">,</span> ` +
      `<span class="code-key">'yp'</span><span class="code-punct">:</span> ` +
      `<span class="code-num">${p.yp}</span><span class="code-punct">,</span> ` +
      `<span class="code-key">'char'</span><span class="code-punct">:</span> ` +
      `<span class="code-str">'${safeCh}'</span>` +
      colorPart +
      `<span class="code-punct">},</span>`
    );
  }
  parts.push(`\n<span class="code-punct">]</span>`);
  previewArray.innerHTML = parts.join('');
}

document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    state.previewTab = tab.dataset.tab;
    previewTerminal.classList.toggle('active', state.previewTab === 'terminal');
    previewArray.classList.toggle('active', state.previewTab === 'array');
    $('copy-array').style.display = state.previewTab === 'array' ? 'inline-flex' : 'none';
    if (state.previewTab === 'array') updateArrayPreview();
  });
});

$('copy-array').addEventListener('click', async () => {
  const text = getArrayPlainText();
  try {
    await navigator.clipboard.writeText(text);
    toast('Скопировано в буфер');
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    toast('Скопировано в буфер');
  }
});

$('preview-toggle').addEventListener('click', () => {
  const panel = $('preview-panel');
  panel.classList.toggle('collapsed');
  const svg = $('preview-toggle').querySelector('svg');
  if (svg) svg.style.transform = panel.classList.contains('collapsed') ? 'rotate(-90deg)' : 'rotate(0deg)';
});

/* ============================================================
   KEYBOARD (layout-independent via e.code)
   ============================================================ */
document.addEventListener('keydown', (e) => {
  if (!document.getElementById('page-editor').classList.contains('active')) return;
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

  const ctrl = e.ctrlKey || e.metaKey;
  const code = e.code;

  if (ctrl) {
    switch (code) {
      case 'KeyZ': e.preventDefault(); if (e.shiftKey) redo(); else undo(); break;
      case 'KeyY': e.preventDefault(); redo(); break;
      case 'KeyC': e.preventDefault(); copySelection(); break;
      case 'KeyV': e.preventDefault(); pasteAtCursor(); break;
      case 'KeyD': e.preventDefault(); duplicateSelection(); break;
      case 'KeyS': e.preventDefault(); $('btn-export').click(); break;
      case 'KeyO': e.preventDefault(); $('btn-import').click(); break;
    }
    return;
  }

  switch (code) {
    case 'KeyB': setTool('pencil'); break;
    case 'KeyE': setTool('eraser'); break;
    case 'KeyI': setTool('eyedropper'); break;
    case 'KeyM': setTool('select'); break;
    case 'KeyV': setTool('move'); break;
    case 'KeyL': setTool('line'); break;
    case 'KeyU': setTool('rect'); break;
    case 'KeyO': setTool('ellipse'); break;
    case 'KeyT': setTool('triangle'); break;
    case 'KeyR': e.preventDefault(); if (e.shiftKey) rotateSelection('left'); else rotateSelection('right'); break;
    case 'KeyH': e.preventDefault(); if (e.shiftKey) flipSelection('v'); else flipSelection('h'); break;
    case 'Delete': case 'Backspace':
      if (state.selection) { e.preventDefault(); deleteSelection(); }
      break;
    case 'Escape':
      commitFloating();
      clearSelection();
      break;
  }
});

/* ============================================================
   STATUS / TOAST
   ============================================================ */
function updateStatus() {
  let filled = 0;
  for (let y = 0; y < state.height; y++)
    for (let x = 0; x < state.width; x++)
      if (state.grid[y][x] !== ' ') filled++;
  statusText.textContent = `Готово · ${filled} / ${state.width * state.height} клеток` +
    (state.colorMode ? ' · цветной' : '');
  $('grid-info').textContent = `${state.width}×${state.height}`;
  updateSelectionInfo();
  scheduleCurrentSave();
}

let toastTimer = null;
function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 1800);
}

/* ============================================================
   REFERENCE WINDOW
   ============================================================ */
const refWindow = $('reference-window');
const refImage = $('reference-image');
const refBody = $('reference-body');
const refFile = $('reference-file');

const REF_KEY = 'trosob-reference';

function refSaveGeometry() {
  try {
    localStorage.setItem(REF_KEY, JSON.stringify({
      left: parseInt(refWindow.style.left) || 0,
      top: parseInt(refWindow.style.top) || 0,
      width: parseFloat(refWindow.style.width) || 340,
      height: parseFloat(refWindow.style.height) || 300,
      opacity: refOpacity.value,
      open: !refWindow.hidden,
    }));
  } catch (e) {}
}

const refOpacity = $('reference-opacity');

function refLoadGeometry() {
  let cfg = null;
  try { cfg = JSON.parse(localStorage.getItem(REF_KEY) || 'null'); } catch (e) {}
  if (cfg) {
    if (typeof cfg.width === 'number') refWindow.style.width = Math.max(240, cfg.width) + 'px';
    if (typeof cfg.height === 'number') refWindow.style.height = Math.max(180, cfg.height) + 'px';
    if (typeof cfg.left === 'number') refWindow.style.left = cfg.left + 'px';
    if (typeof cfg.top === 'number') refWindow.style.top = cfg.top + 'px';
    if (typeof cfg.opacity === 'number') refOpacity.value = cfg.opacity;
    refImage.style.opacity = refOpacity.value / 100;
  }
  if (!cfg || typeof cfg.left !== 'number') {
    const w = refWindow.offsetWidth || 340;
    refWindow.style.left = Math.max(16, window.innerWidth - w - 24) + 'px';
    refWindow.style.top = '70px';
  }
  return cfg;
}

function refShow(show) {
  refWindow.hidden = !show;
  if (show) {
    refLoadGeometry();
    $('btn-reference').classList.add('active');
  } else {
    $('btn-reference').classList.remove('active');
  }
  refSaveGeometry();
}

$('btn-reference').addEventListener('click', () => refShow(refWindow.hidden));
$('reference-close').addEventListener('click', () => refShow(false));

/* drag by titlebar */
let refDrag = null;
$('reference-titlebar').addEventListener('pointerdown', (e) => {
  if (e.target.closest('button')) return;
  const rect = refWindow.getBoundingClientRect();
  refDrag = { dx: e.clientX - rect.left, dy: e.clientY - rect.top };
  $('reference-titlebar').setPointerCapture(e.pointerId);
  e.preventDefault();
});
$('reference-titlebar').addEventListener('pointermove', (e) => {
  if (!refDrag) return;
  const w = refWindow.offsetWidth, h = refWindow.offsetHeight;
  let left = e.clientX - refDrag.dx;
  let top = e.clientY - refDrag.dy;
  left = Math.min(Math.max(-w + 60, left), window.innerWidth - 60);
  top = Math.min(Math.max(0, top), window.innerHeight - 34);
  refWindow.style.left = left + 'px';
  refWindow.style.top = top + 'px';
});
const refDragEnd = () => { if (refDrag) { refDrag = null; refSaveGeometry(); } };
$('reference-titlebar').addEventListener('pointerup', refDragEnd);
$('reference-titlebar').addEventListener('pointercancel', refDragEnd);

/* resize */
let refResize = null;
$('reference-resize').addEventListener('pointerdown', (e) => {
  const rect = refWindow.getBoundingClientRect();
  refResize = { x: e.clientX, y: e.clientY, w: rect.width, h: rect.height };
  $('reference-resize').setPointerCapture(e.pointerId);
  e.preventDefault();
  e.stopPropagation();
});
$('reference-resize').addEventListener('pointermove', (e) => {
  if (!refResize) return;
  const w = Math.max(240, refResize.w + e.clientX - refResize.x);
  const h = Math.max(180, refResize.h + e.clientY - refResize.y);
  refWindow.style.width = w + 'px';
  refWindow.style.height = h + 'px';
});
const refResizeEnd = () => { if (refResize) { refResize = null; refSaveGeometry(); } };
$('reference-resize').addEventListener('pointerup', refResizeEnd);
$('reference-resize').addEventListener('pointercancel', refResizeEnd);

/* load image */
function refSetImage(src) {
  if (!src) {
    refImage.removeAttribute('src');
    refWindow.classList.remove('has-image');
    return;
  }
  refImage.src = src;
  refWindow.classList.add('has-image');
}

$('reference-load').addEventListener('click', () => refFile.click());
refFile.addEventListener('change', () => {
  const file = refFile.files && refFile.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    refSetImage(reader.result);
    toast('Референс загружен');
  };
  reader.readAsDataURL(file);
  refFile.value = '';
});

$('reference-clear').addEventListener('click', () => {
  refSetImage(null);
  toast('Референс убран');
});

refOpacity.addEventListener('input', () => {
  refImage.style.opacity = refOpacity.value / 100;
  refSaveGeometry();
});

/* drag and drop */
['dragenter', 'dragover'].forEach(ev => {
  refBody.addEventListener(ev, (e) => {
    e.preventDefault();
    e.stopPropagation();
    refWindow.classList.add('drag-over');
  });
});
['dragleave', 'dragend'].forEach(ev => {
  refBody.addEventListener(ev, (e) => {
    e.preventDefault();
    refWindow.classList.remove('drag-over');
  });
});
refBody.addEventListener('drop', (e) => {
  e.preventDefault();
  e.stopPropagation();
  refWindow.classList.remove('drag-over');
  const file = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  if (!file || !file.type.startsWith('image/')) return;
  const reader = new FileReader();
  reader.onload = () => {
    refSetImage(reader.result);
    toast('Референс загружен');
  };
  reader.readAsDataURL(file);
});

/* ============================================================
   INIT
   ============================================================ */
function init() {
  buildAllSymbols();
  renderCategories();
  renderSymbols();
  renderColorPalette();
  buildShapeFlyout();
  updateThemeIcon();
  initGrid(32, 24);
  updateUndoRedoButtons();
  renderBackups();
  updateHomeButtons();
  const refCfg = refLoadGeometry();
  if (refCfg && refCfg.open) {
    refWindow.hidden = false;
    $('btn-reference').classList.add('active');
  }
  showPage('page-home');

  setInterval(() => {
    if (document.getElementById('page-editor').classList.contains('active')) {
      addBackup();
    }
  }, 5 * 60 * 1000);
}
init();
