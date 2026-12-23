// communityDemoScene.ts - Manages searching for and downloading community levels.

import { COLORES, colorTexto, oscurecerColor } from "../../ux-ui/colores.ts";
import Phaser from "phaser";
import { spanish } from "../../core/ajustes.ts";
import { InterfazDemo, NORMAL } from "../../ux-ui/interfazDemo.ts";
import { demo } from "../../data/datosDemo.ts";
import { crearBoton } from "../../ux-ui/botones.ts";
import { cargarNivelesServidor } from "../../levels/niveles.ts";
import { crearCampoTexto, MAX_BUSQUEDA } from "../../ux-ui/camposTexto.ts";
import { mostrarAviso } from "../../ux-ui/popup.ts";
import {
  leerPublicaciones,
  leerNivelesUsuario,
  leerNivelesGuardadosBackend,
  publicarNivelBackend,
  actualizarPublicacionBackend,
  despublicarNivelBackend,
  leerNivelPublicadoBackend,
  descargarNivelBackend,
  esNivelDelEditorBackend
} from "../../data/api.ts";
import { apiAEditor } from "../../levels/parserApi.ts";
import { TransitionScene } from "../../core/transitionScene.ts";
import { estaDescargado, dibujarFilas } from "./communityList.ts";

export class CommunityDemoScene extends InterfazDemo {
  textoOpciones: string[][] = [
    ["Could not load levels", "No se pudieron cargar los niveles"],
    ["Name Unavailable", "Nombre no disponible"],
    ["Another published level already has that name.\n\nChoose a different name for your level and try again.", "Ya existe otro nivel publicado con ese nombre.\n\nElegí otro nombre para tu nivel e intentá de nuevo."],
    ["Could not publish the level", "No se pudo publicar el nivel"],
    ["The published level ID has changed.", "Cambió el ID del nivel publicado."],
    ["Could not update the published level", "No se pudo actualizar el nivel publicado"],
    ["Could not hide the level", "No se pudo ocultar el nivel"],
    ["Downloads: unavailable", "Descargas: no disponibles"],
    [" downloads", " descargas"],
    ["Could not download the level", "No se pudo descargar el nivel"],
    ["Could not refresh levels", "No se pudieron actualizar los niveles"],
    ["COMMUNITY LEVELS", "NIVELES DE LA COMUNIDAD"],
    ["Back", "Volver"],
    ["Community", "Comunidad"],
    ["Created", "Creados"],
    ["Published", "Publicados"],
    ["Downloaded", "Descargados"],
    ["Search by ID, author or name", "Buscar por ID, autor o nombre"],
    ["Open Editor", "Abrir editor"],
    ["No created levels.", "No hay niveles creados."],
    ["Test", "Probar"],
    ["Publish", "Publicar"],
    ["Publish Level", "Publicar nivel"],
    ["\"\n\nIt will appear in Community and your published levels.", "\"\n\nAparecerá en Comunidad y en tus niveles publicados."],
    ["Update", "Actualizar"],
    ["Update Published Level", "Actualizar nivel publicado"],
    ["\"\n\nThe new version of the level will be published.", "\"\n\nSe publicará la nueva versión del nivel."],
    ["Published", "Publicado"],
    ["No published levels.", "No hay niveles publicados."],
    ["Download", "Descargar"],
    ["Downloaded", "Descargado"],
    ["You have no published levels.", "No tenés niveles publicados."],
    ["Version ", "Versión "],
    ["Hide", "Ocultar"],
    ["Hide Level", "Ocultar nivel"],
    ["\"\n\nIt will no longer appear in Community. Downloaded copies will be kept.", "\"\n\nDejará de aparecer en Comunidad. Las copias descargadas se conservan."],
    ["You have no downloaded levels.", "No tenés niveles descargados."],
    ["Not completed", "Sin completar"],
    ["Completed", "Completado"],
    ["Play", "Jugar"],
    ["Could not update the download", "No se pudo actualizar la descarga"],
    ["Uninstall", "Desinstalar"],
    ["Uninstall Level", "Desinstalar nivel"],
    ["\"\n\nIt will be removed from Downloaded. You can download it again.", "\"\n\nSe quitará de Descargados. Podés volver a descargarlo."],
    ["Could not uninstall the download", "No se pudo desinstalar la descarga"],
    ["Previous", "Anterior"],
    ["Page ", "Página "],
    ["Next", "Siguiente"]
  ];
  pestana = "Community";
  busqueda = "";
  pagina = 0;
  paginasGuardadas = [0, 0, 0, 0];
  busquedasGuardadas = ["", "", "", ""];
  anchoFilaCreada = 640;
  altoFilaCreada = 52;
  filas: Phaser.GameObjects.GameObject[] = [];
  accionEnCurso = false;

