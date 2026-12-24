// editorSetup.ts - Sets up the board, binds controls and updates the editor.

import { COLORES } from "../ux-ui/colores.ts";
import type { EditorScene } from "./editorscene.ts";
import { quitarSeleccion } from "./selection/selection.ts";
import { crearControlesSeleccion, actualizarControlesSeleccion } from "./selection/controls.ts";
import { ocultarVistaPegado, restaurarTilesVistaPegado } from "./selection/preview.ts";
import { hayCambiosSinGuardar } from "./editorHistory.ts";
import { crearFondoPanel } from "./ui/editorUI.ts";
import { crearInterfaz } from "./ui/tools.ts";
import { crearHotbar } from "./ui/hotbar.ts";
import { actualizarHotbar, configurarZonaHotbar, crearTexturasParedes } from "./ui/tileIcons.ts";
import { cancelarLinkTemporal, reiniciarClickLink } from "./links/links.ts";
import { ocultarTooltipLink, actualizarTooltipLink, crearGraficosLink } from "./links/linkHover.ts";
import { actualizarVistaLink, actualizarLinks } from "./links/linkRender.ts";
import { crearTooltipTile } from "./ui/tooltips.ts";
import { actualizarRelieves, actualizarProfundidad } from "./render/editorRender.ts";
import { crearVista, ajustarVista, desplazarBorde } from "./ui/editorView.ts";
import { crearEncabezado } from "./ui/header.ts";
import { registrarMovimiento, registrarClick } from "./input/pointer.ts";
import { registrarTeclado } from "./input/keyboard.ts";
import { crearCapas, cargarTablero } from "./board/layers.ts";

//////////////////
// EDITOR RESET //
//////////////////

// Clears tool state and edit history.
export function iniciarEditor(editor: EditorScene, data: { nivelId?: string } = {}): void {
  if (data.nivelId !== undefined) {
    editor.nivelId = data.nivelId;
  } else {
    editor.nivelId = null;
  }

  editor.boardDirty = true;
  editor.darkLayer = undefined;
  editor.hoverGrupo = [];
  editor.ocultasGrupo = [];
  editor.vistaTerrenoPegado = [];
  editor.casillasBorradas = [];
  editor.estadoGuardado = null;
  editor.popupSalida = null;
  editor.bloquearMouseHastaSoltar = false;
  editor.puedeGuardarAnterior = false;
  editor.nivelValidoAnterior = false;

  editor.bordeTooltipTile = null;

  editor.undoHistory = [];
  editor.redoHistory = [];
  editor.links = [];
  editor.textoLink = null;
  editor.ayudaLink = null;
  editor.bordeTooltipLink = null;
  editor.botonesInterfaz = [];
  editor.imagenesProfundidad = [];
  editor.spritesPortales = [];
  editor.hoverPortal = null;
  editor.botonTest = null;
  editor.textoEstado = null;
  editor.textoTile = null;
  editor.zonaTooltipTile = null;
  editor.objetosSubHotbar = [];
  editor.subHotbarAbierta = -1;

  editor.haySeleccion = false;
  editor.seleccionando = false;
  editor.arrastrandoSeleccion = false;
  editor.posibleArrastreSeleccion = false;
  editor.arrastreOffsetX = 0;
  editor.arrastreOffsetY = 0;
  editor.transformacionesArrastre = [];
  editor.centroSeleccion = null;
  editor.centroAntesArrastre = null;
  editor.controlesSeleccion = null;
  editor.botonesTransformacion = [];
  editor.controlSeleccionPulsado = null;
  editor.punteroArrastre = null;
  editor.portapapelesArrastre = null;
  editor.portapapelesPortalesArrastre = null;

  editor.tilesOcultasVistaPegado = [];
  editor.portalesOcultosVistaPegado = [];
  editor.placasOcultasVistaPegado = [];
  editor.tileOcultaHover = null;
  editor.portalOcultoHover = null;

  editor.linkInicioX = -1;
  editor.linkInicioY = -1;
  editor.linkSeArrastro = false;
  reiniciarClickLink(editor);
  editor.mouseX = -1;
  editor.mouseY = -1;

  editor.capaRelievePortales = null;
  editor.capaRelievePortalesPegado = null;
}

//////////////////
// EDITOR FRAME //
//////////////////

