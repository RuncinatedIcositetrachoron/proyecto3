// tools.ts - Creates the selection, editing, link and history buttons.

import { spanish } from "../../core/ajustes.ts";
import { crearBoton } from "../../ux-ui/botones.ts";
import type { EditorScene } from "../editorscene.ts";
import { quitarSeleccion } from "../selection/selection.ts";
import { copiarSeleccion } from "../selection/clipboard.ts";
import { actualizarVistaPegado, ocultarVistaPegado } from "../selection/preview.ts";
import { undo, redo } from "../editorHistory.ts";
import { borrarOGoma } from "./hotbar.ts";
import { actualizarHotbar } from "./tileIcons.ts";
import { cancelarLinkTemporal } from "../links/links.ts";

///////////////////
// EDITING TOOLS //
///////////////////

// Builds the side panel of editor tools.
export function crearInterfaz(editor: EditorScene): void {
  const altoBoton = 40;
  const cantidadFilas = 9;
  const derecha = editor.scale.width - editor.margenPanel;
  const izquierda = derecha - editor.anchoPanelHerramientas;
  const x = (izquierda + derecha) / 2;
  const ancho = editor.anchoPanelHerramientas - editor.margenPanel * 2;
  const arriba = editor.arribaPaneles + editor.margenPanel;
  const abajo = editor.scale.height - editor.margenPanel * 2;
  const separacion = (abajo - arriba - altoBoton) / (cantidadFilas - 1);
  let y = arriba + altoBoton / 2;

  editor.botonSeleccionar = crearBoton(
    editor,
    x,
    y,
    ancho,
    editor.textoOpciones[15][spanish],
    () => {
      if (editor.herramienta === editor.selectTool) {
        editor.herramienta = editor.sinHerramienta;
      } else {
        editor.herramienta = editor.selectTool;
        ocultarVistaPegado(editor);
      }

      editor.actualizarInterfaz();
      actualizarHotbar(editor);
    }
  );

  y += separacion;

  editor.botonDeseleccionar = crearBoton(
    editor,
    x,
    y,
    ancho,
    editor.textoOpciones[16][spanish],
    () => quitarSeleccion(editor)
  );

  y += separacion;

  editor.botonCopiar = crearBoton(
    editor,
    x,
    y,
    ancho,
    editor.textoOpciones[17][spanish],
    () => {
      copiarSeleccion(editor);
      editor.actualizarInterfaz();
    }
  );

  y += separacion;

  editor.botonPegar = crearBoton(
    editor,
    x,
    y,
    ancho,
    editor.textoOpciones[18][spanish],
    () => {
      if (editor.herramienta === editor.pasteTool) {
        editor.herramienta = editor.sinHerramienta;
        ocultarVistaPegado(editor);
      } else {
        editor.herramienta = editor.pasteTool;
        actualizarVistaPegado(editor);
      }

      editor.actualizarInterfaz();
      actualizarHotbar(editor);
    }
  );

  y += separacion;

  editor.botonBorrar = crearBoton(
    editor,
    x,
    y,
    ancho,
    editor.textoOpciones[19][spanish],
    () => borrarOGoma(editor)
  );

  y += separacion;

  editor.botonPortal = crearBoton(
    editor,
    x,
    y,
    ancho,
    editor.textoOpciones[20][spanish],
    () => {
      if (editor.herramienta === editor.portalTool) {
        editor.herramienta = editor.sinHerramienta;
      } else {
        editor.herramienta = editor.portalTool;
        cancelarLinkTemporal(editor);
        ocultarVistaPegado(editor);
        quitarSeleccion(editor);
      }

      editor.actualizarInterfaz();
      actualizarHotbar(editor);
    }
  );

  y += separacion;

  editor.botonLink = crearBoton(
    editor,
    x,
    y,
    ancho,
    editor.textoOpciones[21][spanish],
    () => {
      if (editor.herramienta === editor.linkTool) {
        editor.herramienta = editor.sinHerramienta;
        cancelarLinkTemporal(editor);
      } else {
        editor.herramienta = editor.linkTool;
        ocultarVistaPegado(editor);
        quitarSeleccion(editor);
      }

      editor.actualizarInterfaz();
      actualizarHotbar(editor);
    }
  );

  y += separacion;

  editor.botonUndo = crearBoton(
    editor,
    x,
    y,
    ancho,
    editor.textoOpciones[22][spanish],
    () => undo(editor)
  );

  y += separacion;

  editor.botonRedo = crearBoton(
    editor,
    x,
    y,
    ancho,
    editor.textoOpciones[23][spanish],
    () => redo(editor)
  );

  editor.botonSeleccionar.setData("atajo", "S");
  editor.botonDeseleccionar.setData("atajo", "Esc");
  editor.botonPortal.setData("atajo", "P");
  editor.botonLink.setData("atajo", "L");
  editor.botonCopiar.setData("atajo", "Ctrl/Cmd + C");
  editor.botonPegar.setData("atajo", "Ctrl/Cmd + V");
  editor.botonBorrar.setData("atajo", "Delete / Backspace");
  editor.botonUndo.setData("atajo", "Ctrl/Cmd + Z");
  editor.botonRedo.setData("atajo", "Ctrl/Cmd + Y");

  editor.botonesInterfaz = [
    editor.botonSeleccionar,
    editor.botonDeseleccionar,
    editor.botonPortal,
    editor.botonLink,
    editor.botonCopiar,
    editor.botonPegar,
    editor.botonBorrar,
    editor.botonUndo,
    editor.botonRedo,
    editor.botonGuardar,
    editor.botonVolver
  ];

  if (editor.botonTest !== null) {
    editor.botonesInterfaz.push(editor.botonTest);
  }

  for (let i = 0; i < editor.botonesInterfaz.length; i++) {
    const boton = editor.botonesInterfaz[i];

    boton.setData("hoverInterfaz", false);

    boton.on("pointerover", () => {
      boton.setData("hoverInterfaz", true);
      editor.actualizarInterfaz();
    });

    boton.on("pointerout", () => {
      boton.setData("hoverInterfaz", false);
      editor.actualizarInterfaz();
    });
  }

  editor.actualizarInterfaz();
}