  /////////////////////
  // COMMUNITY SCENE //
  /////////////////////

  constructor() { super("communityDemo"); }

  /////////////////////
  // COMMUNITY ENTRY //
  /////////////////////

  // Restores the requested tab and search.
  init(datos: any) {
    this.accionEnCurso = false;
    this.pestana = "Community";
    this.busqueda = "";
    this.pagina = 0;
    this.filas = [];
    this.paginasGuardadas = [0, 0, 0, 0];
    this.busquedasGuardadas = ["", "", "", ""];
    if (datos && datos.pestana === "Creados") {
      this.pestana = "Creados";
      if (typeof datos.busqueda === "string") this.busqueda = datos.busqueda;
      this.guardarPestana();
    }
  }

  ////////////////
  // TAB NUMBER //
  ////////////////

  indicePestana(nombre: string) {
    if (nombre === "Creados") return 1;
    if (nombre === "Publicados") return 2;
    if (nombre === "Descargados") return 3;
    return 0;
  }

  //////////////////////
  // REMEMBER THE TAB //
  //////////////////////

  // Saves the search and page for this tab.
  guardarPestana() {
    const i = this.indicePestana(this.pestana);
    this.paginasGuardadas[i] = this.pagina;
    this.busquedasGuardadas[i] = this.busqueda;
  }

  /////////////////
  // SWITCH TABS //
  /////////////////

  // Restores the selected tab's search and page.
  cambiarPestana(nombre: string) {
    this.guardarPestana();
    this.pestana = nombre;
    const i = this.indicePestana(nombre);
    this.pagina = this.paginasGuardadas[i];
    this.busqueda = this.busquedasGuardadas[i];
    this.dibujar();
  }

  /////////////////////
  // COPY LEVEL DATA //
  /////////////////////

  copiarMatriz(matriz: any): number[][] {
    if (!Array.isArray(matriz)) return [];
    const copia: number[][] = [];
    for (let i = 0; i < matriz.length; i++) copia.push(matriz[i].slice());
    return copia;
  }

  ////////////////////////
  // COMPARE LEVEL DATA //
  ////////////////////////

  // Checks two grids cell by cell.
  matricesIguales(a: any, b: any): boolean {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    for (let y = 0; y < a.length; y++) {
      if (!Array.isArray(a[y]) || !Array.isArray(b[y]) || a[y].length !== b[y].length) return false;
      for (let x = 0; x < a[y].length; x++) {
        if (a[y][x] !== b[y][x]) return false;
      }
    }
    return true;
  }

  //////////////////////
  // READ CONNECTIONS //
  //////////////////////

  // Uses an empty list for levels without links.
  obtenerLinksNivel(nivel: any): number[][] {
    if (Array.isArray(nivel.links)) return nivel.links;
    return [];
  }

  ///////////////////////////
  // FIND A PUBLISHED COPY //
  ///////////////////////////

  // Matches a draft by author and original ID.
  buscarPublicacionDeNivel(nivel: any): any {
    const usuario = demo.usuarioActual;
    if (!usuario) return null;
    for (let i = 0; i < demo.niveles.length; i++) {
      const publicacion: any = demo.niveles[i];
      if (publicacion.autor === usuario.nombre && publicacion.nivelOriginalId === nivel.id) return publicacion;
    }
    return null;
  }

  /////////////////////
  // PENDING CHANGES //
  /////////////////////

  // Checks for edits since publication.
  publicacionDesactualizada(nivel: any, publicacion: any): boolean {
    if (!publicacion) return false;
    if (nivel.nombre !== publicacion.nombre) return true;
    if (!this.matricesIguales(nivel.tablero, publicacion.tablero)) return true;
    if (!this.matricesIguales(nivel.portales, publicacion.portales)) return true;
    return !this.matricesIguales(this.obtenerLinksNivel(nivel), this.obtenerLinksNivel(publicacion));
  }

