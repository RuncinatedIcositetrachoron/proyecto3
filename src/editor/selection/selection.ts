// selection.ts - Defines and moves the selected area in the editor.

import { COLORES } from "../../ux-ui/colores.ts";
import type { EditorScene } from "../editorscene.ts";
import { seleccionCompleta } from "../board/groups.ts";

/////////////////////
// BEGIN SELECTION //
/////////////////////

// Anchors the selection at the first cell.
export function iniciarSeleccion(editor: EditorScene): void {
  if (editor.mouseX === -1 || editor.mouseY === -1) {
    return;
  }

  editor.seleccionInicioX = editor.mouseX;
  editor.seleccionInicioY = editor.mouseY;
  editor.seleccionando = true;

  editor.actualizarInterfaz();
  actualizarSeleccion(editor);
  editor.rectanguloSeleccion.setVisible(true);
}

//////////////////////
// RESIZE SELECTION //
//////////////////////

// Extends the rectangle to the pointer.
export function actualizarSeleccion(editor: EditorScene) {
  if (editor.mouseX === -1 || editor.mouseY === -1) {
    return;
  }

  editor.haySeleccion = false;

  editor.seleccionIzquierda = Math.min(
    editor.seleccionInicioX,
    editor.mouseX
  );

  editor.seleccionDerecha = Math.max(
    editor.seleccionInicioX,
    editor.mouseX
  );

  editor.seleccionArriba = Math.min(
    editor.seleccionInicioY,
    editor.mouseY
  );

  editor.seleccionAbajo = Math.max(
    editor.seleccionInicioY,
    editor.mouseY
  );

  const x =
    editor.board_offset_x + editor.seleccionIzquierda * editor.cellsize;

  const y =
    editor.board_offset_y + editor.seleccionArriba * editor.cellsize;

  const ancho =
    (editor.seleccionDerecha - editor.seleccionIzquierda + 1) *
    editor.cellsize;

  const alto =
    (editor.seleccionAbajo - editor.seleccionArriba + 1) *
    editor.cellsize;

  editor.rectanguloSeleccion.setPosition(x, y);
  editor.rectanguloSeleccion.setSize(ancho, alto);
  editor.rectanguloSeleccion.setVisible(true);

  if (seleccionCompleta(editor)) {
    editor.rectanguloSeleccion.setFillStyle(COLORES.verde, 0.25);
    editor.rectanguloSeleccion.setStrokeStyle(2, COLORES.verdeHover);
  } else {
    editor.rectanguloSeleccion.setFillStyle(COLORES.rojo, 0.25);
    editor.rectanguloSeleccion.setStrokeStyle(2, COLORES.rojo);
  }

  editor.actualizarInterfaz();
}

/////////////////////
// CLEAR SELECTION //
/////////////////////

// Drops the selection and hides its outline.
export function quitarSeleccion(editor: EditorScene): void {
  editor.seleccionando = false;
  editor.haySeleccion = false;
  editor.centroSeleccion = null;

  editor.rectanguloSeleccion.setVisible(false);

  editor.seleccionInicioX = -1;
  editor.seleccionInicioY = -1;
  editor.seleccionIzquierda = -1;
  editor.seleccionDerecha = -1;
  editor.seleccionArriba = -1;
  editor.seleccionAbajo = -1;

  editor.actualizarInterfaz();
}

/////////////////////
// PLACE SELECTION //
/////////////////////

// Sets the top-left corner and size.
export function ubicarSeleccion(
  editor: EditorScene,
  inicioX: number,
  inicioY: number,
  ancho: number,
  alto: number,
  centro: { x: number; y: number } | null = null
): void {
  editor.seleccionando = false;
  editor.centroSeleccion = centro;
  editor.seleccionInicioX = inicioX;
  editor.seleccionInicioY = inicioY;

  editor.seleccionIzquierda = inicioX;
  editor.seleccionDerecha = inicioX + ancho - 1;
  editor.seleccionArriba = inicioY;
  editor.seleccionAbajo = inicioY + alto - 1;

  if (seleccionCompleta(editor) === false) {
    quitarSeleccion(editor);
    return;
  }

  editor.haySeleccion = true;

  editor.rectanguloSeleccion.setFillStyle(COLORES.verde, 0.25);
  editor.rectanguloSeleccion.setStrokeStyle(2, COLORES.verdeHover);

  editor.rectanguloSeleccion.setPosition(
    editor.board_offset_x + inicioX * editor.cellsize,
    editor.board_offset_y + inicioY * editor.cellsize
  );

  editor.rectanguloSeleccion.setSize(
    ancho * editor.cellsize,
    alto * editor.cellsize
  );

  editor.rectanguloSeleccion.setVisible(true);

  editor.haySeleccion = true;
  editor.actualizarInterfaz();
}
