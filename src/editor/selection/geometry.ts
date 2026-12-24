// geometry.ts - Calculates selection bounds and transforms link coordinates.

import type { EditorScene } from "../editorscene.ts";
import type { TransformacionSeleccion } from "../editorTypes.ts";

//////////////////////
// SELECTION BOUNDS //
//////////////////////

export function casillaDentroSeleccion(editor: EditorScene, x: number, y: number): boolean {
  return (
    x >= editor.seleccionIzquierda &&
    x <= editor.seleccionDerecha &&
    y >= editor.seleccionArriba &&
    y <= editor.seleccionAbajo
  );
}

//////////////////
// PASTE ORIGIN //
//////////////////

// Keeps the grabbed cell under the pointer.
export function obtenerInicioPegado(editor: EditorScene): { x: number; y: number } {
  const offsetX = editor.arrastrandoSeleccion ? editor.arrastreOffsetX : Math.floor((editor.seleccionCopiada[0].length - 1) / 2);
  const offsetY = editor.arrastrandoSeleccion ? editor.arrastreOffsetY : Math.floor((editor.seleccionCopiada.length - 1) / 2);
  return { x: editor.mouseX - offsetX, y: editor.mouseY - offsetY };
}

///////////////////////
// TRANSFORM A POINT //
///////////////////////

// Turns or flips one local coordinate.
export function transformarPunto(x: number, y: number, ancho: number, alto: number, transformacion: TransformacionSeleccion): { x: number; y: number } {
  if (transformacion === "voltear") {
    return { x: ancho - 1 - x, y };
  }
  if (transformacion === "voltearVertical") {
    return { x, y: alto - 1 - y };
  }
  return transformacion === "horario" ? { x: alto - 1 - y, y: x } : { x: y, y: ancho - 1 - x };
}

/////////////////////
// TRANSFORM LINKS //
/////////////////////

// Moves link endpoints with the selection.
export function obtenerLinksTransformados(editor: EditorScene, inicioX: number, inicioY: number, transformaciones: TransformacionSeleccion[], soloSeleccion: boolean = false): number[][] {
  const resultado: number[][] = [];
  for (const link of copiarLinks(editor)) {
    let seleccionado = false;
    for (let extremo = 0; extremo < 4; extremo += 2) {
      let x = link[extremo] - editor.seleccionIzquierda;
      let y = link[extremo + 1] - editor.seleccionArriba;
      let ancho = editor.seleccionDerecha - editor.seleccionIzquierda + 1;
      let alto = editor.seleccionAbajo - editor.seleccionArriba + 1;
      if (x < 0 || x >= ancho || y < 0 || y >= alto) {
        continue;
      }
      seleccionado = true;
      for (const transformacion of transformaciones) {
        const punto = transformarPunto(x, y, ancho, alto, transformacion);
        x = punto.x;
        y = punto.y;
        if (transformacion === "horario" || transformacion === "antihorario") {
          [ancho, alto] = [alto, ancho];
        }
      }
      link[extremo] = inicioX + x;
      link[extremo + 1] = inicioY + y;
    }
    if (!soloSeleccion || seleccionado) {
      resultado.push(link);
    }
  }
  return resultado;
}

//////////////////////////
// POINTER IN SELECTION //
//////////////////////////

// Checks whether the pointer can start a drag.
export function mouseDentroSeleccion(editor: EditorScene): boolean {
  if (
    editor.mouseX === -1 ||
    editor.mouseY === -1 ||
    editor.seleccionIzquierda === -1 ||
    editor.seleccionDerecha === -1 ||
    editor.seleccionArriba === -1 ||
    editor.seleccionAbajo === -1
  ) {
    return false;
  }

  return (
    editor.mouseX >= editor.seleccionIzquierda &&
    editor.mouseX <= editor.seleccionDerecha &&
    editor.mouseY >= editor.seleccionArriba &&
    editor.mouseY <= editor.seleccionAbajo
  );
}

////////////////
// COPY LINKS //
////////////////

// Copies each link into a new array.
export function copiarLinks(editor: EditorScene): number[][] {
  const copia: number[][] = [];

  for (let i = 0; i < editor.links.length; i++) {
    const link = editor.links[i];
    if (link.length >= 4) {
      copia.push([link[0], link[1], link[2], link[3], link[4] ?? 0]);
    }
  }

  return copia;
}