  //////////////////////
  // COMMUNITY ACTION //
  //////////////////////

  // Blocks repeated clicks during a request.
  async operar(
    accion: () => Promise<void>,
    titulo = this.textoOpciones[0][spanish]
  ): Promise<boolean> {
    if (this.accionEnCurso) return false;
    this.accionEnCurso = true;
    try {
      await accion();
      return true;
    } catch (error: any) {
      if (this.scene.isActive()) {
        const mensaje = error.message || String(error);
        if (mensaje.indexOf("Ya existe otra publicacion con ese nombre.") !== -1 ||
            mensaje.indexOf("Another published level already has that name.") !== -1) {
          mostrarAviso(
            this,
            this.textoOpciones[1][spanish],
            this.textoOpciones[2][spanish]
          );
        } else {
          window.alert(titulo + "\n\n" + mensaje);
        }
      }
      return false;
    } finally {
      this.accionEnCurso = false;
    }
  }

  /////////////////////
  // PUBLISH A DRAFT //
  /////////////////////

  // Publishes a draft and reloads the list.
  async publicarNivel(nivel: any) {
    const usuario = demo.usuarioActual;
    if (!usuario || usuario.id === 0) return;
    await this.operar(async () => {
      await publicarNivelBackend(usuario.nombre, nivel.nombre, nivel);
      if (demo.usuarioActual !== usuario) return;
      await this.cargarPublicaciones();
      if (this.scene.isActive()) this.cambiarPestana("Publicados");
    }, this.textoOpciones[3][spanish]);
  }

  //////////////////////
  // UPDATE A LISTING //
  //////////////////////

  // Replaces the published board with the latest draft.
  async actualizarPublicacion(nivel: any, publicacion: any) {
    const usuario = demo.usuarioActual;
    if (!usuario || usuario.id === 0 || !publicacion || publicacion.autor !== usuario.nombre) return;
    await this.operar(async () => {
      const actual = await leerNivelPublicadoBackend(publicacion.nombre);
      if (actual.id !== publicacion.id) throw new Error(this.textoOpciones[4][spanish]);
      await actualizarPublicacionBackend(usuario.nombre, nivel, actual);
      if (demo.usuarioActual === usuario) await this.cargarPublicaciones();
    }, this.textoOpciones[5][spanish]);
  }

  ///////////////////////
  // UNPUBLISH A LEVEL //
  ///////////////////////

  async despublicarNivel(nivel: any) {
    const usuario = demo.usuarioActual;
    if (!usuario || usuario.id === 0 || nivel.autor !== usuario.nombre) return;
    await this.operar(async () => {
      await despublicarNivelBackend(nivel.nombre);
      if (demo.usuarioActual !== usuario) return;
      await this.cargarPublicaciones();
      if (this.scene.isActive()) this.cambiarPestana("Creados");
    }, this.textoOpciones[6][spanish]);
  }

  //////////////////////
  // DOWNLOAD A LEVEL //
  //////////////////////

  // Saves or updates a local copy.
  async descargarNivel(nivel: any) {
    const usuario = demo.usuarioActual;
    if (!usuario || usuario.id === 0 || estaDescargado(nivel.id)) return;
    await this.operar(async () => {
      await descargarNivelBackend(usuario.nombre, nivel.nombre);
      if (demo.usuarioActual !== usuario) return;
      await this.cargarPublicaciones();
      if (!this.scene.isActive()) return;
      this.guardarPestana();
      this.pestana = "Descargados";
      this.busqueda = "";
      this.pagina = 0;
      this.dibujar();
    }, this.textoOpciones[9][spanish]);
  }

  //////////////////////
  // COMMUNITY BUTTON //
  //////////////////////

