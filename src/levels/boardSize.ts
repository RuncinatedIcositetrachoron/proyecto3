// boardSize.ts - Builds the outer walls and maps cells when a level changes size.

export const DEFAULT_COLUMNS = 17;
export const DEFAULT_ROWS = 11;
export const MIN_COLUMNS = 8;
export const MIN_ROWS = 8;
export const MAX_SIZE = 64;

export interface BoardData {
  tablero: number[][];
  portales: number[][];
  links: number[][];
  darkLayer?: number[][];
}

export function validSize(columns: number, rows: number) {
  if (!Number.isInteger(columns) || !Number.isInteger(rows)) return false;
  if (columns < MIN_COLUMNS || columns > MAX_SIZE) return false;
  return rows >= MIN_ROWS && rows <= MAX_SIZE;
}

/////////////////
// EMPTY BOARD //
/////////////////

export function grid(columns: number, rows: number, value: number): number[][] {
  const cells: number[][] = [];
  for (let y = 0; y < rows; y++) {
    cells.push(new Array(columns).fill(value));
  }
  return cells;
}

export function framedBoard(columns: number, rows: number): number[][] {
  const board = grid(columns, rows, 1);
  for (let x = 0; x < columns; x++) {
    board[0][x] = 16;
    board[rows - 1][x] = 16;
    board[1][x] = 17;
    board[rows - 2][x] = 20;
  }
  for (let y = 0; y < rows; y++) {
    board[y][0] = 16;
    board[y][columns - 1] = 16;
    if (y >= 2 && y < rows - 2) {
      board[y][1] = 19;
      board[y][columns - 2] = 18;
    }
  }
  board[1][1] = 21;
  board[1][columns - 2] = 22;
  board[rows - 2][1] = 24;
  board[rows - 2][columns - 2] = 23;
  return board;
}

export function addExit(board: number[][], x: number) {
  board[0][x] = 69; // PARTE SUPERIOR DE LA PUERTA
  board[0][x - 1] = 17;
  board[0][x + 1] = 17;
  board[1][x] = 68; // BASE DE LA PUERTA (SEGUNDA FILA)
}

///////////////////
// RESIZE A GRID //
///////////////////

// Keep the top left fixed and move the two outer rows or columns together.
function moveCell(index: number, oldSize: number, newSize: number, border: number) {
  if (index >= oldSize - border) return index + newSize - oldSize;
  if (index >= newSize - border) return -1;
  return index;
}

export function hasFrame(tiles: number[][]) {
  const height = tiles.length;
  if (height < 5) return false;
  const width = tiles[0].length;
  if (width < 5) return false;
  const top = tiles[1];
  const bottom = tiles[height - 2];
  return top[1] === 21 && top[width - 2] === 22 && bottom[1] === 24 && bottom[width - 2] === 23;
}

// A custom doorway stays where the author placed it.
function centeredExit(board: BoardData, x: number) {
  const top = board.tablero[0];
  if (top[x] !== 69 || board.tablero[1][x] !== 68) return false;
  return top[x - 1] === 17 && top[x + 1] === 17;
}

function isExitTile(x: number, y: number, door: number) {
  if (y === 0) return x >= door - 1 && x <= door + 1;
  return y === 1 && x === door;
}

// Refuse a crop if it would remove a piece, pit, portal or link.
export function resizeBoard(board: BoardData, columns: number, rows: number): BoardData | null {
  if (!validSize(columns, rows)) return null;

  const old = board.tablero;
  const height = old.length;
  const width = old[0].length;
  const framed = hasFrame(old);
  const frame = framed ? framedBoard(width, height) : old;
  const border = framed ? 2 : 0;
  const tiles = framed ? framedBoard(columns, rows) : grid(columns, rows, 1);
  const result: BoardData = { tablero: tiles, portales: grid(columns, rows, -1), links: [] };
  if (board.darkLayer) result.darkLayer = grid(columns, rows, 0);

  const oldDoor = Math.floor(width / 2);
  const moveDoor = framed && columns !== width && centeredExit(board, oldDoor);

  for (let y = 0; y < height; y++) {
    const ny = moveCell(y, height, rows, border);
    for (let x = 0; x < width; x++) {
      const nx = moveCell(x, width, columns, border);
      let tile = old[y][x];
      if (moveDoor && isExitTile(x, y, oldDoor)) {
        tile = frame[y][x];
      }

      if (nx < 0 || ny < 0) {
        const outerWall = framed && tile === frame[y][x];
        if (tile !== 1 && !outerWall) return null;
        if (board.portales[y][x] !== -1) return null;
        if (board.darkLayer && board.darkLayer[y][x]) return null;
        continue;
      }
      tiles[ny][nx] = tile;
      result.portales[ny][nx] = board.portales[y][x];
      if (board.darkLayer && result.darkLayer) result.darkLayer[ny][nx] = board.darkLayer[y][x];
    }
  }

  if (moveDoor) {
    let door = Math.floor(columns / 2);
    if (!exitFits(tiles, result.portales, door)) door = oldDoor;
    if (!exitFits(tiles, result.portales, door)) return null;
    addExit(tiles, door);
  }

  for (const link of board.links) {
    const x1 = moveCell(link[0], width, columns, border);
    const y1 = moveCell(link[1], height, rows, border);
    const x2 = moveCell(link[2], width, columns, border);
    const y2 = moveCell(link[3], height, rows, border);
    if (x1 < 0 || y1 < 0 || x2 < 0 || y2 < 0) return null;
    const type = link[4] || 0;
    result.links.push([x1, y1, x2, y2, type]);
  }
  return result;
}

function exitFits(tiles: number[][], portals: number[][], x: number) {
  if (x < 2 || x >= tiles[0].length - 2) return false;
  if (tiles[1][x] !== 17 || portals[1][x] !== -1) return false;
  for (let col = x - 1; col <= x + 1; col++) {
    if (tiles[0][col] !== 16 || portals[0][col] !== -1) return false;
  }
  return true;
}
