// resize.ts - Resizes a draft and recreates its tile layers for undo and redo.

import type { EditorScene } from "../editorscene.ts";
import type { EstadoEditor } from "../editorTypes.ts";
import { hasFrame, resizeBoard } from "../../levels/boardSize.ts";
import { sizeDialog } from "../../ux-ui/sizeDialog.ts";
import { saveIfChanged } from "../editorHistory.ts";
import { cancelarLinkTemporal, reiniciarClickLink } from "../links/links.ts";
import { quitarSeleccion } from "../selection/selection.ts";
import { ocultarVistaPegado } from "../selection/preview.ts";
import { restaurarTileHover } from "../render/hover.ts";
import { cerrarSubHotbar } from "../ui/hotbar.ts";
import { ajustarVista } from "../ui/editorView.ts";
import { grupoEn } from "./groups.ts";
import { crearCapas } from "./layers.ts";

//////////////////////
// CHANGE THE GRID //
//////////////////////

// Rebuilds just the board. The tools and clipboard stay in place.
export function cambiarCapas(editor: EditorScene, columns: number, rows: number) {
  restaurarTileHover(editor);
  ocultarVistaPegado(editor);
  cancelarLinkTemporal(editor);
  reiniciarClickLink(editor);
  quitarSeleccion(editor);
  editor.hoverCell.setVisible(false);
  editor.hoverTile.setVisible(false);
  editor.mouseX = -1;
  editor.mouseY = -1;
  editor.vistaTerrenoPegado = [];
  editor.casillasBorradas = [];

  for (const layer of editor.imagenesProfundidad) {
    if (!layer) continue;
    for (const image of layer) {
      if (image) image.destroy();
    }
  }
  for (const layer of editor.spritesPortales) {
    if (!layer) continue;
    for (const portal of layer) {
      if (portal) portal.destroy();
    }
  }
  editor.imagenesProfundidad = [];
  editor.spritesPortales = [];
  editor.mapa.destroy();

  editor.columns = columns;
  editor.rows = rows;
  editor.board_width = columns * editor.cellsize;
  editor.board_height = rows * editor.cellsize;
  crearCapas(editor);
  ajustarVista(editor);
}

/////////////////////
// RESIZE A DRAFT //
/////////////////////

// Don't split a multi-tile wall when moving the right or bottom edge.
function separaPared(editor: EditorScene, columns: number, rows: number) {
  if (columns !== editor.columns) {
    const right = editor.columns - 2;
    for (let y = 0; y < editor.rows; y++) {
      for (const cell of grupoEn(editor, right, y)) {
        if (cell[0] < right) return true;
      }
    }
  }
  if (rows !== editor.rows) {
    const bottom = editor.rows - 2;
    for (let x = 0; x < editor.columns; x++) {
      for (const cell of grupoEn(editor, x, bottom)) {
        if (cell[1] < bottom) return true;
      }
    }
  }
  return false;
}

export function abrirTamano(editor: EditorScene) {
  if (editor.popupSalida || editor.arrastrandoSeleccion) return;
  cerrarSubHotbar(editor);
  cancelarLinkTemporal(editor);
  restaurarTileHover(editor);
  ocultarVistaPegado(editor);
  editor.hoverCell.setVisible(false);
  editor.hoverTile.setVisible(false);
  editor.view.stopDrag();
  const current = editor.getEditorState();
  let next: EstadoEditor | null = null;

  function preparar(columns: number, rows: number) {
    next = null;
    if (hasFrame(current.tablero) && separaPared(editor, columns, rows)) return false;
    next = resizeBoard(current, columns, rows);
    return next !== null;
  }

  function aplicar() {
    if (!next) return false;
    editor.restoreEditorState(next);
    saveIfChanged(editor);
    return true;
  }

  editor.popupSalida = sizeDialog(editor, editor.columns, editor.rows, true, aplicar, preparar);

  editor.popupSalida.once("destroy", () => {
    editor.bloquearMouseHastaSoltar = editor.input.activePointer.isDown;
  });
}
