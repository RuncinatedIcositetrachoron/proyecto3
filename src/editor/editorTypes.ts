// editorTypes.ts - Defines types for editor state and selection transforms.

import type { BoardData } from "../levels/boardSize.ts";

//////////////////
// EDITOR STATE //
//////////////////

// The board, portals and links for one edit.
export type EstadoEditor = BoardData;

///////////////////////////
// TRANSFORMED SELECTION //
///////////////////////////

// Adds the pivot and placement coordinates.
export interface RotacionSeleccion extends EstadoEditor {
  x: number;
  y: number;
  centro: { x: number; y: number };
}

export type TransformacionSeleccion = "horario" | "antihorario" | "voltear" | "voltearVertical";
