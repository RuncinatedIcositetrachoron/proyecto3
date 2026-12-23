// rotate.ts - Rotates and reflects selected pieces and portals.

import { cellObject, cellTerrain, encodeCell, hasPlate } from "../../game/board/terrain.ts";
import { esParedExteriorPortal } from "../../game/portals/portales.ts";
import type { EditorScene } from "../editorscene.ts";
import type { EstadoEditor, RotacionSeleccion, TransformacionSeleccion } from "../editorTypes.ts";
import { obtenerTileCodificado, hayPortalEn } from "../board/editorTerrain.ts";
import { obtenerInicioPegado, transformarPunto, obtenerLinksTransformados } from "./geometry.ts";
import { obtenerContenidoSeleccion, obtenerPortalesSeleccion } from "./clipboard.ts";
import { orientarPortalEnTile } from "../board/portals.ts";
import { seleccionCompleta } from "../board/groups.ts";
import { obtenerRelieve } from "../render/editorRender.ts";

/////////////////////
// ROTATION BOUNDS //
/////////////////////

// Checks the transformed footprint before placing it.
function puedeUbicarRotacion(editor: EditorScene, rotacion: EstadoEditor, inicioX: number, inicioY: number): boolean {
  const alto = rotacion.tablero.length, ancho = rotacion.tablero[0].length;
  if (inicioX < 0 || inicioY < 0 || inicioX + ancho > editor.columns || inicioY + alto > editor.rows) {
    return false;
  }
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      const columna = inicioX + x, fila = inicioY + y;
      const objeto = cellObject(rotacion.tablero[y][x]);
      const portal = rotacion.portales[y][x];
      if (fila === 0 && (obtenerRelieve(editor, objeto) !== -1 ||
        (obtenerRelieve(editor, portal) !== -1 && !esParedExteriorPortal(objeto)))) {
        return false;
      }
      if (objeto === editor.tileBandera && (fila !== 1 || columna <= 0 || columna >= editor.columns - 1)) {
        return false;
      }
      const dentro = columna >= editor.seleccionIzquierda && columna <= editor.seleccionDerecha &&
        fila >= editor.seleccionArriba && fila <= editor.seleccionAbajo;
      if (!dentro && (![-1, 0, editor.tileInvisible].includes(obtenerTileCodificado(editor, columna, fila)) || hayPortalEn(editor, columna, fila))) {
        return false;
      }
    }
  }
  return true;
}

//////////////////////
// TILE ORIENTATION //
//////////////////////

// Turns the object without changing its floor or plate.
function rotarTile(editor: EditorScene, tile: number, transformacion: TransformacionSeleccion): number | null {
  const objeto = cellObject(tile);
  const orientaciones = [
    [3, 4, 5, 6],
    [11, 14, 12, 13],
    [27, 30, 28, 29],
    [17, 18, 20, 19],
    [21, 22, 23, 24]
  ];
  let rotado: number | null = null;
  for (const variantes of orientaciones) {
    const indice = variantes.indexOf(objeto);
    if (indice !== -1) {
      let siguiente = (indice + (transformacion === "horario" ? 1 : 3)) % 4;
      if (transformacion === "voltear" || transformacion === "voltearVertical") {
        siguiente = ((objeto >= 3 && objeto <= 6) || (objeto >= 21 && objeto <= 24) ? 5 - indice : 4 - indice) % 4;
        if (transformacion === "voltearVertical") {
          siguiente = (siguiente + 2) % 4;
        }
      }
      rotado = variantes[siguiente];
      break;
    }
  }
  if ([-1, 0, editor.tileInvisible, 16, 37, 39, 41, editor.tileJugador].includes(objeto)) {
    rotado = objeto;
  } else if (objeto === 64) {
    rotado = 39;
  }
  if (transformacion === "voltear" && (objeto === editor.tileBandera || objeto === editor.tileSalidaArriba)) {
    rotado = objeto;
  }
  if (rotado === null) {
    return null;
  }
  return encodeCell(rotado, hasPlate(tile), cellTerrain(tile));
}

