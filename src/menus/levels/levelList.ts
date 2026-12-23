// levelList.ts - Shows user levels and the actions available for each one.

import { COLORES, colorTexto } from "../../ux-ui/colores.ts";
import Phaser from "phaser";
import { spanish } from "../../core/ajustes.ts";
import { obtenerNiveles, obtenerNivel, eliminarNivel, duplicarNivel } from "../../levels/niveles.ts";
import { NORMAL, VERDE, ROJO } from "../../ux-ui/interfazDemo.ts";
import { mostrarConfirmacion } from "../../ux-ui/popup.ts";
import { TransitionScene } from "../../core/transitionScene.ts";
import type { LevelsScene } from "./levelsscene.ts";

/////////////////
// SEARCH TEXT //
/////////////////

// Trims the query and ignores case.
function normalizarBusqueda(texto: string) {
  texto = texto.trim();
  texto = texto.toLowerCase();
  return texto;
}

////////////////
// ROW ACTION //
////////////////

// Tracks row buttons for the next redraw.
function botonLista(escena: LevelsScene, x: number, y: number, ancho: number, texto: string, accion: () => void, color = NORMAL) {
  const cantidadAnterior = escena.children.list.length;
  escena.boton(x, y, ancho, texto, accion, color);

  for (let i = cantidadAnterior; i < escena.children.list.length; i++) {
    escena.objetosLista.push(escena.children.list[i]);
  }
}

//////////////////////
// NAVIGATION STATE //
//////////////////////

// Enables or dims a list button.
function activarBoton(boton: Phaser.GameObjects.Rectangle | null, activo: boolean) {
  if (boton === null) {
    return;
  }

  if (activo) {
    boton.setInteractive({ useHandCursor: true });
    boton.setFillStyle(NORMAL);
    boton.setAlpha(1);
  } else {
    boton.disableInteractive();
    boton.setFillStyle(NORMAL);
    boton.setAlpha(0.35);
    boton.emit("ocultarTooltip");
  }
}

///////////////////////
// EDITOR LEVEL LIST //
///////////////////////

// Filters drafts and draws the current page.
export function mostrarNiveles(escena: LevelsScene) {
  if (escena.exportacionAbierta) {
    return;
  }

  for (let i = 0; i < escena.objetosLista.length; i++) {
    const objeto = escena.objetosLista[i];

    if (objeto.scene) {
      objeto.disableInteractive();
      objeto.destroy();
    }
  }

  escena.objetosLista = [];

  let niveles = obtenerNiveles();
  const consulta = normalizarBusqueda(escena.busqueda);

  if (consulta !== "") {
    const encontrados = [];

    for (let i = 0; i < niveles.length; i++) {
      const nivel = niveles[i];
      const nombre = normalizarBusqueda(nivel.nombre);

      if (nombre.indexOf(consulta) !== -1) {
        encontrados.push(nivel);
      }
    }

    niveles = encontrados;
  }

  let totalPaginas = Math.ceil(niveles.length / escena.nivelesPorPagina);

  if (totalPaginas === 0) {
    totalPaginas = 1;
  }

  if (escena.paginaActual < 0) {
    escena.paginaActual = 0;
  }

  if (escena.paginaActual >= totalPaginas) {
    escena.paginaActual = totalPaginas - 1;
  }

  const inicio = escena.paginaActual * escena.nivelesPorPagina;
  let fin = inicio + escena.nivelesPorPagina;

  if (fin > niveles.length) {
    fin = niveles.length;
  }

  let y = 345 - (escena.nivelesPorPagina - 1) * 64 / 2;

  for (let i = inicio; i < fin; i++) {
    const nivel = niveles[i];

    const nombre = escena.add.text(80, y, nivel.nombre, {
      padding: { top: 6, bottom: 6 },
      fontFamily: "Fuente",
      fontSize: "18px",
      color: colorTexto(COLORES.blanco)
    });

    nombre.setOrigin(0, 0.5);
    nombre.setInteractive({ useHandCursor: true });
    ajustarNombreVisible(nombre, nivel.nombre);

    nombre.on("pointerover", () => {
      nombre.setColor(colorTexto(COLORES.amarillo));
    });

    nombre.on("pointerout", () => {
      nombre.setColor(colorTexto(COLORES.blanco));
    });

    nombre.on("pointerdown", () => {
      const actual = obtenerNivel(nivel.id);

      if (actual === undefined || actual === null) {
        return;
      }

      escena.editarNombre(nivel.id, actual.nombre, nombre);
    });

    escena.objetosLista.push(nombre);

    botonLista(escena, 390, y, 90, escena.textoOpciones[9][spanish], async () => {
      await escena.cerrarNombre(true);

      const transition = escena.scene.get("transition") as TransitionScene;
      transition.changeScene(escena.sys.settings.key, "editor", {
        nivelId: nivel.id
      });
    }, VERDE);

    botonLista(escena, 490, y, 90, escena.textoOpciones[10][spanish], async () => {
      await escena.cerrarNombre(true);

      const transition = escena.scene.get("transition") as TransitionScene;
      transition.changeScene(escena.sys.settings.key, "game", {
        nivelId: nivel.id,
        testeando: true,
        escenaAnterior: escena.sys.settings.key
      }, true);
    }, COLORES.amarillo);

    botonLista(escena, 590, y, 90, escena.textoOpciones[11][spanish], async () => {
      await escena.cerrarNombre(true);

      try {
        await duplicarNivel(nivel.id);
        mostrarNiveles(escena);
      } catch (error) {
        window.alert(escena.textoOpciones[12][spanish] + String(error));
      }
    }, COLORES.violeta);

    botonLista(escena, 690, y, 90, escena.textoOpciones[13][spanish], async () => {
      await escena.cerrarNombre(true);

      mostrarConfirmacion(
        escena,
        escena.textoOpciones[14][spanish],
        '"' + nivel.nombre + escena.textoOpciones[15][spanish],
        escena.textoOpciones[13][spanish],
        ROJO,
        async () => {
          try {
            await eliminarNivel(nivel.id);
            mostrarNiveles(escena);
          } catch (error) {
            window.alert(escena.textoOpciones[16][spanish] + String(error));
          }
        }
      );
    }, ROJO);

    if (i < fin - 1) {
      const linea = escena.add.rectangle(400, y + 34, 680, 2, COLORES.separador);
      escena.objetosLista.push(linea);
    }

    y = y + 64;
  }

  if (niveles.length === 0) {
    const mensaje = escena.add.text(400, 345, escena.textoOpciones[17][spanish], {
      padding: { top: 6, bottom: 6 },
      fontFamily: "Fuente",
      fontSize: "16px",
      color: colorTexto(COLORES.blanco)
    });

    mensaje.setOrigin(0.5);
    escena.objetosLista.push(mensaje);
  }

  if (escena.textoPagina !== null) {
    escena.textoPagina.setText(escena.textoOpciones[18][spanish] + (escena.paginaActual + 1) + " / " + totalPaginas);
  }

  activarBoton(escena.botonAnterior, escena.paginaActual > 0);
  activarBoton(escena.botonSiguiente, escena.paginaActual < totalPaginas - 1);
}

/////////////////
// FIT A TITLE //
/////////////////

function ajustarNombreVisible(texto: Phaser.GameObjects.Text, completo: string) {
  texto.setText(completo);
  let visible = completo;

  while (texto.width > 250 && visible.length > 0) {
    visible = visible.substring(0, visible.length - 1);
    texto.setText(visible + "...");
  }
}
