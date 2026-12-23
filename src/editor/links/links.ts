// links.ts - Creates, reverses and deletes links in the editor.

import type Phaser from "phaser";
import type { EditorScene } from "../editorscene.ts";
import { hayPortalEn, hayPlacaEn } from "../board/editorTerrain.ts";
import { saveIfChanged } from "../editorHistory.ts";
import { buscarParejaPortal } from "../board/portals.ts";
import {
  existeLink,
  hayReceptorEn,
  hayEmisorEn,
  hayDestinoDeLinkEn,
  hayActivadorEn,
  esLinkDirecto,
  esLinkDePlaca,
  buscarLinkDePortal,
  puedeCrearLink
} from "./linkRules.ts";
import { ocultarTooltipLink } from "./linkHover.ts";
import { dibujarLinks, actualizarVistaLink, actualizarLinks } from "./linkRender.ts";

/////////////////////
// INVERT A SIGNAL //
/////////////////////

// Toggles NOT for the device or portal pair.
export function alternarNotLink(editor: EditorScene, indice: number): void {
  const link = editor.links[indice];
  if (!link || !esLinkDePlaca(editor, link)) {
    return;
  }
  saveIfChanged(editor);
  const nuevoValor = link[4] === 1 ? 0 : 1;
  link[4] = nuevoValor;
  let placaX = link[0], placaY = link[1];
  let destinoX = link[2], destinoY = link[3];
  if (!esLinkDirecto(editor, link) && hayPortalEn(editor, placaX, placaY)) {
    [placaX, placaY, destinoX, destinoY] = [destinoX, destinoY, placaX, placaY];
  }
  const pareja = hayPortalEn(editor, destinoX, destinoY) ? buscarParejaPortal(editor, destinoX, destinoY) : undefined;
  if (pareja) {
    for (const otro of editor.links) {
      if ((otro[0] === placaX && otro[1] === placaY && otro[2] === pareja[0] && otro[3] === pareja[1]) ||
        (otro[2] === placaX && otro[3] === placaY && otro[0] === pareja[0] && otro[1] === pareja[1])) {
        otro[4] = nuevoValor;
      }
    }
  }
  dibujarLinks(editor);
  saveIfChanged(editor);
  editor.actualizarInterfaz();
}

////////////////////////
// START A CONNECTION //
////////////////////////

// Remembers the first endpoint.
export function iniciarLink(editor: EditorScene, _mouse: Phaser.Input.Pointer): void {
  if (
    !hayPortalEn(editor, editor.mouseX, editor.mouseY) &&
    !hayPlacaEn(editor, editor.mouseX, editor.mouseY) &&
    !hayReceptorEn(editor, editor.mouseX, editor.mouseY) &&
    !hayEmisorEn(editor, editor.mouseX, editor.mouseY)
  ) {
    reiniciarClickLink(editor);
    return;
  }

  editor.linkInicioX = editor.mouseX;
  editor.linkInicioY = editor.mouseY;
  editor.linkSeArrastro = false;

  actualizarVistaLink(editor);
}

/////////////////////////
// CANCEL A CONNECTION //
/////////////////////////

export function cancelarLinkTemporal(editor: EditorScene): void {
  editor.linkInicioX = -1;
  editor.linkInicioY = -1;
  editor.linkSeArrastro = false;
  editor.graficosLinkTemporal.clear();
}

///////////////////////
// RESET LINK CLICKS //
///////////////////////

export function reiniciarClickLink(editor: EditorScene): void {
  editor.ultimoClickLinkX = -1;
  editor.ultimoClickLinkY = -1;
  editor.tiempoUltimoClickLink = 0;
}

///////////////////////
// CLEAR AN ENDPOINT //
///////////////////////

// Double-clicking an endpoint removes its links.
function borrarLinksDelExtremo(editor: EditorScene, x: number, y: number): void {
  saveIfChanged(editor);
  cancelarLinkTemporal(editor);
  reiniciarClickLink(editor);
  editor.links = editor.links.filter(link => !((link[0] === x && link[1] === y) || (link[2] === x && link[3] === y)));
  actualizarLinks(editor);
  saveIfChanged(editor);
  editor.actualizarInterfaz();
  ocultarTooltipLink(editor);
}

