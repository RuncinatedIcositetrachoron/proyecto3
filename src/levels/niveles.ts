// niveles.ts - Manages levels created in the editor and their server saves.

import { spanish } from "../core/ajustes.ts";
import { MAX_NOMBRE_NIVEL } from "../ux-ui/camposTexto.ts";
import { demo } from "../data/datosDemo.ts";
import {
  leerNivelesCreadosBackend,
  guardarNivelCreadoBackend,
  renombrarNivelCreadoBackend,
  eliminarNivelCreadoBackend,
  esNivelDelEditorBackend
} from "../data/api.ts";
import type { NivelBackend } from "../data/api.ts";
import { apiAEditor } from "./parserApi.ts";

const textoOpciones: string[][] = [
  ["You must sign in to manage levels.", "Tenés que iniciar sesión para administrar niveles."],
  ["Levels loaded from the server.", "Niveles cargados del servidor."],
  ["You can have a maximum of 60 levels.", "Podés tener como máximo 60 niveles."],
  ["Untitled Level ", "Nivel sin título "],
  ["The server ID is missing. Reload My Levels.", "Falta el ID del servidor. Volvé a cargar Mis niveles."],
  ["The level was not found in My Levels.", "No se encontró el nivel en Mis niveles."]
];

export type Nivel = {
    id: string;
    idServidor?: number;
    nombre: string;
    tablero: number[][];
    ultimaModificacion: number;
    portales: number[][];
    links?: number[][];
    darkLayer?: number[][];
  };

////////////////////
// CURRENT AUTHOR //
////////////////////

function nombreUsuarioActual(): string {
  if (demo.usuarioActual === null || demo.usuarioActual === undefined) {
    throw new Error(textoOpciones[0][spanish]);
  }
  return demo.usuarioActual.nombre;
}

///////////////////////
// SAVE A LOCAL COPY //
///////////////////////

function guardarCopia(niveles: Nivel[], usuario: string): void {
  localStorage.setItem("nivelesCreados:" + usuario, JSON.stringify(niveles));
}

///////////////////////
// READ A LOCAL COPY //
///////////////////////

// Reads the latest edits first.
function leerCopia(usuario: string): Nivel[] {
  const texto = localStorage.getItem("nivelesCreados:" + usuario);
  if (texto === null) return [];
  const niveles: Nivel[] = JSON.parse(texto);
  niveles.sort((a, b) => { return b.ultimaModificacion - a.ultimaModificacion; });
  return niveles;
}

////////////////////
// STORE THE LIST //
////////////////////

export function guardarNiveles(niveles: Nivel[]): void {
  guardarCopia(niveles, nombreUsuarioActual());
}

////////////////////
// EDITOR LIBRARY //
////////////////////

export function obtenerNiveles(): Nivel[] {
  if (demo.usuarioActual === null || demo.usuarioActual === undefined) return [];
  return leerCopia(demo.usuarioActual.nombre);
}

/////////////////////////
// REFRESH THE LIBRARY //
/////////////////////////

// Replaces the local list with server drafts.
export async function cargarNivelesServidor(): Promise<string> {
  const usuario = nombreUsuarioActual();
  const creados = await leerNivelesCreadosBackend(usuario);
  const niveles: Nivel[] = [];
  for (let i = 0; i < creados.length; i++) {
    const recibido = creados[i];
    if (esNivelDelEditorBackend(recibido) === false) {
      continue;
    }
    const nivel: Nivel = apiAEditor(recibido);
    nivel.idServidor = recibido.id;
    niveles.push(nivel);
  }
  guardarCopia(niveles, usuario);
  return textoOpciones[1][spanish];
}

///////////////////
// FREE LEVEL ID //
///////////////////

// Finds an unused local level ID.
function crearIdLocal(niveles: Nivel[]): string {
  let numero = Date.now();
  let ocupado = true;
  while (ocupado) {
    ocupado = false;
    for (let i = 0; i < niveles.length; i++) {
      if (niveles[i].id === String(numero)) {
        ocupado = true;
      }
    }
    if (ocupado) {
      numero++;
    }
  }
  return String(numero);
}

////////////////////
// CREATE A LEVEL //
////////////////////

