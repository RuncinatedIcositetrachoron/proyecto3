// preview.ts - Previews a paste and checks whether the selection fits.

import { cellObject, hasPlate } from "../../game/board/terrain.ts";
import { COLORES } from "../../ux-ui/colores.ts";
import { esParedExteriorPortal } from "../../game/portals/portales.ts";
import type { EditorScene } from "../editorscene.ts";
import { puedeColocarSalida, terrenoPegado } from "../board/editorTerrain.ts";
import { obtenerInicioPegado } from "./geometry.ts";
import { orientarPortalEnTile } from "../board/portals.ts";
import { ocultarGrupo } from "../board/groups.ts";
import { obtenerRelieve } from "../render/editorRender.ts";

///////////////////
// PASTE PREVIEW //
///////////////////

// Shows where the selection would land.
export function actualizarVistaPegado(editor: EditorScene): void {
  if (
    (
      !editor.arrastrandoSeleccion &&
      editor.herramienta !== editor.pasteTool
    ) ||
    editor.seleccionCopiada.length === 0 ||
    editor.mouseX === -1 ||
    editor.mouseY === -1
  ) {
    ocultarVistaPegado(editor);
    return;
  }

  editor.boardDirty = true;
  const altoSeleccion = editor.seleccionCopiada.length;
  const anchoSeleccion = editor.seleccionCopiada[0].length;

  const { x: inicioX, y: inicioY } = obtenerInicioPegado(editor);

  ocultarTilesDebajoVistaPegado(editor, inicioX, inicioY);
  actualizarTilesVistaPegado(editor, inicioX, inicioY);

  const posicionX =
    editor.board_offset_x + inicioX * editor.cellsize;

  const posicionY =
    editor.board_offset_y + inicioY * editor.cellsize;

  editor.vistaPegado.setPosition(posicionX, posicionY);

  const entraEnTablero =
    inicioX + anchoSeleccion <= editor.columns &&
    inicioY + altoSeleccion <= editor.rows &&
    inicioX >= 0 &&
    inicioY >= 0 &&
    puedePegarSeleccion(editor);

  const izquierdaVisible = Math.max(inicioX, 0);
  const arribaVisible = Math.max(inicioY, 0);

  const derechaVisible = Math.min(
    inicioX + anchoSeleccion,
    editor.columns
  );

  const abajoVisible = Math.min(
    inicioY + altoSeleccion,
    editor.rows
  );

  const anchoVisible = derechaVisible - izquierdaVisible;
  const altoVisible = abajoVisible - arribaVisible;

  if (anchoVisible <= 0 || altoVisible <= 0) {
    ocultarVistaPegado(editor);
    return;
  }

  const posX =
    editor.board_offset_x + izquierdaVisible * editor.cellsize;

  const posY =
    editor.board_offset_y + arribaVisible * editor.cellsize;

  editor.vistaPegado.setPosition(posX, posY);

  editor.vistaPegado.setSize(
    anchoVisible * editor.cellsize,
    altoVisible * editor.cellsize
  );

  if (entraEnTablero) {
    editor.vistaPegado.setFillStyle(COLORES.blanco, 0.25);
    editor.vistaPegado.setStrokeStyle(2, COLORES.blanco);
  } else {
    editor.vistaPegado.setFillStyle(COLORES.rojo, 0.25);
    editor.vistaPegado.setStrokeStyle(2, COLORES.rojo);
  }

  editor.vistaPegado.setVisible(true);
}

//////////////////////
// PASTE VALIDATION //
//////////////////////

// Checks whether the copied area fits here.
export function puedePegarSeleccion(editor: EditorScene): boolean {
  if (
    editor.seleccionCopiada.length === 0 ||
    editor.mouseX === -1 ||
    editor.mouseY === -1
  ) {
    return false;
  }

  const altoSeleccion = editor.seleccionCopiada.length;
  const anchoSeleccion = editor.seleccionCopiada[0].length;

  if (anchoSeleccion === 0 || altoSeleccion === 0) {
    return false;
  }

  const { x: inicioX, y: inicioY } = obtenerInicioPegado(editor);

  if (
    inicioX < 0 || inicioY < 0 ||
    inicioX + anchoSeleccion > editor.columns ||
    inicioY + altoSeleccion > editor.rows
  ) {
    return false;
  }

  for (let fila = 0; fila < altoSeleccion; fila++) {
    for (let columna = 0; columna < anchoSeleccion; columna++) {
      const celda = editor.seleccionCopiada[fila][columna];
      const tile = cellObject(celda);
      const portal = editor.portalesCopiados[fila][columna];

      if (
        inicioY + fila === 0 &&
        (obtenerRelieve(editor, tile) !== -1 ||
          (obtenerRelieve(editor, portal) !== -1 && !esParedExteriorPortal(tile)))
      ) {
        return false;
      }

      if (tile === editor.tileBandera) {
        if (
          fila === 0 ||
          editor.seleccionCopiada[fila - 1][columna] !== editor.tileSalidaArriba ||
          !puedeColocarSalida(editor, inicioX + columna, inicioY + fila)
        ) {
          return false;
        }
      }

      if (tile === editor.tileSalidaArriba) {
        if (
          fila + 1 >= altoSeleccion ||
          editor.seleccionCopiada[fila + 1][columna] !== editor.tileBandera
        ) {
          return false;
        }
      }
    }
  }

  return true;
}