  // Adds a button to the community screen.
  boton(x: number, y: number, ancho: number, titulo: string, accion: () => void,
        color = NORMAL, habilitado = true) {
    const fondo = crearBoton(this, x, y, ancho, titulo, accion);
    fondo.removeAllListeners("pointerover");
    fondo.removeAllListeners("pointerout");
    fondo.setFillStyle(color);
    if (!habilitado) {
      fondo.disableInteractive(true);
      fondo.removeAllListeners("pointermove");
      fondo.removeAllListeners("pointerdown");
      fondo.removeAllListeners("pointerup");
      fondo.setAlpha(0.35);
      return fondo;
    }
    fondo.on("pointerover", () => fondo.setFillStyle(oscurecerColor(color)));
    fondo.on("pointerout", () => fondo.setFillStyle(color));
    return fondo;
  }

  //////////////////////
  // OPEN THE BROWSER //
  //////////////////////

  // Draws the browser and loads the lists.
  create() {
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.pagina = 0;
      this.paginasGuardadas = [0, 0, 0, 0];
      this.filas = [];
    });
    if (!demo.usuarioActual) {
      this.scene.start("usuariosDemo");
      return;
    }

    const alDespertar = () => {
      this.dibujarFilas();
      this.operar(async () => { await this.actualizarNiveles(); }, this.textoOpciones[10][spanish]);
    };
    this.events.on(Phaser.Scenes.Events.WAKE, alDespertar);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.WAKE, alDespertar);
    });
    this.dibujar();
    this.operar(async () => {
      await this.actualizarNiveles();
    }, this.textoOpciones[0][spanish]);
  }

  ////////////////////
  // REFRESH LEVELS //
  ////////////////////

  // Fetches drafts and publications together.
  async actualizarNiveles(): Promise<void> {
    const usuario = demo.usuarioActual;
    if (!usuario || usuario.id === 0) return;

    await Promise.all([
      cargarNivelesServidor(), this.cargarPublicaciones()
    ]);
    if (demo.usuarioActual !== usuario) return;
    if (this.scene.isActive()) this.dibujarFilas();
  }

  ///////////////////
  // COMMUNITY TAB //
  ///////////////////

  // Adds a tab for one level collection.
  crearTab(x: number, y: number, ancho: number, alto: number, texto: string,
           color: number, colorHover: number, activa: boolean, accion: () => void) {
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
    const zona = this.add.zone(x, y, ancho, alto).setInteractive({ useHandCursor: true });
    this.add.text(x, y, texto, { padding: { top: 6, bottom: 6 }, fontFamily: "Fuente", fontSize: "16px", color: colorTexto(COLORES.fondo) }).setOrigin(0.5);
    zona.on("pointerover", () => { if (!activa) dibujar(colorHover); });
    zona.on("pointerout", () => { if (!activa) dibujar(color); });
    zona.on("pointerdown", () => { if (!activa) accion(); });
  }

  //////////////////////
  // COMMUNITY LAYOUT //
  //////////////////////

  // Draws the tabs, search box and results.
  dibujar() {
    for (let i = this.children.list.length - 1; i >= 0; i--) {
      const objeto = this.children.list[i];
      if (objeto.scene) { objeto.disableInteractive(true); objeto.destroy(); }
    }
    this.limpiar();
    this.filas = [];
    if (!demo.usuarioActual) return;
    const titulo = this.texto(400, 25, this.textoOpciones[11][spanish], 26).setOrigin(0.5, 0);
    const centroTitulo = titulo.y + titulo.displayHeight / 2;
    this.boton(100, centroTitulo, 120, this.textoOpciones[12][spanish], () => {
      const transition = this.scene.get("transition") as TransitionScene;
      transition.changeScene(
        this.sys.settings.key,
        "menu",
      );
    }, COLORES.violeta);

    const pestanas = [
      { nombre: "Community", texto: this.textoOpciones[13][spanish], color: COLORES.azul, colorHover: COLORES.azulHover, colorInactivo: COLORES.borde },
      { nombre: "Creados", texto: this.textoOpciones[14][spanish], color: COLORES.verde, colorHover: COLORES.verdeHover, colorInactivo: COLORES.verdeInactivo },
      { nombre: "Publicados", texto: this.textoOpciones[15][spanish], color: COLORES.amarillo, colorHover: COLORES.amarilloHover, colorInactivo: COLORES.amarilloInactivo },
      { nombre: "Descargados", texto: this.textoOpciones[16][spanish], color: COLORES.violeta, colorHover: COLORES.violetaHover, colorInactivo: COLORES.violetaInactivo }
    ];
    let colorActual = COLORES.azul;
    for (let i = 0; i < pestanas.length; i++) {
      const p = pestanas[i];
      const activa = this.pestana === p.nombre;
      let y = 108;
      let alto = 44;
      let color = p.colorInactivo;
      if (activa) { y = 103; alto = 54; color = p.color; colorActual = p.color; }
      this.crearTab(145 + i * 170, y, 170, alto, p.texto, color, p.colorHover,
        activa, () => this.cambiarPestana(p.nombre));
    }
    this.add.rectangle(400, 345, 720, 430, COLORES.panel).setStrokeStyle(4, colorActual);
    const campo = crearCampoTexto(this, 60, 170, 680, this.textoOpciones[17][spanish], MAX_BUSQUEDA, (valor) => {
      this.busqueda = valor;
      this.pagina = 0;
      this.dibujarFilas();
    });
    campo.input.value = this.busqueda;
    campo.input.addEventListener("keydown", (evento) => {
      if (evento.isComposing) return;
      if (evento.key === "Enter") {
        evento.preventDefault();
        evento.stopPropagation();
        campo.input.blur();
      }
    });
    this.dibujarFilas();
  }

  //////////////////
  // REFRESH ROWS //
  //////////////////

  dibujarFilas() {
    dibujarFilas(this);
  }

  ///////////////////////
  // LOAD PUBLICATIONS //
  ///////////////////////

  // Merges public levels, personal listings and downloads.
  async cargarPublicaciones() {
    const usuario = demo.usuarioActual;
    if (!usuario || usuario.id === 0) return;
    const respuestas = await Promise.all([
      leerPublicaciones(), leerNivelesUsuario(usuario.nombre), leerNivelesGuardadosBackend(usuario.nombre)
    ]);
    const recibidas = respuestas[0];
    const propias = respuestas[1];
    const guardadas = respuestas[2];
    if (demo.usuarioActual !== usuario) return;

    for (let i = 0; i < propias.length; i++) {
      let existe = false;
      for (let j = 0; j < recibidas.length; j++) {
        if (recibidas[j].id === propias[i].id) { existe = true; break; }
      }
      if (!existe) recibidas.push(propias[i]);
    }

    const publicaciones: any[] = [];
    for (let i = 0; i < recibidas.length; i++) {
      const nivel = recibidas[i];
      let autorId = -1;
      if (nivel.usuario === usuario.nombre) autorId = usuario.id;
      let descargas = nivel.cantidadDescargas;
      if (typeof descargas !== "number") {
        descargas = -1;
        if (Array.isArray(nivel.descargas)) descargas = nivel.descargas.length;
      }
      const publicacion: any = {
        id: nivel.id, nombre: nivel.nombre, autorId: autorId, autor: nivel.usuario,
        publicado: nivel.publicado, version: nivel.version, descargas: descargas,
        tablero: [], portales: [], links: []
      };
      if (nivel.usuario === usuario.nombre && esNivelDelEditorBackend(nivel)) {
        const datos = apiAEditor(nivel);
        publicacion.nivelOriginalId = datos.id;
        publicacion.tablero = datos.tablero;
        publicacion.portales = datos.portales;
        publicacion.links = this.copiarMatriz(this.obtenerLinksNivel(datos));
      }
      publicaciones.push(publicacion);
    }

    const descargas: any[] = [];
    for (let i = 0; i < guardadas.length; i++) {
      const nivel = guardadas[i];
      if (!esNivelDelEditorBackend(nivel)) continue;
      const datos = apiAEditor(nivel, "online:" + nivel.id);
      let completado = false;
      if (Array.isArray(nivel.usuariosQueCompletaron)) {
        completado = nivel.usuariosQueCompletaron.indexOf(usuario.nombre) !== -1;
      }
      descargas.push({
        usuarioId: usuario.id, nivelId: nivel.id, nombre: nivel.nombre, autor: nivel.usuario,
        version: nivel.version, completado: completado, tablero: datos.tablero,
        portales: datos.portales, links: this.copiarMatriz(this.obtenerLinksNivel(datos))
      });
    }
    demo.niveles = publicaciones;
    demo.descargas = descargas;
    if (this.scene.isActive()) this.dibujarFilas();
  }
}
