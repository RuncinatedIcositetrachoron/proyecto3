// botones.ts - Creates buttons and controls their hover and click appearance.

import { COLORES, colorTexto, oscurecerColor } from "./colores.ts";
import Phaser from "phaser";

///////////////////
// SHARED BUTTON //
///////////////////

// Creates a button with hover and click feedback.
export function crearBoton(escena: Phaser.Scene, x: number, y: number, ancho: number, texto: string, accion: () => void): Phaser.GameObjects.Rectangle {
  escena.add.rectangle(x + 3, y + 3, ancho + 4, 44, COLORES.sombra);
  const fondo = escena.add.rectangle(x, y, ancho, 40, COLORES.normal);
  fondo.setStrokeStyle(4, COLORES.fondo);
  fondo.setInteractive({ useHandCursor: true });
  escena.add.text(x, y, texto, {
    fontSize: "16px",
    color: colorTexto(COLORES.fondo),
    padding: { top: 6, bottom: 6 },
    fontFamily: "Fuente",
    resolution: 1
  }).setOrigin(0.5);

  let colorHover = fondo.fillColor;
  let colorAnterior = fondo.fillColor;

  const bordeTooltip = escena.add.rectangle(0, 0, 1, 1, COLORES.panel)
  .setOrigin(0)
  .setStrokeStyle(2, COLORES.normal)
  .setDepth(999)
  .setVisible(false);

  const tooltip = escena.add.text(0, 0, "", {
    fontFamily: "Fuente",
    fontSize: "16px",
    color: colorTexto(COLORES.blanco),
    backgroundColor: colorTexto(COLORES.panel),
    padding: { left: 8, right: 8, top: 6, bottom: 6 },
    resolution: 1
  }).setDepth(1000).setVisible(false);

  const mostrarTooltip = () => {
    const atajo = fondo.getData("atajo");
    if (fondo.input && fondo.input.enabled && typeof atajo === "string" && atajo.length > 0) {
      tooltip.setText(atajo);
      const limites = fondo.getBounds();
      let tooltipX = limites.centerX - tooltip.width / 2;
      let tooltipY = limites.top - tooltip.height - 8;
      tooltipX = Math.max(8, Math.min(tooltipX, escena.scale.width - tooltip.width - 8));
      if (tooltipY < 8) {
        tooltipY = limites.bottom + 8;
      }
      tooltip.setPosition(Math.round(tooltipX), Math.round(tooltipY));
      bordeTooltip.setSize(tooltip.width + 2, tooltip.height + 2);
      bordeTooltip.setPosition(tooltip.x - 1, tooltip.y - 1);
      bordeTooltip.setVisible(true);
      tooltip.setVisible(true);
    } else {
      tooltip.setVisible(false);
      bordeTooltip.setVisible(false);
    }
  };

  fondo.on("pointerover", () => {
    if (fondo.input && fondo.input.enabled) {
      colorAnterior = fondo.fillColor;
      colorHover = oscurecerColor(colorAnterior);
      fondo.setFillStyle(colorHover);
      mostrarTooltip();
    }
  });

  fondo.on("pointermove", mostrarTooltip);

  fondo.on("pointerout", () => {
    if (fondo.fillColor === colorHover) {
      fondo.setFillStyle(colorAnterior);
    }
    tooltip.setVisible(false);
    bordeTooltip.setVisible(false);
  });

  fondo.on("pointerdown", () => {
    tooltip.setVisible(false);
    bordeTooltip.setVisible(false);
    if (fondo.input && fondo.input.enabled) {
      accion();
    }
  });

  fondo.once("destroy", () => {
    tooltip.destroy();
    bordeTooltip.destroy();
  });

  fondo.on("ocultarTooltip", () => {
    tooltip.setVisible(false);
    bordeTooltip.setVisible(false);
  });

  return fondo;
}
