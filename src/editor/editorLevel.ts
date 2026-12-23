// editorLevel.ts - Validates, saves and tests the level being edited.

import { COLORES } from "../ux-ui/colores.ts";
import { spanish } from "../core/ajustes.ts";
import { obtenerNivel, actualizarNivel } from "../levels/niveles.ts";
import { convertirNivel } from "../levels/parser.ts";
import { mostrarConfirmacion } from "../ux-ui/popup.ts";
import type { TransitionScene } from "../core/transitionScene.ts";
import type { EditorScene } from "./editorscene.ts";
import { restaurarTileHover } from "./render/hover.ts";
import { copiarLinks } from "./selection/geometry.ts";
import { restaurarTilesVistaPegado } from "./selection/preview.ts";
import { getBoardState, hayCambiosSinGuardar, getPortalState } from "./editorHistory.ts";
import { cancelarLinkTemporal } from "./links/links.ts";
import { cerrarSubHotbar } from "./ui/hotbar.ts";
import { actualizarRelieves, actualizarProfundidad } from "./render/editorRender.ts";

//////////////////////
// LEAVE THE EDITOR //
//////////////////////

// Asks before discarding unsaved edits.
export function solicitarSalida(editor: EditorScene): void {
  if (editor.popupSalida !== null) {
    return;
  }

  if (hayCambiosSinGuardar(editor) === false) {
    const transition = editor.scene.get("transition") as TransitionScene;

    transition.changeScene(
      editor.sys.settings.key,
      "LevelsScene"
    );
    return;
  }

  cerrarSubHotbar(editor);
  cancelarLinkTemporal(editor);
  restaurarTileHover(editor);

  editor.hoverTile.setVisible(false);
  editor.hoverCell.setVisible(false);
  editor.vistaPegado.setVisible(false);
  editor.capaVistaPegado.setVisible(false);
  editor.capaVistaPlacasPegado.setVisible(false);
  editor.capaVistaPortalesPegado.setVisible(false);

  restaurarTilesVistaPegado(editor);
  actualizarRelieves(editor);
  actualizarProfundidad(editor);

  for (let i = 0; i < editor.children.list.length; i++) {
    editor.children.list[i].emit("ocultarTooltip");
  }

  let mensaje =
    editor.textoOpciones[5][spanish];

  if (editor.nivelValido() === false) {
    if (
      existeTile(editor, editor.tileJugador) &&
      existeTile(editor, editor.tileBandera)
    ) {
      mensaje = editor.textoOpciones[6][spanish];
    } else {
      mensaje = editor.textoOpciones[7][spanish];
    }
  }

  const cantidadAnterior = editor.children.list.length;

  mostrarConfirmacion(
    editor,
    editor.textoOpciones[8][spanish],
    mensaje,
    editor.textoOpciones[9][spanish],
    COLORES.rojo,
    () => {
      const transition = editor.scene.get("transition") as TransitionScene;
      transition.changeScene(
        editor.sys.settings.key,
        "LevelsScene"
      );
    }
  );

  editor.popupSalida = editor.children.list[cantidadAnterior];

  editor.popupSalida.once("destroy", () => {
    editor.bloquearMouseHastaSoltar = editor.input.activePointer.isDown;
  });
}

////////////////////
// SAVE THE LEVEL //
////////////////////

// Saves the board and marks it clean.
export async function guardarNivelActual(editor: EditorScene): Promise<void> {
  if (
    editor.nivelValido() === false ||
    hayCambiosSinGuardar(editor) === false
  ) {
    return;
  }

  if (editor.nivelId === null) {
    return;
  }

  const nivel = obtenerNivel(editor.nivelId);

  if (nivel === undefined) {
    return;
  }

  nivel.tablero = getBoardState(editor);
  nivel.portales = getPortalState(editor);
  nivel.links = copiarLinks(editor);

  const estadoEnviado = editor.getEditorState();

  try {
    await actualizarNivel(nivel);
    editor.estadoGuardado = estadoEnviado;
  } catch (error) {
    if (editor.scene.isActive()) {
      window.alert(editor.textoOpciones[10][spanish] + String(error));
    }
  }

  if (editor.scene.isActive()) {
    editor.actualizarInterfaz();
  }
}

