// levelGrid.ts - Draws the official level grid and pagination controls.

import { COLORES, colorTexto as textoColor } from "../../ux-ui/colores.ts";
import { spanish } from "../../core/ajustes.ts";
import type { LevelselectScene } from "./levelselectscene.ts";

////////////////
// LEVEL GRID //
////////////////

// Arranges this page of levels in rows.
export function dibujarNiveles(
  escena: LevelselectScene,
  primerNivel: number,
  cantidad: number,
  arribaGrilla: number
) {
  const filas = Math.ceil(cantidad / escena.columnas);
  let numeroNivel = primerNivel;

  for (let fila = 0; fila < filas; fila++) {
    let cantidadFila = cantidad - fila * escena.columnas;

    if (cantidadFila > escena.columnas) {
      cantidadFila = escena.columnas;
    }

    const anchoFila =
      cantidadFila * escena.tamanoCasilla +
      (cantidadFila - 1) * escena.separacion;

    const primerX =
      400 - anchoFila / 2 + escena.tamanoCasilla / 2;

    const y =
      arribaGrilla +
      escena.tamanoCasilla / 2 +
      fila * (escena.tamanoCasilla + escena.separacion);

    for (let columna = 0; columna < cantidadFila; columna++) {
      const x =
        primerX +
        columna * (escena.tamanoCasilla + escena.separacion);

      crearNivel(escena, x, y, numeroNivel);
      numeroNivel++;
    }
  }
}

////////////////
// LEVEL CELL //
////////////////

// Colors and unlocks a cell based on progress.
function crearNivel(escena: LevelselectScene, x: number, y: number, numeroNivel: number) {
  const completado = escena.nivelCompletado(numeroNivel);
  const actual = numeroNivel === escena.siguienteNivel();

  let desbloqueado = false;

  if (completado) {
    desbloqueado = true;
  }

  if (actual) {
    desbloqueado = true;
  }

  let colorFondo = COLORES.nivelBloqueado;
  let colorBorde = COLORES.separador;
  let colorTexto = textoColor(COLORES.desactivado);
  let colorHover = COLORES.nivelBloqueado;

  if (completado) {
    colorFondo = COLORES.verde;
    colorHover = COLORES.verdeHover;
    colorBorde = COLORES.fondo;
    colorTexto = textoColor(COLORES.fondo);
  }

  if (actual) {
    colorFondo = COLORES.amarillo;
    colorHover = COLORES.amarilloHover;
    colorBorde = COLORES.fondo;
    colorTexto = textoColor(COLORES.fondo);
  }

  escena.add.rectangle(
    x + 3,
    y + 3,
    escena.tamanoCasilla + 4,
    escena.tamanoCasilla + 4,
    COLORES.sombra
  );

  const fondo = escena.add.rectangle(
    x,
    y,
    escena.tamanoCasilla,
    escena.tamanoCasilla,
    colorFondo
  );

  fondo.setStrokeStyle(4, colorBorde);

  escena.add.text(x, y, numeroNivel.toString(), {
    padding: { top: 6, bottom: 6 },
    fontFamily: "Fuente",
    fontSize: "22px",
    color: colorTexto
  }).setOrigin(0.5);

  if (desbloqueado === false) {
    return;
  }

  fondo.setInteractive({ useHandCursor: true });

  fondo.on("pointerover", () => {
    fondo.setFillStyle(colorHover);
  });

  fondo.on("pointerout", () => {
    fondo.setFillStyle(colorFondo);
  });

  fondo.on("pointerdown", () => {
    escena.abrirNivel(numeroNivel);
  });
}

////////////////
// GRID PAGES //
////////////////

// Adds page numbers and navigation buttons.
export function dibujarPaginacion(escena: LevelselectScene, paginas: number, y: number) {
  escena.boton(
    280,
    y,
    150,
    escena.textoOpciones[6][spanish],
    () => {
      if (escena.paginaActual <= 0) {
        return;
      }

      escena.paginaActual--;
      escena.dibujar();
    },
    COLORES.violeta,
    escena.paginaActual > 0
  );

  escena.add.text(
    400,
    y,
    (escena.paginaActual + 1) + " / " + paginas,
    {
      padding: { top: 6, bottom: 6 },
      fontFamily: "Fuente",
      fontSize: "16px",
      color: textoColor(COLORES.violeta)
    }
  ).setOrigin(0.5);

  escena.boton(
    520,
    y,
    150,
    escena.textoOpciones[7][spanish],
    () => {
      if (escena.paginaActual >= paginas - 1) {
        return;
      }

      escena.paginaActual++;
      escena.dibujar();
    },
    COLORES.violeta,
    escena.paginaActual < paginas - 1
  );
}
