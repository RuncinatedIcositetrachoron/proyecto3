// communityList.ts - Draws rows for published and downloaded levels.

import { COLORES, colorTexto } from "../../ux-ui/colores.ts";
import { spanish } from "../../core/ajustes.ts";
import { VERDE, ROJO, NORMAL } from "../../ux-ui/interfazDemo.ts";
import { demo } from "../../data/datosDemo.ts";
import { obtenerNiveles } from "../../levels/niveles.ts";
import { mostrarConfirmacion } from "../../ux-ui/popup.ts";
import { descargarNivelBackend, eliminarNivelGuardadoBackend } from "../../data/api.ts";
import { TransitionScene } from "../../core/transitionScene.ts";
import type { CommunityDemoScene } from "./communityDemoScene.ts";

////////////////////
// DOWNLOAD COUNT //
////////////////////

function textoDescargas(escena: CommunityDemoScene, cantidad: number): string {
  if (cantidad < 0) return escena.textoOpciones[7][spanish];
  return cantidad + escena.textoOpciones[8][spanish];
}

////////////////
// SAVED COPY //
////////////////

export function estaDescargado(id: number): boolean {
  const usuario = demo.usuarioActual;
  if (!usuario) return false;
  for (let i = 0; i < demo.descargas.length; i++) {
    if (demo.descargas[i].usuarioId === usuario.id && demo.descargas[i].nivelId === id) return true;
  }
  return false;
}

////////////////////////
// PUBLICATION STATUS //
////////////////////////

function estaPublicado(escena: CommunityDemoScene, nivel: any): boolean {
  const publicacion = escena.buscarPublicacionDeNivel(nivel);
  return publicacion !== null && publicacion.publicado === true;
}

/////////////////
// DRAFT ORDER //
/////////////////

// Sorts by last edit, unpublished drafts first.
function obtenerCreadosOrdenados(escena: CommunityDemoScene) {
  const niveles = obtenerNiveles().slice();
  niveles.sort((a, b) => b.ultimaModificacion - a.ultimaModificacion);
  const sinPublicar = [];
  const publicados = [];
  for (let i = 0; i < niveles.length; i++) {
    if (estaPublicado(escena, niveles[i])) publicados.push(niveles[i]);
    else sinPublicar.push(niveles[i]);
  }
  return sinPublicar.concat(publicados);
}

////////////////////
// DOWNLOAD ORDER //
////////////////////

// Shows unfinished downloads first.
function obtenerDescargadosOrdenados() {
  const pendientes: any[] = [];
  const completados: any[] = [];
  const usuario = demo.usuarioActual;
  if (!usuario) return pendientes;
  for (let i = demo.descargas.length - 1; i >= 0; i--) {
    const nivel = demo.descargas[i];
    if (nivel.usuarioId !== usuario.id) continue;
    if (nivel.completado) completados.push(nivel);
    else pendientes.push(nivel);
  }
  return pendientes.concat(completados);
}

//////////////////
// CURRENT LIST //
//////////////////

// Replaces the rows for the active tab.
export function dibujarFilas(escena: CommunityDemoScene) {
  for (let i = 0; i < escena.filas.length; i++) {
    const objeto = escena.filas[i];
    if (objeto.scene) {
      objeto.emit("ocultarTooltip");
      objeto.disableInteractive(true);
      objeto.destroy();
    }
  }
  escena.filas = [];
  if (!demo.usuarioActual) return;
  const cantidadAntes = escena.children.list.length;
  if (escena.pestana === "Creados") mostrarCreados(escena);
  if (escena.pestana === "Community") mostrarCommunity(escena);
  if (escena.pestana === "Publicados") mostrarPublicados(escena);
  if (escena.pestana === "Descargados") mostrarDescargados(escena);
  for (let i = cantidadAntes; i < escena.children.list.length; i++) escena.filas.push(escena.children.list[i]);
}

/////////////////////
// EDITOR SHORTCUT //
/////////////////////

// Opens My Levels from the community screen.
function crearBotonEditor(escena: CommunityDemoScene) {
  const fondo = escena.add.rectangle(400, 249, escena.anchoFilaCreada - 2,
    escena.altoFilaCreada - 2, COLORES.panel, 0);
  fondo.setStrokeStyle(2, COLORES.borde).setInteractive({ useHandCursor: true });
  const texto = escena.texto(400, 249, escena.textoOpciones[18][spanish], 20).setOrigin(0.5);
  texto.setColor(colorTexto(COLORES.blanco));
  fondo.on("pointerover", () => {
    fondo.setFillStyle(COLORES.azul, 0.15).setStrokeStyle(2, COLORES.azul);
    texto.setColor(colorTexto(COLORES.blanco));
  });
  fondo.on("pointerout", () => {
    fondo.setFillStyle(COLORES.panel, 0).setStrokeStyle(2, COLORES.borde);
    texto.setColor(colorTexto(COLORES.blanco));
  });
  fondo.on("pointerdown", () => {
    escena.guardarPestana();
    escena.scene.start("LevelsScene", { escenaAnterior: "communityDemo", busquedaCommunity: escena.busqueda });
  });
}

