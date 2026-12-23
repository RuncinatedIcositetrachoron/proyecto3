// clipboard.ts - Copies and pastes selection layers and their connections.

import {
  FLOOR,
  cellObject,
  cellTerrain,
  encodeCell,
  hasTerrain,
  hasPlate
} from "../../game/board/terrain.ts";
import type { EditorScene } from "../editorscene.ts";
import {
  terrenoEn,
  obtenerTileCodificado,
  esTileSobrePlaca,
  admiteDesnivel,
  colocarTileCodificado,
  hayPlacaEn,
  actualizarParedesConexas
} from "../board/editorTerrain.ts";
import { casillaDentroSeleccion, obtenerInicioPegado } from "./geometry.ts";
import { actualizarVistaPegado, puedePegarSeleccion, restaurarTilesVistaPegado } from "./preview.ts";
import { restaurarTileHover } from "../render/hover.ts";
import { borrarTileUnico, borrarGrupoEn } from "../board/editTiles.ts";
import { orientarPortalEnTile } from "../board/portals.ts";
import { actualizarLinks } from "../links/linkRender.ts";

////////////////////////
// COPY TERRAIN LINKS //
////////////////////////

// Copies internal terrain links as local offsets.
function copiarLinksTerreno(editor: EditorScene): void {
  editor.linksTerrenoCopiados = [];

  for (let i = 0; i < editor.links.length; i++) {
    const link = editor.links[i];
    const inicioX = link[0];
    const inicioY = link[1];
    const destinoX = link[2];
    const destinoY = link[3];

    if (
      !casillaDentroSeleccion(editor, inicioX, inicioY) ||
      !casillaDentroSeleccion(editor, destinoX, destinoY)
    ) {
      continue;
    }

    if (
      terrenoEn(editor, inicioX, inicioY) === FLOOR &&
      terrenoEn(editor, destinoX, destinoY) === FLOOR
    ) {
      continue;
    }

    editor.linksTerrenoCopiados.push([
      inicioX - editor.seleccionIzquierda,
      inicioY - editor.seleccionArriba,
      destinoX - editor.seleccionIzquierda,
      destinoY - editor.seleccionArriba,
      link[4]
    ]);
  }
}

////////////////////////
// COPY THE SELECTION //
////////////////////////

// Copies cells and portals to the clipboard.
export function copiarSeleccion(editor: EditorScene): void {
  const contenido = obtenerContenidoSeleccion(editor);

  if (contenido.length === 0) {
    return;
  }

  editor.seleccionCopiada = contenido;
  editor.portalesCopiados = obtenerPortalesSeleccion(editor);

  if (!editor.arrastrandoSeleccion) {
    copiarLinksTerreno(editor);
  }

  actualizarVistaPegado(editor);
  editor.actualizarInterfaz();
}

////////////////////
// SELECTED CELLS //
////////////////////

// Reads the selected rectangle as cell codes.
export function obtenerContenidoSeleccion(editor: EditorScene): number[][] {
  if (
    editor.seleccionIzquierda === -1 ||
    editor.seleccionDerecha === -1 ||
    editor.seleccionArriba === -1 ||
    editor.seleccionAbajo === -1
  ) {
    return [];
  }

  const contenido: number[][] = [];

  for (
    let fila = editor.seleccionArriba;
    fila <= editor.seleccionAbajo;
    fila++
  ) {
    const filaCopiada: number[] = [];

    for (
      let columna = editor.seleccionIzquierda;
      columna <= editor.seleccionDerecha;
      columna++
    ) {
      filaCopiada.push(obtenerTileCodificado(editor, columna, fila));
    }

    contenido.push(filaCopiada);
  }

  return contenido;
}

//////////////////////
// SELECTED PORTALS //
//////////////////////

