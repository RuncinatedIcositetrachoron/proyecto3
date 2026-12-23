// editorTerrain.ts - Determines what can be placed on each tile and how walls connect.

import {
  FLOOR,
  PIT_DROP,
  cellObject,
  cellTerrain,
  encodeCell,
  hasTerrain,
  hasPlate,
  floorHeight
} from "../../game/board/terrain.ts";
import type { EditorScene } from "../editorscene.ts";
import { casillaDentroSeleccion } from "../selection/geometry.ts";

////////////////////
// TILE FOOTPRINT //
////////////////////

// Finds the tiles that make up a wall or door.
export function obtenerFormaTile(editor: EditorScene, tile: number): number[][] | undefined {
  if (tile === editor.tileBandera) {
    return editor.formaSalida;
  }

  return editor.formasPared[tile - 200];
}

////////////////////
// DOOR PLACEMENT //
////////////////////

// Checks both halves of the exit.
export function puedeColocarSalida(editor: EditorScene, columna: number, fila: number): boolean {
  if (fila !== 1 || columna <= 0 || columna >= editor.columns - 1) {
    return false;
  }

  const tile = editor.tablero.getTileAt(columna, fila);
  const arriba = editor.tablero.getTileAt(columna, fila - 1);

  if (tile === null || arriba === null) {
    return false;
  }

  const baseLibre = tile.index === editor.tileInvisible ||
    tile.index === 17 || tile.index === 39 || tile.index === 64 ||
    tile.index === editor.tileBandera;

  const espacioSuperior = arriba.index === editor.tileInvisible ||
    arriba.index === 16 || arriba.index === 39 || arriba.index === 64 ||
    arriba.index === editor.tileSalidaArriba;

  return baseLibre && espacioSuperior;
}

///////////////////////
// OBJECTS ON PLATES //
///////////////////////

// Checks what can sit on a plate.
export function esTileSobrePlaca(editor: EditorScene, tile: number): boolean {
  if (tile === editor.tileJugador || tile === 37) {
    return true;
  }
  if (tile >= 3 && tile <= 6) {
    return true;
  }
  if (tile >= 11 && tile <= 14) {
    return true;
  }
  return tile >= 27 && tile <= 30;
}

/////////////////////
// OBJECTS IN PITS //
/////////////////////

// Checks which tiles work below ground.
export function admiteDesnivel(editor: EditorScene, tile: number): boolean {
  if (esTileSobrePlaca(editor, tile) || tile === editor.tilePlaca) {
    return true;
  }

  if (tile === 39 || tile === 64) {
    return true;
  }

  return [33, 34, 41, 43, 44, 45, 46, 47].includes(tile);
}

//////////////////
// FLOOR LOOKUP //
//////////////////

// Missing floor tiles default to ground level.
export function terrenoEn(editor: EditorScene, x: number, y: number): number {
  const piso = editor.capaPiso.getTileAt(x, y);
  if (piso === null) {
    return FLOOR;
  }
  return piso.index;
}

///////////////////
// PASTE TERRAIN //
///////////////////

// Chooses which floor survives a paste.
export function terrenoPegado(editor: EditorScene, celda: number, x: number, y: number): number {
  if (hasTerrain(celda)) {
    return cellTerrain(celda);
  }

  if (editor.arrastrandoSeleccion && casillaDentroSeleccion(editor, x, y)) {
    return FLOOR;
  }

  if (admiteDesnivel(editor, cellObject(celda)) || hasPlate(celda)) {
    return terrenoEn(editor, x, y);
  }

  return FLOOR;
}

/////////////////////
// PREVIEW TERRAIN //
/////////////////////

