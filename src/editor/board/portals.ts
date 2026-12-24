// portals.ts - Places, pairs and orients portals in the editor.

import { esParedExteriorPortal } from "../../game/portals/portales.ts";
import type { EditorScene } from "../editorscene.ts";
import { hayPortalEn, hayPlacaEn } from "./editorTerrain.ts";
import { actualizarLinks } from "../links/linkRender.ts";

//////////////////////
// WALL ORIENTATION //
//////////////////////

// Faces edge portals inward and skips corners.
export function orientarPortalEnTile(editor: EditorScene, tile: number, portal: number): number {
  if (portal === -1) return -1;
  if (tile === 17) return editor.portalAbajo;
  if (tile === 20) return editor.portalArriba;
  if (tile === 18) return editor.portalIzquierda;
  if (tile === 19) return editor.portalDerecha;
  if (tile >= 21 && tile <= 24) return -1;
  return portal;
}

//////////////////////
// PORTAL DIRECTION //
//////////////////////

// Picks the closest valid face.
export function obtenerPortal(
  editor: EditorScene,
  pointerX: number,
  pointerY: number
): number {
  const tile = editor.tablero.getTileAt(editor.mouseX, editor.mouseY);
  if (tile !== null && esParedExteriorPortal(tile.index)) {
    return orientarPortalEnTile(editor, tile.index, editor.portalArriba);
  }

  const izquierda =
    editor.board_offset_x + editor.mouseX * editor.cellsize;

  const arriba =
    editor.board_offset_y + editor.mouseY * editor.cellsize;

  const point = editor.view.world(pointerX, pointerY);
  const x = point.x - izquierda;
  const y = point.y - arriba;

  const distanciaArriba = y;
  const distanciaDerecha = editor.cellsize - x;
  const distanciaAbajo = editor.cellsize - y;
  const distanciaIzquierda = x;

  const menor = Math.min(
    distanciaArriba,
    distanciaDerecha,
    distanciaAbajo,
    distanciaIzquierda
  );

  if (menor === distanciaArriba) {
    return editor.portalArriba;
  }

  if (menor === distanciaDerecha) {
    return editor.portalDerecha;
  }

  if (menor === distanciaAbajo) {
    return editor.portalAbajo;
  }

  return editor.portalIzquierda;
}

//////////////////////
// FIND THE PARTNER //
//////////////////////

// Finds the other end of a portal.
export function buscarParejaPortal(editor: EditorScene, x: number, y: number): number[] | undefined {

  for (let i = 0; i < editor.links.length; i++) {
    const link = editor.links[i];

    if (
      !hayPortalEn(editor, link[0], link[1]) ||
      !hayPortalEn(editor, link[2], link[3])
    ) {
      continue;
    }

    if (
      link[0] === x &&
      link[1] === y
    ) {
      return [link[2], link[3]];
    }

    if (
      link[2] === x &&
      link[3] === y
    ) {
      return [link[0], link[1]];
    }
  }

  return undefined;
}

////////////////////
// PLACE A PORTAL //
////////////////////

// Clicking the same face again removes it.
export function usarPortal(
  editor: EditorScene,
  pointerX: number,
  pointerY: number
): void {
  if (editor.mouseX === -1 || editor.mouseY === -1) {
    return;
  }

  const portal = obtenerPortal(editor, pointerX, pointerY);

  if (
    !puedeColocarPortal(
      editor,
      editor.mouseX,
      editor.mouseY,
      portal
    )
  ) {
    return;
  }

  const portalActual = editor.mapa.getTileAt(
    editor.mouseX,
    editor.mouseY,
    false,
    editor.capaPortales
  );

  if (portalActual !== null && portalActual.index === portal) {
    editor.mapa.removeTileAt(
      editor.mouseX,
      editor.mouseY,
      true,
      true,
      editor.capaPortales
    );
  } else {
    editor.mapa.putTileAt(
      portal,
      editor.mouseX,
      editor.mouseY,
      true,
      editor.capaPortales
    );
  }

  actualizarLinks(editor);
}

//////////////////////
// PORTAL PLACEMENT //
//////////////////////

// Checks whether this tile supports that face.
export function puedeColocarPortal(
  editor: EditorScene,
  columna: number,
  fila: number,
  portal: number
): boolean {
  const tile = editor.mapa.getTileAt(
    columna,
    fila,
    false,
    editor.tablero
  );

  if (tile === null) {
    return false;
  }

  if (hayPlacaEn(editor, columna, fila)) {
    return false;
  }

  if (portal === -1 || orientarPortalEnTile(editor, tile.index, portal) !== portal) {
    return false;
  }

  if (fila === 0 && !esParedExteriorPortal(tile.index)) {
    return false;
  }

  if (
    tile.index === editor.tileInvisible ||
    tile.index === editor.tileBandera ||
    tile.index === editor.tileSalidaArriba
  ) {
    return false;
  }

  for (let i = 0; i < editor.tilesSinPortal.length; i++) {
    if (tile.index === editor.tilesSinPortal[i]) {
      return false;
    }
  }

  return true;
}