///////////////////
// DELETE A LINK //
///////////////////

// Removes the matching link on the partner too.
export function borrarLink(editor: EditorScene, indice: number): void {
  const link = editor.links[indice];
  if (!link) {
    return;
  }
  saveIfChanged(editor);
  cancelarLinkTemporal(editor);
  reiniciarClickLink(editor);
  let pareja: number[] | undefined;
  if (esLinkDePlaca(editor, link) && !esLinkDirecto(editor, link)) {
    pareja = buscarParejaPortal(editor, link[2], link[3]);
  }
  editor.links = editor.links.filter((otro, i) => {
    if (i === indice) {
      return false;
    }
    return !pareja || otro[0] !== link[0] || otro[1] !== link[1] ||
      !((otro[2] === link[2] && otro[3] === link[3]) || (otro[2] === pareja[0] && otro[3] === pareja[1]));
  });
  actualizarLinks(editor);
  saveIfChanged(editor);
  editor.actualizarInterfaz();
  ocultarTooltipLink(editor);
}

/////////////////////////
// FINISH A CONNECTION //
/////////////////////////

// Pairs portals or connects a source to a target.
export function terminarLink(editor: EditorScene): void {
  if (editor.linkInicioX === -1 || editor.linkInicioY === -1) {
    return;
  }
  const inicioX = editor.linkInicioX, inicioY = editor.linkInicioY;
  if (editor.mouseX === inicioX && editor.mouseY === inicioY) {
    const arrastrado = editor.linkSeArrastro;
    cancelarLinkTemporal(editor);
    if (arrastrado) {
      reiniciarClickLink(editor);
      return;
    }
    const ahora = editor.time.now;
    if (editor.ultimoClickLinkX === inicioX && editor.ultimoClickLinkY === inicioY && ahora - editor.tiempoUltimoClickLink < 300) {
      borrarLinksDelExtremo(editor, inicioX, inicioY);
    } else {
      editor.ultimoClickLinkX = inicioX;
      editor.ultimoClickLinkY = inicioY;
      editor.tiempoUltimoClickLink = ahora;
    }
    return;
  }
  reiniciarClickLink(editor);
  if (
    editor.mouseX !== -1 && editor.mouseY !== -1 &&
    puedeCrearLink(editor, inicioX, inicioY, editor.mouseX, editor.mouseY)
  ) {
    const placaInicio = hayActivadorEn(editor, inicioX, inicioY);
    const placaFinal = hayActivadorEn(editor, editor.mouseX, editor.mouseY);

    if (!placaInicio && !placaFinal &&
      hayPortalEn(editor, inicioX, inicioY) &&
      hayPortalEn(editor, editor.mouseX, editor.mouseY)) {
      const linkInicio = buscarLinkDePortal(editor, inicioX, inicioY);
      const linkFinal = buscarLinkDePortal(editor, editor.mouseX, editor.mouseY);

      if (linkInicio !== -1 && linkFinal !== -1 && linkInicio !== linkFinal) {
        const mayor = Math.max(linkInicio, linkFinal);
        const menor = Math.min(linkInicio, linkFinal);
        editor.links.splice(mayor, 1);
        editor.links.splice(menor, 1);
      } else if (linkInicio !== -1) {
        editor.links.splice(linkInicio, 1);
      } else if (linkFinal !== -1) {
        editor.links.splice(linkFinal, 1);
      }
      if (!existeLink(editor, inicioX, inicioY, editor.mouseX, editor.mouseY)) {
        editor.links.push([inicioX, inicioY, editor.mouseX, editor.mouseY, 0]);
      }
    } else {
      let placaX = inicioX, placaY = inicioY;
      let destinoX = editor.mouseX, destinoY = editor.mouseY;
      if (!hayActivadorEn(editor, placaX, placaY) || !hayDestinoDeLinkEn(editor, destinoX, destinoY)) {
        [placaX, placaY, destinoX, destinoY] = [destinoX, destinoY, placaX, placaY];
      }
      if (!existeLink(editor, placaX, placaY, destinoX, destinoY)) {
        editor.links.push([placaX, placaY, destinoX, destinoY, 0]);
      }
    }
  }
  cancelarLinkTemporal(editor);
  actualizarLinks(editor);
}
