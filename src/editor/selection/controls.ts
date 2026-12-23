// controls.ts - Shows controls for rotating and flipping the selection.

import type Phaser from "phaser";
import { COLORES, colorTexto } from "../../ux-ui/colores.ts";
import { spanish } from "../../core/ajustes.ts";
import type { EditorScene } from "../editorscene.ts";
import type { TransformacionSeleccion } from "../editorTypes.ts";
import { restaurarTileHover } from "../render/hover.ts";
import { colocarTileCodificado, actualizarParedesConexas } from "../board/editorTerrain.ts";
import { ubicarSeleccion } from "./selection.ts";
import { borrarSeleccion } from "../board/editTiles.ts";
import { obtenerInicioPegado } from "./geometry.ts";
import { obtenerRotacionSeleccion } from "./rotate.ts";
import { actualizarVistaPegado, restaurarTilesVistaPegado } from "./preview.ts";
import { saveIfChanged } from "../editorHistory.ts";
import { actualizarLinks } from "../links/linkRender.ts";
import { actualizarRelieves, actualizarProfundidad } from "../render/editorRender.ts";

///////////////////////
// SELECTION BUTTONS //
///////////////////////

// Adds rotate and flip buttons.
export function crearControlesSeleccion(editor: EditorScene): void {
  const controles = editor.add.container(0, 0).setDepth(20).setVisible(false);
  editor.controlesSeleccion = controles;
  const transformaciones: TransformacionSeleccion[][] = [["horario", "antihorario"], ["voltear", "voltearVertical"]];
  const atajos = ["R", "F"];
  const bordeTooltip = editor.add.rectangle(0, 0, 1, 1, COLORES.panel)
    .setOrigin(0).setStrokeStyle(2, COLORES.normal).setVisible(false);
  const tooltip = editor.add.text(0, 0, "", {
    fontFamily: "Fuente", fontSize: "16px", color: colorTexto(COLORES.blanco),
    backgroundColor: colorTexto(COLORES.panel), padding: { left: 8, right: 8, top: 6, bottom: 6 }, resolution: 1
  }).setVisible(false);

  const ocultarTooltip = () => {
    tooltip.setVisible(false);
    bordeTooltip.setVisible(false);
  };
  controles.setData("tooltip", tooltip);
  controles.setData("ocultarTooltip", ocultarTooltip);
  for (let i = 0; i < transformaciones.length; i++) {
    const boton = editor.add.rectangle(14, 14 + i * 32, 28, 28, COLORES.panel);
    boton.setStrokeStyle(2, COLORES.normal).setInteractive({ useHandCursor: true });
    const icono = editor.add.image(14, 14 + i * 32, "iconosTransformacion", i);
    boton.setData("icono", icono);
    boton.on("pointerover", () => {
      boton.setData("hover", true);
      tooltip.setText(editor.textoOpciones[46 + i][spanish] + " (" + atajos[i] + ")");
      const x = Math.max(8, Math.min(controles.x + 14 - tooltip.width / 2, editor.scale.width - tooltip.width - 8));
      const arriba = controles.y + i * 32;
      const y = arriba - tooltip.height - 8 < 8 ? arriba + 36 : arriba - tooltip.height - 8;
      tooltip.setPosition(Math.round(x - controles.x), Math.round(y - controles.y));
      bordeTooltip.setSize(tooltip.width + 2, tooltip.height + 2).setPosition(tooltip.x - 1, tooltip.y - 1).setVisible(true);
      tooltip.setVisible(true);
    });
    boton.on("pointerout", () => {
      boton.setData("hover", false);
      ocultarTooltip();
    });
    boton.on("pointerdown", (mouse: Phaser.Input.Pointer, _x: number, _y: number, evento: Phaser.Types.Input.EventData) => {
      evento.stopPropagation();
      if (mouse.button !== 0 && mouse.button !== 2) {
        return;
      }
      editor.controlSeleccionPulsado = mouse.id;
      ocultarTooltip();
      rotarSeleccion(editor, transformaciones[i][mouse.button === 2 ? 1 : 0]);
    });
    boton.on("pointerup", (mouse: Phaser.Input.Pointer, _x: number, _y: number, evento: Phaser.Types.Input.EventData) => {
      if (editor.controlSeleccionPulsado === mouse.id) {
        evento.stopPropagation();
        editor.controlSeleccionPulsado = null;
      }
    });
    editor.botonesTransformacion.push(boton);
    controles.add([boton, icono]);
  }
  controles.add([bordeTooltip, tooltip]);
}

///////////////////////////
// POSITION THE CONTROLS //
///////////////////////////

