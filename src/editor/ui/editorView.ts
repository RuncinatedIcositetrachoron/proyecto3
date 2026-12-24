// editorView.ts - Controls the editor zoom, scrolling and board size.

import type Phaser from "phaser";
import { spanish } from "../../core/ajustes.ts";
import { sizeButton, zoomControls } from "../../ux-ui/viewControls.ts";
import type { EditorScene } from "../editorscene.ts";
import { abrirTamano } from "../board/resize.ts";
import { updateHoveredCell } from "../render/hover.ts";
import { actualizarVistaPegado } from "../selection/preview.ts";
import { actualizarSeleccion } from "../selection/selection.ts";

/////////////////
// BOARD VIEW //
/////////////////

function zoomInicial(editor: EditorScene) {
  if (editor.view.fitZoom <= 0.75) return 1;
  return editor.view.minZoom;
}

export function ajustarVista(editor: EditorScene) {
  const view = editor.view;
  view.setBoard(
    editor.board_offset_x, editor.board_offset_y,
    editor.board_width, editor.board_height, editor.cellsize
  );
  const zoom = zoomInicial(editor);
  if (zoom > view.minZoom) {
    view.zoomAt(zoom);
    view.center(editor.board_offset_x, editor.board_offset_y);
  }
  editor.sizeText.setText(editor.columns + " x " + editor.rows);
}

function actualizarVista(editor: EditorScene) {
  const mouse = editor.input.activePointer;
  updateHoveredCell(editor, mouse.x, mouse.y);
  if (editor.seleccionando) actualizarSeleccion(editor);
  if (editor.herramienta === editor.pasteTool || editor.arrastrandoSeleccion) {
    actualizarVistaPegado(editor);
  }
}

/////////////////////
// CAMERA CONTROLS //
/////////////////////

export function crearVista(editor: EditorScene) {
  const view = editor.view;
  const y = editor.yHotbar + 66;
  const titulo = ["Resize level", "Cambiar tamaño"][spanish];
  editor.sizeText = sizeButton(editor, editor.margenPanel, y, titulo, () => abrirTamano(editor));

  function disponible() {
    return !editor.popupSalida && !editor.bloquearMouseHastaSoltar && editor.subHotbarAbierta === -1;
  }

  const controls = zoomControls(editor, view, editor.margenPanel + editor.anchoPanelTablero - 66, y, {
    enabled: disponible,
    defaultZoom: () => zoomInicial(editor),
    refresh: () => actualizarVista(editor)
  });

  editor.input.on("pointerdown", (mouse: Phaser.Input.Pointer) => {
    if (!disponible()) return;
    if (controls.area.contains(mouse.x, mouse.y)) {
      editor.bloquearMouseHastaSoltar = true;
      return;
    }
    if (!view.contains(mouse.x, mouse.y)) return;
    const toque = mouse.wasTouch && editor.herramienta === editor.sinHerramienta;
    if (mouse.button === 2 || mouse.button === 1 || toque) {
      view.startDrag(mouse);
      editor.input.setDefaultCursor("grabbing");
      updateHoveredCell(editor, -1, -1);
    }
  });
}

/////////////////
// EDGE SCROLL //
/////////////////

// Scroll while extending a selection or dragging a link beyond the viewport.
export function desplazarBorde(editor: EditorScene) {
  if (!editor.seleccionando && !editor.arrastrandoSeleccion && editor.linkInicioX === -1) return;
  const view = editor.view;
  const pointer = editor.input.activePointer;
  if (!pointer.isDown || view.dragging || !view.contains(pointer.x, pointer.y)) return;
  const camera = editor.cameras.main;
  const step = 240 * Math.min(40, editor.game.loop.delta) / 1000;
  let dx = 0;
  let dy = 0;
  if (pointer.x < camera.x + 18) dx = -step;
  if (pointer.x > camera.x + camera.width - 18) dx = step;
  if (pointer.y < camera.y + 18) dy = -step;
  if (pointer.y > camera.y + camera.height - 18) dy = step;
  if (dx || dy) {
    view.pan(dx, dy);
    actualizarVista(editor);
  }
}