///////////////////
// PREVIEW TILES //
///////////////////

// Draws clipboard contents on temporary layers.
function actualizarTilesVistaPegado(
  editor: EditorScene,
  inicioX: number,
  inicioY: number
): void {
  editor.vistaTerrenoPegado = [];
  editor.capaVistaPegado.fill(-1);
  editor.capaVistaPlacasPegado.fill(-1);
  editor.capaVistaPortalesPegado.fill(-1);

  for (let fila = 0; fila < editor.seleccionCopiada.length; fila++) {
    for (
      let columna = 0;
      columna < editor.seleccionCopiada[fila].length;
      columna++
    ) {
      const x = inicioX + columna;
      const y = inicioY + fila;

      if (
        x < 0 ||
        y < 0 ||
        x >= editor.columns ||
        y >= editor.rows
      ) {
        continue;
      }

      const tileEncontrada = editor.seleccionCopiada[fila][columna];
      const objeto = cellObject(tileEncontrada);
      editor.vistaTerrenoPegado[y * editor.columns + x] = terrenoPegado(editor, tileEncontrada, x, y);

      if (objeto !== editor.tileInvisible) {
        editor.capaVistaPegado.putTileAt(objeto, x, y);
      }
      if (hasPlate(tileEncontrada)) {
        editor.capaVistaPlacasPegado.putTileAt(editor.tilePlaca, x, y);
      }

      const portalEncontrado = orientarPortalEnTile(editor, objeto, editor.portalesCopiados[fila][columna]);

      if (portalEncontrado !== -1 && !hasPlate(tileEncontrada)) {
        editor.capaVistaPortalesPegado.putTileAt(
          portalEncontrado,
          x,
          y
        );
      }
    }
  }

  editor.capaVistaPegado.setVisible(true);
  editor.capaVistaPlacasPegado.setVisible(true);
  editor.capaVistaPortalesPegado.setVisible(true);
}

///////////////////////////
// RESTORE COVERED TILES //
///////////////////////////

// Reveals the cells under the previous preview.
export function restaurarTilesVistaPegado(editor: EditorScene): void {
  for (const tile of editor.tilesOcultasVistaPegado) {
    tile.visible = true;
  }

  for (const portal of editor.portalesOcultosVistaPegado) {
    portal.visible = true;
  }

  for (const placa of editor.placasOcultasVistaPegado) {
    placa.visible = true;
  }

  editor.tilesOcultasVistaPegado = [];
  editor.portalesOcultosVistaPegado = [];
  editor.placasOcultasVistaPegado = [];
}

////////////////////////
// HIDE COVERED TILES //
////////////////////////

// Hides cells covered by the current preview.
function ocultarTilesDebajoVistaPegado(
  editor: EditorScene,
  inicioX: number,
  inicioY: number
) {
  restaurarTilesVistaPegado(editor);

  if (editor.arrastrandoSeleccion) {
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
        ocultarGrupo(editor, x, y, editor.tilesOcultasVistaPegado);
      }
    }
  }

  for (let fila = 0; fila < editor.seleccionCopiada.length; fila++) {
    for (
      let columna = 0;
      columna < editor.seleccionCopiada[fila].length;
      columna++
    ) {
      ocultarGrupo(
        editor,
        inicioX + columna,
        inicioY + fila,
        editor.tilesOcultasVistaPegado
      );
    }
  }
}

///////////////////////
// CLOSE THE PREVIEW //
///////////////////////

export function ocultarVistaPegado(editor: EditorScene): void {
  if (editor.vistaPegado.visible) editor.boardDirty = true;
  editor.vistaPegado.setVisible(false);
  editor.capaVistaPegado.setVisible(false);
  editor.capaVistaPlacasPegado.setVisible(false);
  editor.capaVistaPortalesPegado.setVisible(false);
  restaurarTilesVistaPegado(editor);
}
