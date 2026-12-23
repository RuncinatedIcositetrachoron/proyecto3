// editTiles.ts - Places and removes pieces, plates and pits on the board.

import { FLOOR, HOLE } from "../../game/board/terrain.ts";
import type { EditorScene } from "../editorscene.ts";
import { actualizarHoverTile, restaurarTileHover } from "../render/hover.ts";
import {
  obtenerFormaTile,
  puedeColocarSalida,
  esTileSobrePlaca,
  admiteDesnivel,
  terrenoEn,
  hayPlacaEn,
  actualizarParedesConexas,
  hayPortalEn
} from "./editorTerrain.ts";
import { obtenerRelieve } from "../render/editorRender.ts";
import { quitarSeleccion } from "../selection/selection.ts";
import { esLinkDirecto, esLinkDePlaca } from "../links/linkRules.ts";
import { dibujarLinks } from "../links/linkRender.ts";
import { grupoEn } from "./groups.ts";

///////////////////
// PAINT TERRAIN //
///////////////////

// Changes the floor under compatible objects.
function colocarTerreno(editor: EditorScene, x: number, y: number): void {
  const actual = editor.tablero.getTileAt(x, y);

  if (actual !== null && actual.index !== editor.tileInvisible && !admiteDesnivel(editor, actual.index)) {
    borrarGrupoEn(editor, x, y);
  }

  editor.capaPiso.putTileAt(HOLE, x, y);
  actualizarParedesConexas(editor, x, y);
}

/////////////////////////
// USE THE ACTIVE TOOL //
/////////////////////////

// Places or erases tiles under the pointer.
export function usarHerramienta(editor: EditorScene) {
  if (
    editor.mouseX === -1 ||
    editor.mouseY === -1 ||
    editor.herramienta === editor.selectTool ||
    editor.herramienta === editor.pasteTool ||
    editor.herramienta === editor.sinHerramienta ||
    editor.herramienta === editor.portalTool ||
    editor.herramienta === editor.linkTool
  ) {
    return;
  }

  if (
    editor.herramienta === editor.tileBandera &&
    !puedeColocarSalida(editor, editor.mouseX, editor.mouseY)
  ) {
    return;
  }

  let forma = obtenerFormaTile(editor, editor.herramienta);

  if (forma === undefined) {
    let tile = editor.herramienta;

    if (tile === 0) {
      tile = editor.tileInvisible;
    }

    forma = [[0, 0, tile]];
  }

  const casillas = [];

  for (let i = 0; i < forma.length; i++) {
    const x = editor.mouseX + forma[i][0];
    const y = editor.mouseY + forma[i][1];

    if (
      x < 0 || y < 0 ||
      x >= editor.columns || y >= editor.rows
    ) {
      return;
    }

    if (y === 0 && obtenerRelieve(editor, forma[i][2]) !== -1) {
      return;
    }

    casillas.push([x, y]);
  }

  restaurarTileHover(editor);

  if (editor.herramienta === HOLE) {
    colocarTerreno(editor, editor.mouseX, editor.mouseY);
    actualizarHoverTile(editor);
    return;
  }

  if (editor.herramienta === editor.tilePlaca) {
    const tileActual = editor.tablero.getTileAt(editor.mouseX, editor.mouseY);
    let admitePlaca = false;
    if (tileActual !== null) {
      admitePlaca = tileActual.index === editor.tileInvisible ||
        esTileSobrePlaca(editor, tileActual.index);
    }
    if (!admitePlaca) {
      borrarGrupoEn(editor, editor.mouseX, editor.mouseY, false, true);
    }
    borrarPortalEn(editor, editor.mouseX, editor.mouseY);
    editor.capaPlacas.putTileAt(editor.tilePlaca, editor.mouseX, editor.mouseY);
    actualizarHoverTile(editor);
    return;
  }

  for (let i = 0; i < casillas.length; i++) {
    const x = casillas[i][0];
    const y = casillas[i][1];
    let conservarPlaca = esTileSobrePlaca(editor, forma[i][2]);
    let conservarTerreno = admiteDesnivel(editor, forma[i][2]);

    if (editor.herramienta === 0) {
      const terreno = terrenoEn(editor, x, y);
      if (terreno !== FLOOR) {
        const posicion = y * editor.columns + x;
        if (editor.casillasBorradas[posicion]) {
          return;
        }
        editor.casillasBorradas[posicion] = true;
      }

      const actual = editor.tablero.getTileAt(x, y);
      const tieneObjeto = actual !== null && actual.index > editor.tileInvisible;
      const tienePlaca = hayPlacaEn(editor, x, y);

      conservarPlaca = tieneObjeto && tienePlaca;
      conservarTerreno = tieneObjeto || tienePlaca;
    }

    borrarGrupoEn(editor, x, y, conservarPlaca, conservarTerreno);
  }

  if (editor.herramienta === editor.tileJugador) {
    borrarTileUnico(editor, editor.tileJugador);
  }

  if (editor.herramienta === editor.tileBandera) {
    borrarTileUnico(editor, editor.tileBandera);
  }

  for (let i = 0; i < casillas.length; i++) {
    editor.tablero.putTileAt(
      forma[i][2],
      casillas[i][0],
      casillas[i][1]
    );
  }

  for (let i = 0; i < casillas.length; i++) {
    actualizarParedesConexas(editor, casillas[i][0], casillas[i][1]);
  }

  actualizarHoverTile(editor);
}

