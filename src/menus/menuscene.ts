// menuscene.ts - Manages navigation from the main menu.

import { COLORES, colorTexto as textoColor } from "../ux-ui/colores.ts";
import Phaser from "phaser";
import { demo, cerrarSesion, esInvitado, leerProgresoInvitado } from "../data/datosDemo.ts";
import { TransitionScene } from "../core/transitionScene.ts";
import { mostrarConfirmacion } from "../ux-ui/popup.ts";
import { leerNivelesOriginalesBackend, leerProgresoOriginalBackend } from "../data/api.ts";
import {
  spanish,
  ajustes,
  ajustesCargados,
  cargarAjustes,
  olvidarAjustes,
  aplicarVolumenMusica
} from "../core/ajustes.ts";
import { cargarMusica, fadeInMusica } from "../core/music.ts";
import { dibujarOpciones, crearIconos, crearUsuario } from "./menuView.ts";

export class MenuScene extends Phaser.Scene {
  private menuMusic: HTMLAudioElement | undefined;
  abriendoPartida = false;
  numeroCarga = 0;
  abajoLogo = 0;
  cargandoProgreso = false;
  progresoCargado = false;
  primerNivelCompletado = false;
  hayProgreso = false;
  mensajeProgreso = "";
  idsNiveles: number[] = [];
  progreso: boolean[] = [];
  opcionesMenu: Phaser.GameObjects.Container | null = null;
  textoOpciones: string[][] = [
    ["Log Out", "Cerrar Sesión"],
    ["Resume", "Continuar"],
    ["New Game", "Nueva Partida"],
    ["Level Selector", "Selector De Niveles"],
    ["Community Levels", "Niveles De Comunidad"],
    ["Level Editor", "Editor De Niveles"],
    ["Credits", "Créditos"],
    ["Exit", "Salir"],
    ["Options", "Opciones"],
    ["Retry", "Reintentar"],
    ["Could not load progress", "No se logró cargar el progreso"],
    ["Loading progress...", "Cargando el progreso..."],
    ["Start Again?", "Reiniciar?"],
    ["You will return to the first level. Your completed levels will stay saved.", "Volverás al primer nivel. Tus niveles completados se mantendrán guardados."],
    ["Start Again", "Reiniciar"],
    ["Log In", "Iniciar Sesión"]
  ];

  ///////////////
  // MAIN MENU //
  ///////////////

  constructor() {
    super("menu");
  }

  /////////////////
  // MENU ASSETS //
  /////////////////

  // Loads the menu art, icons and music.
  preload() {
    this.load.image("logoMenu", "assets/logo.png");
    this.load.image("iconosMenu", "assets/icons.png");
    this.load.spritesheet("arteMenu", "assets/start menu art.png", {
      frameWidth: 139,
      frameHeight: 123,
      endFrame: 14
    });

    this.load.bitmapFont(
      "FuenteBitmap",
      "./laserfont_0.png",
      "./laserfont.fnt"
    );
    this.load.font("Fuente", "./font.ttf", "truetype");

    cargarMusica(this);
  }

  //////////////////
  // MENU STARTUP //
  //////////////////

