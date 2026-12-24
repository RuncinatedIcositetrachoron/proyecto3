// editorHistory.ts - Tracks board changes for undo and redo.

import type { EditorScene } from "./editorscene.ts";
import type { EstadoEditor } from "./editorTypes.ts";
import { obtenerTileCodificado, colocarTileCodificado } from "./board/editorTerrain.ts";
import { cambiarCapas } from "./board/resize.ts";
import { quitarSeleccion } from "./selection/selection.ts";
import { copiarLinks } from "./selection/geometry.ts";
import { orientarPortalEnTile } from "./board/portals.ts";
import { dibujarLinks, actualizarLinks } from "./links/linkRender.ts";

////////////////////
// BOARD SNAPSHOT //
////////////////////

// Encodes every cell for undo.
export function getBoardState(editor: EditorScene): number[][] {
  const state: number[][] = [];

  for (let y = 0; y < editor.rows; y++) {
    const row: number[] = [];
    for (let x = 0; x < editor.columns; x++) {
      row.push(obtenerTileCodificado(editor, x, y));
    }
    state.push(row);
  }

  return state;
}

///////////////////
// RESTORE TILES //
///////////////////

// Rebuilds the layers from cell codes.
export function restoreBoardState(editor: EditorScene, state: number[][]): void {
  editor.capaPlacas.fill(-1);

  for (let y = 0; y < editor.rows; y++) {
    for (let x = 0; x < editor.columns; x++) {
      colocarTileCodificado(editor, state[y][x], x, y);
    }
  }
}

///////////////////////
// COMPARE SNAPSHOTS //
///////////////////////

// Compares tiles, portals and links.
function statesAreEqual(
  firstState: EstadoEditor,
  secondState: EstadoEditor
): boolean {
  return (
    matricesAreEqual(
      firstState.tablero,
      secondState.tablero
    ) &&
    matricesAreEqual(
      firstState.portales,
      secondState.portales
    ) &&
    matricesAreEqual(
      firstState.links,
      secondState.links
    )
  );
}

////////////////////
// RECORD AN EDIT //
////////////////////

// Keeps the last 100 edits and clears redo.
export function saveIfChanged(editor: EditorScene): void {
  const currentState = editor.getEditorState();

  if (statesAreEqual(editor.lastState, currentState)) {
    return;
  }

  editor.boardDirty = true;
  editor.undoHistory.push(editor.lastState);
  editor.redoHistory = [];
  editor.lastState = currentState;

  if (editor.undoHistory.length > 100) {
    editor.undoHistory.shift();
  }

  editor.actualizarInterfaz();
}

//////////
// UNDO //
//////////

export function undo(editor: EditorScene): void {
  const previousState = editor.undoHistory.pop();

  if (previousState === undefined) {
    return;
  }

  editor.redoHistory.push(editor.getEditorState());
  editor.restoreEditorState(previousState);
  editor.lastState = previousState;
  quitarSeleccion(editor);
}

//////////
// REDO //
//////////

export function redo(editor: EditorScene): void {
  const nextState = editor.redoHistory.pop();

  if (nextState === undefined) {
    return;
  }

  editor.undoHistory.push(editor.getEditorState());
  editor.restoreEditorState(nextState);
  editor.lastState = nextState;
  quitarSeleccion(editor);
}

/////////////////////
// UNSAVED CHANGES //
/////////////////////

// Checks against the last saved board.
export function hayCambiosSinGuardar(editor: EditorScene): boolean {
  if (editor.estadoGuardado === null) {
    return false;
  }

  return statesAreEqual(
    editor.estadoGuardado,
    editor.getEditorState()
  ) === false;
}

/////////////////////
// PORTAL SNAPSHOT //
/////////////////////

// Copies the portal direction at each cell.
export function getPortalState(editor: EditorScene): number[][] {
  const state: number[][] = [];

  for (let fila = 0; fila < editor.rows; fila++) {
    const savedRow: number[] = [];

    for (let columna = 0; columna < editor.columns; columna++) {
      const portal = editor.mapa.getTileAt(
        columna,
        fila,
        false,
        editor.capaPortales
      );

      if (portal === null) {
        savedRow.push(-1);
      } else {
        savedRow.push(portal.index);
      }
    }

    state.push(savedRow);
  }

  return state;
}

/////////////////////
// EDITOR SNAPSHOT //
/////////////////////

// Copies the board, portals and links.
export function getEditorState(editor: EditorScene): EstadoEditor {
  return {
    tablero: getBoardState(editor),
    portales: getPortalState(editor),
    links: copiarLinks(editor),
    darkLayer: editor.darkLayer
  };
}

/////////////////////
// RESTORE PORTALS //
/////////////////////

// Restores the saved portal faces.
export function restorePortalState(editor: EditorScene, state: number[][]): void {
  editor.capaPortales.fill(-1);

  for (let fila = 0; fila < editor.rows; fila++) {
    for (let columna = 0; columna < editor.columns; columna++) {
      if (state[fila] === undefined) {
        continue;
      }

      let portal = state[fila][columna];

      if (portal !== undefined && portal !== -1) {
        const tile = editor.tablero.getTileAt(columna, fila);
        if (tile !== null) portal = orientarPortalEnTile(editor, tile.index, portal);
        if (portal === -1) continue;

        editor.capaPortales.putTileAt(
          portal,
          columna,
          fila,
          true
        );
      }
    }
  }
}

/////////////////////
// RESTORE AN EDIT //
/////////////////////

// Restores all three parts of an edit.
export function restoreEditorState(editor: EditorScene, state: EstadoEditor): void {
  const rows = state.tablero.length;
  const columns = state.tablero[0].length;
  if (columns !== editor.columns || rows !== editor.rows) {
    cambiarCapas(editor, columns, rows);
  }
  editor.darkLayer = state.darkLayer;
  editor.boardDirty = true;
  restoreBoardState(editor, state.tablero);
  restorePortalState(editor, state.portales);

  editor.links = [];

  for (let i = 0; i < state.links.length; i++) {
    const link = state.links[i];

    if (link.length >= 4) {
      editor.links.push([link[0], link[1], link[2], link[3], link[4] ?? 0]);
    }
  }

  actualizarLinks(editor);
  dibujarLinks(editor);
}

///////////////////////
// MATRIX COMPARISON //
///////////////////////

// Checks row lengths and cell values.
function matricesAreEqual(
  firstState: number[][],
  secondState: number[][]
): boolean {
  if (firstState.length !== secondState.length) {
    return false;
  }

  for (let fila = 0; fila < firstState.length; fila++) {
    if (firstState[fila].length !== secondState[fila].length) {
      return false;
    }

    for (
      let columna = 0;
      columna < firstState[fila].length;
      columna++
    ) {
      if (
        firstState[fila][columna] !==
        secondState[fila][columna]
      ) {
        return false;
      }
    }
  }

  return true;
}
