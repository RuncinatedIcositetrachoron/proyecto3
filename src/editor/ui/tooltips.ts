// tooltips.ts - Shows the name and shortcuts for each tool.

import Phaser from "phaser";
import { HOLE } from "../../game/board/terrain.ts";
import { COLORES, colorTexto } from "../../ux-ui/colores.ts";
import { spanish } from "../../core/ajustes.ts";
import type { EditorScene } from "../editorscene.ts";
import { obtenerVariantes } from "./tileIcons.ts";
import { ocultarTooltipLink } from "../links/linkHover.ts";

///////////////
// TILE NAME //
///////////////

// Gets the tile name in the current language.
export function obtenerNombreTile(editor: EditorScene, tile: number): string {
  if (tile >= 3 && tile <= 6) {
    return editor.textoOpciones[24][spanish];
  }
  if (tile >= 11 && tile <= 14) {
    return editor.textoOpciones[25][spanish];
  }
  if (tile >= 27 && tile <= 30) {
    return editor.textoOpciones[26][spanish];
  }
  if (tile === 37) {
    return editor.textoOpciones[27][spanish];
  }
  if (tile === editor.tilePlaca) {
    return editor.textoOpciones[28][spanish];
  }
  if (tile === 39) {
    return editor.textoOpciones[29][spanish];
  }
  if (tile === 17) {
    return editor.textoOpciones[30][spanish];
  }
  if (tile === 20) {
    return editor.textoOpciones[31][spanish];
  }
  if (tile === 18) {
    return editor.textoOpciones[32][spanish];
  }
  if (tile === 19) {
    return editor.textoOpciones[33][spanish];
  }
  if (tile === 16) {
    return editor.textoOpciones[34][spanish];
  }
  if (tile === 21) {
    return editor.textoOpciones[35][spanish];
  }
  if (tile === 22) {
    return editor.textoOpciones[36][spanish];
  }
  if (tile === 23) {
    return editor.textoOpciones[37][spanish];
  }
  if (tile === 24) {
    return editor.textoOpciones[38][spanish];
  }
  if (tile === 41) {
    return editor.textoOpciones[39][spanish];
  }
  if (tile === 200) {
    return editor.textoOpciones[40][spanish];
  }
  if (tile === 201) {
    return editor.textoOpciones[41][spanish];
  }
  if (tile === editor.tileJugador) {
    return editor.textoOpciones[42][spanish];
  }
  if (tile === editor.tileBandera) {
    return editor.textoOpciones[43][spanish];
  }
  if (tile === HOLE) {
    return editor.textoOpciones[48][spanish];
  }
  return editor.textoOpciones[44][spanish];
}

////////////////////
// HIDE TILE HELP //
////////////////////

export function ocultarTooltipTile(editor: EditorScene): void {
  ocultarTooltipLink(editor);
  if (editor.textoTile !== null) {
    editor.textoTile.setVisible(false);
  }
  if (editor.bordeTooltipTile !== null) {
    editor.bordeTooltipTile.setVisible(false);
  }
  editor.zonaTooltipTile = null;
}

///////////////////////
// TILE HOVER EVENTS //
///////////////////////

// Binds hover events to a tile icon.
export function configurarTooltipTile(
  editor: EditorScene,
  zona: Phaser.GameObjects.Rectangle,
  obtenerTile: () => number,
  mostrarAyudaVariantes: boolean
): void {
  zona.on("pointerover", () => {
    if (
      editor.textoTile === null ||
      editor.popupSalida !== null ||
      editor.bloquearMouseHastaSoltar ||
      editor.input.activePointer.isDown
    ) {
      return;
    }

    const tile = obtenerTile();
    const variantes = obtenerVariantes(editor, tile);
    let nombre = obtenerNombreTile(editor, tile);
    const atajo = zona.getData("atajo");

    if (typeof atajo === "string") {
      nombre += " [" + atajo + "]";
    }

    if (variantes !== null && variantes.length > 1) {
      nombre += " (" + (variantes.indexOf(tile) + 1) + "/" + variantes.length + ")";

      if (mostrarAyudaVariantes) {
        nombre += editor.textoOpciones[45][spanish];
      }
    }

    editor.textoTile.setText(nombre);

    const margen = 8;
    const limites = zona.getBounds();
    const ancho = editor.textoTile.width;
    const alto = editor.textoTile.height;
    let x = zona.x - ancho / 2;
    let y = limites.top - alto - margen;

    if (mostrarAyudaVariantes === false && editor.subHotbarAbierta !== -1) {
      x = limites.right + 18;
      y = zona.y - alto / 2;

      if (x + ancho > editor.scale.width - margen) {
        x = limites.left - ancho - 18;
      }
    }

    if (y < margen) {
      y = limites.bottom + margen;
    }

    x = Math.max(margen, Math.min(x, editor.scale.width - ancho - margen));
    y = Math.max(margen, Math.min(y, editor.scale.height - alto - margen));

    editor.zonaTooltipTile = zona;
    editor.textoTile.setPosition(
      Math.round(x),
      Math.round(y)
    );

    if (editor.bordeTooltipTile !== null) {
      editor.bordeTooltipTile.setSize(
        editor.textoTile.width + 2,
        editor.textoTile.height + 2
      );

      editor.bordeTooltipTile.setPosition(
        editor.textoTile.x - 1,
        editor.textoTile.y - 1
      );

      editor.bordeTooltipTile.setVisible(true);
    }

    editor.textoTile.setVisible(true);
  });

  const ocultar = () => {
    if (editor.zonaTooltipTile === zona) {
      ocultarTooltipTile(editor);
    }
  };

  zona.on("pointerout", ocultar);
  zona.on("pointerdown", ocultar);
  zona.on("ocultarTooltip", ocultar);
  zona.once("destroy", ocultar);
}

/////////////////////
// TOOLTIP OBJECTS //
/////////////////////

// Creates one tooltip for all tiles.
export function crearTooltipTile(editor: EditorScene): void {
  editor.textoTile = editor.add.text(0, 0, "", {
    fontFamily: "Fuente",
    fontSize: "14px",
    color: colorTexto(COLORES.blanco),
    backgroundColor: colorTexto(COLORES.panel),
    padding: { x: 10, y: 8 },
    align: "center",
  });

  editor.textoTile.setOrigin(0, 0);
  editor.textoTile.setDepth(1000);
  editor.textoTile.setVisible(false);
  editor.bordeTooltipTile = editor.add.rectangle(
    0, 0, 1, 1, COLORES.panel
  );

  editor.bordeTooltipTile.setOrigin(0, 0);
  editor.bordeTooltipTile.setStrokeStyle(2, COLORES.normal);
  editor.bordeTooltipTile.setDepth(999);
  editor.bordeTooltipTile.setVisible(false);

  const ocultar = () => ocultarTooltipTile(editor);
  editor.events.on(Phaser.Scenes.Events.SLEEP, ocultar);
  editor.input.on("gameout", ocultar);

  editor.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    editor.events.off(Phaser.Scenes.Events.SLEEP, ocultar);
    editor.input.off("gameout", ocultar);
  });
}
