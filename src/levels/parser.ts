// parser.ts - Converts the editor board into game objects and links.

import { cellObject, cellTerrain, hasPlate, HOLE } from "../game/board/terrain.ts";

interface NivelParseable {
  tablero: number[][];
  portales?: number[][];
  links?: number[][];
  darkLayer?: number[][];
}

///////////////////
// LEVEL ENTRIES //
///////////////////

export type GameTypeEntity = [
  string, // type
  number, // x
  number, // y
  number, // dir (-1 if none)
  number, // portal (-1 if none)
  number[][], // links ([[linked object 1 x, linked object 1 y, NOT?], [linked object 2 x, linked object 2 y, NOT?], ...]) (empty if none)
  number, // variant
  number? // portal group
];

export interface GameTypeLevel {
  columns: number;
  rows: number;
  entities: GameTypeEntity[];
}

//////////////////////
// PORTAL DIRECTION //
//////////////////////

function direccionPortal(tile: number): number {
  if (tile === 50) return 0;
  if (tile === 55) return 1;
  if (tile === 51) return 2;
  if (tile === 53) return 3;

  return -1;
}

interface Casilla {
  primera?: GameTypeEntity;
  objeto?: GameTypeEntity;
  portal?: GameTypeEntity;
  control?: GameTypeEntity;
  emisor?: GameTypeEntity;
}

////////////////////////
// ENTITIES IN A CELL //
////////////////////////

// Finds all objects sharing a cell.
function leerCasilla(level: GameTypeEntity[], x: number, y: number): Casilla {
  const casilla: Casilla = {};

  for (let i = 0; i < level.length; i++) {
    const entidad = level[i];
    const tipo = entidad[0];
    if (entidad[1] !== x || entidad[2] !== y) {
      continue;
    }
    if (tipo === "pit") {
      continue;
    }

    if (casilla.primera === undefined) {
      casilla.primera = entidad;
    }
    if (tipo !== "goal") {
      casilla.objeto = entidad;
    }
    if (entidad[4] !== -1) {
      casilla.portal = entidad;
    }
    if (casilla.control === undefined && (tipo === "goal" || tipo === "laserReciever")) {
      casilla.control = entidad;
    } else if (tipo === "laserEmissor") {
      casilla.emisor = entidad;
    }
  }
  return casilla;
}

////////////////////////
// DEVICE CONNECTIONS //
////////////////////////

// Connects the right devices on a shared tile.
function assignLinks(nivel: NivelParseable, level: GameTypeEntity[]): void {
  if (nivel.links === undefined) {
    return;
  }

  let grupoPortal = 0;
  for (let i = 0; i < nivel.links.length; i++) {
    const link = nivel.links[i];
    const inicio = leerCasilla(level, link[0], link[1]);
    const fin = leerCasilla(level, link[2], link[3]);
    let inverso = link[4];
    if (inverso === undefined) {
      inverso = 0;
    }

    let origen = inicio.primera;
    let destino = fin.primera;

    if (inicio.portal && fin.portal) {
      grupoPortal++;
      inicio.portal[7] = grupoPortal;
      fin.portal[7] = grupoPortal;
      origen = inicio.portal;
      destino = fin.portal;
    } else {
      if (inicio.control) {
        origen = inicio.control;
      }
      if (fin.portal) {
        destino = fin.portal;
      } else if (fin.emisor) {
        destino = fin.emisor;
      }
    }

    if (!origen || !destino) {
      continue;
    }

    origen[5].push([link[2], link[3], inverso]);
    destino[5].push([link[0], link[1], inverso]);
  }
}

////////////////////////////
// BUILD A PLAYABLE LEVEL //
////////////////////////////

// Converts editor cells into game objects.
export function convertirNivel(nivel: NivelParseable): GameTypeLevel {
  const level: GameTypeEntity[] = [];

  for (let y = 0; y < nivel.tablero.length; y++) {
    for (let x = 0; x < nivel.tablero[y].length; x++) {
      const cell = nivel.tablero[y][x];
      const terrain = cellTerrain(cell);
      if (terrain === HOLE) {
        level.push(["pit", x, y, -1, -1, [], HOLE]);
      }
      if (hasPlate(cell)) {
        level.push(["goal", x, y, -1, -1, [], 2]);
      }

      const tile = cellObject(cell);
      switch (tile) {
        case 3:
          level.push(["mirror", x, y, 2, -1, [], tile]);
          break;

        case 4:
          level.push(["mirror", x, y, 3, -1, [], tile]);
          break;

        case 5:
          level.push(["mirror", x, y, 0, -1, [], tile]);
          break;

        case 6:
          level.push(["mirror", x, y, 1, -1, [], tile]);
          break;

        case 11:
          level.push(["laserEmissor", x, y, 0, -1, [], tile]);
          break;

        case 12:
          level.push(["laserEmissor", x, y, 2, -1, [], tile]);
          break;

        case 13:
          level.push(["laserEmissor", x, y, 3, -1, [], tile]);
          break;

        case 14:
          level.push(["laserEmissor", x, y, 1, -1, [], tile]);
          break;

        case 27:
          level.push(["laserReciever", x, y, 0, -1, [], tile]);
          break;

        case 28:
          level.push(["laserReciever", x, y, 2, -1, [], tile]);
          break;

        case 29:
          level.push(["laserReciever", x, y, 3, -1, [], tile]);
          break;

        case 30:
          level.push(["laserReciever", x, y, 1, -1, [], tile]);
          break;

        case 37:
          level.push(["box", x, y, 0, -1, [], tile]);
          break;

        case 16:
        case 17:
        case 18:
        case 19:
        case 20:
        case 21:
        case 22:
        case 23:
        case 24:
        case 39:
        case 64:
          level.push(["wall", x, y, -1, -1, [], tile]);
          break;

        case 33:
        case 34:
        case 41:
        case 43:
        case 44:
        case 45:
        case 46:
        case 47:
          level.push(["machine", x, y, -1, -1, [], tile]);
          break;

        case 66:
          level.push(["player", x, y, 0, -1, [], tile]);
          break;

        case 68:
          level.push(["exit", x, y, -1, -1, [], tile]);
          break;
      }
    }
  }

  if (nivel.portales !== undefined) {
    for (let y = 0; y < nivel.portales.length; y++) {
      for (let x = 0; x < nivel.portales[y].length; x++) {

        const dir = direccionPortal(
          nivel.portales[y][x]
        );

        if (dir === -1) {
          continue;
        }

        const entity = leerCasilla(level, x, y).objeto;

        if (entity !== undefined) {
          entity[4] = dir;
        }
      }
    }
  }

  assignLinks(nivel, level);

  return {
    columns: nivel.tablero[0].length,
    rows: nivel.tablero.length,
    entities: level
  };
}
