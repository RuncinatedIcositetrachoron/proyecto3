// linkRender.ts - Draws links between devices and inversion indicators.

import type Phaser from "phaser";
import { COLORES } from "../../ux-ui/colores.ts";
import type { EditorScene } from "../editorscene.ts";
import { hayPortalEn } from "../board/editorTerrain.ts";
import { obtenerInicioPegado, obtenerLinksTransformados } from "../selection/geometry.ts";
import {
  hayEmisorEn,
  hayDestinoDeLinkEn,
  hayActivadorEn,
  esParDePortales,
  esLinkDirecto,
  esLinkDePlaca,
  puedeCrearLink
} from "./linkRules.ts";
import { centroCasilla, posicionNotLink, buscarLinkEnPunto } from "./linkHover.ts";

/////////////////
// DOTTED LINE //
/////////////////

// Spaces dots between two points.
function dibujarLineaPunteada(
  graficos: Phaser.GameObjects.Graphics,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: number
): void {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const distancia = Math.sqrt(dx * dx + dy * dy);

  if (distancia === 0) {
    return;
  }

  const direccionX = dx / distancia;
  const direccionY = dy / distancia;
  const largoLinea = 7;
  const espacio = 5;

  graficos.lineStyle(2, color, 1);

  for (
    let distanciaActual = 0;
    distanciaActual < distancia;
    distanciaActual += largoLinea + espacio
  ) {
    const final = Math.min(
      distanciaActual + largoLinea,
      distancia
    );

    graficos.lineBetween(
      x1 + direccionX * distanciaActual,
      y1 + direccionY * distanciaActual,
      x1 + direccionX * final,
      y1 + direccionY * final
    );
  }
}

/////////////////
// SAVED LINKS //
/////////////////

// Draws links and NOT markers.
export function dibujarLinks(editor: EditorScene): void {
  editor.graficosLinks.clear();
  editor.graficosNotLinks.clear();
  let linksVista = editor.links;
  if (editor.arrastrandoSeleccion && editor.mouseX !== -1 && editor.mouseY !== -1) {
    const inicio = obtenerInicioPegado(editor);
    linksVista = obtenerLinksTransformados(editor, inicio.x, inicio.y, editor.transformacionesArrastre);
  }
  const mouse = editor.input.activePointer;
  const resaltado = editor.herramienta === editor.linkTool && editor.popupSalida === null
    ? buscarLinkEnPunto(editor, mouse.worldX, mouse.worldY) : -1;
  for (let i = 0; i < editor.links.length; i++) {
    const original = editor.links[i];
    const link = linksVista[i];
    const inicio = centroCasilla(editor, link[0], link[1]);
    const final = centroCasilla(editor, link[2], link[3]);
    const control = esLinkDePlaca(editor, original);
    let color = editor.colorLinkPortales;
    if (esLinkDirecto(editor, original)) {
      color = editor.colorLinkEmisor;
    } else if (control) {
      color = editor.colorLinkPlaca;
    }
    if (i === resaltado) {
      editor.graficosLinks.lineStyle(5, color, 0.4);
      editor.graficosLinks.lineBetween(inicio.x, inicio.y, final.x, final.y);
    }
    dibujarLink(editor.graficosLinks, inicio.x, inicio.y, final.x, final.y, color);
    if (original[4] === 1 && control) {
      const posicion = posicionNotLink(editor, link);
      editor.graficosNotLinks.fillStyle(COLORES.negro, 1);
      editor.graficosNotLinks.fillRect(Math.round(posicion.x) - 6, Math.round(posicion.y) - 6, 12, 12);
      editor.graficosNotLinks.lineStyle(2, color, 1);
      editor.graficosNotLinks.strokeRect(Math.round(posicion.x) - 6, Math.round(posicion.y) - 6, 12, 12);
    }
  }
}

//////////////////
// LINK PREVIEW //
//////////////////

