// accountControls.ts - Creates the sign-in tabs and the button to show the password.

import { COLORES, colorTexto as textoColor, oscurecerColor } from "../../ux-ui/colores.ts";
import type Phaser from "phaser";
import { spanish } from "../../core/ajustes.ts";
import type { UsuariosDemoScene } from "./usuariosDemoScene.ts";

/////////////////
// ACCOUNT TAB //
/////////////////

// Switches between login and registration.
export function crearTab(
  escena: UsuariosDemoScene,
  x: number,
  y: number,
  ancho: number,
  alto: number,
  texto: string,
  color: number,
  colorHover: number,
  activa: boolean,
  accion: () => void
) {
  colorHover = oscurecerColor(color);
  const grafico = escena.add.graphics();

  const izquierda = x - ancho / 2;
  const derecha = x + ancho / 2;
  const arriba = y - alto / 2;
  const abajo = y + alto / 2;

  const dibujar = (colorActual: number) => {
    grafico.clear();
    grafico.fillStyle(colorActual);
    grafico.fillRect(izquierda, arriba, ancho, alto);
    grafico.lineStyle(4, COLORES.panel);
    grafico.beginPath();
    grafico.moveTo(izquierda, abajo);
    grafico.lineTo(izquierda, arriba);
    grafico.lineTo(derecha, arriba);
    grafico.lineTo(derecha, abajo);
    grafico.strokePath();
  };

  dibujar(color);

  const zona = escena.add.zone(x, y, ancho, alto);

  zona.setInteractive({ useHandCursor: true });

  const textoTab = escena.add.text(x, y, texto, {
    padding: { top: 6, bottom: 6 },
    fontFamily: "Fuente",
    fontSize: "16px",
    color: textoColor(COLORES.fondo)
  });

  textoTab.setOrigin(0.5);

  zona.on("pointerover", () => {
    if (!activa) {
      dibujar(colorHover);
    }
  });

  zona.on("pointerout", () => {
    if (!activa) {
      dibujar(color);
    }
  });

  zona.on("pointerdown", () => {
    if (escena.entrando) {
      return;
    }

    if (!activa) {
      accion();
    }
  });
}

/////////////////////////
// PASSWORD VISIBILITY //
/////////////////////////

// Shows or hides the password.
export function crearBotonClave(
  escena: UsuariosDemoScene,
  input: HTMLInputElement,
  x: number,
  y: number,
  etiqueta: string
) {
  const boton = document.createElement("button");
  let visible = false;

  boton.type = "button";
  boton.style.width = "40px";
  boton.style.height = "40px";
  boton.style.padding = "2px";
  boton.style.boxSizing = "border-box";
  boton.style.display = "flex";
  boton.style.alignItems = "center";
  boton.style.justifyContent = "center";
  boton.style.backgroundColor = textoColor(COLORES.fondo);
  boton.style.color = textoColor(COLORES.blanco);
  boton.style.border = "2px solid " + textoColor(COLORES.borde);
  boton.style.cursor = "pointer";

  const icono = document.createElement("span");
  icono.style.display = "block";
  icono.style.width = "32px";
  icono.style.height = "32px";
  icono.style.backgroundImage = 'url("assets/icons.png")';
  icono.style.backgroundSize = "96px 160px";
  icono.style.backgroundPosition = "-64px -96px";
  icono.style.imageRendering = "pixelated";
  icono.style.pointerEvents = "none";
  icono.setAttribute("aria-hidden", "true");
  boton.appendChild(icono);

  const actualizarBoton = () => {
    let accion = escena.textoOpciones[0][spanish] + etiqueta;

    if (visible) {
      accion = escena.textoOpciones[1][spanish] + etiqueta;
    }

    boton.title = accion;
    boton.setAttribute("aria-label", accion);
    boton.setAttribute("aria-pressed", String(visible));
    icono.style.opacity = "0.7";
    icono.style.backgroundPosition = "0px -128px";

    if (visible) {
      icono.style.opacity = "1";
      icono.style.backgroundPosition = "-64px -96px";
    }
  };

  actualizarBoton();

  boton.addEventListener("mouseenter", () => {
    boton.style.color = textoColor(COLORES.amarillo);
    boton.style.borderColor = textoColor(COLORES.amarillo);
  });

  boton.addEventListener("mouseleave", () => {
    boton.style.color = textoColor(COLORES.blanco);
    boton.style.borderColor = textoColor(COLORES.borde);
  });

  boton.addEventListener("mousedown", evento => {
    evento.preventDefault();
  });

  boton.addEventListener("keydown", evento => {
    evento.stopPropagation();
  });

  boton.addEventListener("click", () => {
    if (escena.entrando) {
      return;
    }

    visible = !visible;

    if (visible) {
      input.type = "text";
    } else {
      input.type = "password";
    }

    actualizarBoton();
  });

  input.style.height = "40px";
  input.style.boxSizing = "border-box";

  for (let i = 0; i < escena.children.list.length; i++) {
    const objeto = escena.children.list[i];

    if (objeto.type === "DOMElement") {
      const campo = objeto as Phaser.GameObjects.DOMElement;

      if (campo.node === input) {
        campo.updateSize();
        x = campo.x + (1 - campo.originX) * campo.width + 8 + 20;
        y = campo.y + (0.5 - campo.originY) * campo.height;
        break;
      }
    }
  }

  escena.add.dom(x, y, boton).setOrigin(0.5);

  return boton;
}
