// hover.ts - Previews the active tool under the cursor.

import { FLOOR, HOLE } from "../../game/board/terrain.ts";
import { COLORES } from "../../ux-ui/colores.ts";
import type { EditorScene } from "../editorscene.ts";
import {
  obtenerFormaTile,
  puedeColocarSalida,
  admiteDesnivel,
  terrenoEn,
  desnivel,
  hayPlacaEn
} from "../board/editorTerrain.ts";
import { ocultarGrupo } from "../board/groups.ts";
import { obtenerRelieve, profundidadFila, framePiso, mostrarPortalHover } from "./editorRender.ts";

/////////////////////////
// POINTER COORDINATES //
/////////////////////////

// Finds the board cell under the pointer.
export function updateHoveredCell(
  editor: EditorScene,
  pointerX: number,
  pointerY: number
): void {
  const point = editor.view.world(pointerX, pointerY);
  const localX = point.x - editor.board_offset_x;
  const localY = point.y - editor.board_offset_y;

  const inside_board =
    editor.view.contains(pointerX, pointerY) &&
    localX >= 0 &&
    localX < editor.board_width &&
    localY >= 0 &&
    localY < editor.board_height;

  if (!inside_board) {
    editor.mouseX = -1;
    editor.mouseY = -1;
    restaurarTileHover(editor);
    editor.hoverCell.setVisible(false);
    editor.hoverTile.setVisible(false);
    return;
  }

  editor.mouseX = Math.floor(localX / editor.cellsize);
  editor.mouseY = Math.floor(localY / editor.cellsize);

  const x = editor.board_offset_x + (editor.mouseX + 0.5) * editor.cellsize;
  const y = editor.board_offset_y + (editor.mouseY + 0.5) * editor.cellsize;
  editor.hoverCell.setPosition(x, y);
  editor.hoverCell.setVisible(true);
  actualizarHoverTile(editor);
}

//////////////////
// TILE PREVIEW //
//////////////////

