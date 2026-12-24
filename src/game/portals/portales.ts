// portales.ts - Sets portal orientation and switches between open and closed sprites.

import Phaser from "phaser";

export const COLORES_PORTALES = ["green", "blue", "orange", "pink"];

///////////////////
// CLOSED PORTAL //
///////////////////

// Aligns the closed frame with the portal face.
function orientarPortalCerrado(
  sprite: Phaser.GameObjects.Sprite,
  direccion: number
): void {
  sprite.setAngle(direccion * 90);

  switch (direccion) {
    case 0:
      sprite.setOrigin(1, 1);
      break;
    case 1:
      sprite.setOrigin(1, 0);
      break;
    case 2:
      sprite.setOrigin(0, 0);
      break;
    case 3:
      sprite.setOrigin(0, 1);
      break;
  }
}

////////////////////////
// PORTAL TRANSITIONS //
////////////////////////

// Remembers signal changes while opening or closing.
export function actualizarEstadoPortal(
  sprite: Phaser.GameObjects.Sprite,
  grupo: number,
  direccion: number,
  normal: boolean,
  activo: boolean
): void {
  const indiceColor = grupo > 0 ? (grupo - 1) % COLORES_PORTALES.length : 0;
  const color = COLORES_PORTALES[indiceColor];

  const transicion = normal ? "portal-normal-opening-" + color : "portal-topdown-opening-" + color + "-" + direccion;

  const animacion = sprite.scene.anims.get(transicion);
  if (!animacion) return;

  const orientar = () => {
    if (normal) {
      orientarPortalCerrado(sprite, direccion);
    } else {
      let origenY = 1;
      if (direccion === 0) origenY = 1.5;
      if (direccion === 1 || direccion === 3) origenY = 2;
      if (direccion === 2) origenY = 27 / 32;
      sprite.setAngle(0);
      sprite.setOrigin(1, origenY);
    }
  };

  const mostrarCerrado = () => {
    sprite.stop();
    const frame = normal
      ? animacion.frames[0]
      : animacion.frames[animacion.frames.length - 1];

    sprite.setTexture(frame.textureKey, frame.textureFrame);
    orientar();
    sprite.setData("portalEstado", "cerrado");
  };

  const mostrarAbierto = () => {
    sprite.setData("portalEstado", "abierto");
    sprite.setAngle(0);
    configurarPortal(sprite, grupo, direccion, normal);
  };

  sprite.setData("portalObjetivo", activo);
  const estado = sprite.getData("portalEstado");

  if (estado === undefined) {
    if (activo) mostrarAbierto();
    else mostrarCerrado();
    return;
  }

  if (estado === "abriendo" || estado === "cerrando") return;
  if (activo && estado === "abierto") return;
  if (!activo && estado === "cerrado") return;

  sprite.setData("portalEstado", activo ? "abriendo" : "cerrando");
  sprite.stop();
  orientar();

  if (activo === normal) {
    sprite.play(transicion);
  } else {
    sprite.playReverse(transicion);
  }

  sprite.once(
    Phaser.Animations.Events.ANIMATION_COMPLETE_KEY + transicion,
    () => {
      if (sprite.getData("portalEstado") !== (activo ? "abriendo" : "cerrando")) return;

      if (activo) mostrarAbierto();
      else mostrarCerrado();

      const siguiente = sprite.getData("portalObjetivo") === true;
      if (siguiente !== activo) {
        actualizarEstadoPortal(sprite, grupo, direccion, normal, siguiente);
      }
    }
  );
}

//////////////////////
// EDITOR DIRECTION //
//////////////////////

export function direccionPortalEditor(tile: number): number {
  if (tile === 50) return 0;
  if (tile === 55) return 1;
  if (tile === 51) return 2;
  if (tile === 53) return 3;
  return -1;
}

////////////////////
// EXTERIOR TILES //
////////////////////

export function esParedExteriorPortal(tile: number): boolean {
  return tile >= 17 && tile <= 24;
}

///////////////////////
// PORTAL APPEARANCE //
///////////////////////

// Sets color and orientation between transitions.
export function configurarPortal(
  sprite: Phaser.GameObjects.Sprite,
  grupo: number,
  direccion: number,
  normal: boolean
): void {
  let indiceColor = 0;
  if (grupo > 0) {
    indiceColor = (grupo - 1) % COLORES_PORTALES.length;
  }
  const color = COLORES_PORTALES[indiceColor];
  let animacion = "portal-normal-" + color;
  let origenY = 1;

  const estado = sprite.getData("portalEstado");
  if (estado === "cerrado" || estado === "abriendo" || estado === "cerrando") {
    return;
  }

  if (!normal) {
    animacion = "portal-topdown-" + color + "-" + direccion;
    if (direccion === 0) origenY = 1.5;
    if (direccion === 1 || direccion === 3) origenY = 2;
    if (direccion === 2) origenY = 27 / 32;
  }

  sprite.setOrigin(1, origenY);
  sprite.setAngle(0);
  sprite.play(animacion, true);
}
