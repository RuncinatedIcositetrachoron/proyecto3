// editorRender.ts - Draws terrain, objects and portals at the correct height.

import type Phaser from "phaser";
import { terrainFrame, floorHeight } from "../../game/board/terrain.ts";
import type { EditorScene } from "../editorscene.ts";
import { terrenoVisible, desnivel } from "../board/editorTerrain.ts";
import { COLORES } from "../../ux-ui/colores.ts";
import { configurarPortal, direccionPortalEditor, esParedExteriorPortal } from "../../game/portals/portales.ts";
import { obtenerPortal, puedeColocarPortal } from "../board/portals.ts";
import { esParDePortales } from "../links/linkRules.ts";

////////////////
// UPPER TILE //
////////////////

// Finds the frame above a tall tile.
export function obtenerRelieve(editor: EditorScene, indice: number) {
  for (let i = 0; i < editor.relieves.length; i++) {
    if (editor.relieves[i][0] === indice) {
      return editor.relieves[i][1];
    }
  }

  return -1;
}

/////////////////
// UPPER LAYER //
/////////////////

// Draws the top one row above its base.
function actualizarCapaRelieve(
  editor: EditorScene,
  base: Phaser.Tilemaps.TilemapLayer,
  relieve: Phaser.Tilemaps.TilemapLayer
) {
  relieve.setVisible(base.visible);
  if (!base.visible) return;

  for (let fila = 0; fila < editor.rows; fila++) {
    for (let columna = 0; columna < editor.columns; columna++) {
      const tile = base.getTileAt(columna, fila);
      const anterior = relieve.getTileAt(columna, fila);
      if (tile === null || !tile.visible) {
        if (anterior) relieve.removeTileAt(columna, fila, false, false);
        continue;
      }

      if (
        base === editor.capaPortales ||
        base === editor.capaVistaPortalesPegado
      ) {
        tile.alpha = 1;

        if (tile.index === editor.portalArriba) {
          tile.alpha = 0;
        }
      }

      const indice = obtenerRelieve(editor, tile.index);

      const vistaPegado = base === editor.capaVistaPegado ||
        base === editor.capaVistaPortalesPegado;

      if (indice === -1 || (vistaPegado && fila === 0)) {
        if (anterior) relieve.removeTileAt(columna, fila, false, false);
      } else if (!anterior || anterior.index !== indice) {
        relieve.putTileAt(indice, columna, fila, false);
      }
    }
  }
}

//////////////////
// TALL OBJECTS //
//////////////////

// Refreshes tall tiles and their previews.
export function actualizarRelieves(editor: EditorScene) {
  if (editor.capaRelieve !== null) {
    actualizarCapaRelieve(
      editor,
      editor.tablero,
      editor.capaRelieve
    );
  }

  if (editor.capaRelievePegado !== null) {
    actualizarCapaRelieve(
      editor,
      editor.capaVistaPegado,
      editor.capaRelievePegado
    );
  }

  if (editor.capaRelievePortales !== null) {
    actualizarCapaRelieve(
      editor,
      editor.capaPortales,
      editor.capaRelievePortales
    );
  }

  if (editor.capaRelievePortalesPegado !== null) {
    actualizarCapaRelieve(
      editor,
      editor.capaVistaPortalesPegado,
      editor.capaRelievePortalesPegado
    );
  }
}

///////////////
// ROW ORDER //
///////////////

export function profundidadFila(
  editor: EditorScene,
  fila: number,
  orden: number
): number {
  return 1 + (fila + orden / 10) * 4 / editor.rows;
}

/////////////////
// FLOOR FRAME //
/////////////////

// Joins pits using the tile above.
export function framePiso(editor: EditorScene, tile: number, x: number, y: number): number {
  const arriba = terrenoVisible(editor, x, y - 1);
  return terrainFrame(tile, arriba);
}

////////////////////////
// PORTAL COLOR GROUP //
////////////////////////

// Uses pair order to pick a color.
function grupoPortalEn(editor: EditorScene, columna: number, fila: number): number {
  let grupo = 0;

  for (let i = 0; i < editor.links.length; i++) {
    const link = editor.links[i];
    if (!esParDePortales(editor, link)) continue;
    grupo++;

    if ((link[0] === columna && link[1] === fila) ||
      (link[2] === columna && link[3] === fila)) {
      return grupo;
    }
  }

  return 0;
}

