// levelsscene.ts - Manages the player's custom levels.

import { COLORES, colorTexto, oscurecerColor } from "../../ux-ui/colores.ts";
import Phaser from "phaser";
import { spanish } from "../../core/ajustes.ts";
import { crearBoton } from "../../ux-ui/botones.ts";
import { crearNivel, renombrarNivel, cargarNivelesServidor } from "../../levels/niveles.ts";
import { crearCampoTexto, filtrarTexto, MAX_BUSQUEDA, MAX_NOMBRE_NIVEL } from "../../ux-ui/camposTexto.ts";
import { demo } from "../../data/datosDemo.ts";
import { NORMAL } from "../../ux-ui/interfazDemo.ts";
import { abrirExportacionOficiales, abrirImportacionNiveles } from "../../levels/adminNiveles.ts";
import { TransitionScene } from "../../core/transitionScene.ts";
import { sizeDialog } from "../../ux-ui/sizeDialog.ts";
import { DEFAULT_COLUMNS, DEFAULT_ROWS } from "../../levels/boardSize.ts";
import { mostrarNiveles } from "./levelList.ts";

export class LevelsScene extends Phaser.Scene {
  textoOpciones: string[][] = [
    ["MY LEVELS", "MIS NIVELES"],
    ["Back", "Volver"],
    ["Export JSON", "Exportar JSON"],
    ["My Levels", "Mis niveles"],
    ["Create Level", "Crear nivel"],
    ["Could not create the level: ", "No se pudo crear el nivel: "],
    ["Search levels...", "Buscar niveles..."],
    ["Previous", "Anterior"],
    ["Next", "Siguiente"],
    ["Edit", "Editar"],
    ["Test", "Probar"],
    ["Duplicate", "Duplicar"],
    ["Could not duplicate the level: ", "No se pudo duplicar el nivel: "],
    ["Delete", "Borrar"],
    ["Delete Level", "Borrar nivel"],
    ["\"\n\nIt will be removed from your levels. This cannot be undone.", "\"\n\nSe quitará de tus niveles. Esta acción no se puede deshacer."],
    ["Could not delete the level: ", "No se pudo borrar el nivel: "],
    ["No levels to display.", "No hay niveles para mostrar."],
    ["Page ", "Página "],
    ["Could not rename the level: ", "No se pudo cambiar el nombre del nivel: "],
    ["Import JSON", "Importar JSON"],
    ["Could not load levels: ", "No se pudieron cargar los niveles: "]
  ];

  escenaAnterior = "menu";
  busquedaCommunity = "";
  busqueda = "";
  exportacionAbierta = false;
  paginaActual = 0;
  nivelesPorPagina = 4;

  objetosLista: Phaser.GameObjects.GameObject[] = [];
  botonAnterior: Phaser.GameObjects.Rectangle | null = null;
  botonSiguiente: Phaser.GameObjects.Rectangle | null = null;
  textoPagina: Phaser.GameObjects.Text | null = null;
  finalizarNombre: ((guardar: boolean) => void) | null = null;
  guardandoNombre: Promise<void> = Promise.resolve();

  ///////////////
  // MY LEVELS //
  ///////////////

  constructor() {
    super("LevelsScene");
  }

  ///////////////////
  // LIBRARY ENTRY //
  ///////////////////

  // Resets the list and remembers where to return.
  init(datos: any) {
    this.busqueda = "";
    this.exportacionAbierta = false;
    this.paginaActual = 0;
    this.objetosLista = [];
    this.botonAnterior = null;
    this.botonSiguiente = null;
    this.textoPagina = null;
    this.finalizarNombre = null;

    if (datos === undefined || datos === null) {
      return;
    }

    if (datos.escenaAnterior === "communityDemo") {
      this.escenaAnterior = "communityDemo";
      this.busquedaCommunity = "";

      if (typeof datos.busquedaCommunity === "string") {
        this.busquedaCommunity = datos.busquedaCommunity;
      }
    }

    if (datos.escenaAnterior === "menu") {
      this.escenaAnterior = "menu";
      this.busquedaCommunity = "";
    }
  }

  /////////////////////////////
  // RETURN FROM THE LIBRARY //
  /////////////////////////////

  // Finishes renaming before leaving.
  async volver() {
    await this.cerrarNombre(true);

    const destino = this.escenaAnterior;
    const busqueda = this.busquedaCommunity;

    this.escenaAnterior = "menu";
    this.busquedaCommunity = "";

    if (destino === "communityDemo") {
      this.scene.start("communityDemo", {
        pestana: "Creados",
        busqueda: busqueda
      });
      return;
    }

    const transition = this.scene.get("transition") as TransitionScene;
    transition.changeScene(this.sys.settings.key, "menu");
  }

  ////////////////////
  // LIBRARY BUTTON //
  ////////////////////