////////////////////
// CREATED LEVELS //
////////////////////

// Offers Publish or Update for each draft.
function mostrarCreados(escena: CommunityDemoScene) {
  let niveles = obtenerCreadosOrdenados(escena);
  const consulta = escena.busqueda.trim().toLowerCase();
  if (consulta !== "") {
    const filtrados = [];
    for (let i = 0; i < niveles.length; i++) {
      if (niveles[i].nombre.toLowerCase().indexOf(consulta) !== -1 || String(niveles[i].id) === consulta) {
        filtrados.push(niveles[i]);
      }
    }
    niveles = filtrados;
  }
  const paginas = Math.max(1, Math.ceil((niveles.length + 1) / 4));
  corregirPagina(escena, paginas);
  let inicio = escena.pagina * 4 - 1;
  let cantidad = 4;
  let primeraY = 249;
  if (escena.pagina === 0) {
    crearBotonEditor(escena);
    inicio = 0;
    cantidad = 3;
    primeraY = 313;
  }
  const visibles = niveles.slice(inicio, inicio + cantidad);
  if (visibles.length === 0) escena.texto(400, 377, escena.textoOpciones[19][spanish]).setOrigin(0.5);
  for (let i = 0; i < visibles.length; i++) {
    const nivel = visibles[i];
    const y = primeraY + i * 64;
    escena.add.rectangle(400, y, escena.anchoFilaCreada, escena.altoFilaCreada, COLORES.panel);
    const nombre = escena.texto(80, y, nivel.nombre, 19).setOrigin(0, 0.5);
    let visible = nivel.nombre;
    while (nombre.width > 300 && visible.length > 0) {
      visible = visible.substring(0, visible.length - 1);
      nombre.setText(visible + "...");
    }
    escena.boton(475, y, 150, escena.textoOpciones[20][spanish], () => {
      const transition = escena.scene.get("transition") as TransitionScene;
      transition.changeScene(
        escena.sys.settings.key,
          "game",
          {
            nivelId: nivel.id, escenaAnterior: "communityDemo", testeando: true
          }
        );
      escena.scene.sleep();
    }, COLORES.violeta);
    const publicacion = escena.buscarPublicacionDeNivel(nivel);
    if (publicacion === null || publicacion.publicado === false) {
      escena.boton(640, y, 160, escena.textoOpciones[21][spanish], () => {
        mostrarConfirmacion(escena, escena.textoOpciones[22][spanish],
          '"' + nivel.nombre + escena.textoOpciones[23][spanish],
          escena.textoOpciones[21][spanish], VERDE, () => { escena.publicarNivel(nivel); });
      }, VERDE);
    } else if (escena.publicacionDesactualizada(nivel, publicacion)) {
      escena.boton(640, y, 160, escena.textoOpciones[24][spanish], () => {
        mostrarConfirmacion(escena, escena.textoOpciones[25][spanish],
          '"' + nivel.nombre + escena.textoOpciones[26][spanish],
          escena.textoOpciones[24][spanish], COLORES.amarillo, () => { escena.actualizarPublicacion(nivel, publicacion); });
      }, COLORES.amarillo);
    } else {
      escena.boton(640, y, 160, escena.textoOpciones[27][spanish], () => {}, NORMAL, false);
    }
  }
  paginacion(escena, paginas);
}

/////////////////////////
// SEARCH PUBLICATIONS //
/////////////////////////

// Matches ID, title or author.
function buscarPublicaciones(escena: CommunityDemoScene, niveles: any[]): any[] {
  const consulta = escena.busqueda.trim().toLowerCase();
  if (consulta === "") return niveles;
  const resultado = [];
  for (let i = 0; i < niveles.length; i++) {
    const nivel = niveles[i];
    if (String(nivel.id) === consulta || nivel.nombre.toLowerCase().indexOf(consulta) !== -1 ||
        nivel.autor.toLowerCase().indexOf(consulta) !== -1) resultado.push(nivel);
  }
  return resultado;
}

