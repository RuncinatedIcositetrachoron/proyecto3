// viewControls.ts - Small camera controls shared by the game and the editor.

import Phaser from "phaser";
import { COLORES, colorTexto } from "./colores.ts";
import type { BoardCamera } from "./boardCamera.ts";

/////////////////
// SIZE BUTTON //
/////////////////

export function sizeButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  action: () => void
) {
  const title = scene.add.text(2, 0, label, {
    fontFamily: "Fuente",
    fontSize: "14px",
    color: colorTexto(COLORES.fondo),
    backgroundColor: colorTexto(COLORES.amarillo),
    fixedHeight: 36,
    padding: { left: 14, right: 14, top: 12, bottom: 10 },
    resolution: 1
  }).setOrigin(0, 0.5);

  const size = scene.add.text(2 + title.width, 0, "", {
    fontFamily: "Fuente",
    fontSize: "14px",
    color: colorTexto(COLORES.amarillo),
    backgroundColor: colorTexto(COLORES.tecla),
    fixedWidth: 86,
    fixedHeight: 36,
    align: "center",
    padding: { top: 12, bottom: 10 },
    resolution: 1
  }).setOrigin(0, 0.5);

  const width = title.width + size.width + 4;
  const shadow = scene.add.rectangle(0, 3, width + 4, 44, COLORES.sombraPopup).setOrigin(0, 0.5);
  shadow.setAlpha(0.8);
  const frame = scene.add.rectangle(-2, 0, width + 4, 44, COLORES.panel).setOrigin(0, 0.5);
  const button = scene.add.rectangle(0, 0, width, 40, COLORES.amarilloInactivo).setOrigin(0, 0.5);
  scene.add.container(x, y, [shadow, frame, button, title, size]);

  button.setInteractive({ useHandCursor: true });
  button.on("pointerover", () => {
    title.setBackgroundColor(colorTexto(COLORES.amarilloHover));
    size.setBackgroundColor(colorTexto(COLORES.nivelBloqueado));
  });
  button.on("pointerout", () => {
    title.setBackgroundColor(colorTexto(COLORES.amarillo));
    size.setBackgroundColor(colorTexto(COLORES.tecla));
  });
  button.on("pointerdown", action);
  return size;
}

//////////////////
// ZOOM TOOLBAR //
//////////////////

interface ViewActions {
  enabled(): boolean;
  focus?(): void;
  defaultZoom?(): number;
  refresh?(): void;
}