  // Applies preferences and builds the menu.
  create() {
    this.abriendoPartida = false;
    this.numeroCarga++;
    this.cargandoProgreso = false;
    this.progresoCargado = false;
    this.primerNivelCompletado = false;
    this.hayProgreso = false;
    this.mensajeProgreso = "";
    this.idsNiveles = [];
    this.progreso = [];
    this.opcionesMenu = null;
    let ambienteConFoco = true;

    const iniciarAmbiente = () => {
      if (!ambienteConFoco) return;
      if (!this.menuMusic) {
        this.menuMusic = new Audio();
        this.menuMusic.preload = "metadata";
        this.menuMusic.loop = true;
        this.menuMusic.src = "assets/music/mainmenucicadas.opus";
      }
      const audio = this.menuMusic;
      audio.volume = 0.4 * ajustes.efectos;
      if (!audio.paused) return;
      audio.play().catch((error: unknown) => {
        if (this.menuMusic !== audio) return;
        if (error instanceof DOMException &&
            (error.name === "NotAllowedError" || error.name === "AbortError")) return;
        console.warn("Could not play menu ambience:", error);
      });
    };

    const pausarAmbiente = () => {
      ambienteConFoco = false;
      if (this.menuMusic) this.menuMusic.pause();
    };

    const reanudarAmbiente = () => {
      ambienteConFoco = true;
      iniciarAmbiente();
    };

    this.game.events.on("blur", pausarAmbiente);
    this.game.events.on("focus", reanudarAmbiente);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.numeroCarga++;

      this.sound.off(
        Phaser.Sound.Events.UNLOCKED,
        iniciarAmbiente
      );

      this.input.off("pointerdown", iniciarAmbiente);
      this.input.keyboard?.off("keydown", iniciarAmbiente);
      this.game.events.off("blur", pausarAmbiente);
      this.game.events.off("focus", reanudarAmbiente);

      if (this.menuMusic) {
        this.menuMusic.pause();
        this.menuMusic.removeAttribute("src");
        this.menuMusic.load();
        this.menuMusic = undefined;
      }
    });

    this.cameras.main.setBackgroundColor(textoColor(COLORES.fondoMenu));

    const usuario = demo.usuarioActual;

    if (usuario === null || usuario === undefined) {
      this.scene.start("usuariosDemo");
      return;
    }
    if (ajustesCargados(usuario.nombre, esInvitado()) === false) {
      this.add.text(400, 300, "Loading...", {
        fontFamily: "Fuente",
        fontSize: "24px",
        color: textoColor(COLORES.blanco)
      }).setOrigin(0.5);

      cargarAjustes(usuario.nombre, esInvitado()).then(() => {
        if (this.scene.isActive("menu") && demo.usuarioActual === usuario) {
          this.scene.restart();
        }
      });

      return;
    }

    aplicarVolumenMusica(this);

    const transition = this.scene.get("transition") as TransitionScene;

    if (!transition.estaCambiando()) {
      fadeInMusica(this, "mainmenu", 500);
    }

    this.input.on("pointerdown", iniciarAmbiente);
    this.input.keyboard?.on("keydown", iniciarAmbiente);

    if (this.sound.locked) {
      this.sound.once(
        Phaser.Sound.Events.UNLOCKED,
        iniciarAmbiente
      );
    } else {
      iniciarAmbiente();
    }

    const ancho = this.scale.width;
    const alto = this.scale.height;
    const escalaX = ancho / 1600;
    const escalaY = alto / 900;
    const escalaTexto = Math.min(escalaX, escalaY);
    const anchoMenu = Math.round(583 * escalaX);

    crearIconos(this);
    this.textures.get("logoMenu").setFilter(Phaser.Textures.FilterMode.NEAREST);
    this.textures.get("iconosMenu").setFilter(Phaser.Textures.FilterMode.NEAREST);
    this.textures.get("arteMenu").setFilter(Phaser.Textures.FilterMode.NEAREST);

    if (!this.anims.exists("arteMenuAnimado")) {
      this.anims.create({
        key: "arteMenuAnimado",
        frames: this.anims.generateFrameNumbers("arteMenu", {
          start: 0,
          end: 14
        }),
        frameRate: 8,
        repeat: -1
      });
    }

    const arte = this.add.sprite(anchoMenu, 0, "arteMenu", 0);
    arte.setOrigin(0, 0);
    arte.setScale(Math.max((ancho - anchoMenu) / 139, alto / 123));
    arte.play("arteMenuAnimado");

    this.add.rectangle(0, 0, anchoMenu, alto, COLORES.fondoMenu).setOrigin(0);

    this.add.rectangle(
      anchoMenu, 0, 8 * escalaTexto, alto, COLORES.sombraPopup, 0.2
    ).setOrigin(0);

    const anchoBorde = Math.max(2, Math.round(8 * escalaTexto));
    this.add.rectangle(anchoMenu - anchoBorde, 0, anchoBorde, alto, COLORES.bordeMenu, 0.28).setOrigin(0);

    const logo = this.add.image(anchoMenu / 2, Math.round(alto * 0.055), "logoMenu");
    logo.setOrigin(0.5, 0);
    logo.setScale((anchoMenu - 96 * escalaX) / logo.width);
    this.abajoLogo = logo.y + logo.displayHeight;

    crearUsuario(this, usuario.nombre, esInvitado());
    this.cargarProgreso();
  }

  ////////////////////
  // LEVEL PROGRESS //
  ////////////////////

  nivelCompletado(id: number) {
    let indice = id;

    if (!esInvitado()) {
      indice = id - 1;
    }

    return this.progreso[indice] === true;
  }

  ///////////////////
  // LOAD PROGRESS //
  ///////////////////

  // Loads progress before enabling play options.
  async cargarProgreso() {
    const usuario = demo.usuarioActual;

    if (usuario === null || usuario === undefined || this.cargandoProgreso) {
      return;
    }

    const cargaActual = ++this.numeroCarga;
    this.cargandoProgreso = true;
    this.progresoCargado = false;
    this.mensajeProgreso = "";
    dibujarOpciones(this);

    try {
      const niveles = await leerNivelesOriginalesBackend();

      niveles.sort(function (a, b) {
        return a.id - b.id;
      });

      if (niveles.length === 0) {
        throw new Error("No official levels available yet.");
      }

      let progreso: boolean[] = [];

      if (esInvitado()) {
        progreso = leerProgresoInvitado(1);
      } else {
        progreso = await leerProgresoOriginalBackend(usuario.nombre, 1);
      }

      if (
        cargaActual !== this.numeroCarga ||
        this.scene.isActive("menu") === false ||
        demo.usuarioActual !== usuario
      ) {
        return;
      }

      this.idsNiveles = [];
      this.progreso = progreso;
      this.hayProgreso = false;

      for (let i = 0; i < niveles.length; i++) {
        this.idsNiveles.push(niveles[i].id);

        if (this.nivelCompletado(niveles[i].id)) {
          this.hayProgreso = true;
        }
      }

      this.primerNivelCompletado = this.nivelCompletado(this.idsNiveles[0]);
      this.progresoCargado = true;
    } catch (error) {
      if (
        cargaActual === this.numeroCarga &&
        this.scene.isActive("menu") &&
        demo.usuarioActual === usuario
      ) {
        this.mensajeProgreso = this.textoOpciones[10][spanish];
      }
    } finally {
      if (
        cargaActual === this.numeroCarga &&
        this.scene.isActive("menu") &&
        demo.usuarioActual === usuario
      ) {
        this.cargandoProgreso = false;
        dibujarOpciones(this);
      }
    }
  }

  /////////////////
  // MENU ACTION //
  /////////////////

  // Checks access before opening an option.
  abrirOpcion(opcion: number) {
    if (this.abriendoPartida && opcion !== 6) {
      return;
    }

    const transition = this.scene.get("transition") as TransitionScene;

    if (demo.usuarioActual === null || demo.usuarioActual === undefined) {
      transition.changeScene("menu", "usuariosDemo");
      return;
    }

    if (opcion <= 2 && this.progresoCargado === false) {
      return;
    }

    if ((opcion === 0 || opcion === 2) && this.primerNivelCompletado === false) {
      return;
    }

    if (esInvitado() && (opcion === 3 || opcion === 4)) {
      return;
    }

    switch (opcion) {
      case 0:
        this.abrirPartida(false);
        break;
      case 1:
        if (this.hayProgreso) {
          mostrarConfirmacion(
            this,
            this.textoOpciones[12][spanish],
            this.textoOpciones[13][spanish],
            this.textoOpciones[14][spanish],
            COLORES.amarillo,
            () => {
              this.abrirPartida(true);
            }
          );
        } else {
          this.abrirPartida(true);
        }
        break;
      case 2:
        transition.changeScene("menu", "selectscene");
        break;
      case 3:
        transition.changeScene("menu", "communityDemo");
        break;
      case 4:
        transition.changeScene("menu", "LevelsScene", { escenaAnterior: "menu" });
        break;
      case 5:
        transition.changeScene("menu", "credits");
        break;
      case 6:
        olvidarAjustes();
        cerrarSesion();
        transition.changeScene("menu", "usuariosDemo");
        break;
      case 7:
        transition.changeScene("menu", "options");
        break;
    }
  }

  //////////////////
  // START A GAME //
  //////////////////

  // Starts fresh or resumes at the first unfinished level.
  abrirPartida(nueva: boolean) {
    const usuario = demo.usuarioActual;

    if (
      usuario === null ||
      usuario === undefined ||
      this.abriendoPartida ||
      this.progresoCargado === false ||
      this.idsNiveles.length === 0
    ) {
      return;
    }

    this.abriendoPartida = true;
    let indiceNivel = 0;

    if (nueva === false) {
      indiceNivel = this.idsNiveles.length - 1;

      for (let i = 0; i < this.idsNiveles.length; i++) {
        if (!this.nivelCompletado(this.idsNiveles[i])) {
          indiceNivel = i;
          break;
        }
      }
    }

    const transition = this.scene.get("transition") as TransitionScene;
    transition.changeScene("menu", "game", {
      level: this.idsNiveles[indiceNivel],
      escenaAnterior: "menu",
      idsNivelesOficiales: this.idsNiveles.slice()
    });
  }
}