// Moves the buttons and hides them during drags.
export function actualizarControlesSeleccion(editor: EditorScene): void {
  if (editor.controlesSeleccion === null) {
    return;
  }
  const visible = editor.haySeleccion && !editor.arrastrandoSeleccion && !editor.seleccionando &&
    editor.herramienta === editor.selectTool && editor.popupSalida === null && !editor.bloquearMouseHastaSoltar;
  editor.controlesSeleccion.setVisible(visible);
  if (!visible) {
    editor.controlesSeleccion.getData("ocultarTooltip")();
    for (const boton of editor.botonesTransformacion) {
      boton.setData("hover", false);
      boton.disableInteractive();
    }
    return;
  }
  const inicio = editor.arrastrandoSeleccion ? obtenerInicioPegado(editor) : { x: editor.seleccionIzquierda, y: editor.seleccionArriba };
  const ancho = editor.arrastrandoSeleccion ? editor.seleccionCopiada[0].length : editor.seleccionDerecha - inicio.x + 1;
  const izquierda = editor.board_offset_x + inicio.x * editor.cellsize;
  const arriba = editor.board_offset_y + inicio.y * editor.cellsize;
  const derecha = izquierda + ancho * editor.cellsize;
  const limiteDerecho = editor.scale.width - editor.margenPanel - editor.anchoPanelHerramientas - 6;
  let x = derecha + 6;
  if (x + 28 > limiteDerecho) {
    x = izquierda - 34;
  }
  editor.controlesSeleccion.setPosition(Math.round(Math.max(4, x)), Math.round(Math.max(4, Math.min(arriba, editor.scale.height - 64))));
  const transformaciones: TransformacionSeleccion[][] = [["horario", "antihorario"], ["voltear", "voltearVertical"]];
  for (let i = 0; i < editor.botonesTransformacion.length; i++) {
    const boton = editor.botonesTransformacion[i];
    const habilitado = transformaciones[i].some(transformacion => obtenerRotacionSeleccion(editor, transformacion) !== null);
    const hover = habilitado && boton.getData("hover");
    boton.setFillStyle(hover ? 0x41425b : COLORES.panel);
    boton.setStrokeStyle(2, habilitado ? COLORES.normal : COLORES.borde);
    boton.getData("icono").setAlpha(habilitado ? 1 : 0.4);
    if (habilitado) {
      boton.setInteractive({ useHandCursor: true });
    } else {
      boton.disableInteractive();
      if (boton.getData("hover")) {
        boton.setData("hover", false);
        editor.controlesSeleccion.getData("ocultarTooltip")();
      }
    }
  }
  const mouse = editor.input.activePointer;
  if (editor.botonesTransformacion.some(boton => boton.getBounds().contains(mouse.worldX, mouse.worldY))) {
    restaurarTileHover(editor);
    editor.hoverCell.setVisible(false);
    editor.hoverTile.setVisible(false);
  }
}

//ROTAR

// Applies a valid turn or flip as one edit.
export function rotarSeleccion(editor: EditorScene, transformacion: TransformacionSeleccion = "horario"): void {
  const rotacion = obtenerRotacionSeleccion(editor, transformacion);
  if (rotacion === null) {
    return;
  }
  if (editor.arrastrandoSeleccion) {
    editor.arrastreOffsetX = editor.mouseX - rotacion.x;
    editor.arrastreOffsetY = editor.mouseY - rotacion.y;
    editor.centroSeleccion = rotacion.centro;
    editor.seleccionCopiada = rotacion.tablero;
    editor.portalesCopiados = rotacion.portales;
    editor.transformacionesArrastre.push(transformacion);
    actualizarVistaPegado(editor);
    actualizarControlesSeleccion(editor);
    actualizarRelieves(editor);
    actualizarProfundidad(editor);
    return;
  }
  const inicioX = rotacion.x;
  const inicioY = rotacion.y;
  const alto = rotacion.tablero.length;
  const ancho = rotacion.tablero[0].length;
  restaurarTileHover(editor);
  restaurarTilesVistaPegado(editor);
  saveIfChanged(editor);
  borrarSeleccion(editor, false);
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      colocarTileCodificado(editor, rotacion.tablero[y][x], inicioX + x, inicioY + y);
      if (rotacion.portales[y][x] !== -1) {
        editor.capaPortales.putTileAt(rotacion.portales[y][x], inicioX + x, inicioY + y);
      }
    }
  }
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      actualizarParedesConexas(editor, inicioX + x, inicioY + y);
    }
  }
  editor.links = rotacion.links;
  actualizarLinks(editor);
  ubicarSeleccion(editor, inicioX, inicioY, ancho, alto, rotacion.centro);
  saveIfChanged(editor);
  actualizarRelieves(editor);
  actualizarProfundidad(editor);
  actualizarControlesSeleccion(editor);
}