export function zoomControls(
  scene: Phaser.Scene, view: BoardCamera, x: number, y: number, actions: ViewActions
) {
  const width = 128;
  const offset = 41;
  const middleColor = 0x3f4964;
  const bar = scene.add.container(x, y).setDepth(934);
  const area = new Phaser.Geom.Rectangle(x - width / 2, y - 22, width, 44);

  function rect(cx: number, cy: number, width: number, height: number, color: number) {
    const box = scene.add.rectangle(cx, cy, width, height, color);
    bar.add(box);
    return box;
  }

  function button(cx: number, width: number, step: number) {
    const color = step === 0 ? middleColor : COLORES.tecla;
    const box = rect(cx, 0, width, 36, color);
    box.setInteractive({ useHandCursor: true });
    box.on("pointerover", () => {
      if (actions.enabled() && canZoom(step)) box.setFillStyle(COLORES.nivelBloqueado);
    });
    box.on("pointerout", () => box.setFillStyle(color));
    box.on("pointerdown", (mouse: Phaser.Input.Pointer) => {
      if (mouse.button === 0) zoom(step);
    });
    return box;
  }

  rect(2, 3, width, 44, COLORES.sombraPopup).setAlpha(0.8);
  rect(0, 0, width, 44, COLORES.panel);
  rect(0, 0, width - 4, 40, COLORES.borde);
  rect(0, 0, width - 8, 36, COLORES.panel);
  const minus = button(-offset, 38, -1);
  const middle = button(0, 42, 0);
  const plus = button(offset, 38, 1);
  const minusLine = rect(-offset, 0, 16, 4, COLORES.normal);
  const plusLine = rect(offset, 0, 16, 4, COLORES.normal);
  const plusStem = rect(offset, 0, 4, 16, COLORES.normal);

  let icon: Phaser.GameObjects.Image | undefined;
  let frame: Phaser.GameObjects.Graphics | undefined;
  if (actions.focus) {
    const icons = scene.textures.get("iconosMenu");
    if (!icons.has("Zoom eye")) icons.add("Zoom eye", 0, 32, 48, 16, 16);
    icon = scene.add.image(0, 0, "iconosMenu", "Zoom eye");
    bar.add(icon.setScale(2));
  } else {
    frame = scene.add.graphics();
    frame.fillStyle(COLORES.azul);
    for (const x of [-12, 6]) {
      frame.fillRect(x, -10, 6, 2);
      frame.fillRect(x, 8, 6, 2);
    }
    for (const y of [-8, 4]) {
      frame.fillRect(-12, y, 2, 4);
      frame.fillRect(10, y, 2, 4);
    }
    frame.fillStyle(COLORES.normal).fillRect(-4, -4, 8, 8);
    bar.add(frame);
  }

  function canZoom(step: number) {
    if (step < 0) return view.zoom > view.minZoom;
    if (step > 0) return view.zoom < view.maxZoom;
    if (actions.defaultZoom) return view.zoom !== actions.defaultZoom();
    return true;
  }

  function updateButtons() {
    if (icon) {
      if (view.zoom === view.minZoom) {
        icon.setTexture("playerFocus").clearTint();
      } else {
        icon.setTexture("iconosMenu", "Zoom eye").setTint(COLORES.normal);
      }
    }
    if (frame) {
      const enabled = canZoom(0);
      frame.setAlpha(enabled ? 1 : 0.5);
      if (enabled) middle.setInteractive({ useHandCursor: true });
      else {
        middle.disableInteractive();
        middle.setFillStyle(middleColor);
      }
    }
    const plusColor = canZoom(1) ? COLORES.normal : COLORES.desactivado;
    minusLine.setFillStyle(canZoom(-1) ? COLORES.normal : COLORES.desactivado);
    plusLine.setFillStyle(plusColor);
    plusStem.setFillStyle(plusColor);
    if (!canZoom(-1)) minus.setFillStyle(COLORES.tecla);
    if (!canZoom(1)) plus.setFillStyle(COLORES.tecla);
  }

  //////////////////////
  // FIT AND RECENTER //
  //////////////////////

  function zoom(step: number, mouse?: Phaser.Input.Pointer) {
    if (!actions.enabled() || view.dragging || !canZoom(step)) return;
    if (step !== 0) {
      if (mouse) view.zoomStep(step, mouse.x, mouse.y);
      else view.zoomStep(step);
    } else if (actions.defaultZoom) {
      view.zoomAt(actions.defaultZoom());
    } else if (view.zoom === view.minZoom) {
      actions.focus?.();
    } else {
      view.fit();
    }
    actions.refresh?.();
  }

  view.onZoom = updateButtons;
  updateButtons();

  //////////////////////
  // KEYBOARD AND PAN //
  //////////////////////

  const keyboard = scene.input.keyboard;
  if (keyboard) {
    keyboard.on("keydown", (event: KeyboardEvent) => {
      if (!actions.enabled() || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === "+" || event.key === "=") zoom(1);
      else if (event.key === "-") zoom(-1);
      else if (event.key === "Home" && actions.focus) {
        if (!event.repeat) zoom(0);
      } else return;
      event.preventDefault();
      event.stopPropagation();
    });
  }

  scene.input.on("wheel", (mouse: Phaser.Input.Pointer, _over: unknown, _dx: number, dy: number) => {
    if (!dy || !view.contains(mouse.x, mouse.y) || area.contains(mouse.x, mouse.y)) return;
    zoom(-dy, mouse);
  });

  function release() {
    if (!view.dragging) return;
    view.stopDrag();
    scene.input.setDefaultCursor("default");
    actions.refresh?.();
  }

  scene.input.on("pointerup", release);
  scene.input.on("pointerupoutside", release);
  scene.game.events.on(Phaser.Core.Events.BLUR, release);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    scene.game.events.off(Phaser.Core.Events.BLUR, release);
  });
  return { area };
}