// Previews the active tool's footprint.
export function actualizarHoverTile(editor: EditorScene) {
  restaurarTileHover(editor);
  editor.hoverTile.setVisible(false);
  editor.hoverTile.clearTint();
  editor.hoverCell.setFillStyle(COLORES.negro, 0.12);
  editor.hoverCell.setStrokeStyle(2, COLORES.borde, 0.65);

  if (
    editor.hoverCell.visible === false ||
    editor.mouseX === -1 ||
    editor.mouseY === -1
  ) {
    return;
  }

  if (editor.herramienta === editor.portalTool) {
    mostrarPortalHover(editor);
    return;
  }

  if (editor.herramienta === 0) {
    ocultarGrupo(editor, editor.mouseX, editor.mouseY);
    return;
  }

  const terreno = terrenoEn(editor, editor.mouseX, editor.mouseY);
  const pintandoTerreno = editor.herramienta === HOLE;

  if (pintandoTerreno && terreno === HOLE) {
    return;
  }

  if (terreno !== FLOOR) {
    if (editor.herramienta === editor.tilePlaca && hayPlacaEn(editor, editor.mouseX, editor.mouseY)) {
      return;
    }

    const actual = editor.tablero.getTileAt(editor.mouseX, editor.mouseY);
    if (actual !== null && actual.index === editor.herramienta) {
      return;
    }
  }

  let colocandoTiles = false;

  for (let i = 0; i < editor.tilesHotbar.length; i++) {
    if (editor.tilesHotbar[i] === editor.herramienta) {
      colocandoTiles = true;
      break;
    }
  }

  if (colocandoTiles === false) {
    return;
  }

  let forma = obtenerFormaTile(editor, editor.herramienta);

  if (forma === undefined) {
    forma = [[0, 0, editor.herramienta]];
  }

  let entra = true;

  for (let i = 0; i < forma.length; i++) {
    const x = editor.mouseX + forma[i][0];
    const y = editor.mouseY + forma[i][1];

    if (
      x < 0 ||
      y < 0 ||
      x >= editor.columns ||
      y >= editor.rows
    ) {
      entra = false;
    }

    if (y === 0 && obtenerRelieve(editor, forma[i][2]) !== -1) {
      entra = false;
    }
  }

  if (
    editor.herramienta === editor.tileBandera &&
    !puedeColocarSalida(editor, editor.mouseX, editor.mouseY)
  ) {
    entra = false;
  }

  if (entra === false) {
    editor.hoverCell.setFillStyle(COLORES.rojo, 0.25);
    editor.hoverCell.setStrokeStyle(2, COLORES.rojo, 0.6);
  }

  for (let i = 0; i < forma.length; i++) {
    const x = editor.mouseX + forma[i][0];
    const y = editor.mouseY + forma[i][1];

    if (x < 0 || x >= editor.columns || y < 0 || y > editor.rows) {
      continue;
    }

    const px = editor.board_offset_x + (x + 0.5) * editor.cellsize;
    const tile = forma[i][2];
    let py = editor.board_offset_y + (y + 0.5) * editor.cellsize;
    if (admiteDesnivel(editor, tile)) {
      py += desnivel(editor, x, y);
    }

    if (y < editor.rows) {
      if (editor.herramienta !== editor.tilePlaca && !pintandoTerreno) {
        ocultarGrupo(editor, x, y);
      }

      const frame = pintandoTerreno ? framePiso(editor, HOLE, x, y) : tile - 1;

      const imagen = editor.add.image(
        px,
        py + editor.cellsize / 2,
        "editorTiles",
        frame
      );

      editor.view.onBoard(imagen);
      imagen.setOrigin(0.5, 1);
      imagen.setScale(editor.tileScale);
      imagen.setAlpha(0.6);
      if (pintandoTerreno) {
        imagen.setDepth(profundidadFila(editor, y, -0.25));
      } else if (editor.herramienta === editor.tilePlaca) {
        imagen.setDepth(profundidadFila(editor, y, 0));
      } else {
        imagen.setDepth(profundidadFila(editor, y, 8));
      }

      if (entra === false) {
        imagen.setTint(COLORES.rojo);
      }

      editor.hoverGrupo.push(imagen);
    }

    const indiceRelieve = obtenerRelieve(editor, tile);

    if (indiceRelieve !== -1 && y > 0) {
      const imagenRelieve = editor.add.image(
        px,
        py - editor.cellsize,
        "editorTiles",
        indiceRelieve - 1
      );

      editor.view.onBoard(imagenRelieve);
      imagenRelieve.setDisplaySize(editor.cellsize, editor.cellsize);
      imagenRelieve.setAlpha(0.6);
      imagenRelieve.setDepth(profundidadFila(editor, y, 9));

      if (entra === false) {
        imagenRelieve.setTint(COLORES.rojo);
      }

      editor.hoverGrupo.push(imagenRelieve);
    }
  }
}

////////////////////////////
// RESTORE THE HOVER AREA //
////////////////////////////

// Reveals tiles hidden by the last preview.
export function restaurarTileHover(editor: EditorScene) {
  editor.boardDirty = true;
  if (editor.hoverPortal !== null) {
    editor.hoverPortal.setVisible(false);
  }

  for (let i = 0; i < editor.hoverGrupo.length; i++) {
    editor.hoverGrupo[i].destroy();
  }

  editor.hoverGrupo = [];

  for (let i = 0; i < editor.ocultasGrupo.length; i++) {
    editor.ocultasGrupo[i].visible = true;
  }

  editor.ocultasGrupo = [];

  if (editor.tileOcultaHover) {
    editor.tileOcultaHover.visible = true;
    editor.tileOcultaHover = null;
  }

  if (editor.portalOcultoHover) {
    editor.portalOcultoHover.visible = true;
    editor.portalOcultoHover = null;
  }
}
