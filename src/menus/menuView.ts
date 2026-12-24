// menuView.ts - Draws the main menu options, icons and player profile.

import { COLORES, colorTexto as textoColor } from "../ux-ui/colores.ts";
import { esInvitado } from "../data/datosDemo.ts";
import { spanish } from "../core/ajustes.ts";
import type { MenuScene } from "./menuscene.ts";

//////////////////
// MENU CHOICES //
//////////////////

// Shows the actions this player can use.
export function dibujarOpciones(escena: MenuScene) {
  if (escena.opcionesMenu !== null) {
    escena.opcionesMenu.destroy();
  }

  const grupo = escena.add.container(0, 0);
  escena.opcionesMenu = grupo;

  const escalaX = escena.scale.width / 1600;
  const escalaY = escena.scale.height / 900;
  const escalaTexto = Math.min(escalaX, escalaY);
  const anchoMenu = Math.round(583 * escalaX);
  const centroMenu = anchoMenu / 2;
  const margenLateral = 48 * escalaX;
  const anchoBoton = anchoMenu - 2 * margenLateral;

  if (escena.cargandoProgreso) {
    const textoCarga = escena.add.text(
      centroMenu,
      escena.abajoLogo + (escena.scale.height - escena.abajoLogo) / 2,
      escena.textoOpciones[11][spanish],
      {
        padding: { top: 6, bottom: 6 },
        fontFamily: "Fuente",
        fontSize: 28 * escalaTexto + "px",
        color: textoColor(COLORES.textoSecundario),
        resolution: 4
      }
    ).setOrigin(0.5);
    grupo.add(textoCarga);
    return;
  }

  const acciones: number[] = [];

  if (escena.primerNivelCompletado) {
    acciones.push(0);
  }

  acciones.push(1);
  acciones.push(2);
  acciones.push(3);
  acciones.push(4);
  acciones.push(7);
  acciones.push(5);
  acciones.push(6);

  const nombres = [
    escena.textoOpciones[1][spanish],
    escena.textoOpciones[2][spanish],
    escena.textoOpciones[3][spanish],
    escena.textoOpciones[4][spanish],
    escena.textoOpciones[5][spanish],
    escena.textoOpciones[6][spanish],
    escena.textoOpciones[7][spanish],
    escena.textoOpciones[8][spanish]
  ];

  const iconos = [
    "RESUME",
    "Start New Game",
    "Level Selector",
    "Community Levels",
    "Level Editor",
    "Credits",
    "Exit",
    "Options"
  ];

  const medida = escena.add.text(0, 0, escena.textoOpciones[4][spanish], {
    padding: { top: 6, bottom: 6 },
    fontFamily: "Fuente",
    fontSize: 42 * escalaTexto + "px",
    resolution: 4
  }).setVisible(false);

  const anchoIcono = 48 * escalaTexto;
  const espacioIcono = 20 * escalaTexto;
  const anchoContenido = anchoIcono + espacioIcono + medida.width * 0.99;
  const escalaContenido = Math.min(1, anchoBoton / anchoContenido);
  const izquierdaContenido = centroMenu - anchoContenido * escalaContenido / 2;
  const xIcono = izquierdaContenido + anchoIcono * escalaContenido / 2;
  const xTexto = izquierdaContenido + (anchoIcono + espacioIcono) * escalaContenido;
  medida.destroy();

  let reservaMensaje = 0;

  if (escena.mensajeProgreso !== "") {
    reservaMensaje = 100 * escalaY;
  }

  const altoBoton = 60 * escalaY;
  const altoArea = escena.scale.height - escena.abajoLogo - reservaMensaje;
  const altoGrupo = Math.min(516 * escalaY, altoArea - 80 * escalaY);
  const primeraY = escena.abajoLogo + (altoArea - altoGrupo) / 2 + altoBoton / 2;
  const separacion = (altoGrupo - altoBoton) / (acciones.length - 1);

  for (let i = 0; i < acciones.length; i++) {
    const accion = acciones[i];
    const y = primeraY + i * separacion;
    let habilitado = true;

    if (accion <= 2 && escena.progresoCargado === false) {
      habilitado = false;
    }

    if (accion === 2 && escena.primerNivelCompletado === false) {
      habilitado = false;
    }

    if (esInvitado() && (accion === 3 || accion === 4)) {
      habilitado = false;
    }

    let colorTexto = textoColor(COLORES.blanco);
    let colorIcono = COLORES.blanco;

    if (habilitado === false) {
      colorTexto = textoColor(COLORES.desactivadoMenu);
      colorIcono = COLORES.desactivadoMenu;
    }

    const icono = escena.add.image(
      xIcono,
      y,
      "iconosMenu",
      iconos[accion]
    ).setOrigin(0.5)
      .setScale(3 * escalaTexto * escalaContenido)
      .setTint(colorIcono);

    const texto = escena.add.text(
      xTexto,
      y,
      nombres[accion],
      {
        padding: { top: 6, bottom: 6 },
        fontFamily: "Fuente",
        fontSize: 42 * escalaTexto + "px",
        color: colorTexto,
        resolution: 4
      }
    ).setOrigin(0, 0.5).setScale(0.99 * escalaContenido, escalaContenido);

    grupo.add([icono, texto]);

    if (habilitado === false) {
      continue;
    }

    const boton = escena.add.zone(
      centroMenu,
      y,
      anchoBoton,
      altoBoton
    ).setInteractive({ useHandCursor: true });
    grupo.add(boton);

    boton.on("pointerover", () => {
      texto.setColor(textoColor(COLORES.amarillo));
      icono.setTint(COLORES.amarillo);
    });

    boton.on("pointerout", () => {
      texto.setColor(colorTexto);
      icono.setTint(colorIcono);
    });

    boton.on("pointerdown", () => {
      texto.setColor(colorTexto);
      icono.setTint(colorIcono);
      escena.abrirOpcion(accion);
    });
  }

  if (escena.mensajeProgreso !== "") {
    const mensaje = escena.add.text(
      centroMenu,
      escena.scale.height - 76 * escalaY,
      escena.mensajeProgreso,
      {
        padding: { top: 6, bottom: 6 },
        fontFamily: "Fuente",
        fontSize: 22 * escalaTexto + "px",
        color: textoColor(COLORES.rojo),
        resolution: 4
      }
    ).setOrigin(0.5, 0);
    grupo.add(mensaje);

    const reintentar = escena.add.text(
      centroMenu,
      escena.scale.height - 37 * escalaY,
      escena.textoOpciones[9][spanish],
      {
        padding: { top: 6, bottom: 6 },
        fontFamily: "Fuente",
        fontSize: 24 * escalaTexto + "px",
        color: textoColor(COLORES.amarillo),
        resolution: 4
      }
    ).setOrigin(0.5, 0).setInteractive({ useHandCursor: true });

    reintentar.on("pointerdown", () => {
      escena.cargarProgreso();
    });

    grupo.add(reintentar);
  }
}