// Includes the current drag or paste preview.
export function terrenoVisible(editor: EditorScene, x: number, y: number): number {
  if (x < 0 || y < 0 || x >= editor.columns || y >= editor.rows) {
    return FLOOR;
  }

  if (editor.capaVistaPegado.visible) {
    const piso = editor.vistaTerrenoPegado[y * editor.columns + x];
    if (piso !== undefined) {
      return piso;
    }

    if (editor.arrastrandoSeleccion && casillaDentroSeleccion(editor, x, y)) {
      return FLOOR;
    }
  }

  return terrenoEn(editor, x, y);
}

/////////////////////
// VERTICAL OFFSET //
/////////////////////

// Converts the floor height to pixels.
export function desnivel(editor: EditorScene, x: number, y: number): number {
  const piso = terrenoVisible(editor, x, y);
  return -floorHeight(piso) * PIT_DROP * editor.tileScale;
}

/////////////////
// READ A CELL //
/////////////////

// Packs floor, plate and object into one number.
export function obtenerTileCodificado(editor: EditorScene, columna: number, fila: number): number {
  const tile = editor.tablero.getTileAt(columna, fila);
  let objeto = editor.tileInvisible;
  if (tile !== null) {
    objeto = tile.index;
  }

  const placa = hayPlacaEn(editor, columna, fila);
  const terreno = terrenoEn(editor, columna, fila);
  return encodeCell(objeto, placa, terreno);
}

//////////////////
// WRITE A CELL //
//////////////////

// Splits a cell code into its layers.
export function colocarTileCodificado(editor: EditorScene, tile: number, x: number, y: number): void {
  const terreno = cellTerrain(tile);
  const objeto = cellObject(tile);
  editor.capaPiso.putTileAt(terreno, x, y);
  editor.tablero.putTileAt(objeto, x, y);

  if (hasPlate(tile)) {
    editor.capaPlacas.putTileAt(editor.tilePlaca, x, y);
  } else {
    editor.capaPlacas.removeTileAt(x, y);
  }
}

///////////////////
// PORTAL LOOKUP //
///////////////////

// Checks all four portal faces.
export function hayPortalEn(editor: EditorScene, columna: number, fila: number): boolean {
  if (
    columna < 0 || fila < 0 ||
    columna >= editor.columns || fila >= editor.rows
  ) {
    return false;
  }

  const portal = editor.mapa.getTileAt(
    columna, fila, false, editor.capaPortales
  );

  return portal !== null && (
    portal.index === editor.portalArriba ||
    portal.index === editor.portalAbajo ||
    portal.index === editor.portalIzquierda ||
    portal.index === editor.portalDerecha
  );
}

//////////////////
// PLATE LOOKUP //
//////////////////

// Finds plates even under objects.
export function hayPlacaEn(editor: EditorScene, columna: number, fila: number): boolean {
  if (
    columna < 0 || fila < 0 ||
    columna >= editor.columns || fila >= editor.rows
  ) {
    return false;
  }
  const placa = editor.capaPlacas.getTileAt(columna, fila);
  return placa !== null && placa.index === editor.tilePlaca;
}

/////////////////////
// CONNECTED WALLS //
/////////////////////

// Reconnects the wall here and below.
export function actualizarParedesConexas(editor: EditorScene, columna: number, fila: number): void {
  for (let y = fila; y <= fila + 1; y++) {
    if (y < 0 || y >= editor.rows) {
      continue;
    }

    const tile = editor.tablero.getTileAt(columna, y);

    if (tile === null || (tile.index !== 39 && tile.index !== 64)) {
      continue;
    }

    let conectada = false;

    if (y > 0) {
      const arriba = editor.tablero.getTileAt(columna, y - 1);

      if (arriba !== null && (arriba.index === 39 || arriba.index === 64)) {
        const pisoArriba = terrenoEn(editor, columna, y - 1);
        const pisoActual = terrenoEn(editor, columna, y);
        conectada = floorHeight(pisoArriba) === floorHeight(pisoActual);
      }
    }

    if (conectada) {
      editor.tablero.putTileAt(64, columna, y);
    } else {
      editor.tablero.putTileAt(39, columna, y);
    }
  }
}