///////////////////////
// ROTATED SELECTION //
///////////////////////

// Rotates or flips the selection around its center.
export function obtenerRotacionSeleccion(editor: EditorScene, transformacion: TransformacionSeleccion = "horario"): RotacionSeleccion | null {
  if ((!editor.haySeleccion && !editor.arrastrandoSeleccion) || editor.seleccionando ||
    editor.posibleArrastreSeleccion || editor.bloquearMouseHastaSoltar ||
    editor.herramienta !== editor.selectTool || !seleccionCompleta(editor) ||
    (editor.arrastrandoSeleccion && (editor.mouseX === -1 || editor.mouseY === -1))) {
    return null;
  }
  const contenido = editor.arrastrandoSeleccion ? editor.seleccionCopiada : obtenerContenidoSeleccion(editor);
  const portales = editor.arrastrandoSeleccion ? editor.portalesCopiados : obtenerPortalesSeleccion(editor);
  if (contenido.length === 0 || contenido[0].length === 0) {
    return null;
  }
  const ancho = contenido[0].length, alto = contenido.length;
  const esVolteo = transformacion === "voltear" || transformacion === "voltearVertical";
  const nuevoAncho = esVolteo ? ancho : alto;
  const nuevoAlto = esVolteo ? alto : ancho;
  const centro = editor.centroSeleccion ?? { x: ancho / 2, y: alto / 2 };
  const inicio = editor.arrastrandoSeleccion ? obtenerInicioPegado(editor) : { x: editor.seleccionIzquierda, y: editor.seleccionArriba };
  const centroX = inicio.x + centro.x, centroY = inicio.y + centro.y;
  const baseX = esVolteo ? inicio.x : Math.floor(centroX - nuevoAncho / 2 + 0.5);
  const baseY = esVolteo ? inicio.y : Math.floor(centroY - nuevoAlto / 2 + 0.5);
  const rotacion: RotacionSeleccion = {
    x: baseX, y: baseY, centro: { x: centroX - baseX, y: centroY - baseY },
    tablero: Array.from({ length: nuevoAlto }, () => Array(nuevoAncho).fill(editor.tileInvisible)),
    portales: Array.from({ length: nuevoAlto }, () => Array(nuevoAncho).fill(-1)), links: []
  };
  const orientacionesPortal = [editor.portalArriba, editor.portalDerecha, editor.portalAbajo, editor.portalIzquierda];
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      const tile = rotarTile(editor, contenido[y][x], transformacion);
      if (tile === null) {
        return null;
      }
      const objeto = cellObject(tile);
      const portal = portales[y][x];
      let portalRotado = -1;
      if (portal !== -1) {
        const indice = orientacionesPortal.indexOf(portal);
        if (indice === -1 || objeto <= editor.tileInvisible || editor.tilesSinPortal.includes(objeto) || hasPlate(tile)) {
          return null;
        }
        const siguiente = esVolteo ? ((transformacion === "voltear" ? 4 : 6) - indice) % 4 :
          (indice + (transformacion === "horario" ? 1 : 3)) % 4;
        portalRotado = orientarPortalEnTile(editor, objeto, orientacionesPortal[siguiente]);
        if (portalRotado === -1) {
          return null;
        }
      }
      const punto = transformarPunto(x, y, ancho, alto, transformacion);
      rotacion.tablero[punto.y][punto.x] = tile;
      rotacion.portales[punto.y][punto.x] = portalRotado;
    }
  }
  if (!puedeUbicarRotacion(editor, rotacion, baseX, baseY)) {
    return null;
  }
  if (!editor.arrastrandoSeleccion) {
    rotacion.links = obtenerLinksTransformados(editor, baseX, baseY, [transformacion]);
  }
  return rotacion;
}
