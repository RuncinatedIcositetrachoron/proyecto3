// layers.ts - Creates editor layers and loads the board.

import { FLOOR } from "../../game/board/terrain.ts";
import { obtenerNivel } from "../../levels/niveles.ts";
import type { EditorScene } from "../editorscene.ts";
import { restaurarTilesVistaPegado } from "../selection/preview.ts";
import { restoreBoardState, restorePortalState } from "../editorHistory.ts";
import { actualizarLinks } from "../links/linkRender.ts";

///////////////////
// EDITOR LAYERS //
///////////////////

// Creates the board and preview layers.
export function crearCapas(editor: EditorScene): boolean {
  editor.mapa = editor.make.tilemap({
    width: editor.columns,
    height: editor.rows,
    tileWidth: editor.tileGraphicSize,
    tileHeight: editor.tileGraphicSize
  });

  const conjuntoTiles = editor.mapa.addTilesetImage(
    "gameTiles",
    "editorTiles",
    editor.tileGraphicSize,
    editor.tileGraphicSize,
    0,
    0,
    1
  );

  if (conjuntoTiles === null) {
    return false;
  }

  const x = editor.board_offset_x;
  const y = editor.board_offset_y;
  const yRelieve = y - editor.cellsize;
  const piso = editor.mapa.createBlankLayer("piso", conjuntoTiles, x, y);
  const objetos = editor.mapa.createBlankLayer("objetos", conjuntoTiles, x, y);
  const placas = editor.mapa.createBlankLayer("placas", conjuntoTiles, x, y);
  const portales = editor.mapa.createBlankLayer("portales", conjuntoTiles, x, y);
  if (!piso || !objetos || !placas || !portales) return false;

  editor.capaPiso = piso;
  editor.tablero = objetos;
  editor.capaPlacas = placas;
  editor.capaPortales = portales;
  piso.fill(FLOOR);
  piso.setDepth(0);
  piso.setScale(editor.tileScale);
  placas.setScale(editor.tileScale);

  const vista = editor.mapa.createBlankLayer("vistaTilesPegado", conjuntoTiles, x, y);
  const vistaPlacas = editor.mapa.createBlankLayer("vistaPlacasPegado", conjuntoTiles, x, y);
  const vistaPortales = editor.mapa.createBlankLayer("vistaPortalesPegado", conjuntoTiles, x, y);
  if (!vista || !vistaPlacas || !vistaPortales) return false;

  editor.capaVistaPegado = vista;
  editor.capaVistaPlacasPegado = vistaPlacas;
  editor.capaVistaPortalesPegado = vistaPortales;

  const relieve = editor.mapa.createBlankLayer("relieves", conjuntoTiles, x, yRelieve);
  const relievePegado = editor.mapa.createBlankLayer("relievesPegado", conjuntoTiles, x, yRelieve);
  const relievePortales = editor.mapa.createBlankLayer("relievePortales", conjuntoTiles, x, yRelieve);
  const relievePortalesPegado = editor.mapa.createBlankLayer("relievePortalesPegado", conjuntoTiles, x, yRelieve);
  if (!relieve || !relievePegado || !relievePortales || !relievePortalesPegado) return false;

  editor.capaRelieve = relieve;
  editor.capaRelievePegado = relievePegado;
  editor.capaRelievePortales = relievePortales;
  editor.capaRelievePortalesPegado = relievePortalesPegado;
  relieve.setScale(editor.tileScale).setDepth(1.5);
  relievePortales.setScale(editor.tileScale).setDepth(2.5);
  relievePegado.setScale(editor.tileScale).setDepth(3.5);
  relievePortalesPegado.setScale(editor.tileScale).setDepth(4.5);

  for (const capa of [vista, vistaPlacas, vistaPortales, relievePegado, relievePortalesPegado]) {
    capa.setAlpha(0.6);
    capa.setVisible(false);
  }
  return true;
}

//////////////////
// LOAD A BOARD //
//////////////////

// Loads tiles, portal faces and links.
export function cargarTablero(editor: EditorScene): void {
  restaurarTilesVistaPegado(editor);

  editor.tablero.setScale(editor.tileScale);
  editor.capaPortales.setScale(editor.tileScale);
  editor.capaVistaPegado.setScale(editor.tileScale);
  editor.capaVistaPlacasPegado.setScale(editor.tileScale);
  editor.capaVistaPortalesPegado.setScale(editor.tileScale);

  for (let fila = 0; fila < editor.rows; fila++) {
    for (let columna = 0; columna < editor.columns; columna++) {
      editor.mapa.putTileAt(
        editor.tileInvisible,
        columna,
        fila,
        true,
        editor.tablero
      );
    }
  }

  if (editor.nivelId !== null) {
    const nivel = obtenerNivel(editor.nivelId);

    if (nivel !== undefined) {
      restoreBoardState(editor, nivel.tablero);

      if (nivel.portales !== undefined) {
        restorePortalState(editor, nivel.portales);
      }

      editor.links = [];

      if (nivel.links !== undefined) {
        for (let i = 0; i < nivel.links.length; i++) {
          const link = nivel.links[i];

          if (link.length >= 4) {
            editor.links.push([link[0], link[1], link[2], link[3], link[4] ?? 0]);
          }
        }
      }

      actualizarLinks(editor);
      editor.estadoGuardado = editor.getEditorState();
    }
  }

  editor.tablero.setDepth(1);
  editor.capaPortales.setDepth(2);
  editor.capaVistaPegado.setDepth(3);
  editor.capaVistaPortalesPegado.setDepth(4);
}
