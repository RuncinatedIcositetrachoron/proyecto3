// pointer.ts - Handles clicks and drags on the board.

import type Phaser from "phaser";
import type { EditorScene } from "../editorscene.ts";
import { updateHoveredCell } from "../render/hover.ts";
import { usarHerramienta, borrarSeleccion } from "../board/editTiles.ts";
import {
  iniciarSeleccion,
  quitarSeleccion,
  actualizarSeleccion,
  ubicarSeleccion
} from "../selection/selection.ts";
import {
  mouseDentroSeleccion,
  obtenerInicioPegado,
  obtenerLinksTransformados
} from "../selection/geometry.ts";
import { pegarSeleccion, copiarSeleccion } from "../selection/clipboard.ts";
import { usarPortal } from "../board/portals.ts";
import {
  alternarNotLink,
  iniciarLink,
  reiniciarClickLink,
  borrarLink,
  terminarLink
} from "../links/links.ts";
import { buscarLinkEnPunto } from "../links/linkHover.ts";
import { cerrarSubHotbar } from "../ui/hotbar.ts";
import { actualizarVistaPegado, puedePegarSeleccion, ocultarVistaPegado } from "../selection/preview.ts";
import { saveIfChanged } from "../editorHistory.ts";
import { actualizarHotbar } from "../ui/tileIcons.ts";
import { actualizarVistaLink, actualizarLinks } from "../links/linkRender.ts";
import { seleccionCompleta } from "../board/groups.ts";

///////////////////
// POINTER PRESS //
///////////////////

// Listens for clicks and cancelled drags.
export function registrarClick(editor: EditorScene): void {
  editor.input.on("pointerupoutside", () => {
    editor.bloquearMouseHastaSoltar = false;
    editor.clickEnHotbar = false;
    editor.controlSeleccionPulsado = null;
  });

  editor.input.on("pointerdown", (mouse: Phaser.Input.Pointer) => {
    if (editor.view.dragging) return;
    editor.casillasBorradas = [];
    if (editor.popupSalida !== null || editor.bloquearMouseHastaSoltar) {
      return;
    }
    if (editor.punteroArrastre !== null && editor.punteroArrastre !== mouse.id) {
      return;
    }

    cerrarSubHotbar(editor);
    editor.clickEnHotbar = false;

    if (mouse.button !== 0) {
      return;
    }

    editor.clickEnHotbar = false;
    updateHoveredCell(editor, mouse.worldX, mouse.worldY);

    if (editor.mouseX === -1 || editor.mouseY === -1) {
      return;
    }

    if (editor.herramienta === editor.linkTool) {
      quitarSeleccion(editor);
      const indice = buscarLinkEnPunto(editor, mouse.worldX, mouse.worldY);
      if (indice !== -1) {
        borrarLink(editor, indice);
        return;
      }
      iniciarLink(editor, mouse);
      return;
    }

    if (editor.herramienta === editor.portalTool) {
      quitarSeleccion(editor);
      usarPortal(editor, mouse.worldX, mouse.worldY);
      return;
    }

    if (editor.mouseX === -1 || editor.mouseY === -1) {
      return;
    }

    if (
      editor.herramienta === editor.selectTool &&
      mouseDentroSeleccion(editor)
    ) {
      editor.posibleArrastreSeleccion = true;
      editor.arrastreInicioX = editor.mouseX;
      editor.arrastreInicioY = editor.mouseY;
      editor.arrastreOffsetX = editor.mouseX - editor.seleccionIzquierda;
      editor.arrastreOffsetY = editor.mouseY - editor.seleccionArriba;
      editor.punteroArrastre = mouse.id;
      editor.seleccionando = false;
      return;
    }

    if (editor.herramienta === editor.pasteTool) {
      pegarSeleccion(editor);
      return;
    }

    if (editor.herramienta === editor.selectTool) {
      editor.posibleArrastreSeleccion = false;
      editor.arrastreInicioX = -1;
      editor.arrastreInicioY = -1;

      quitarSeleccion(editor);
      iniciarSeleccion(editor);
      return;
    }

    quitarSeleccion(editor);
    usarHerramienta(editor);
  });
}

//////////////////////
// DRAG AND RELEASE //
//////////////////////

