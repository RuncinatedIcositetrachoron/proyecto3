// header.ts - Builds the top bar with the level name and actions.

import Phaser from "phaser";
import { DEFAULT_COLUMNS, DEFAULT_ROWS } from "../../levels/boardSize.ts";
import { COLORES, colorTexto } from "../../ux-ui/colores.ts";
import { spanish } from "../../core/ajustes.ts";
import { crearBoton } from "../../ux-ui/botones.ts";
import { obtenerNivel } from "../../levels/niveles.ts";
import type { EditorScene } from "../editorscene.ts";
import { crearFondoTablero } from "./editorUI.ts";

///////////////////
// EDITOR HEADER //
///////////////////

// Shows the title, status and level actions.
export function crearEncabezado(editor: EditorScene): void {
  editor.textures.get("iconosTransformacion").setFilter(Phaser.Textures.FilterMode.NEAREST);
  editor.cameras.main.setBackgroundColor(colorTexto(COLORES.fondo));
  editor.columns = DEFAULT_COLUMNS;
  editor.rows = DEFAULT_ROWS;

  if (editor.nivelId !== null) {
    const nivel = obtenerNivel(editor.nivelId);

    if (
      nivel !== undefined &&
      nivel.tablero.length > 0 &&
      nivel.tablero[0].length > 0
    ) {
      editor.rows = nivel.tablero.length;
      editor.columns = nivel.tablero[0].length;
    }
  }

  crearFondoTablero(editor);

  editor.textoEstado = editor.add.text(24, 22, editor.textoOpciones[0][spanish], {
    padding: { top: 6, bottom: 6 },
    fontFamily: "Fuente",
    fontSize: "14px",
    color: colorTexto(COLORES.blanco)
  });

  let nombre = editor.textoOpciones[1][spanish];

  if (editor.nivelId !== null) {
    const nivel = obtenerNivel(editor.nivelId);

    if (nivel !== undefined) {
      nombre = nivel.nombre;
    }
  }

  const nombreNivel = editor.add.text(24, 46, nombre, {
    padding: { top: 6, bottom: 6 },
    fontFamily: "Fuente",
    fontSize: "18px",
    color: colorTexto(COLORES.blanco),
  });

  let nombreVisible = nombre;

  while (nombreNivel.width > 344 && nombreVisible.length > 0) {
    nombreVisible = nombreVisible.substring(
      0,
      nombreVisible.length - 1
    );

    nombreNivel.setText(nombreVisible + "...");
  }

  if (editor.input.mouse !== null) {
    editor.input.mouse.disableContextMenu();
  }

  editor.hoverCell = editor.add.rectangle(
    editor.board_offset_x + editor.cellsize / 2,
    editor.board_offset_y + editor.cellsize / 2,
    editor.cellsize - 2,
    editor.cellsize - 2,
    COLORES.negro,
    0.12
  );

  editor.view.onBoard(editor.hoverCell);
  editor.hoverCell.setStrokeStyle(2, COLORES.borde, 0.65);
  editor.hoverCell.setVisible(false);
  editor.hoverCell.setDepth(6);

  editor.hoverTile = editor.add.image(0, 0, "editorTiles", 0);
  editor.view.onBoard(editor.hoverTile);
  editor.hoverTile.setDisplaySize(editor.cellsize, editor.cellsize);
  editor.hoverTile.setAlpha(0.6);
  editor.hoverTile.setDepth(5);
  editor.hoverTile.setVisible(false);

  const anchoBoton = 112;
  const separacionBotones = 16;
  const margenBotones = 24;
  const yBotones = 44;

  const xGuardar =
    editor.scale.width - margenBotones - anchoBoton / 2;

  const xTest = xGuardar - anchoBoton - separacionBotones;
  const xVolver = xTest - anchoBoton - separacionBotones;

  editor.botonGuardar = crearBoton(
    editor,
    xGuardar,
    yBotones,
    anchoBoton,
    editor.textoOpciones[2][spanish],
    () => {
      editor.guardarNivelActual();
    }
  );

  editor.botonVolver = crearBoton(
    editor,
    xVolver,
    yBotones,
    anchoBoton,
    editor.textoOpciones[3][spanish],
    () => {
      editor.solicitarSalida();
    }
  );

  editor.botonTest = crearBoton(
    editor,
    xTest,
    yBotones,
    anchoBoton,
    editor.textoOpciones[4][spanish],
    () => {
      editor.testearNivel();
    }
  );

  editor.botonTest.setData("atajo", "Ctrl/Cmd + Enter");
  editor.botonGuardar.setData("atajo", "Ctrl/Cmd + S");
}
