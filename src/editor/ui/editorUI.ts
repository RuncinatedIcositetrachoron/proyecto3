// editorUI.ts - Draws panels and updates the state of editor controls.

import type Phaser from "phaser";
import { COLORES, colorTexto, oscurecerColor } from "../../ux-ui/colores.ts";
import { spanish } from "../../core/ajustes.ts";
import type { EditorScene } from "../editorscene.ts";
import { actualizarHoverTile } from "../render/hover.ts";
import { hayCambiosSinGuardar } from "../editorHistory.ts";
import { existeTile } from "../editorLevel.ts";

/////////////////////
// EDITOR CONTROLS //
/////////////////////

// Updates tool availability and save status.
export function actualizarInterfaz(editor: EditorScene): void {
  if (editor.popupSalida !== null) {
    return;
  }

  const colorNormal = COLORES.normal;
  const colorSeleccionado = COLORES.amarillo;
  const colorDesactivado = COLORES.desactivado;

  if (editor.herramienta === editor.selectTool) {
    editor.botonSeleccionar.setFillStyle(colorSeleccionado);
  } else {
    editor.botonSeleccionar.setFillStyle(colorNormal);
  }

  if (
    editor.seleccionCopiada.length === 0 ||
    editor.arrastrandoSeleccion
  ) {
    editor.botonPegar.disableInteractive();
    editor.botonPegar.setFillStyle(colorDesactivado);
    editor.botonPegar.setAlpha(1);
  } else {
    editor.botonPegar.setInteractive({ useHandCursor: true });
    editor.botonPegar.setAlpha(1);

    if (editor.herramienta === editor.pasteTool) {
      editor.botonPegar.setFillStyle(colorSeleccionado);
    } else {
      editor.botonPegar.setFillStyle(colorNormal);
    }

    actualizarHoverTile(editor);
  }

  editor.botonBorrar.setInteractive({ useHandCursor: true });
  editor.botonBorrar.setAlpha(1);

  if (editor.haySeleccion) {
    editor.botonDeseleccionar.setInteractive({ useHandCursor: true });
    editor.botonDeseleccionar.setFillStyle(colorNormal);
    editor.botonDeseleccionar.setAlpha(1);
    editor.botonCopiar.setInteractive({ useHandCursor: true });

    editor.botonBorrar.setFillStyle(COLORES.rojo);
    editor.botonCopiar.setFillStyle(colorNormal);

    editor.botonCopiar.setAlpha(1);
  } else {
    editor.botonDeseleccionar.disableInteractive();
    editor.botonDeseleccionar.setFillStyle(colorDesactivado);
    editor.botonDeseleccionar.setAlpha(1);
    editor.botonCopiar.disableInteractive();

    if (editor.herramienta === 0) {
      editor.botonBorrar.setFillStyle(colorSeleccionado);
    } else {
      editor.botonBorrar.setFillStyle(colorNormal);
    }

    editor.botonCopiar.setFillStyle(colorDesactivado);
    editor.botonCopiar.setAlpha(1);
  }

  if (editor.undoHistory.length === 0) {
    editor.botonUndo.disableInteractive();
    editor.botonUndo.setFillStyle(colorDesactivado);
    editor.botonUndo.setAlpha(1);
  } else {
    editor.botonUndo.setInteractive({ useHandCursor: true });
    editor.botonUndo.setFillStyle(colorNormal);
    editor.botonUndo.setAlpha(1);
  }

  if (editor.redoHistory.length === 0) {
    editor.botonRedo.disableInteractive();
    editor.botonRedo.setFillStyle(colorDesactivado);
    editor.botonRedo.setAlpha(1);
  } else {
    editor.botonRedo.setInteractive({ useHandCursor: true });
    editor.botonRedo.setFillStyle(colorNormal);
    editor.botonRedo.setAlpha(1);
  }

  if (editor.herramienta === editor.linkTool) {
    editor.botonLink.setFillStyle(colorSeleccionado);
  } else {
    editor.botonLink.setFillStyle(colorNormal);
  }

  if (editor.herramienta === editor.portalTool) {
    editor.botonPortal.setFillStyle(colorSeleccionado);
  } else {
    editor.botonPortal.setFillStyle(colorNormal);
  }

  const valido = editor.nivelValido();
  const puedeGuardar = valido && hayCambiosSinGuardar(editor);

  editor.nivelValidoAnterior = valido;
  editor.puedeGuardarAnterior = puedeGuardar;

  if (puedeGuardar) {
    editor.botonGuardar.setInteractive({ useHandCursor: true });
    editor.botonGuardar.setFillStyle(COLORES.verde);
  } else {
    editor.botonGuardar.disableInteractive();
    editor.botonGuardar.setFillStyle(colorDesactivado);
  }

  editor.botonVolver.setInteractive({ useHandCursor: true });
  editor.botonVolver.setFillStyle(COLORES.naranja);

  if (editor.botonTest !== null) {
    if (valido) {
      editor.botonTest.setInteractive({ useHandCursor: true });
      editor.botonTest.setFillStyle(COLORES.violeta);
    } else {
      editor.botonTest.disableInteractive();
      editor.botonTest.setFillStyle(colorDesactivado);
    }
  }

  if (editor.textoEstado !== null) {
    if (valido === false) {
      if (
        existeTile(editor, editor.tileJugador) &&
        existeTile(editor, editor.tileBandera)
      ) {
        editor.textoEstado.setText(editor.textoOpciones[11][spanish]);
      } else {
        editor.textoEstado.setText(editor.textoOpciones[12][spanish]);
      }
      editor.textoEstado.setColor(colorTexto(COLORES.naranja));
    } else if (hayCambiosSinGuardar(editor)) {
      editor.textoEstado.setText(editor.textoOpciones[13][spanish]);
      editor.textoEstado.setColor(colorTexto(COLORES.amarillo));
    } else {
      editor.textoEstado.setText(editor.textoOpciones[14][spanish]);
      editor.textoEstado.setColor(colorTexto(COLORES.verde));
    }
  }

  editor.botonGuardar.setAlpha(1);
  editor.botonVolver.setAlpha(1);

  for (let i = 0; i < editor.botonesInterfaz.length; i++) {
    const boton = editor.botonesInterfaz[i];

    if (boton.input && boton.input.enabled) {
      if (boton.getData("hoverInterfaz") === true) {
        boton.setFillStyle(oscurecerColor(boton.fillColor));
      }
    } else {
      boton.setData("hoverInterfaz", false);
      boton.emit("ocultarTooltip");
    }
  }
}