// Copies portal faces relative to the selection.
export function obtenerPortalesSeleccion(editor: EditorScene): number[][] {
  if (
    editor.seleccionIzquierda === -1 ||
    editor.seleccionDerecha === -1 ||
    editor.seleccionArriba === -1 ||
    editor.seleccionAbajo === -1
  ) {
    return [];
  }

  const contenido: number[][] = [];

  for (
    let fila = editor.seleccionArriba;
    fila <= editor.seleccionAbajo;
    fila++
  ) {
    const filaCopiada: number[] = [];

    for (
      let columna = editor.seleccionIzquierda;
      columna <= editor.seleccionDerecha;
      columna++
    ) {
      const portal = editor.mapa.getTileAt(
        columna,
        fila,
        false,
        editor.capaPortales
      );

      if (portal === null) {
        filaCopiada.push(-1);
      } else {
        filaCopiada.push(portal.index);
      }
    }

    contenido.push(filaCopiada);
  }

  return contenido;
}

/////////////////////////
// PASTE THE SELECTION //
/////////////////////////

// Pastes the layers and reconnects walls and links.
export function pegarSeleccion(editor: EditorScene, posicionValidada: boolean = false) {
  const pegando =
    editor.herramienta === editor.pasteTool ||
    editor.arrastrandoSeleccion;

  if (
    pegando === false ||
    (posicionValidada === false && puedePegarSeleccion(editor) === false)
  ) {
    return;
  }

  const alto = editor.seleccionCopiada.length;
  const ancho = editor.seleccionCopiada[0].length;

  const { x: inicioX, y: inicioY } = obtenerInicioPegado(editor);

  restaurarTileHover(editor);
  restaurarTilesVistaPegado(editor);

  for (let fila = 0; fila < alto; fila++) {
    for (let columna = 0; columna < ancho; columna++) {
      const tile = editor.seleccionCopiada[fila][columna];
      const objeto = cellObject(tile);
      const tienePlaca = hasPlate(tile);
      const conservarPlaca = esTileSobrePlaca(editor, objeto) && !tienePlaca;
      const conservarTerreno = !hasTerrain(tile) && (admiteDesnivel(editor, objeto) || tienePlaca);

      borrarGrupoEn(
        editor,
        inicioX + columna,
        inicioY + fila,
        conservarPlaca,
        conservarTerreno
      );

      if (objeto === editor.tileJugador) {
        borrarTileUnico(editor, editor.tileJugador);
      }

      if (objeto === editor.tileBandera) {
        borrarTileUnico(editor, editor.tileBandera);
      }
    }
  }

  for (let fila = 0; fila < alto; fila++) {
    for (let columna = 0; columna < ancho; columna++) {
      const x = inicioX + columna;
      const y = inicioY + fila;
      const tile = editor.seleccionCopiada[fila][columna];
      const objeto = cellObject(tile);
      const portal = orientarPortalEnTile(editor, objeto, editor.portalesCopiados[fila][columna]);

      let terreno = terrenoEn(editor, x, y);
      if (hasTerrain(tile)) {
        terreno = cellTerrain(tile);
      }

      const placa = hasPlate(tile) || hayPlacaEn(editor, x, y);
      const nuevoTile = encodeCell(objeto, placa, terreno);
      colocarTileCodificado(editor, nuevoTile, x, y);

      if (portal >= 0 && !hayPlacaEn(editor, x, y)) {
        editor.capaPortales.putTileAt(portal, x, y);
      }
    }
  }

  if (!editor.arrastrandoSeleccion && editor.linksTerrenoCopiados.length > 0) {
    for (let i = 0; i < editor.linksTerrenoCopiados.length; i++) {
      const link = editor.linksTerrenoCopiados[i];
      editor.links.push([
        inicioX + link[0],
        inicioY + link[1],
        inicioX + link[2],
        inicioY + link[3],
        link[4]
      ]);
    }
    actualizarLinks(editor);
  }

  for (let fila = 0; fila < alto; fila++) {
    for (let columna = 0; columna < ancho; columna++) {
      actualizarParedesConexas(editor, inicioX + columna, inicioY + fila);
    }
  }
}