/////////////////
// FIND A TILE //
/////////////////

// Searches the board for a tile ID.
export function existeTile(editor: EditorScene, tileBuscada: number): boolean {
  for (let fila = 0; fila < editor.rows; fila++) {
    for (let columna = 0; columna < editor.columns; columna++) {
      const tile = editor.mapa.getTileAt(
        columna,
        fila,
        false,
        editor.tablero
      );

      if (tile !== null && tile.index === tileBuscada) {
        return true;
      }
    }
  }

  return false;
}

//////////////////////
// LEVEL VALIDATION //
//////////////////////

// Checks for Lindsey and a two-tile exit.
export function nivelValido(editor: EditorScene): boolean {
  if (!existeTile(editor, editor.tileJugador)) {
    return false;
  }

  if (!existeTile(editor, editor.tileBandera)) {
    return false;
  }

  for (let fila = 0; fila < editor.rows; fila++) {
    for (let columna = 0; columna < editor.columns; columna++) {
      const tile = editor.tablero.getTileAt(columna, fila);

      if (tile !== null && tile.index === editor.tileBandera) {
        if (fila !== 1 || columna <= 0 || columna >= editor.columns - 1) {
          return false;
        }

        const arriba = editor.tablero.getTileAt(columna, fila - 1);

        if (arriba === null || arriba.index !== editor.tileSalidaArriba) {
          return false;
        }
      }

      if (tile !== null && tile.index === editor.tileSalidaArriba) {
        const abajo = editor.tablero.getTileAt(columna, fila + 1);

        if (fila !== 0 || abajo === null || abajo.index !== editor.tileBandera) {
          return false;
        }
      }
    }
  }

  return true;
}

//////////////
// PLAYTEST //
//////////////

// Checks portal pairs before starting a test.
export function testearNivel(editor: EditorScene): void {
  if (editor.nivelValido() === false) {
    return;
  }

  const nivel = editor.getEditorState();

  for (let y = 0; y < nivel.portales.length; y++) {
    for (let x = 0; x < nivel.portales[y].length; x++) {
      if (nivel.portales[y][x] === -1) {
        continue;
      }

      let tieneLink = false;

      for (let i = 0; i < nivel.links.length; i++) {
        const link = nivel.links[i];

        if (link.length < 4) {
          continue;
        }

        const x1 = link[0];
        const y1 = link[1];
        const x2 = link[2];
        const y2 = link[3];

        if (
          nivel.portales[y1] === undefined ||
          nivel.portales[y2] === undefined ||
          nivel.portales[y1][x1] === undefined ||
          nivel.portales[y2][x2] === undefined ||
          nivel.portales[y1][x1] === -1 ||
          nivel.portales[y2][x2] === -1
        ) {
          continue;
        }

        if (
          (x1 === x && y1 === y) ||
          (x2 === x && y2 === y)
        ) {
          tieneLink = true;
          break;
        }
      }

      if (tieneLink === false) {
        nivel.portales[y][x] = -1;
      }
    }
  }

  let darkLayer: number[][] | undefined = undefined;
  if (editor.nivelId !== null) {
    const guardado = obtenerNivel(editor.nivelId);
    if (guardado !== undefined) {
      darkLayer = guardado.darkLayer;
    }
  }

  const nivelTest = convertirNivel({
    tablero: nivel.tablero,
    portales: nivel.portales,
    links: nivel.links,
    darkLayer: darkLayer
  });
  const transition = editor.scene.get("transition") as TransitionScene;

  transition.changeScene(
    editor.sys.settings.key,
    "game",
    {
      modoTest: true,
      nivelTest: nivelTest,
      nivelId: editor.nivelId,
      escenaAnterior: editor.sys.settings.key,
      testeando: true
    },
    true
  );
}