/////////////////
// PORTAL CROP //
/////////////////

// Clips the portal at the board's top edge.
function recortarPortalEditor(editor: EditorScene, sprite: Phaser.GameObjects.Sprite): void {
  const arriba = sprite.y - sprite.height * sprite.originY * sprite.scaleY;
  const recorte = Math.max(0, Math.ceil((editor.board_offset_y - arriba) / sprite.scaleY));

  if (recorte >= sprite.height) {
    sprite.setVisible(false);
  } else if (recorte > 0) {
    sprite.setCrop(0, recorte, sprite.width, sprite.height - recorte);
  } else {
    sprite.setCrop();
  }
}

//////////////////
// PORTAL LAYER //
//////////////////

// Positions portals at the visible floor height.
function actualizarCapaPortalesAnimados(
  editor: EditorScene,
  capa: Phaser.Tilemaps.TilemapLayer,
  base: Phaser.Tilemaps.TilemapLayer,
  orden: number,
  alpha: number
): void {
  capa.setAlpha(0);
  if (editor.spritesPortales[orden] === undefined) editor.spritesPortales[orden] = [];
  const sprites = editor.spritesPortales[orden];

  for (let fila = 0; fila < editor.rows; fila++) {
    for (let columna = 0; columna < editor.columns; columna++) {
      const posicion = fila * editor.columns + columna;
      const tile = capa.getTileAt(columna, fila);
      let sprite = sprites[posicion];

      if (!capa.visible || tile === null || !tile.visible || direccionPortalEditor(tile.index) === -1) {
        if (sprite !== undefined) sprite.setVisible(false);
        continue;
      }

      if (sprite === undefined) {
        sprite = editor.add.sprite(0, 0, "portal-normal-green", 0);
        editor.view.onBoard(sprite);
        sprites[posicion] = sprite;
      }

      const soporte = base.getTileAt(columna, fila);
      let normal = false;
      if (soporte !== null) normal = esParedExteriorPortal(soporte.index);
      let grupo = 0;
      if (capa === editor.capaPortales) grupo = grupoPortalEn(editor, columna, fila);

      configurarPortal(sprite, grupo, direccionPortalEditor(tile.index), normal);
      sprite.setScale(editor.tileScale);
      sprite.setPosition(
        capa.x + (columna + 1) * editor.cellsize,
        capa.y + (fila + 1) * editor.cellsize + desnivel(editor, columna, fila)
      );
      sprite.setDepth(profundidadFila(editor, fila, orden + 1));
      sprite.setAlpha(alpha);
      sprite.setVisible(true);
      recortarPortalEditor(editor, sprite);
    }
  }
}

////////////////////
// PORTAL PREVIEW //
////////////////////

// Shows the face the next click would place.
export function mostrarPortalHover(editor: EditorScene): void {
  const mouse = editor.input.activePointer;

  const portal = obtenerPortal(
    editor,
    mouse.worldX,
    mouse.worldY
  );

  const puedeColocar = puedeColocarPortal(
    editor,
    editor.mouseX,
    editor.mouseY,
    portal
  );

  if (puedeColocar === false) {
    editor.hoverCell.setFillStyle(COLORES.rojo, 0.25);
    editor.hoverCell.setStrokeStyle(2, COLORES.rojo, 0.6);
  }

  const tile = editor.tablero.getTileAt(editor.mouseX, editor.mouseY);
  let normal = false;
  if (tile !== null) normal = esParedExteriorPortal(tile.index);

  if (editor.hoverPortal === null) {
    editor.hoverPortal = editor.add.sprite(0, 0, "portal-normal-green", 0);
    editor.view.onBoard(editor.hoverPortal);
  }

  configurarPortal(
    editor.hoverPortal,
    grupoPortalEn(editor, editor.mouseX, editor.mouseY),
    direccionPortalEditor(portal),
    normal
  );
  editor.hoverPortal.setScale(editor.tileScale);
  editor.hoverPortal.setPosition(
    editor.board_offset_x + (editor.mouseX + 1) * editor.cellsize,
    editor.board_offset_y + (editor.mouseY + 1) * editor.cellsize + desnivel(editor, editor.mouseX, editor.mouseY)
  );
  editor.hoverPortal.setDepth(profundidadFila(editor, editor.mouseY, 9));
  editor.hoverPortal.setAlpha(0.6);
  editor.hoverPortal.clearTint();
  editor.hoverPortal.setVisible(true);
  recortarPortalEditor(editor, editor.hoverPortal);

  if (puedeColocar === false) {
    editor.hoverPortal.setTint(COLORES.rojo);
  }
}

