// controls.ts - Shows controls for rotating and flipping a selection.

import Phaser from "phaser";
import { COLORES, colorTexto } from "../../ux-ui/colores.ts";
import { spanish } from "../../core/ajustes.ts";
import type { EditorScene } from "../editorscene.ts";
import type { TransformacionSeleccion } from "../editorTypes.ts";
import { restaurarTileHover } from "../render/hover.ts";
import { colocarTileCodificado, actualizarParedesConexas } from "../board/editorTerrain.ts";
import { ubicarSeleccion } from "./selection.ts";
import { borrarSeleccion } from "../board/editTiles.ts";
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
  const view = editor.view;
  const first = view.screen(
    editor.board_offset_x + editor.seleccionIzquierda * editor.cellsize,
    editor.board_offset_y + editor.seleccionArriba * editor.cellsize
  );
  const last = view.screen(
    editor.board_offset_x + (editor.seleccionDerecha + 1) * editor.cellsize,
    editor.board_offset_y + (editor.seleccionAbajo + 1) * editor.cellsize
  );
  const camera = editor.cameras.main;
  const onScreen = last.x > camera.x && last.y > camera.y &&
    first.x < camera.x + camera.width && first.y < camera.y + camera.height;
  const seleccionActiva = editor.haySeleccion && editor.herramienta === editor.selectTool;
  const arrastrando = view.dragging || editor.arrastrandoSeleccion || editor.seleccionando;
  const bloqueado = editor.popupSalida !== null || editor.bloquearMouseHastaSoltar;
  const visible = seleccionActiva && onScreen && !arrastrando && !bloqueado;
  editor.controlesSeleccion.setVisible(visible);
  if (!visible) {
    editor.controlesSeleccion.getData("ocultarTooltip")();
    for (const boton of editor.botonesTransformacion) {
      boton.setData("hover", false);
      boton.disableInteractive();
    }
    return;
  }
  const right = camera.x + camera.width - 32;
  const bottom = camera.y + camera.height - 64;
  let x = last.x + 6;
  if (x > right) x = first.x - 34;
  x = Phaser.Math.Clamp(x, camera.x + 4, right);
  const y = Phaser.Math.Clamp(first.y, camera.y + 4, bottom);
  editor.controlesSeleccion.setPosition(Math.round(x), Math.round(y));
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