//////////////////////
// COMMUNITY LEVELS //
//////////////////////

// Lists public levels by download count.
function mostrarCommunity(escena: CommunityDemoScene) {
  const niveles: any[] = [];
  for (let i = 0; i < demo.niveles.length; i++) {
    if (demo.niveles[i].publicado === true) niveles.push(demo.niveles[i]);
  }
  const filtrados = buscarPublicaciones(escena, niveles);
  filtrados.sort((a, b) => b.descargas - a.descargas);
  const paginas = calcularPaginas(filtrados.length);
  corregirPagina(escena, paginas);
  const visibles = filtrados.slice(escena.pagina * 3, escena.pagina * 3 + 3);
  if (visibles.length === 0) escena.texto(400, 345, escena.textoOpciones[28][spanish]).setOrigin(0.5);
  for (let i = 0; i < visibles.length; i++) {
    const nivel = visibles[i];
    const y = 238 + i * 100;
    escena.add.rectangle(400, y + 7, 680, 80, COLORES.panel);
    escena.texto(80, y - 26, nivel.nombre, 19);
    escena.texto(80, y, "ID " + nivel.id + " - " + nivel.autor, 14).setColor(colorTexto(COLORES.textoSecundario));
    escena.texto(80, y + 23, textoDescargas(escena, nivel.descargas), 14).setColor(colorTexto(COLORES.textoSecundario));
    const descargado = estaDescargado(nivel.id);
    let textoBoton = escena.textoOpciones[29][spanish];
    if (descargado) textoBoton = escena.textoOpciones[30][spanish];
    escena.boton(630, y + 7, 180, textoBoton, () => { escena.descargarNivel(nivel); }, VERDE, !descargado);
  }
  paginacion(escena, paginas);
}

//////////////////////
// PUBLISHED LEVELS //
//////////////////////

// Shows the author's published versions.
function mostrarPublicados(escena: CommunityDemoScene) {
  const usuario = demo.usuarioActual;
  if (!usuario) return;
  const niveles: any[] = [];
  for (let i = 0; i < demo.niveles.length; i++) {
    const nivel = demo.niveles[i];
    if (nivel.autorId === usuario.id && nivel.publicado === true) niveles.push(nivel);
  }
  const filtrados = buscarPublicaciones(escena, niveles);
  const paginas = calcularPaginas(filtrados.length);
  corregirPagina(escena, paginas);
  const visibles = filtrados.slice(escena.pagina * 3, escena.pagina * 3 + 3);
  if (visibles.length === 0) escena.texto(400, 345, escena.textoOpciones[31][spanish]).setOrigin(0.5);
  for (let i = 0; i < visibles.length; i++) {
    const nivel = visibles[i];
    const y = 238 + i * 100;
    escena.add.rectangle(400, y + 7, 680, 80, COLORES.panel);
    const nombre = escena.texto(80, y - 26, nivel.nombre, 19);
    let visible = nivel.nombre;
    while (nombre.width > 300 && visible.length > 0) {
      visible = visible.substring(0, visible.length - 1);
      nombre.setText(visible + "...");
    }
    escena.texto(80, y, "ID " + nivel.id, 14).setColor(colorTexto(COLORES.textoSecundario));
    escena.texto(80, y + 23, escena.textoOpciones[32][spanish] + nivel.version + " - " + textoDescargas(escena, nivel.descargas), 14)
      .setColor(colorTexto(COLORES.textoSecundario));
    const descargado = estaDescargado(nivel.id);
    let textoBoton = escena.textoOpciones[29][spanish];
    if (descargado) textoBoton = escena.textoOpciones[30][spanish];
    escena.boton(475, y + 7, 150, textoBoton, () => { escena.descargarNivel(nivel); }, VERDE, !descargado);
    escena.boton(640, y + 7, 160, escena.textoOpciones[33][spanish], () => {
      mostrarConfirmacion(escena, escena.textoOpciones[34][spanish],
        '"' + nivel.nombre + escena.textoOpciones[35][spanish],
        escena.textoOpciones[33][spanish], ROJO, () => { escena.despublicarNivel(nivel); });
    }, ROJO);
  }
  paginacion(escena, paginas);
}

///////////////////////
// DOWNLOADED LEVELS //
///////////////////////

