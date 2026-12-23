// groups.ts - Identifies pieces that occupy multiple tiles.

import type { EditorScene } from "../editorscene.ts";

/////////////////
// TILE GROUPS //
/////////////////

// Finds all tiles in a wall or doorway.
export function grupoEn(editor: EditorScene, x: number, y: number): number[][] {
  const tile = editor.tablero.getTileAt(x, y);

  if (tile === null) {
    return [[x, y]];
  }

  if (tile.index === editor.tileBandera || tile.index === editor.tileSalidaArriba) {
    let baseY = y;

    if (tile.index === editor.tileSalidaArriba) {
      baseY++;
    }

    const base = editor.tablero.getTileAt(x, baseY);
    const arriba = editor.tablero.getTileAt(x, baseY - 1);

    if (
      base !== null && base.index === editor.tileBandera &&
      arriba !== null && arriba.index === editor.tileSalidaArriba
    ) {
      return [[x, baseY], [x, baseY - 1]];
    }

    return [[x, y]];
  }

  for (let i = 0; i < editor.formasPared.length; i++) {
    const forma = editor.formasPared[i];

    for (let j = 0; j < forma.length; j++) {
      if (tile.index === forma[j][2]) {
        const inicioX = x - forma[j][0];
        const inicioY = y - forma[j][1];

        const casillas = [];

        for (let k = 0; k < forma.length; k++) {
          const columna = inicioX + forma[k][0];
          const fila = inicioY + forma[k][1];

          const parte = editor.tablero.getTileAt(
            columna,
            fila
          );

          if (parte === null) {
            return [[x, y]];
          }

          if (parte.index === forma[k][2]) {
            casillas.push([columna, fila]);
          } else {
            return [[x, y]];
          }
        }

        return casillas;
      }
    }
  }

  return [[x, y]];
}

//////////////////
// HIDE A GROUP //
//////////////////

// Hides the whole shape under a preview.
export function ocultarGrupo(
  editor: EditorScene,
  x = 0,
  y = 0,
  ocultas = editor.ocultasGrupo
) {
  const casillas = grupoEn(editor, x, y);

  for (let i = 0; i < casillas.length; i++) {
    const columna = casillas[i][0];
    const fila = casillas[i][1];

    const tile = editor.tablero.getTileAt(
      columna,
      fila
    );

    const portal = editor.capaPortales.getTileAt(
      columna,
      fila
    );

    if (tile !== null) {
      tile.visible = false;
      ocultas.push(tile);
    }

    if (portal !== null) {
      portal.visible = false;
      ocultas.push(portal);
    }

    if (ocultas === editor.tilesOcultasVistaPegado) {
      const placa = editor.capaPlacas.getTileAt(columna, fila);
      if (placa !== null) {
        placa.visible = false;
        editor.placasOcultasVistaPegado.push(placa);
      }
    }
  }
}

//////////////////////////
// SELECTION BOUNDARIES //
//////////////////////////

// Rejects selections that cut a shape in half.
export function seleccionCompleta(editor: EditorScene): boolean {
  if (
    editor.seleccionIzquierda < 0 ||
    editor.seleccionArriba < 0 ||
    editor.seleccionDerecha < editor.seleccionIzquierda ||
    editor.seleccionAbajo < editor.seleccionArriba ||
    editor.seleccionDerecha >= editor.columns ||
    editor.seleccionAbajo >= editor.rows
  ) {
    return false;
  }

  for (
    let y = editor.seleccionArriba;
    y <= editor.seleccionAbajo;
    y++
  ) {
    for (
      let x = editor.seleccionIzquierda;
      x <= editor.seleccionDerecha;
      x++
    ) {
      const casillas = grupoEn(editor, x, y);

      for (let i = 0; i < casillas.length; i++) {
        const columna = casillas[i][0];
        const fila = casillas[i][1];

        if (
          columna < editor.seleccionIzquierda ||
          columna > editor.seleccionDerecha ||
          fila < editor.seleccionArriba ||
          fila > editor.seleccionAbajo
        ) {
          return false;
        }
      }
    }
  }

  return true;
}