/////////////////
// LAYER DEPTH //
/////////////////

// Places each tile at its visible height.
function actualizarCapaProfundidad(
  editor: EditorScene,
  capa: Phaser.Tilemaps.TilemapLayer | null,
  orden: number,
  alpha: number
): void {
  if (capa === null) {
    return;
  }

  capa.setAlpha(0);

  if (editor.imagenesProfundidad[orden] === undefined) {
    editor.imagenesProfundidad[orden] = [];
  }

  const imagenes = editor.imagenesProfundidad[orden];
  const esPiso = capa === editor.capaPiso;

  for (let fila = 0; fila < editor.rows; fila++) {
    for (let columna = 0; columna < editor.columns; columna++) {
      const posicion = fila * editor.columns + columna;
      const tile = capa.getTileAt(columna, fila);

      let imagen = imagenes[posicion];

      if (
        capa.visible === false ||
        tile === null ||
        tile.visible === false ||
        (capa === editor.tablero && tile.index === editor.tileInvisible) ||
        tile.alpha === 0
      ) {
        if (imagen !== undefined) {
          imagen.setVisible(false);
        }

        continue;
      }

      if (imagen === undefined) {
        imagen = editor.add.image(
          capa.x + (columna + 0.5) * editor.cellsize,
          capa.y + (fila + 0.5) * editor.cellsize,
          "editorTiles",
          tile.index - 1
        );

        editor.view.onBoard(imagen);
        imagen.setOrigin(0.5, 1);
        imagenes[posicion] = imagen;
      }

      let frame = tile.index - 1;
      imagen.y = capa.y + (fila + 1) * editor.cellsize;

      if (esPiso) {
        const piso = terrenoVisible(editor, columna, fila);
        frame = framePiso(editor, piso, columna, fila);

        const pisoArriba = terrenoVisible(editor, columna, fila - 1);
        if (floorHeight(piso) > floorHeight(pisoArriba)) {
          imagen.setDepth(profundidadFila(editor, fila, -0.5));
        } else {
          imagen.setDepth(0);
        }
      } else {
        imagen.y += desnivel(editor, columna, fila);
        imagen.setDepth(profundidadFila(editor, fila, orden));
      }

      if (imagen.getData("frame") !== frame) {
        imagen.setTexture("editorTiles", frame);
        imagen.setScale(editor.tileScale);
        imagen.setData("frame", frame);
      }

      imagen.setAlpha(alpha * tile.alpha);
      imagen.setVisible(true);
    }
  }
}

/////////////////
// BOARD DEPTH //
/////////////////

// Orders tiles, previews and portals by row.
export function actualizarProfundidad(editor: EditorScene): void {
  actualizarCapaProfundidad(editor, editor.capaPiso, 8, 1);
  actualizarCapaProfundidad(editor, editor.capaPlacas, 0, 1);
  actualizarCapaProfundidad(editor, editor.tablero, 1, 1);
  actualizarCapaProfundidad(editor, editor.capaRelieve, 2, 1);

  actualizarCapaPortalesAnimados(
    editor,
    editor.capaPortales, editor.tablero, 3, 1
  );

  if (editor.capaRelievePortales !== null) {
    editor.capaRelievePortales.setAlpha(0);
  }

  actualizarCapaProfundidad(editor, editor.capaVistaPlacasPegado, 4, 0.6);
  actualizarCapaProfundidad(editor, editor.capaVistaPegado, 5, 0.6);
  actualizarCapaProfundidad(editor, editor.capaRelievePegado, 6, 0.6);

  actualizarCapaPortalesAnimados(
    editor,
    editor.capaVistaPortalesPegado, editor.capaVistaPegado, 7, 0.6
  );

  if (editor.capaRelievePortalesPegado !== null) {
    editor.capaRelievePortalesPegado.setAlpha(0);
  }
}