// Shows progress and available updates.
function mostrarDescargados(escena: CommunityDemoScene) {
  const usuario = demo.usuarioActual;
  if (!usuario) return;
  let niveles = obtenerDescargadosOrdenados();
  const consulta = escena.busqueda.trim().toLowerCase();
  if (consulta !== "") {
    const filtrados = [];
    for (let i = 0; i < niveles.length; i++) {
      const nivel = niveles[i];
      if (String(nivel.nivelId) === consulta || nivel.nombre.toLowerCase().indexOf(consulta) !== -1 ||
          nivel.autor.toLowerCase().indexOf(consulta) !== -1) filtrados.push(nivel);
    }
    niveles = filtrados;
  }
  const paginas = calcularPaginas(niveles.length);
  corregirPagina(escena, paginas);
  const visibles = niveles.slice(escena.pagina * 3, escena.pagina * 3 + 3);
  if (visibles.length === 0) escena.texto(400, 345, escena.textoOpciones[36][spanish]).setOrigin(0.5);
  for (let i = 0; i < visibles.length; i++) {
    const nivel = visibles[i];
    const y = 238 + i * 100;
    escena.add.rectangle(400, y + 7, 680, 80, COLORES.panel);
    escena.texto(80, y - 26, nivel.nombre, 19);
    escena.texto(80, y, "ID " + nivel.nivelId + " - " + nivel.autor, 14).setColor(colorTexto(COLORES.textoSecundario));
    let estado = escena.textoOpciones[37][spanish];
    if (nivel.completado) estado = escena.textoOpciones[38][spanish];
    escena.texto(80, y + 23, estado, 14).setColor(colorTexto(COLORES.textoSecundario));
    let original: any = null;
    for (let j = 0; j < demo.niveles.length; j++) {
      const p: any = demo.niveles[j];
      if (p.id === nivel.nivelId && p.publicado === true) { original = p; break; }
    }
    let hayActualizacion = false;
    if (original !== null && (original.version > nivel.version || original.nombre !== nivel.nombre)) {
      hayActualizacion = true;
    }
    let textoBoton = escena.textoOpciones[39][spanish];
    let colorBoton = VERDE;
    if (hayActualizacion) { textoBoton = escena.textoOpciones[24][spanish]; colorBoton = COLORES.amarillo; }
    escena.boton(475, y + 7, 150, textoBoton, () => {
      if (hayActualizacion && original !== null) {
        escena.operar(async () => {
          await descargarNivelBackend(usuario.nombre, original.nombre);
          if (demo.usuarioActual === usuario) await escena.cargarPublicaciones();
        }, escena.textoOpciones[40][spanish]);
        return;
      }
      const transition = escena.scene.get("transition") as TransitionScene;
      transition.changeScene(
        escena.sys.settings.key,
          "game",
          {
            nivelDescargado: nivel, nivelId: "online:" + nivel.nivelId,
            idGlobal: nivel.nivelId, escenaAnterior: "communityDemo", modoTest: false, testeando: false
          }
        );
      escena.scene.sleep();
    }, colorBoton);
    escena.boton(640, y + 7, 160, escena.textoOpciones[41][spanish], () => {
      mostrarConfirmacion(escena, escena.textoOpciones[42][spanish],
        '"' + nivel.nombre + escena.textoOpciones[43][spanish],
        escena.textoOpciones[41][spanish], ROJO, () => {
          escena.operar(async () => {
            await eliminarNivelGuardadoBackend(usuario.nombre, nivel.nivelId);
            if (demo.usuarioActual === usuario) await escena.cargarPublicaciones();
          }, escena.textoOpciones[44][spanish]);
        });
    }, ROJO);
  }
  paginacion(escena, paginas);
}

////////////////
// PAGE COUNT //
////////////////

function calcularPaginas(cantidad: number) { return Math.max(1, Math.ceil(cantidad / 3)); }

/////////////////
// PAGE LIMITS //
/////////////////

function corregirPagina(escena: CommunityDemoScene, paginas: number) {
  if (escena.pagina < 0) escena.pagina = 0;
  if (escena.pagina >= paginas) escena.pagina = paginas - 1;
  escena.guardarPestana();
}

///////////////////
// PAGE CONTROLS //
///////////////////

function paginacion(escena: CommunityDemoScene, paginas: number) {
  escena.boton(150, 520, 180, escena.textoOpciones[45][spanish], () => { escena.pagina--; dibujarFilas(escena); }, NORMAL, escena.pagina > 0);
  escena.texto(400, 520, escena.textoOpciones[46][spanish] + (escena.pagina + 1) + " / " + paginas, 16).setOrigin(0.5);
  escena.boton(650, 520, 180, escena.textoOpciones[47][spanish], () => { escena.pagina++; dibujarFilas(escena); }, NORMAL,
    escena.pagina < paginas - 1);
}