// Creates a blank board with a unique name.
export async function crearNivel(filas: number, columnas: number): Promise<Nivel> {
  const usuario = nombreUsuarioActual();
  const niveles = leerCopia(usuario);
  if (niveles.length >= 60) throw new Error(textoOpciones[2][spanish]);
  const tablero: number[][] = [];

  for (let fila = 0; fila < filas; fila++) {
    const nuevaFila: number[] = [];

    for (let columna = 0; columna < columnas; columna++) {
      nuevaFila.push(1);
    }

    tablero.push(nuevaFila);
  }

  for (let x = 0; x < columnas; x++) {
    tablero[0][x] = 16;
    tablero[filas - 1][x] = 16;
    if (!(x == 0 || x == 1 || x == columnas - 1 || x == columnas - 2)) tablero[1][x] = 17;
    if (!(x == 0 || x == 1 || x == columnas - 1 || x == columnas- 2)) tablero[filas-2][x] = 20;
  }
  for (let y = 0; y < filas; y++) {
    tablero[y][0] = 16;
    tablero[y][columnas - 1] = 16;
    if (!(y == 0 || y == 1 || y == filas - 1 || y == filas - 2)) tablero[y][1] = 19;
    if (!(y == 0 || y == 1 || y == filas - 1 || y == filas - 2)) tablero[y][columnas-2] = 18;
  }
  tablero[1][1] = 21;
  tablero[1][columnas-2] = 22;
  tablero[filas-2][1] = 24;
  tablero[filas-2][columnas-2] = 23;
  tablero[2][2] = 66; // TILE JUGADOR
  const columnaSalida = Math.floor(columnas / 2);
  tablero[0][columnaSalida] = 69; // PARTE SUPERIOR DE LA PUERTA
  tablero[0][columnaSalida-1] = 17;
  tablero[0][columnaSalida+1] = 17;
  tablero[1][columnaSalida] = 68; // BASE DE LA PUERTA (SEGUNDA FILA)
  for (let y = 1; y < filas; y++) {
    for (let x = 0; x < columnas; x++) {
      if (
        tablero[y][x] === 39 &&
        (tablero[y - 1][x] === 39 || tablero[y - 1][x] === 64)
      ) {
        tablero[y][x] = 64;
      }
    }
  }

  const nuevaId = crearIdLocal(niveles);

  let numeroNombre = 0;

  while (niveles.some((nivel) => {
    return nivel.nombre === textoOpciones[3][spanish] + numeroNombre.toString();
  })) {
    numeroNombre++;
  }

  const nivel: Nivel = {
    id: nuevaId.toString(),
    nombre: textoOpciones[3][spanish] + numeroNombre.toString(),
    tablero: tablero,
    ultimaModificacion: Date.now(),
    portales: crearPortalesVacios(filas, columnas),
    links: [],
  };

  const guardado = await guardarNivelCreadoBackend(usuario, nivel.nombre, nivel);
  nivel.idServidor = guardado.id;
  niveles.push(nivel);
  guardarCopia(niveles, usuario);

  return nivel;
}

////////////////////
// DELETE A LEVEL //
////////////////////

// Removes the draft online and locally.
export async function eliminarNivel(id: string): Promise<void> {
  const usuario = nombreUsuarioActual();
  const niveles = leerCopia(usuario);
  const restantes: Nivel[] = [];
  for (let i = 0; i < niveles.length; i++) {
    const nivel = niveles[i];
    if (nivel.id === id) {
      if (nivel.idServidor === undefined) {
        throw new Error(textoOpciones[4][spanish]);
      }
      await eliminarNivelCreadoBackend(usuario, nivel.idServidor, nivel.id);
    } else {
      restantes.push(nivel);
    }
  }
  guardarCopia(restantes, usuario);
}

//////////////////
// OPEN A LEVEL //
//////////////////

// Looks up a draft or download by ID.
export function obtenerNivel(id: string): Nivel | undefined {
  const niveles = obtenerNiveles();
  for (let i = 0; i < niveles.length; i++) {
    if (niveles[i].id === id) return niveles[i];
  }
  if (demo.usuarioActual !== null && demo.usuarioActual !== undefined) {
    const texto = localStorage.getItem("nivelesGuardados:" + demo.usuarioActual.nombre);
    if (texto !== null) {
      const descargas: NivelBackend[] = JSON.parse(texto);
      for (let i = 0; i < descargas.length; i++) {
        if ("online:" + descargas[i].id === id && esNivelDelEditorBackend(descargas[i])) {
          return apiAEditor(descargas[i], id);
        }
      }
    }
  }
  return undefined;
}

////////////////////
// UPDATE A LEVEL //
////////////////////

// Updates the server and the local copy.
export async function actualizarNivel(nivel: Nivel): Promise<void> {
  const usuario = nombreUsuarioActual();
  const niveles = leerCopia(usuario);
  let indice = -1;
  for (let i = 0; i < niveles.length; i++) {
    if (niveles[i].id === nivel.id) indice = i;
  }
  if (indice === -1) throw new Error(textoOpciones[5][spanish]);
  nivel.ultimaModificacion = Date.now();
  const guardado = await guardarNivelCreadoBackend(usuario, nivel.nombre, nivel);
  nivel.idServidor = guardado.id;
  niveles[indice] = nivel;
  guardarCopia(niveles, usuario);
}