  // Adds a button to My Levels.
  boton(x: number, y: number, ancho: number, texto: string, accion: () => void, color = NORMAL) {
    const fondo = crearBoton(this, x, y, ancho, texto, accion);

    fondo.removeAllListeners("pointerover");
    fondo.removeAllListeners("pointerout");
    fondo.setFillStyle(color);

    fondo.on("pointerover", () => {
      fondo.setFillStyle(oscurecerColor(color));
    });

    fondo.on("pointerout", () => {
      fondo.setFillStyle(color);
    });

    return fondo;
  }

  /////////////////
  // LIBRARY TAB //
  /////////////////

  // Draws a tab with its selected state.
  crearTab(x: number, y: number, ancho: number, alto: number, texto: string, color: number, colorHover: number, activa: boolean, accion: () => void) {
    colorHover = oscurecerColor(color);
    const grafico = this.add.graphics();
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

    const zona = this.add.zone(x, y, ancho, alto);
    zona.setInteractive({ useHandCursor: true });

    const textoTab = this.add.text(x, y, texto, {
      padding: { top: 6, bottom: 6 },
      fontFamily: "Fuente",
      fontSize: "16px",
      color: colorTexto(COLORES.fondo)
    });

    textoTab.setOrigin(0.5);

    zona.on("pointerover", () => {
      if (activa === false) {
        dibujar(colorHover);
      }
    });

    zona.on("pointerout", () => {
      if (activa === false) {
        dibujar(color);
      }
    });

    zona.on("pointerdown", () => {
      if (activa === false) {
        accion();
      }
    });
  }

  ////////////////////
  // NEW LEVEL SIZE //
  ////////////////////

  creandoNivel = false;

  elegirTamano() {
    if (this.creandoNivel) return;
    sizeDialog(this, DEFAULT_COLUMNS, DEFAULT_ROWS, false, (columnas, filas) => {
      this.nuevoNivel(columnas, filas);
      return true;
    });
  }

  private async nuevoNivel(columnas: number, filas: number) {
    this.creandoNivel = true;
    try {
      const nivel = await crearNivel(filas, columnas);
      if (!this.scene.isActive()) return;
      const transition = this.scene.get("transition") as TransitionScene;
      transition.changeScene(this.sys.settings.key, "editor", { nivelId: nivel.id });
    } catch (error) {
      window.alert(this.textoOpciones[5][spanish] + String(error));
    } finally {
      this.creandoNivel = false;
    }
  }

  ////////////////////
  // LIBRARY LAYOUT //
  ////////////////////

