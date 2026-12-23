// hotbar.ts - Manages the piece bar, its variants and the eraser.

import type Phaser from "phaser";
import { COLORES } from "../../ux-ui/colores.ts";
import type { EditorScene } from "../editorscene.ts";
import { actualizarHoverTile } from "../render/hover.ts";
import { quitarSeleccion } from "../selection/selection.ts";
import { borrarSeleccion } from "../board/editTiles.ts";
import { ocultarVistaPegado } from "../selection/preview.ts";
import { saveIfChanged } from "../editorHistory.ts";
import { actualizarHotbar, obtenerVariantes, obtenerGraficoTile, configurarZonaHotbar } from "./tileIcons.ts";
import { cancelarLinkTemporal } from "../links/links.ts";
import { configurarTooltipTile, ocultarTooltipTile } from "./tooltips.ts";

//////////////////
// TILE TOOLBAR //
//////////////////

// Builds the row of tile slots.
export function crearHotbar(editor: EditorScene): void {
  editor.casillasHotbar = [];
  editor.imagenesHotbar = [];

  const tamaño = 40;
  const espacio = 12;
  const separacion = tamaño + espacio;
  const anchoHotbar = editor.tilesHotbar.length * separacion - espacio;
  const y = editor.yHotbar;
  const centroX = editor.board_offset_x + editor.board_width / 2;

  let x = centroX - anchoHotbar / 2 + tamaño / 2;

  for (let i = 0; i < editor.tilesHotbar.length; i++) {
    const casillaX = x;

    editor.add.rectangle(
      casillaX + 3,
      y + 3,
      tamaño + 4,
      44,
      COLORES.sombra
    );

    const casilla = editor.add.rectangle(
      casillaX,
      y,
      tamaño,
      tamaño,
      COLORES.casilla
    );

    casilla.setStrokeStyle(4, COLORES.fondo);
    casilla.setInteractive({ useHandCursor: true });

    const grafico = obtenerGraficoTile(
      editor,
      editor.tilesHotbar[i]
    );

    const imagen = editor.add.image(
      casillaX,
      y,
      "editorTiles",
      0
    );

    if (grafico !== null) {
      imagen.setTexture(grafico.textura, grafico.frame);
      ajustarIconoHotbar(imagen);
    }

    casilla.setData("atajo", String((i + 1) % 10));
    configurarTooltipTile(editor, casilla, () => editor.tilesHotbar[i], true);

    const variantes = obtenerVariantes(editor, editor.tilesHotbar[i]);

    if (variantes !== null && variantes.length > 1) {
      const marca = editor.add.triangle(
        casillaX + tamaño / 2 - 5,
        y - tamaño / 2 + 5,
        0, 0,
        7, 0,
        7, 7,
        COLORES.amarillo
      );

      marca.setDepth(12);
    }

    casilla.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      if (editor.popupSalida !== null || editor.bloquearMouseHastaSoltar) {
        return;
      }

      if (pointer.button === 2) {
        abrirSubHotbar(editor, i, casillaX, y);
        return;
      }

      if (pointer.button !== 0) {
        return;
      }

      cerrarSubHotbar(editor);

      const tileActual = editor.tilesHotbar[i];

      if (editor.herramienta === tileActual) {
        editor.herramienta = editor.sinHerramienta;
      } else {
        editor.herramienta = tileActual;
        ocultarVistaPegado(editor);
      }

      editor.actualizarInterfaz();
      actualizarHotbar(editor);
      actualizarHoverTile(editor);
    });

    editor.casillasHotbar.push(casilla);
    editor.imagenesHotbar.push(imagen);

    x += separacion;
  }

}

/////////////////////
// DELETE OR ERASE //
/////////////////////

// Deletes the selection or toggles the eraser.
export function borrarOGoma(editor: EditorScene): void {
  if (editor.haySeleccion) {
    borrarSeleccion(editor);
    saveIfChanged(editor);
  } else if (editor.herramienta === 0) {
    editor.herramienta = editor.sinHerramienta;
  } else {
    editor.herramienta = 0;
    ocultarVistaPegado(editor);
  }

  cerrarSubHotbar(editor);
  editor.actualizarInterfaz();
  actualizarHotbar(editor);
  actualizarHoverTile(editor);
}

///////////////////
// CHOOSE A TILE //
///////////////////

// Selects a slot's current tile.
export function seleccionarHotbar(editor: EditorScene, indice: number): void {
  if (
    indice < 0 || indice >= editor.tilesHotbar.length ||
    editor.popupSalida !== null || editor.bloquearMouseHastaSoltar ||
    editor.arrastrandoSeleccion || editor.seleccionando
  ) {
    return;
  }

  editor.herramienta = editor.tilesHotbar[indice];

  cerrarSubHotbar(editor);
  cancelarLinkTemporal(editor);
  quitarSeleccion(editor);
  ocultarVistaPegado(editor);
  editor.actualizarInterfaz();
  actualizarHotbar(editor);
  actualizarHoverTile(editor);
}

////////////////////
// CYCLE VARIANTS //
////////////////////

