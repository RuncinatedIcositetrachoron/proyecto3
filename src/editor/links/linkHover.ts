// linkHover.ts - Finds the link under the cursor and shows its state.

import { COLORES, colorTexto } from "../../ux-ui/colores.ts";
import { spanish } from "../../core/ajustes.ts";
import type { EditorScene } from "../editorscene.ts";
import { desnivel } from "../board/editorTerrain.ts";
import { esLinkDePlaca } from "./linkRules.ts";

/////////////////
// CELL CENTER //
/////////////////

// Offsets link endpoints for pit depth.
export function centroCasilla(
  editor: EditorScene,
  columna: number,
  fila: number
): { x: number; y: number } {
  return {
    x:
      editor.board_offset_x +
      columna * editor.cellsize +
      editor.cellsize / 2,
    y:
      editor.board_offset_y +
      fila * editor.cellsize +
      editor.cellsize / 2 + desnivel(editor, columna, fila) / 2
  };
}

//////////////////////
// INVERSION MARKER //
//////////////////////

export function posicionNotLink(editor: EditorScene, link: number[]): { x: number; y: number } {
  const inicio = centroCasilla(editor, link[0], link[1]);
  const final = centroCasilla(editor, link[2], link[3]);
  return { x: (inicio.x + final.x) / 2, y: (inicio.y + final.y) / 2 };
}

////////////////////
// HIDE LINK HELP //
////////////////////

export function ocultarTooltipLink(editor: EditorScene): void {
  editor.textoLink?.setVisible(false);
  editor.ayudaLink?.setVisible(false);
  editor.bordeTooltipLink?.setVisible(false);
}

///////////////
// LINK HELP //
///////////////

// Shows actions for the hovered link.
export function actualizarTooltipLink(editor: EditorScene): void {
  if (editor.textoLink === null || editor.ayudaLink === null || editor.bordeTooltipLink === null) {
    return;
  }
  const mouse = editor.input.activePointer;
  const indice = editor.herramienta === editor.linkTool && editor.popupSalida === null && editor.linkInicioX === -1
    ? buscarLinkEnPunto(editor, mouse.worldX, mouse.worldY) : -1;
  if (indice === -1 || !esLinkDePlaca(editor, editor.links[indice])) {
    ocultarTooltipLink(editor);
    return;
  }
  const link = editor.links[indice];
  const titulo = link[4] === 1
    ? ["Inverted signal", "Señal invertida"] : ["Normal signal", "Señal normal"];
  const invertir = ["Right-click: change signal", "Clic derecho: cambiar señal"];
  editor.textoLink.setText(titulo[spanish]);
  editor.ayudaLink.setText(invertir[spanish]);
  const ancho = Math.max(editor.textoLink.width, editor.ayudaLink.width) + 16;
  const alto = editor.textoLink.height + editor.ayudaLink.height + 16;
  const x = Math.max(4, Math.min(mouse.worldX + 12, editor.scale.width - ancho - 4));
  const y = Math.max(4, Math.min(mouse.worldY + 12, editor.scale.height - alto - 4));
  editor.bordeTooltipLink.setPosition(Math.round(x), Math.round(y)).setSize(ancho, alto).setVisible(true);
  editor.textoLink.setPosition(Math.round(x + 8), Math.round(y + 6)).setVisible(true);
  editor.ayudaLink.setPosition(Math.round(x + 8), Math.round(y + 10 + editor.textoLink.height)).setVisible(true);
}

///////////////////////
// ENDPOINT HIT TEST //
///////////////////////

// Checks for a click near either end.
function buscarExtremoLink(editor: EditorScene, x: number, y: number): boolean {
  for (const link of editor.links) {
    for (let extremo = 0; extremo < 4; extremo += 2) {
      const centro = centroCasilla(editor, link[extremo], link[extremo + 1]);
      if (Math.abs(x - centro.x) <= 8 && Math.abs(y - centro.y) <= 8) {
        return true;
      }
    }
  }
  return false;
}

///////////////////
// LINE HIT TEST //
///////////////////

// Picks the NOT marker or nearest line.
export function buscarLinkEnPunto(editor: EditorScene, x: number, y: number, soloControl: boolean = false): number {
  if (!editor.view.contains(x, y)) return -1;
  const point = editor.view.world(x, y);
  x = point.x;
  y = point.y;
  if (buscarExtremoLink(editor, x, y)) {
    return -1;
  }
  for (let i = 0; i < editor.links.length; i++) {
    const link = editor.links[i];
    if (link[4] !== 1 || !esLinkDePlaca(editor, link)) {
      continue;
    }
    const posicion = posicionNotLink(editor, link);
    if (Math.abs(x - posicion.x) <= 6 && Math.abs(y - posicion.y) <= 6) {
      return i;
    }
  }
  let indice = -1;
  let mejorDistancia = 7;
  for (let i = 0; i < editor.links.length; i++) {
    const link = editor.links[i];
    if (soloControl && !esLinkDePlaca(editor, link)) {
      continue;
    }
    const inicio = centroCasilla(editor, link[0], link[1]);
    const final = centroCasilla(editor, link[2], link[3]);
    const dx = final.x - inicio.x, dy = final.y - inicio.y;
    const largo2 = dx * dx + dy * dy;
    if (largo2 === 0) {
      continue;
    }
    const t = ((x - inicio.x) * dx + (y - inicio.y) * dy) / largo2;
    if (t <= 0 || t >= 1) {
      continue;
    }
    const distancia = Math.hypot(x - inicio.x - t * dx, y - inicio.y - t * dy);
    if (distancia < mejorDistancia) {
      mejorDistancia = distancia;
      indice = i;
    }
  }
  return indice;
}

///////////////////
// LINK GRAPHICS //
///////////////////

// Creates the line and tooltip layers.
export function crearGraficosLink(editor: EditorScene): void {
  editor.graficosLinks = editor.add.graphics();
  editor.graficosLinks.setDepth(7);
  editor.graficosNotLinks = editor.add.graphics().setDepth(11);

  editor.graficosLinkTemporal = editor.add.graphics();
  editor.view.onBoard(editor.graficosLinks);
  editor.view.onBoard(editor.graficosNotLinks);
  editor.view.onBoard(editor.graficosLinkTemporal);
  editor.graficosLinkTemporal.setDepth(8);
  editor.bordeTooltipLink = editor.add.rectangle(0, 0, 1, 1, COLORES.panel);
  editor.bordeTooltipLink.setOrigin(0, 0).setStrokeStyle(2, COLORES.normal).setDepth(1000).setVisible(false);
  editor.textoLink = editor.add.text(0, 0, "", {
    fontFamily: "Fuente", fontSize: "12px", color: colorTexto(COLORES.amarillo)
  }).setDepth(1001).setVisible(false);
  editor.ayudaLink = editor.add.text(0, 0, "", {
    fontFamily: "Fuente", fontSize: "12px", color: colorTexto(COLORES.blanco)
  }).setDepth(1001).setVisible(false);
}