  // Builds the search box and level list.
  create() {
    if (demo.usuarioActual === undefined || demo.usuarioActual === null) {
      this.scene.start("usuariosDemo");
      return;
    }

    const titulo = this.add.text(400, 25, this.textoOpciones[0][spanish], {
      padding: { top: 6, bottom: 6 },
      fontFamily: "Fuente",
      fontSize: "26px",
      color: colorTexto(COLORES.blanco)
    }).setOrigin(0.5, 0);

    const centroTitulo = titulo.y + titulo.displayHeight / 2;

    this.boton(100, centroTitulo, 120, this.textoOpciones[1][spanish], () => {
      this.volver();
    }, COLORES.violeta);

    this.boton(680, centroTitulo, 160, this.textoOpciones[2][spanish], async () => {
      await this.cerrarNombre(true);
      abrirExportacionOficiales(this);
    }, COLORES.amarillo);

    this.crearTab(173, 103, 226, 54, this.textoOpciones[3][spanish], COLORES.verde, COLORES.verdeHover, true, () => {});

    this.crearTab(400, 108, 228, 44, this.textoOpciones[4][spanish], COLORES.verdeInactivo, COLORES.verdeHover, false, async () => {
      await this.cerrarNombre(true);

      this.elegirTamano();
    });

    this.crearTab(627, 108, 226, 44, this.textoOpciones[20][spanish], COLORES.verdeInactivo, COLORES.verdeHover, false, async () => {
      await this.cerrarNombre(true);
      abrirImportacionNiveles(this);
    });

    this.add.rectangle(400, 345, 720, 430, COLORES.panel).setStrokeStyle(4, COLORES.verde);

    const campo = crearCampoTexto(this, 60, 170, 680, this.textoOpciones[6][spanish], MAX_BUSQUEDA, async (valor) => {
      this.busqueda = valor;
      this.paginaActual = 0;
      await this.cerrarNombre(true);
      this.mostrarNiveles();
    });

    this.busqueda = filtrarTexto(this.busqueda, MAX_BUSQUEDA);
    campo.input.value = this.busqueda;

    campo.input.addEventListener("keydown", async (evento) => {
      if (evento.isComposing) {
        return;
      }

      if (evento.key === "Enter") {
        evento.preventDefault();
        evento.stopPropagation();
        campo.input.blur();
        await this.cerrarNombre(true);
        this.mostrarNiveles();
      }

      if (evento.key === "Escape") {
        evento.preventDefault();
        campo.input.value = "";
        this.busqueda = "";
        this.paginaActual = 0;
        await this.cerrarNombre(true);
        this.mostrarNiveles();
      }
    });

    this.botonAnterior = this.boton(150, 520, 180, this.textoOpciones[7][spanish], async () => {
      await this.cerrarNombre(true);

      if (this.paginaActual > 0) {
        this.paginaActual--;
        this.mostrarNiveles();
      }
    }, NORMAL);

    this.textoPagina = this.add.text(400, 520, "", {
      padding: { top: 6, bottom: 6 },
      fontFamily: "Fuente",
      fontSize: "16px",
      color: colorTexto(COLORES.blanco)
    });

    this.textoPagina.setOrigin(0.5);

    this.botonSiguiente = this.boton(650, 520, 180, this.textoOpciones[8][spanish], async () => {
      await this.cerrarNombre(true);
      this.paginaActual++;
      this.mostrarNiveles();
    }, NORMAL);

    const alDespertar = () => {
      this.mostrarNiveles();
      this.cargarNiveles();
    };
    this.events.on(Phaser.Scenes.Events.WAKE, alDespertar);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.WAKE, alDespertar);
      this.cerrarNombre(false);
      this.paginaActual = 0;
      this.objetosLista = [];
    });

    this.mostrarNiveles();
    this.cargarNiveles();
  }

  /////////////////
  // LOAD DRAFTS //
  /////////////////

  // Fetches the user's saved levels.
  async cargarNiveles(): Promise<void> {
    const usuario = demo.usuarioActual;
    if (!usuario || usuario.id === 0) return;

    try {
      await cargarNivelesServidor();
      if (demo.usuarioActual === usuario && this.scene.isActive()) {
        this.mostrarNiveles();
      }
    } catch (error) {
      if (demo.usuarioActual === usuario && this.scene.isActive()) {
        window.alert(this.textoOpciones[21][spanish] + String(error));
      }
    }
  }

  ////////////////////
  // DISPLAY DRAFTS //
  ////////////////////

  mostrarNiveles() {
    mostrarNiveles(this);
  }

  //////////////////////////
  // CLOSE THE NAME FIELD //
  //////////////////////////

  // Accepts or cancels the pending rename.
  async cerrarNombre(guardar: boolean) {
    if (this.finalizarNombre !== null) {
      this.finalizarNombre(guardar);
    }

    await this.guardandoNombre;
  }

  /////////////////
  // SAVE A NAME //
  /////////////////

  // Saves the title and reports name conflicts.
  async guardarNombre(id: string, nombre: string) {
    try {
      await this.guardandoNombre;
      await renombrarNivel(id, nombre);

      if (this.finalizarNombre === null) {
        this.mostrarNiveles();
      }
    } catch (error) {
      window.alert(this.textoOpciones[19][spanish] + String(error));
    }
  }

  /////////////////
  // EDIT A NAME //
  /////////////////

  // Opens an input over the level name.
  editarNombre(id: string, nombreOriginal: string, texto: Phaser.GameObjects.Text) {
    this.cerrarNombre(true);

    const input = document.createElement("input");
    input.type = "text";
    input.value = nombreOriginal;
    input.maxLength = MAX_NOMBRE_NIVEL;
    input.style.width = "250px";
    input.style.height = "36px";
    input.style.boxSizing = "border-box";
    input.style.margin = "0";
    input.style.fontFamily = '"Fuente", monospace';
    input.style.fontSize = "16px";
    input.style.lineHeight = "32px";
    input.style.backgroundColor = colorTexto(COLORES.panel);
    input.style.color = colorTexto(COLORES.blanco);
    input.style.border = "2px solid " + colorTexto(COLORES.amarillo);
    input.style.borderRadius = "0";
    input.style.paddingLeft = "8px";
    input.style.paddingRight = "8px";
    input.style.paddingTop = "0";
    input.style.paddingBottom = "0";
    input.style.outline = "none";
    input.style.verticalAlign = "middle";

    const objeto = this.add.dom(80, texto.y, input);
    objeto.setOrigin(0, 0.5);
    objeto.setDepth(100);
    texto.setVisible(false);

    const finalizar = (guardar: boolean) => {
      if (this.finalizarNombre !== finalizar) {
        return;
      }

      this.finalizarNombre = null;
      const escrito = input.value;
      objeto.destroy();
      texto.setVisible(true);
      texto.setColor(colorTexto(COLORES.blanco));

      if (guardar === false || escrito === nombreOriginal) {
        return;
      }

      const nuevoNombre = filtrarTexto(escrito, MAX_NOMBRE_NIVEL).trim();

      if (nuevoNombre === "" || nuevoNombre === nombreOriginal) {
        return;
      }

      this.guardandoNombre = this.guardarNombre(id, nuevoNombre);
    };

    this.finalizarNombre = finalizar;

    input.addEventListener("pointerdown", (evento) => {
      evento.stopPropagation();
    });

    input.addEventListener("keydown", (evento) => {
      evento.stopPropagation();

      if (evento.isComposing) {
        return;
      }

      if (evento.key === "Enter") {
        evento.preventDefault();
        finalizar(true);
      }

      if (evento.key === "Escape") {
        evento.preventDefault();
        finalizar(false);
      }
    });

    input.addEventListener("blur", () => {
      finalizar(true);
    });

    input.focus();
    input.select();
  }
}