// Cycles through the active slot's variants.
export function cambiarVarianteHotbar(editor: EditorScene, direccion: number): void {
  if (
    editor.popupSalida !== null || editor.bloquearMouseHastaSoltar ||
    editor.arrastrandoSeleccion || editor.seleccionando
  ) {
    return;
  }

  for (let i = 0; i < editor.tilesHotbar.length; i++) {
    if (editor.tilesHotbar[i] !== editor.herramienta) {
      continue;
    }

    const variantes = obtenerVariantes(editor, editor.herramienta);

    if (variantes === null || variantes.length < 2) {
      return;
    }

    for (let j = 0; j < variantes.length; j++) {
      if (variantes[j] !== editor.herramienta) {
        continue;
      }

      let siguiente = j + direccion;

      if (siguiente < 0) {
        siguiente = variantes.length - 1;
      }

      if (siguiente >= variantes.length) {
        siguiente = 0;
      }

      editor.tilesHotbar[i] = variantes[siguiente];
      actualizarImagenHotbar(editor, i);
      seleccionarHotbar(editor, i);
      return;
    }
  }
}

////////////////
// SLOT IMAGE //
////////////////

export function actualizarImagenHotbar(editor: EditorScene, indice: number): void {
  const tile = editor.tilesHotbar[indice];
  const grafico = obtenerGraficoTile(editor, tile);
  const imagen = editor.imagenesHotbar[indice];

  imagen.setTexture(grafico.textura, grafico.frame);
  ajustarIconoHotbar(imagen);
}

////////////////////
// CLOSE VARIANTS //
////////////////////

export function cerrarSubHotbar(editor: EditorScene): void {
  ocultarTooltipTile(editor);

  for (let i = 0; i < editor.objetosSubHotbar.length; i++) {
    editor.objetosSubHotbar[i].destroy();
  }

  editor.objetosSubHotbar = [];
  editor.subHotbarAbierta = -1;
}

///////////////////
// SHOW VARIANTS //
///////////////////

// Opens the variants above the toolbar.
function abrirSubHotbar(
  editor: EditorScene,
  indiceHotbar: number,
  centroX: number,
  centroY: number
): void {
  const tile = editor.tilesHotbar[indiceHotbar];
  const variantes = obtenerVariantes(editor, tile);

  if (variantes === null || variantes.length === 0) {
    return;
  }

  if (editor.subHotbarAbierta === indiceHotbar) {
    cerrarSubHotbar(editor);
    return;
  }

  cerrarSubHotbar(editor);
  editor.subHotbarAbierta = indiceHotbar;

  const tamaño = 40;
  const separacion = 52;
  const margen = 12;
  let columnas = Math.min(3, variantes.length);

  if (variantes.length === 4 || variantes.length === 6) {
    columnas = 2;
  }
  const filas = Math.ceil(variantes.length / columnas);
  const ancho = tamaño + (columnas - 1) * separacion + margen * 2;
  const alto = tamaño + (filas - 1) * separacion + margen * 2;
  const izquierda = Math.max(
    8,
    Math.min(centroX - ancho / 2, editor.scale.width - ancho - 8)
  );
  const arriba = Math.max(8, centroY - tamaño / 2 - 12 - alto);

  const fondo = editor.add.rectangle(
    izquierda + ancho / 2,
    arriba + alto / 2,
    ancho,
    alto,
    COLORES.panelVariantes
  );

  fondo.setStrokeStyle(4, COLORES.violetaHover);
  fondo.setDepth(19);
  fondo.setInteractive();

  configurarZonaHotbar(editor, fondo);
  editor.objetosSubHotbar.push(fondo);

  for (let i = 0; i < variantes.length; i++) {
    const variante = variantes[i];
    let posicion = i;

    if (variantes.length === 4 || variantes.length === 6) {
      if (i === 2) posicion = 3;
      if (i === 3) posicion = 2;
    }

    const x = izquierda + margen + tamaño / 2 + (posicion % columnas) * separacion;
    const y = arriba + margen + tamaño / 2 + Math.floor(posicion / columnas) * separacion;

    const casilla = editor.add.rectangle(
      x,
      y,
      tamaño,
      tamaño,
      COLORES.casilla
    );

    casilla.setStrokeStyle(2, COLORES.fondo);
    casilla.setDepth(20);
    casilla.setInteractive({ useHandCursor: true });

    configurarZonaHotbar(
      editor,
      casilla,
      () => editor.herramienta === variante
    );

    crearIconoSubHotbar(editor, variante, x, y);
    configurarTooltipTile(editor, casilla, () => variante, false);

    casilla.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      if (
        pointer.button !== 0 ||
        editor.popupSalida !== null ||
        editor.bloquearMouseHastaSoltar
      ) {
        return;
      }

      editor.tilesHotbar[indiceHotbar] = variante;
      editor.herramienta = variante;

      actualizarImagenHotbar(editor, indiceHotbar);
      cerrarSubHotbar(editor);

      ocultarVistaPegado(editor);

      editor.actualizarInterfaz();
      actualizarHotbar(editor);
      actualizarHoverTile(editor);
    });

    editor.objetosSubHotbar.push(casilla);
  }
}

//////////////////
// VARIANT ICON //
//////////////////

function crearIconoSubHotbar(
  editor: EditorScene,
  tile: number,
  x: number,
  y: number
): void {
  const grafico = obtenerGraficoTile(editor, tile);
  const imagen = editor.add.image(x, y, grafico.textura, grafico.frame);

  ajustarIconoHotbar(imagen);
  imagen.setDepth(30);
  editor.objetosSubHotbar.push(imagen);
}

/////////////////
// FIT AN ICON //
/////////////////

// Fits the icon without stretching it.
export function ajustarIconoHotbar(imagen: Phaser.GameObjects.Image): void {
  const escala = Math.min(
    32 / imagen.width,
    32 / imagen.height
  );

  imagen.setScale(escala);
}