////////////////
// MENU ICONS //
////////////////

// Splits the icon sheet into named frames.
export function crearIconos(escena: MenuScene) {
  const textura = escena.textures.get("iconosMenu");

  if (textura.has("Language") === false) {
    textura.add("Language", 0, 16, 64, 16, 16);
  }

  if (textura.has("Options") === false) {
    textura.add("Options", 0, 16, 48, 16, 16);
  }

  if (textura.has("Start New Game")) {
    return;
  }

  textura.add("RESUME", 0, 16, 32, 16, 16);
  textura.add("Start New Game", 0, 16, 48, 16, 16);
  textura.add("Level Selector", 0, 16, 0, 16, 16);
  textura.add("Community Levels", 0, 32, 0, 15, 16);
  textura.add("Level Editor", 0, 0, 16, 16, 16);
  textura.add("Credits", 0, 16, 16, 16, 16);
  textura.add("Exit", 0, 32, 16, 15, 16);
}

///////////////////
// ACCOUNT PANEL //
///////////////////

// Shows the username and account link.
export function crearUsuario(escena: MenuScene, nombre: string, invitado: boolean) {
  const margenUsuario = 18;
  const grosorBordeUsuario = 2;
  const derechaUsuario = escena.scale.width - margenUsuario - grosorBordeUsuario / 2 - 14;
  const recuadroUsuario = escena.add.rectangle(
    derechaUsuario + 14,
    51,
    1,
    1,
    COLORES.fondoMenu,
    0.72
  ).setOrigin(1, 0.5).setStrokeStyle(grosorBordeUsuario, COLORES.violeta, 0.35);

  const textoUsuario = escena.add.text(derechaUsuario, 36, nombre, {
    padding: { top: 6, bottom: 6 },
    fontFamily: "Fuente",
    fontSize: "16px",
    color: textoColor(COLORES.blanco),
    resolution: 4
  }).setOrigin(1, 0.5);

  let nombreVisible = nombre;

  while (textoUsuario.width > 220 && nombreVisible.length > 0) {
    nombreVisible = nombreVisible.slice(0, -1);
    textoUsuario.setText(nombreVisible + "...");
  }

  let accionCuenta = escena.textoOpciones[0][spanish];

  if (invitado) {
    accionCuenta = escena.textoOpciones[15][spanish];
  }

  const enlaceCuenta = escena.add.text(derechaUsuario, 66, accionCuenta, {
    fontFamily: "Fuente",
    fontSize: "14px",
    color: textoColor(COLORES.violeta),
    padding: { left: 0, right: 0, top: 5, bottom: 5 },
    resolution: 4
  }).setOrigin(1, 0.5)
    .setInteractive({ useHandCursor: true });

  const arribaUsuario = textoUsuario.y - textoUsuario.displayHeight / 2 - 10;
  const abajoUsuario = enlaceCuenta.y + enlaceCuenta.displayHeight / 2 + 10;
  const anchoUsuario = Math.max(textoUsuario.displayWidth, enlaceCuenta.displayWidth) + 28;

  const desplazamientoUsuario = margenUsuario + grosorBordeUsuario / 2 - arribaUsuario;
  textoUsuario.setY(textoUsuario.y + desplazamientoUsuario);
  enlaceCuenta.setY(enlaceCuenta.y + desplazamientoUsuario);

  recuadroUsuario.setPosition(
    derechaUsuario + 14,
    (arribaUsuario + abajoUsuario) / 2 + desplazamientoUsuario
  );
  recuadroUsuario.setSize(anchoUsuario, abajoUsuario - arribaUsuario);

  enlaceCuenta.on("pointerover", () => {
    enlaceCuenta.setColor(textoColor(COLORES.amarillo));
  });

  enlaceCuenta.on("pointerout", () => {
    enlaceCuenta.setColor(textoColor(COLORES.violeta));
  });

  enlaceCuenta.on("pointerdown", () => {
    escena.abrirOpcion(6);
  });
}