////////////////////////
// DELETE A SELECTION //
////////////////////////

// Clears selected cells and their links.
export function borrarSeleccion(editor: EditorScene, quitar: boolean = true): void {
  if (
    editor.seleccionIzquierda === -1 ||
    editor.seleccionDerecha === -1 ||
    editor.seleccionAbajo === -1 ||
    editor.seleccionArriba === -1
  ) {
    return;
  }

  for (
    let fila = editor.seleccionArriba;
    fila <= editor.seleccionAbajo;
    fila++
  ) {
    for (
      let columna = editor.seleccionIzquierda;
      columna <= editor.seleccionDerecha;
      columna++
    ) {
      editor.mapa.putTileAt(
        editor.tileInvisible,
        columna,
        fila,
        true,
        editor.tablero
      );

      editor.mapa.removeTileAt(
        columna,
        fila,
        true,
        true,
        editor.capaPortales
      );

      editor.capaPlacas.removeTileAt(columna, fila);
      editor.capaPiso.putTileAt(FLOOR, columna, fila);
      borrarLinksEn(editor, columna, fila);
      actualizarParedesConexas(editor, columna, fila);
    }
  }

  if (quitar) {
    quitarSeleccion(editor);
  }
}

////////////////////////
// REMOVE CONNECTIONS //
////////////////////////

// Keeps links to plates left behind.
export function borrarLinksEn(
  editor: EditorScene,
  columna: number,
  fila: number,
  conservarPlaca: boolean = false
): void {
  for (let i = editor.links.length - 1; i >= 0; i--) {
    const link = editor.links[i];
    const esInicio = link[0] === columna && link[1] === fila;
    const esFinal = link[2] === columna && link[3] === fila;
    if (!esInicio && !esFinal) {
      continue;
    }

    if (conservarPlaca && hayPlacaEn(editor, columna, fila) &&
      esLinkDePlaca(editor, link)) {
      const placaInicio = esInicio && hayPlacaEn(editor, link[0], link[1]);
      const placaFinal = esFinal && !esLinkDirecto(editor, link) &&
        hayPortalEn(editor, link[0], link[1]) &&
        hayPlacaEn(editor, link[2], link[3]);
      if (placaInicio || placaFinal) {
        continue;
      }
    }
    editor.links.splice(i, 1);
  }
  dibujarLinks(editor);
}

/////////////////////
// REMOVE A PORTAL //
/////////////////////

