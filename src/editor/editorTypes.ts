// editorTypes.ts - Defines editor state and selection transformations.

//////////////////
// EDITOR STATE //
//////////////////

// The board, portals and links for one edit.
export interface EstadoEditor {
  tablero: number[][];
  portales: number[][];
  links: number[][];
}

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