// Binds the drag and release handlers.
export function registrarMovimiento(editor: EditorScene): void {
  editor.input.on("pointermove", (mouse: Phaser.Input.Pointer) => {
    if (editor.view.dragging) {
      editor.view.drag(mouse, mouse.rightButtonDown() ? 4 : 0);
      return;
    }
    if (editor.popupSalida !== null || editor.bloquearMouseHastaSoltar || editor.controlSeleccionPulsado === mouse.id) {
      return;
    }
    if (editor.punteroArrastre !== null && editor.punteroArrastre !== mouse.id) {
      return;
    }

    actualizarHotbar(editor);
    updateHoveredCell(editor, mouse.worldX, mouse.worldY);

    if (editor.clickEnHotbar) {
      return;
    }

    if (
      editor.herramienta === editor.linkTool &&
      editor.linkInicioX !== -1
    ) {
      if (editor.mouseX !== editor.linkInicioX || editor.mouseY !== editor.linkInicioY) {
        editor.linkSeArrastro = true;
      }
      actualizarVistaLink(editor);
    }

    if (
      editor.posibleArrastreSeleccion &&
      mouse.leftButtonDown() &&
      editor.mouseX !== -1 &&
      editor.mouseY !== -1 &&
      (
        editor.mouseX !== editor.arrastreInicioX ||
        editor.mouseY !== editor.arrastreInicioY
      )
    ) {
      editor.posibleArrastreSeleccion = false;
      editor.arrastrandoSeleccion = true;
      editor.seleccionando = false;
      editor.portapapelesArrastre = editor.seleccionCopiada;
      editor.portapapelesPortalesArrastre = editor.portalesCopiados;
      editor.centroAntesArrastre = editor.centroSeleccion;
      editor.haySeleccion = false;
      editor.transformacionesArrastre = [];
      editor.rectanguloSeleccion.setVisible(false);
      copiarSeleccion(editor);
      editor.actualizarInterfaz();
    }

    if (
      editor.herramienta === editor.pasteTool ||
      editor.arrastrandoSeleccion
    ) {
      actualizarVistaPegado(editor);
    }

    if (mouse.leftButtonDown()) {
      usarHerramienta(editor);
    }

    if (
      editor.herramienta === editor.selectTool &&
      editor.seleccionando
    ) {
      actualizarSeleccion(editor);
      return;
    }
  });

  editor.input.on("pointerup", (mouse: Phaser.Input.Pointer) => {
    if (editor.view.dragging) {
      if (mouse.button === 2 && !editor.view.dragMoved && editor.herramienta === editor.linkTool) {
        reiniciarClickLink(editor);
        const indice = buscarLinkEnPunto(editor, mouse.x, mouse.y, true);
        if (indice !== -1) alternarNotLink(editor, indice);
      }
      return;
    }
    if (editor.controlSeleccionPulsado === mouse.id) {
      editor.controlSeleccionPulsado = null;
      return;
    }
    if (editor.punteroArrastre !== null && editor.punteroArrastre !== mouse.id) {
      return;
    }
    if (editor.bloquearMouseHastaSoltar) {
      editor.bloquearMouseHastaSoltar = false;
      return;
    }
    if (editor.popupSalida !== null) {
      return;
    }

    if (editor.clickEnHotbar) {
      editor.clickEnHotbar = false;
      return;
    }

    updateHoveredCell(editor, mouse.worldX, mouse.worldY);

    if (editor.herramienta === editor.linkTool) {
      if (mouse.button !== 0) {
        return;
      }
      terminarLink(editor);
      saveIfChanged(editor);
      editor.actualizarInterfaz();
      return;
    }

    saveIfChanged(editor);
    editor.actualizarInterfaz();
    actualizarHotbar(editor);

    if (editor.arrastrandoSeleccion) {
      if (puedePegarSeleccion(editor)) {
        const altoSeleccion = editor.seleccionCopiada.length;
        const anchoSeleccion = editor.seleccionCopiada[0].length;

        const { x: inicioX, y: inicioY } = obtenerInicioPegado(editor);
        const centro = editor.centroSeleccion;
        const links = obtenerLinksTransformados(editor, inicioX, inicioY, editor.transformacionesArrastre, true);

        borrarSeleccion(editor);
        pegarSeleccion(editor, true);
        editor.links.push(...links);
        actualizarLinks(editor);

        ubicarSeleccion(
          editor,
          inicioX,
          inicioY,
          anchoSeleccion,
          altoSeleccion,
          centro
        );

        saveIfChanged(editor);
      } else {
        editor.centroSeleccion = editor.centroAntesArrastre;
      }

      if (editor.portapapelesArrastre !== null) {
        editor.seleccionCopiada = editor.portapapelesArrastre;
        editor.portapapelesArrastre = null;
      }

      if (editor.portapapelesPortalesArrastre !== null) {
        editor.portalesCopiados = editor.portapapelesPortalesArrastre;
        editor.portapapelesPortalesArrastre = null;
      }

      editor.arrastrandoSeleccion = false;
      editor.posibleArrastreSeleccion = false;
      editor.arrastreInicioX = -1;
      editor.arrastreInicioY = -1;
      editor.arrastreOffsetX = 0;
      editor.arrastreOffsetY = 0;
      editor.transformacionesArrastre = [];
      editor.centroAntesArrastre = null;
      editor.punteroArrastre = null;

      ocultarVistaPegado(editor);

      editor.haySeleccion = true;
      editor.rectanguloSeleccion.setVisible(true);
      editor.actualizarInterfaz();
      return;
    }

    if (editor.posibleArrastreSeleccion) {
      const columna = editor.arrastreInicioX;
      const fila = editor.arrastreInicioY;

      editor.posibleArrastreSeleccion = false;
      editor.arrastreInicioX = -1;
      editor.arrastreInicioY = -1;
      editor.punteroArrastre = null;

      quitarSeleccion(editor);
      ubicarSeleccion(editor, columna, fila, 1, 1);
      return;
    }

    if (editor.seleccionando) {
      actualizarSeleccion(editor);
      editor.seleccionando = false;

      if (seleccionCompleta(editor) === false) {
        quitarSeleccion(editor);
        return;
      }

      editor.haySeleccion = true;
      editor.actualizarInterfaz();
    }
  });
}
