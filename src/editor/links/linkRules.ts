// linkRules.ts - Validates connections between plates, receivers, emitters and portals.

import type { EditorScene } from "../editorscene.ts";
import { hayPortalEn, hayPlacaEn } from "../board/editorTerrain.ts";

/////////////////////////
// EXISTING CONNECTION //
/////////////////////////

// Checks both link directions.
export function existeLink(editor: EditorScene, x1: number, y1: number, x2: number, y2: number): boolean {

  return editor.links.some(link =>
    (
      link[0] === x1 &&
      link[1] === y1 &&
      link[2] === x2 &&
      link[3] === y2
    ) ||
    (
      link[0] === x2 &&
      link[1] === y2 &&
      link[2] === x1 &&
      link[3] === y1
    )
  );
}

///////////////////
// RECEIVER TILE //
///////////////////

// Matches all four receiver directions.
export function hayReceptorEn(editor: EditorScene, columna: number, fila: number): boolean {
  if (
    columna < 0 || fila < 0 ||
    columna >= editor.columns || fila >= editor.rows
  ) {
    return false;
  }
  const tile = editor.tablero.getTileAt(columna, fila);
  return tile !== null && tile.index >= 27 && tile.index <= 30;
}

//////////////////
// EMITTER TILE //
//////////////////

export function hayEmisorEn(editor: EditorScene, columna: number, fila: number): boolean {
  if (
    columna < 0 || fila < 0 ||
    columna >= editor.columns || fila >= editor.rows
  ) {
    return false;
  }

  const tile = editor.tablero.getTileAt(columna, fila);
  return tile !== null && tile.index >= 11 && tile.index <= 14;
}

///////////////////
// SIGNAL TARGET //
///////////////////

// Accepts emitters and portals.
export function hayDestinoDeLinkEn(editor: EditorScene, x: number, y: number): boolean {
  return hayEmisorEn(editor, x, y) || hayPortalEn(editor, x, y);
}

///////////////////
// SIGNAL SOURCE //
///////////////////

// Accepts plates and receivers.
export function hayActivadorEn(editor: EditorScene, x: number, y: number): boolean {
  return (
    hayPlacaEn(editor, x, y) ||
    hayReceptorEn(editor, x, y)
  );
}

/////////////////
// PORTAL PAIR //
/////////////////

export function esParDePortales(editor: EditorScene, link: number[]): boolean {
  return link.length >= 4 &&
    hayPortalEn(editor, link[0], link[1]) &&
    hayPortalEn(editor, link[2], link[3]);
}

///////////////////
// DIRECT SIGNAL //
///////////////////

// Checks for a signal to an emitter.
export function esLinkDirecto(editor: EditorScene, link: number[]): boolean {
  return link.length >= 4 &&
    hayActivadorEn(editor, link[0], link[1]) &&
    hayEmisorEn(editor, link[2], link[3]);
}

//////////////////
// CONTROL LINK //
//////////////////

// Distinguishes control signals from portal pairs.
export function esLinkDePlaca(editor: EditorScene, link: number[]): boolean {
  if (esLinkDirecto(editor, link)) {
    return true;
  }
  if (link.length < 4 || esParDePortales(editor, link)) {
    return false;
  }
  return (
    hayActivadorEn(editor, link[0], link[1]) &&
    hayPortalEn(editor, link[2], link[3])
  ) || (
      hayPortalEn(editor, link[0], link[1]) &&
      hayActivadorEn(editor, link[2], link[3])
    );
}

////////////////
// PAIR INDEX //
////////////////

// Finds the pair containing this portal.
export function buscarLinkDePortal(editor: EditorScene, columna: number, fila: number): number {
  for (let i = 0; i < editor.links.length; i++) {
    const link = editor.links[i];
    if (!esParDePortales(editor, link)) {
      continue;
    }
    if (
      (link[0] === columna && link[1] === fila) ||
      (link[2] === columna && link[3] === fila)
    ) {
      return i;
    }
  }
  return -1;
}

////////////////////
// NEW CONNECTION //
////////////////////

// Checks endpoints and the five-pair limit.
export function puedeCrearLink(
  editor: EditorScene,
  x1: number, y1: number, x2: number, y2: number
): boolean {
  if (x1 === x2 && y1 === y2) {
    return false;
  }

  const portalInicio = hayPortalEn(editor, x1, y1);
  const portalFinal = hayPortalEn(editor, x2, y2);
  const placaInicio = hayActivadorEn(editor, x1, y1);
  const placaFinal = hayActivadorEn(editor, x2, y2);

  if (placaInicio && hayEmisorEn(editor, x2, y2)) {
    return true;
  }
  if (placaFinal && hayEmisorEn(editor, x1, y1)) {
    return true;
  }

  if (portalInicio && portalFinal) {
    const linkInicio = buscarLinkDePortal(editor, x1, y1);
    const linkFinal = buscarLinkDePortal(editor, x2, y2);
    if (linkInicio !== -1 || linkFinal !== -1) {
      return linkInicio !== -1 && linkInicio === linkFinal;
    }
    return editor.links.filter(link => esParDePortales(editor, link)).length < 5;
  }

  if (placaInicio && portalFinal) {
    return buscarLinkDePortal(editor, x2, y2) !== -1;
  }
  if (portalInicio && placaFinal) {
    return buscarLinkDePortal(editor, x1, y1) !== -1;
  }
  return false;
}