// Clears the portal at this cell.
export function borrarPortalEn(editor: EditorScene, columna: number, fila: number): void {
  const portal = editor.mapa.getTileAt(
    columna, fila, false, editor.capaPortales
  );

  if (portal === null) {
    return;
  }

  editor.mapa.removeTileAt(
    columna, fila, true, true, editor.capaPortales
  );

  borrarLinksEn(editor, columna, fila);
}

////////////////////////
// MOVE A UNIQUE TILE //
////////////////////////

// Removes the old player or door.
export function borrarTileUnico(editor: EditorScene, tileBuscada: number): void {
  for (let fila = 0; fila < editor.rows; fila++) {
    for (let columna = 0; columna < editor.columns; columna++) {
      const tile = editor.mapa.getTileAt(
        columna,
        fila,
        false,
        editor.tablero
      );

      if (tile !== null && tile.index === tileBuscada) {
        if (tileBuscada === editor.tileBandera) {
          const izquierdaArriba = editor.tablero.getTileAt(columna - 1, 0);
          const derechaArriba = editor.tablero.getTileAt(columna + 1, 0);
          const izquierdaAbajo = editor.tablero.getTileAt(columna - 1, 1);
          const derechaAbajo = editor.tablero.getTileAt(columna + 1, 1);

          let fondoArriba = editor.tileInvisible;
          let fondoAbajo = editor.tileInvisible;

          if (
            (izquierdaArriba !== null && izquierdaArriba.index === 16) ||
            (derechaArriba !== null && derechaArriba.index === 16)
          ) {
            fondoArriba = 16;
          } else if (
            (izquierdaArriba !== null && (izquierdaArriba.index === 39 || izquierdaArriba.index === 64)) ||
            (derechaArriba !== null && (derechaArriba.index === 39 || derechaArriba.index === 64))
          ) {
            fondoArriba = 39;
          }

          if (
            (izquierdaAbajo !== null && izquierdaAbajo.index === 17) ||
            (derechaAbajo !== null && derechaAbajo.index === 17)
          ) {
            fondoAbajo = 17;
          } else if (
            (izquierdaAbajo !== null && (izquierdaAbajo.index === 39 || izquierdaAbajo.index === 64)) ||
            (derechaAbajo !== null && (derechaAbajo.index === 39 || derechaAbajo.index === 64))
          ) {
            fondoAbajo = 39;
          }

          borrarGrupoEn(editor, columna, fila);

          if (fila === 1) {
            editor.tablero.putTileAt(fondoArriba, columna, 0);
            editor.tablero.putTileAt(fondoAbajo, columna, 1);
            actualizarParedesConexas(editor, columna, 0);
            actualizarParedesConexas(editor, columna, 1);
          }

          continue;
        }

        editor.mapa.putTileAt(
          editor.tileInvisible,
          columna,
          fila,
          true,
          editor.tablero
        );

        actualizarParedesConexas(editor, columna, fila);
      }
    }
  }
}

///////////////////
// ERASE A GROUP //
///////////////////

// Erases a shape across all its cells.
export function borrarGrupoEn(
  editor: EditorScene,
  x = 0,
  y = 0,
  conservarPlaca: boolean = false,
  conservarTerreno: boolean = false
) {
  const casillas = grupoEn(editor, x, y);

  for (let i = 0; i < casillas.length; i++) {
    const columna = casillas[i][0];
    const fila = casillas[i][1];
    const conservar = conservarPlaca && hayPlacaEn(editor, columna, fila);

    borrarLinksEn(editor, columna, fila, conservar);
    editor.tablero.putTileAt(editor.tileInvisible, columna, fila);

    if (!conservarTerreno) {
      editor.capaPiso.putTileAt(FLOOR, columna, fila);
    }
    if (!conservar) {
      editor.capaPlacas.removeTileAt(columna, fila);
    }
    borrarPortalEn(editor, columna, fila);
    actualizarParedesConexas(editor, columna, fila);
  }
}
