// editorConfig.ts - Defines tool labels, tile shapes and variants.

export const panelMargin = 24;
export const toolsWidth = 220;

export function boardPanel(width: number) {
  const gap = 24;
  return {
    width: width - 2 * panelMargin - gap - toolsWidth,
    height: 340,
    margin: 16
  };
}

/////////////////
// EDITOR TEXT //
/////////////////

export function textosEditor(): string[][] {
  return [
    ["Level Editor", "Editor de niveles"],
    ["Untitled Level", "Nivel sin título"],
    ["Save", "Guardar"],
    ["Back", "Volver"],
    ["Test", "Probar"],
    ["You have unsaved changes.\nLeave without saving?", "Tenés cambios sin guardar.\n¿Salir sin guardar?"],
    ["The door must occupy the first and second rows.\nLeaving will discard your unsaved changes.", "La puerta debe ocupar la primera y la segunda fila.\nSi salís, se perderán los cambios sin guardar."],
    ["The player or exit is missing.\nLeaving will discard your unsaved changes.", "Falta el jugador o la salida.\nSi salís, se perderán los cambios sin guardar."],
    ["Unsaved Changes", "Cambios sin guardar"],
    ["Leave Without Saving", "Salir sin guardar"],
    ["Could not save the level.\n\n", "No se pudo guardar el nivel.\n\n"],
    ["The door must occupy rows 1 and 2", "La puerta debe ocupar las filas 1 y 2"],
    ["Player or exit missing", "Falta el jugador o la salida"],
    ["Unsaved changes", "Cambios sin guardar"],
    ["Level saved", "Nivel guardado"],
    ["Select", "Seleccionar"],
    ["Deselect", "Deseleccionar"],
    ["Copy", "Copiar"],
    ["Paste", "Pegar"],
    ["Delete", "Borrar"],
    ["Portal", "Portal"],
    ["Link", "Vincular"],
    ["Undo", "Deshacer"],
    ["Redo", "Rehacer"],
    ["Mirror", "Espejo"],
    ["Emitter", "Emisor"],
    ["Receiver", "Receptor"],
    ["Crate", "Caja"],
    ["Pressure plate", "Placa de presión"],
    ["Interior wall", "Pared interior"],
    ["Top wall", "Pared superior"],
    ["Bottom wall", "Pared inferior"],
    ["Right wall", "Pared derecha"],
    ["Left wall", "Pared izquierda"],
    ["Ceiling", "Techo"],
    ["Top left corner", "Esquina superior izquierda"],
    ["Top right corner", "Esquina superior derecha"],
    ["Bottom right corner", "Esquina inferior derecha"],
    ["Bottom left corner", "Esquina inferior izquierda"],
    ["Single machine", "Máquina simple"],
    ["Double machine", "Máquina doble"],
    ["Triple machine", "Máquina triple"],
    ["Player", "Jugador"],
    ["Exit", "Salida"],
    ["Unknown tile", "Casilla desconocida"],
    ["\nRight-click to see variants", "\nClic derecho para ver variantes"],
    ["Rotate", "Rotar"],
    ["Flip", "Voltear"],
    ["Hole", "Pozo"]
  ];
}

/////////////////
// WALL SHAPES //
/////////////////

// Each tile stores [dx, dy, ID].
export const formasPared = [
  [
    [0, 0, 33],
    [1, 0, 34]
  ],
  [
    [0, 0, 45],
    [-1, 0, 44],
    [0, -1, 47],
    [0, 1, 43],
    [-1, -1, 46],
  ]
];

//////////////////
// UPPER FRAMES //
//////////////////

// Matches each base to its upper tile.
export const relieves = [
  [37, 38],
  [39, 40],
  [33, 35],
  [34, 36],
  [41, 42],
  [50, 50],
  [51, 52],
  [53, 54],
  [55, 56],
  [64, 65],
  [66, 67],
  [46, 48],
  [47, 49],
];

//////////////////////
// TOOLBAR VARIANTS //
//////////////////////

export const variantesTiles = [
  [3, 4, 5, 6],
  [11, 14, 12, 13],
  [27, 30, 28, 29],
  [41, 200, 201],
  [66, 68],
  [17, 18, 20, 19, 16, 39],
  [21, 22, 23, 24]
];