//////////////////////
// BOARD BACKGROUND //
//////////////////////

// Frames the editable grid.
export function crearFondoTablero(editor: EditorScene): void {
  const margen = editor.margenTablero;
  const anchoDisponible = editor.scale.width - editor.margenPanel * 2 -
    editor.separacionPaneles - editor.anchoPanelHerramientas;
  const altoDisponible = editor.scale.height - editor.margenPanel -
    editor.arribaPaneles - editor.altoPanelHotbar - editor.separacionHotbar;
  const tamañoCelda = Math.min(
    32,
    (anchoDisponible - margen * 2) / editor.columns,
    (altoDisponible - margen * 2) / editor.rows
  );

  editor.cellsize = Math.max(2, Math.floor(tamañoCelda / 2) * 2);
  editor.tileScale = editor.cellsize / editor.tileGraphicSize;
  editor.board_width = editor.columns * editor.cellsize;
  editor.board_height = editor.rows * editor.cellsize;

  editor.anchoPanelTablero = editor.board_width + margen * 2;

  const centroX = editor.margenPanel + anchoDisponible / 2;
  const arriba = editor.arribaPaneles;
  editor.board_offset_x = centroX - editor.board_width / 2;
  editor.board_offset_y = arriba + margen;
  const abajo = editor.board_offset_y + editor.board_height + margen;
  editor.yHotbar = abajo + editor.separacionHotbar + editor.altoPanelHotbar / 2;

  const fondo = editor.add.rectangle(
    centroX,
    (arriba + abajo) / 2,
    editor.anchoPanelTablero,
    abajo - arriba,
    COLORES.panel
  );

  fondo.setStrokeStyle(4, COLORES.borde);
  fondo.setDepth(-1);
}

//////////////////////
// PANEL BACKGROUND //
//////////////////////

// Draws the panel behind a tool group.
export function crearFondoPanel(
  editor: EditorScene,
  elementos: Phaser.GameObjects.Rectangle[]
): void {
  if (elementos.length === 0) {
    return;
  }

  const margen = editor.margenPanel;
  const primero = elementos[0].getBounds();

  let izquierda = primero.left;
  let derecha = primero.right;
  let arriba = primero.top;
  let abajo = primero.bottom;

  for (let i = 1; i < elementos.length; i++) {
    const limites = elementos[i].getBounds();

    izquierda = Math.min(izquierda, limites.left);
    derecha = Math.max(derecha, limites.right);
    arriba = Math.min(arriba, limites.top);
    abajo = Math.max(abajo, limites.bottom);
  }

  const fondo = editor.add.rectangle(
    (izquierda + derecha) / 2,
    (arriba + abajo) / 2,
    derecha - izquierda + margen * 2,
    abajo - arriba + margen * 2,
    COLORES.panel
  );

  fondo.setStrokeStyle(4, COLORES.borde);
  fondo.setDepth(-1);
}
