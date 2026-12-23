// tileIcons.ts - Builds each piece icon from its tiles.

import Phaser from "phaser";
import { COLORES } from "../../ux-ui/colores.ts";
import type { EditorScene } from "../editorscene.ts";
import { updateHoveredCell } from "../render/hover.ts";
import { obtenerFormaTile } from "../board/editorTerrain.ts";
import { obtenerRelieve } from "../render/editorRender.ts";

///////////////////
// TOOLBAR STATE //
///////////////////

// Refreshes the icons and active slot.
export function actualizarHotbar(editor: EditorScene): void {
  for (let i = 0; i < editor.casillasHotbar.length; i++) {
    pintarCasillaHotbar(
      editor.casillasHotbar[i],
      editor.herramienta === editor.tilesHotbar[i]
    );
  }

}

///////////////////
// TILE VARIANTS //
///////////////////

// Lists alternate tiles for a slot.
export function obtenerVariantes(editor: EditorScene, tile: number): number[] | null {
  for (let i = 0; i < editor.variantesTiles.length; i++) {
    if (editor.variantesTiles[i].includes(tile)) {
      return editor.variantesTiles[i];
    }
  }

  return null;
}

//////////////////
// TILE GRAPHIC //
//////////////////

// Finds the tile's texture and frame.
export function obtenerGraficoTile(editor: EditorScene, tile = 0) {
  const nombre = "icono-hotbar-" + tile;

  if (editor.textures.exists(nombre)) {
    return { textura: nombre, frame: 0 };
  }

  let forma = obtenerFormaTile(editor, tile);

  if (forma === undefined) {
    forma = [[0, 0, tile]];
  }

  const partes: number[][] = [];

  for (let i = 0; i < forma.length; i++) {
    const columna = forma[i][0];
    const fila = forma[i][1];
    const indice = forma[i][2];

    if (indice !== editor.portalArriba) {
      partes.push([columna, fila, indice]);
    }

    const relieve = obtenerRelieve(editor, indice);

    if (relieve !== -1) {
      partes.push([columna, fila - 1, relieve]);
    }
  }

  if (partes.length === 0) {
    return { textura: "editorTiles", frame: tile - 1 };
  }

  let izquierda = partes[0][0];
  let derecha = partes[0][0];
  let arriba = partes[0][1];
  let abajo = partes[0][1];

  for (let i = 1; i < partes.length; i++) {
    const columna = partes[i][0];
    const fila = partes[i][1];

    izquierda = Math.min(izquierda, columna);
    derecha = Math.max(derecha, columna);
    arriba = Math.min(arriba, fila);
    abajo = Math.max(abajo, fila);
  }

  const lado = editor.tileGraphicSize;
  const ancho = (derecha - izquierda + 1) * lado;
  const alto = (abajo - arriba + 1) * lado;

  const textura = editor.textures.createCanvas(nombre, ancho, alto);

  if (textura === null) {
    return { textura: "editorTiles", frame: tile - 1 };
  }

  for (let i = 0; i < partes.length; i++) {
    const columna = partes[i][0];
    const fila = partes[i][1];
    const indice = partes[i][2];

    const x = (columna - izquierda) * lado;
    const y = (fila - arriba) * lado;

    textura.drawFrame("editorTiles", indice - 1, x, y, false);
  }

  const contexto = textura.getContext();
  const pixeles = contexto.getImageData(0, 0, ancho, alto).data;

  let minX = ancho;
  let minY = alto;
  let maxX = -1;
  let maxY = -1;

  let posicionAlpha = 3;

  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      const alpha = pixeles[posicionAlpha];
      posicionAlpha += 4;

      if (alpha > 0) {
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
      }
    }
  }

  if (maxX === -1) {
    textura.add(0, 0, 0, 0, ancho, alto);
  } else {
    const anchoVisible = maxX - minX + 1;
    const altoVisible = maxY - minY + 1;

    textura.add(0, 0, minX, minY, anchoVisible, altoVisible);
  }

  textura.setFilter(Phaser.Textures.FilterMode.NEAREST);
  textura.refresh();

  return { textura: nombre, frame: 0 };
}

/////////////////////
// SLOT APPEARANCE //
/////////////////////

// Colors the slot and its border.
function pintarCasillaHotbar(
  casilla: Phaser.GameObjects.Rectangle,
  seleccionada: boolean
): void {
  const hover = casilla.getData("hoverHotbar") === true;

  let color = COLORES.casilla;
  let borde = COLORES.bordeCasilla;

  if (hover) {
    color = COLORES.casillaHover;
    borde = COLORES.violeta;
  }

  if (seleccionada) {
    borde = COLORES.verde;

    if (hover) {
      borde = COLORES.verdeHover;
    }
  }

  casilla.setFillStyle(color);
  casilla.setStrokeStyle(4, borde);
}

////////////////
// SLOT INPUT //
////////////////

// Binds clicks and hover events to the slot.
export function configurarZonaHotbar(
  editor: EditorScene,
  zona: Phaser.GameObjects.Rectangle,
  seleccionada?: () => boolean
): void {
  zona.on(
    "pointerdown",
    (
      mouse: Phaser.Input.Pointer,
      _x: number,
      _y: number,
      evento: Phaser.Types.Input.EventData
    ) => {
      updateHoveredCell(editor, mouse.worldX, mouse.worldY);
      editor.clickEnHotbar = true;
      evento.stopPropagation();
    }
  );

  zona.on(
    "pointermove",
    (
      mouse: Phaser.Input.Pointer,
      _x: number,
      _y: number,
      evento: Phaser.Types.Input.EventData
    ) => {
      updateHoveredCell(editor, mouse.worldX, mouse.worldY);
      evento.stopPropagation();
    }
  );

  if (seleccionada === undefined) {
    return;
  }

  zona.setData("hoverHotbar", false);

  zona.on("pointerover", () => {
    zona.setData("hoverHotbar", true);
    pintarCasillaHotbar(zona, seleccionada());
  });

  zona.on("pointerout", () => {
    zona.setData("hoverHotbar", false);
    pintarCasillaHotbar(zona, seleccionada());
  });

  pintarCasillaHotbar(zona, seleccionada());
}

////////////////
// WALL ICONS //
////////////////

// Combines wall tiles into one icon.
export function crearTexturasParedes(editor: EditorScene) {
  for (let i = 0; i < editor.formasPared.length; i++) {
    const forma = editor.formasPared[i];
    const nombre = "paredes-" + i;

    if (editor.textures.exists(nombre)) {
      editor.textures.remove(nombre);
    }

    let ancho = 1;
    let alto = 1;

    for (let j = 0; j < forma.length; j++) {
      ancho = Math.max(ancho, forma[j][0] + 1);
      alto = Math.max(alto, forma[j][1] + 1);
    }

    const tamano = editor.tileGraphicSize;
    const lado = Math.max(ancho, alto) * tamano;

    const textura = editor.textures.createCanvas(
      nombre,
      lado,
      lado
    );

    if (textura === null) {
      continue;
    }

    const margenX = (lado - ancho * tamano) / 2;
    const margenY = (lado - alto * tamano) / 2;

    for (let j = 0; j < forma.length; j++) {
      const x = margenX + forma[j][0] * tamano;
      const y = margenY + forma[j][1] * tamano;

      textura.drawFrame(
        "editorTiles",
        forma[j][2] - 1,
        x,
        y
      );
    }

    textura.add(0, 0, 0, 0, lado, lado);
    textura.refresh();
  }
}