// Updates previews, links and buttons.
export function actualizarEditor(editor: EditorScene): void {
  actualizarControlesSeleccion(editor);
  if (editor.popupSalida !== null) {
    ocultarTooltipLink(editor);
    if (editor.popupSalida.scene !== undefined) {
      return;
    }

    editor.popupSalida = null;
    editor.actualizarInterfaz();
  }

  desplazarBorde(editor);
  actualizarLinks(editor);

  if (editor.boardDirty) {
    const valido = editor.nivelValido();
    const puedeGuardar = valido && hayCambiosSinGuardar(editor);
    if (valido !== editor.nivelValidoAnterior || puedeGuardar !== editor.puedeGuardarAnterior) {
      editor.actualizarInterfaz();
    }
  }

  if (
    editor.herramienta !== editor.selectTool &&
    editor.rectanguloSeleccion.visible
  ) {
    quitarSeleccion(editor);
  }

  if (
    editor.herramienta !== editor.pasteTool &&
    editor.arrastrandoSeleccion === false &&
    editor.vistaPegado.visible
  ) {
    ocultarVistaPegado(editor);
  }

  if (editor.boardDirty) {
    actualizarRelieves(editor);
    actualizarProfundidad(editor);
    editor.boardDirty = false;
  }

  if (
    editor.herramienta !== editor.linkTool &&
    editor.linkInicioX !== -1
  ) {
    cancelarLinkTemporal(editor);
  }

  actualizarVistaLink(editor);
  actualizarTooltipLink(editor);
}

////////////////////
// EDITOR STARTUP //
////////////////////

// Builds the editor and binds its controls.
export function crearEditor(editor: EditorScene): void {
  crearEncabezado(editor);
  registrarMovimiento(editor);
  if (!crearCapas(editor)) return;
  crearGraficosLink(editor);
  cargarTablero(editor);

  editor.rectanguloSeleccion = editor.add.rectangle(
    0,
    0,
    1,
    1,
    COLORES.verde,
    0.25
  );

  editor.view.onBoard(editor.rectanguloSeleccion);
  editor.rectanguloSeleccion.setOrigin(0, 0);
  editor.rectanguloSeleccion.setStrokeStyle(2, COLORES.verdeHover, 1);
  editor.rectanguloSeleccion.setDepth(6);
  editor.rectanguloSeleccion.setVisible(false);

  registrarTeclado(editor);

  editor.vistaPegado = editor.add.rectangle(0, 0, 1, 1);
  editor.view.onBoard(editor.vistaPegado);
  editor.vistaPegado.setOrigin(0);
  editor.vistaPegado.setFillStyle(COLORES.blanco, 0.25);
  editor.vistaPegado.setStrokeStyle(2, COLORES.blanco);
  editor.vistaPegado.setVisible(false);

  editor.capaVistaPegado.setVisible(false);
  editor.capaVistaPlacasPegado.setVisible(false);
  editor.capaVistaPortalesPegado.setVisible(false);
  restaurarTilesVistaPegado(editor);

  editor.vistaPegado.setDepth(10);

  if (editor.estadoGuardado === null) {
    editor.estadoGuardado = editor.getEditorState();
  }

  crearInterfaz(editor);
  crearTexturasParedes(editor);
  crearHotbar(editor);
  crearControlesSeleccion(editor);
  crearVista(editor);
  ajustarVista(editor);
  registrarClick(editor);

  crearTooltipTile(editor);

  crearFondoPanel(editor, [
    editor.botonSeleccionar,
    editor.botonDeseleccionar,
    editor.botonPortal,
    editor.botonLink,
    editor.botonCopiar,
    editor.botonPegar,
    editor.botonBorrar,
    editor.botonUndo,
    editor.botonRedo
  ]);

  editor.clickEnHotbar = false;

  for (let i = 0; i < editor.casillasHotbar.length; i++) {
    configurarZonaHotbar(
      editor,
      editor.casillasHotbar[i],
      () => editor.herramienta === editor.tilesHotbar[i]
    );
  }

  configurarZonaHotbar(editor, editor.botonBorrar);

  editor.herramienta = editor.sinHerramienta;
  editor.actualizarInterfaz();
  actualizarHotbar(editor);

  editor.lastState = editor.getEditorState();

  actualizarRelieves(editor);
  actualizarProfundidad(editor);
  editor.boardDirty = false;
}