// Follows the pointer from the first endpoint.
export function actualizarVistaLink(editor: EditorScene): void {
  editor.graficosLinkTemporal.clear();

  if (
    editor.herramienta !== editor.linkTool ||
    editor.popupSalida !== null ||
    editor.mouseX === -1 ||
    editor.mouseY === -1
  ) {
    return;
  }
  if (editor.linkInicioX === -1 && buscarLinkEnPunto(editor, editor.input.activePointer.worldX, editor.input.activePointer.worldY) !== -1) {
    editor.hoverCell.setVisible(false);
    editor.hoverTile.setVisible(false);
    return;
  }

  const final = centroCasilla(editor, editor.mouseX, editor.mouseY);
  let color = COLORES.rojo;

  if (editor.linkInicioX === -1 || editor.linkInicioY === -1) {
    if (hayPortalEn(editor, editor.mouseX, editor.mouseY)) {
      color = editor.colorLinkPortales;
    }

    if (hayActivadorEn(editor, editor.mouseX, editor.mouseY)) {
      color = editor.colorLinkPlaca;
    } else if (hayEmisorEn(editor, editor.mouseX, editor.mouseY)) {
      color = editor.colorLinkEmisor;
    }
  } else {
    const inicio = centroCasilla(
      editor,
      editor.linkInicioX, editor.linkInicioY
    );

    if (
      puedeCrearLink(
        editor,
        editor.linkInicioX,
        editor.linkInicioY,
        editor.mouseX,
        editor.mouseY
      )
    ) {
      if (
        (hayActivadorEn(editor, editor.linkInicioX, editor.linkInicioY) &&
          hayEmisorEn(editor, editor.mouseX, editor.mouseY)) ||
        (hayActivadorEn(editor, editor.mouseX, editor.mouseY) &&
          hayEmisorEn(editor, editor.linkInicioX, editor.linkInicioY))
      ) {
        color = editor.colorLinkEmisor;
      } else if (
        hayActivadorEn(editor, editor.linkInicioX, editor.linkInicioY) ||
        hayActivadorEn(editor, editor.mouseX, editor.mouseY)
      ) {
        color = editor.colorLinkPlaca;
      } else {
        color = editor.colorLinkPortales;
      }
    }

    dibujarLineaPunteada(
      editor.graficosLinkTemporal,
      inicio.x,
      inicio.y,
      final.x,
      final.y,
      color
    );

    dibujarCuadradoLink(
      editor.graficosLinkTemporal,
      inicio.x,
      inicio.y,
      color
    );
  }

  dibujarCuadradoLink(
    editor.graficosLinkTemporal,
    final.x,
    final.y,
    color
  );
}

/////////////////////
// ENDPOINT MARKER //
/////////////////////

function dibujarCuadradoLink(
  graficos: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  color: number
): void {
  graficos.fillStyle(color, 1);
  graficos.fillRect(x - 6, y - 6, 12, 12);
  graficos.lineStyle(2, COLORES.fondo, 1);
  graficos.strokeRect(x - 6, y - 6, 12, 12);
}

/////////////////////////
// REBUILD CONNECTIONS //
/////////////////////////

// Pairs portals and shares signals across each pair.
export function actualizarLinks(editor: EditorScene): void {
  const pares: number[][] = [];
  const controles: number[][] = [];
  for (const link of editor.links) {
    if (!esParDePortales(editor, link) || pares.length >= 5 || (link[0] === link[2] && link[1] === link[3])) {
      continue;
    }
    if (pares.some(par => (par[0] === link[0] && par[1] === link[1]) || (par[2] === link[0] && par[3] === link[1]) ||
      (par[0] === link[2] && par[1] === link[3]) || (par[2] === link[2] && par[3] === link[3]))) {
      continue;
    }
    pares.push([link[0], link[1], link[2], link[3], 0]);
  }

  const agregar = (placaX: number, placaY: number, destinoX: number, destinoY: number, not: number) => {
    if (!controles.some(link => link[0] === placaX && link[1] === placaY && link[2] === destinoX && link[3] === destinoY)) {
      controles.push([placaX, placaY, destinoX, destinoY, not]);
    }
  };
  for (const link of editor.links) {
    if (link.length < 4 || esParDePortales(editor, link) || (link[0] === link[2] && link[1] === link[3])) {
      continue;
    }
    let placaX = link[0], placaY = link[1];
    let destinoX = link[2], destinoY = link[3];
    if (!hayActivadorEn(editor, placaX, placaY) || !hayDestinoDeLinkEn(editor, destinoX, destinoY)) {
      [placaX, placaY, destinoX, destinoY] = [destinoX, destinoY, placaX, placaY];
    }
    if (!hayActivadorEn(editor, placaX, placaY)) {
      continue;
    }
    const not = link[4] === 1 ? 1 : 0;
    if (hayEmisorEn(editor, destinoX, destinoY)) {
      agregar(placaX, placaY, destinoX, destinoY, not);
    } else {
      const par = pares.find(par => (par[0] === destinoX && par[1] === destinoY) || (par[2] === destinoX && par[3] === destinoY));
      if (par) {
        agregar(placaX, placaY, par[0], par[1], not);
        agregar(placaX, placaY, par[2], par[3], not);
      }
    }
  }
  editor.links = [...pares, ...controles];
  dibujarLinks(editor);
}

///////////////////
// DRAW ONE LINK //
///////////////////

// Draws the line and both endpoints.
function dibujarLink(
  graficos: Phaser.GameObjects.Graphics,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  color: number
): void {
  dibujarLineaPunteada(
    graficos,
    x1,
    y1,
    x2,
    y2,
    color
  );

  dibujarCuadradoLink(graficos, x1, y1, color);
  dibujarCuadradoLink(graficos, x2, y2, color);
}
