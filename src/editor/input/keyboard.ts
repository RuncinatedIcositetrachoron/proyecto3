// keyboard.ts - Binds keyboard shortcuts in the editor.

import Phaser from "phaser";
import type { EditorScene } from "../editorscene.ts";
import { quitarSeleccion } from "../selection/selection.ts";
import { copiarSeleccion } from "../selection/clipboard.ts";
import { rotarSeleccion } from "../selection/controls.ts";
import { actualizarVistaPegado, ocultarVistaPegado } from "../selection/preview.ts";
import { undo, redo } from "../editorHistory.ts";
import { borrarOGoma, seleccionarHotbar, cambiarVarianteHotbar } from "../ui/hotbar.ts";
import { actualizarHotbar } from "../ui/tileIcons.ts";

/////////////////////
// KEYBOARD EVENTS //
/////////////////////

// Binds shortcuts until the editor closes.
export function registrarTeclado(editor: EditorScene): void {
  const alTeclado = (evento: KeyboardEvent) => {
    if (editor.popupSalida !== null) {
      if (evento.key === "Escape") {
        evento.preventDefault();
      }

      return;
    }

    const tecla = evento.key.toLowerCase();
    const control = evento.ctrlKey || evento.metaKey;

    if (!control && !evento.altKey && (tecla === "r" || tecla === "f")) {
      evento.preventDefault();
      if (!evento.repeat) {
        const transformacion = tecla === "f" ? (evento.shiftKey ? "voltearVertical" : "voltear") :
          (evento.shiftKey ? "antihorario" : "horario");
        rotarSeleccion(editor, transformacion);
      }
      return;
    }

    if (control && evento.altKey === false && tecla === "s") {
      evento.preventDefault();

      if (evento.repeat === false) {
        editor.guardarNivelActual();
      }

      return;
    }

    if (
      control && evento.altKey === false &&
      (tecla === "enter")
    ) {
      evento.preventDefault();

      if (evento.repeat === false) {
        editor.testearNivel();
      }

      return;
    }

    if (control === false && evento.altKey === false) {
      for (let i = 0; i < editor.tilesHotbar.length; i++) {
        const atajo = String((i + 1) % 10);

        if (tecla === atajo) {
          evento.preventDefault();

          if (evento.repeat === false) {
            seleccionarHotbar(editor, i);
          }

          return;
        }
      }

      if (tecla === "q" || tecla === "e") {
        evento.preventDefault();

        if (evento.repeat === false) {
          let direccion = 1;

          if (tecla === "q") {
            direccion = -1;
          }

          cambiarVarianteHotbar(editor, direccion);
        }

        return;
      }
    }

    if (control && tecla === "c") {
      evento.preventDefault();

      if (editor.haySeleccion) {
        copiarSeleccion(editor);
      }
    }

    if (control && tecla === "v") {
      evento.preventDefault();

      if (editor.seleccionCopiada.length === 0) {
        return;
      }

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

    if (control === false && evento.altKey === false && tecla === "s") {
      if (editor.herramienta === editor.selectTool) {
        editor.herramienta = editor.sinHerramienta;
      } else {
        editor.herramienta = editor.selectTool;
        ocultarVistaPegado(editor);
      }

      editor.actualizarInterfaz();
      actualizarHotbar(editor);
    }

    if (tecla === "delete" || tecla === "backspace") {
      evento.preventDefault();

      if (evento.repeat === false) {
        borrarOGoma(editor);
      }

      return;
    }

    if (tecla === "escape") {
      if (editor.haySeleccion) {
        quitarSeleccion(editor);
      }
    }

    if (control === false && evento.altKey === false && tecla === "l") {
      editor.herramienta = editor.linkTool;
      editor.actualizarInterfaz();
      actualizarHotbar(editor);
    }

    if (control === false && evento.altKey === false && tecla === "p") {
      editor.herramienta = editor.portalTool;
      editor.actualizarInterfaz();
      actualizarHotbar(editor);
    }

    if (control && tecla === "z" && evento.shiftKey === false) {
      evento.preventDefault();
      evento.stopPropagation();
      undo(editor);
    }

    if (
      (control && tecla === "y") ||
      (control && evento.shiftKey && tecla === "z")
    ) {
      evento.preventDefault();
      evento.stopPropagation();
      redo(editor);
    }
  };

  editor.input.keyboard?.on("keydown", alTeclado);

  editor.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    editor.input.keyboard?.off("keydown", alTeclado);
    editor.popupSalida = null;
  });
}