////////////////////
// RENAME A LEVEL //
////////////////////

// Checks the new name before saving it.
export async function renombrarNivel(
  id: string,
  nuevoNombre: string,
): Promise<void> {
  const usuario = nombreUsuarioActual();
  nuevoNombre = nuevoNombre.trim();

  let nombre = "";
  let cantidad = 0;

  for (const letra of nuevoNombre) {
    if (cantidad >= MAX_NOMBRE_NIVEL) {
      break;
    }

    nombre = nombre + letra;
    cantidad++;
  }

  if (nombre === "") {
    return;
  }

  const niveles = leerCopia(usuario);

  for (const nivel of niveles) {
    if (nivel.id === id) {
      if (nivel.nombre === nombre) {
        return;
      }

      if (nivel.idServidor === undefined) {
        throw new Error(textoOpciones[4][spanish]);
      }
      await renombrarNivelCreadoBackend(usuario, nivel.idServidor, nombre, nivel.id);
      nivel.nombre = nombre;
      nivel.ultimaModificacion = Date.now();
      guardarCopia(niveles, usuario);
      return;
    }
  }
}

/////////////////
// COPY A GRID //
/////////////////

// Copies the grid one row at a time.
function copiarMatriz(matriz: number[][]): number[][] {
  const copia: number[][] = [];

  for (const fila of matriz) {
    const filaCopiada: number[] = [];

    for (const numero of fila) {
      filaCopiada.push(numero);
    }

    copia.push(filaCopiada);
  }

  return copia;
}

///////////////////////
// DUPLICATE A LEVEL //
///////////////////////

// Saves an independent copy with a numbered name.
export async function duplicarNivel(id: string): Promise<Nivel | undefined> {
  const usuario = nombreUsuarioActual();
  const niveles = leerCopia(usuario);
  if (niveles.length >= 60) throw new Error(textoOpciones[2][spanish]);

  let original: Nivel | undefined = undefined;
  const nuevaId = crearIdLocal(niveles);

  for (const nivel of niveles) {
    if (nivel.id === id) {
      original = nivel;
    }
  }

  if (original === undefined) {
    return undefined;
  }

  let nombreBase = original.nombre;
  const parentesis = nombreBase.lastIndexOf(" (");

  if (parentesis !== -1 && nombreBase.endsWith(")")) {
    const numeroTexto = nombreBase.substring(
      parentesis + 2,
      nombreBase.length - 1,
    );

    const numero = Number(numeroTexto);

    if (Number.isNaN(numero) === false) {
      nombreBase = nombreBase.substring(0, parentesis);
    }
  }

  let numeroCopia = 1;
  let nuevoNombre = "";
  let nombreOcupado = true;

  while (nombreOcupado) {
    const sufijo = " (" + numeroCopia + ")";
    const limiteBase = MAX_NOMBRE_NIVEL - sufijo.length;

    let baseRecortada = "";
    let cantidad = 0;

    for (const letra of nombreBase) {
      if (cantidad >= limiteBase) {
        break;
      }

      baseRecortada = baseRecortada + letra;
      cantidad++;
    }

    baseRecortada = baseRecortada.trimEnd();
    nuevoNombre = baseRecortada + sufijo;

    nombreOcupado = false;

    for (const nivel of niveles) {
      if (nivel.nombre === nuevoNombre) {
        nombreOcupado = true;
        break;
      }
    }

    if (nombreOcupado) {
      numeroCopia++;
    }
  }

  let linksCopiados: number[][] = [];

  if (original.links !== undefined) {
    linksCopiados = copiarMatriz(original.links);
  }

  const duplicado: Nivel = {
    id: nuevaId.toString(),
    nombre: nuevoNombre,
    tablero: copiarMatriz(original.tablero),
    portales: copiarMatriz(original.portales),
    ultimaModificacion: Date.now(),
    links: linksCopiados,
  };

  if (original.darkLayer !== undefined) {
    duplicado.darkLayer = copiarMatriz(original.darkLayer);
  }

  const guardado = await guardarNivelCreadoBackend(usuario, duplicado.nombre, duplicado);
  duplicado.idServidor = guardado.id;
  niveles.push(duplicado);
  guardarCopia(niveles, usuario);

  return duplicado;
}

///////////////////////
// EMPTY PORTAL GRID //
///////////////////////

// Fills the portal grid with −1.
export function crearPortalesVacios(filas: number, columnas: number): number[][] {
  const portales: number[][] = [];
  for (let fila = 0; fila < filas; fila++) {
    const nuevaFila: number[] = [];
    for (let columna = 0; columna < columnas; columna++) {
      nuevaFila.push(-1);
    }
    portales.push(nuevaFila);
  }
  return portales;
}
