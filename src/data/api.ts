// api.ts - Sends account, level and progress requests to the server.

import { editorAApi, apiAEditor } from "../levels/parserApi.ts";
import type { ElementoAPI, NivelEditor } from "../levels/parserApi.ts";

const API = "http://localhost:3000";

////////////////////
// SERVER REQUEST //
////////////////////

// Sends JSON and checks the response.
async function pedir(ruta: string, metodo = "GET", datos?: any): Promise<any> {
  const opciones: RequestInit = { method: metodo };
  if (datos !== undefined) {
    opciones.headers = { "Content-Type": "application/json" };
    opciones.body = JSON.stringify(datos);
  }

  const respuesta = await fetch(API + ruta, opciones);
  const texto = await respuesta.text();
  let resultado: any = null;

  if (texto !== "") {
    try {
      resultado = JSON.parse(texto);
    } catch {
      throw new Error(metodo + " " + ruta + " returned HTML or text instead of JSON (HTTP " + respuesta.status + ").");
    }
  }

  if (respuesta.ok === false) {
    let mensaje = "Server error";
    if (resultado !== null && typeof resultado.estatus === "string") {
      mensaje = resultado.estatus;
    }
    throw new Error(metodo + " " + ruta + " (HTTP " + respuesta.status + "): " + mensaje);
  }
  return resultado;
}

////////////////////
// SERVER RECORDS //
////////////////////

// Level, profile and save file formats.
export type NivelBackend = {
  id: number;
  nombre: string;
  usuario: string;
  publicado: boolean;
  version: number;
  elementos: ElementoAPI[];
  usuariosQueCompletaron: string[];
  descargas: string[];
  cantidadDescargas: number;
};

export type ArchivoGuardadoBackend = {
  username: string;
  nivelesCreados: NivelBackend[];
  nivelesGuardados: NivelBackend[];
  nivelesOG1: boolean[];
  nivelesOG2: boolean[];
  nivelesOG3: boolean[];
};

export type PerfilBackend = {
  username: string;
  password: string;
  profileID: number;
};

export type ConfiguracionBackend = {
  theme: string;
  volumeMusic: number;
  volumeSFX: number;
  language: string;
  user: string;
};

// USUARIOS Y CONFIGURACION

/////////////////////////
// SERVER AVAILABILITY //
/////////////////////////

// Checks that /health returns OK.
export async function comprobarBackendActivo(): Promise<boolean> {
  const respuesta = await fetch(API + "/health");
  if (respuesta.ok === false) {
    throw new Error("Could not connect to the server (HTTP " + respuesta.status + ").");
  }
  return (await respuesta.text()).trim() === "OK";
}

///////////////////////
// CREATE AN ACCOUNT //
///////////////////////

export async function registrarPerfil(nombre: string, contrasena: string): Promise<void> {
  await pedir("/saveProfile", "POST", { username: nombre, password: contrasena });
}

////////////////////
// READ A PROFILE //
////////////////////

export async function obtenerPerfil(nombre: string): Promise<PerfilBackend> {
  const datos = await pedir("/" + encodeURIComponent(nombre));
  return datos.profileData;
}

/////////////
// SIGN IN //
/////////////

export async function autenticarPerfil(nombre: string, contrasena: string): Promise<PerfilBackend> {
  await pedir("/logProfile", "POST", { username: nombre, password: contrasena });
  return await obtenerPerfil(nombre);
}

//////////////////////
// READ PREFERENCES //
//////////////////////

export async function obtenerConfiguracion(nombre: string): Promise<ConfiguracionBackend> {
  return await pedir("/" + encodeURIComponent(nombre) + "/configs");
}

//////////////////////
// SAVE PREFERENCES //
//////////////////////

// Reads the settings back after saving.
export async function guardarConfiguracion(
  nombre: string, tema: string, volumenMusica: number, volumenEfectos: number, idioma: string
): Promise<void> {
  await pedir("/" + encodeURIComponent(nombre) + "/saveConfigs", "POST", {
    theme: tema, volumeMusic: volumenMusica, volumeSFX: volumenEfectos, language: idioma
  });
  const config = await obtenerConfiguracion(nombre);
  if (config.theme !== tema || config.volumeMusic !== volumenMusica ||
      config.volumeSFX !== volumenEfectos || config.language !== idioma) {
    throw new Error("The server did not save the requested settings.");
  }
}

// PUBLICACIONES Y NIVELES CREADOS

///////////////////////
// COMMUNITY CATALOG //
///////////////////////

export async function leerPublicaciones(): Promise<NivelBackend[]> {
  return await pedir("/loadLevels");
}

//////////////////////
// AUTHOR'S CATALOG //
//////////////////////

// Lists one user's published levels.
export async function leerPublicacionesUsuarioBackend(usuario: string): Promise<NivelBackend[]> {
  try {
    return await pedir("/loadLevels/" + encodeURIComponent(usuario));
  } catch (error: any) {
    const mensaje = String(error);
    if (mensaje.indexOf("No-se-han-encontrado-niveles-a-nombre-de-ese-usuario") !== -1 ||
        mensaje.indexOf("No-se-ha-encontrado-el-usuario-marcado") !== -1) {
      return [];
    }
    throw error;
  }
}

////////////////////
// PROFILE LEVELS //
////////////////////

export async function leerNivelesUsuario(usuario: string): Promise<NivelBackend[]> {
  const datos = await pedir("/" + encodeURIComponent(usuario));
  return datos.createdLevels;
}

///////////////
// SAVE FILE //
///////////////

// Loads the user's boards, downloads and progress.
export async function leerArchivoGuardadoBackend(usuario: string): Promise<ArchivoGuardadoBackend> {
  return await pedir("/saveFile/" + encodeURIComponent(usuario));
}

////////////////////
// CREATED LEVELS //
////////////////////

export async function leerNivelesCreadosBackend(usuario: string): Promise<NivelBackend[]> {
  const archivo = await leerArchivoGuardadoBackend(usuario);
  return archivo.nivelesCreados;
}

///////////////////
// EDITOR FORMAT //
///////////////////

// Checks for the editor's version tag.
export function esNivelDelEditorBackend(nivel: NivelBackend): boolean {
  if (nivel === null || !Array.isArray(nivel.elementos)) return false;
  for (let i = 0; i < nivel.elementos.length; i++) {
    const elemento = nivel.elementos[i];
    if (elemento !== null && elemento.tipo !== undefined) {
      const propiedad = elemento.tipo.propiedadEspecial;
      if (typeof propiedad === "string" && propiedad.startsWith("community/editor/1:")) {
        return true;
      }
    }
  }
  return false;
}

//////////////////////////
// SAVE AN EDITOR LEVEL //
//////////////////////////

// Saves a board and finds its server ID.
export async function guardarNivelCreadoBackend(
  usuario: string, nombre: string, nivel?: NivelEditor
): Promise<NivelBackend> {
  if (nivel !== undefined) {
    const datos = editorAApi(nivel, usuario);
    datos.nombre = nombre;
    await pedir("/saveLevel", "POST", datos);
  }

  const creados = await leerNivelesCreadosBackend(usuario);
  for (let i = 0; i < creados.length; i++) {
    if (creados[i].nombre === nombre) return creados[i];
  }
  throw new Error("Could not find the created level: " + nombre);
}

////////////////////
// RENAME A DRAFT //
////////////////////

export async function renombrarNivelCreadoBackend(
  usuario: string, id: number, nombre: string, _idLocal?: string
): Promise<void> {
  await pedir("/level/name/offline/" + id, "PATCH", { username: usuario, nombre: nombre });
}

////////////////////
// DELETE A DRAFT //
////////////////////

export async function eliminarNivelCreadoBackend(
  usuario: string, id: number, _idLocal?: string
): Promise<void> {
  await pedir("/level/delete/" + id, "DELETE", { username: usuario });
}

////////////////////////
// READ A PUBLICATION //
////////////////////////

export async function leerNivelPublicadoBackend(nombre: string): Promise<NivelBackend> {
  return await pedir("/loadLevels/level/" + encodeURIComponent(nombre));
}

//////////////////////
// PUBLICATION NAME //
//////////////////////

// Checks whether the title is taken.
async function comprobarNombrePublicacionBackend(
  usuario: string, nombre: string, id?: number
): Promise<void> {
  const visibles = await leerPublicaciones();
  const propias = await leerNivelesUsuario(usuario);
  const publicaciones = visibles.concat(propias);
  for (let i = 0; i < publicaciones.length; i++) {
    const publicacion = publicaciones[i];
    if (publicacion.nombre === nombre &&
        (publicacion.id !== id || publicacion.usuario !== usuario)) {
      throw new Error("Another published level already has that name. Choose a different name.");
    }
  }
  try {
    const encontrada = await leerNivelPublicadoBackend(nombre);
    if (encontrada.id !== id || encontrada.usuario !== usuario) {
      throw new Error("Another published level already has that name. Choose a different name.");
    }
  } catch (error) {
    if (String(error).indexOf("(HTTP 404)") === -1) throw error;
  }
}

/////////////////////
// PUBLISH A LEVEL //
/////////////////////

// Publishes a draft or restores a hidden listing.
export async function publicarNivelBackend(
  usuario: string, nombre: string, nivel?: NivelEditor
): Promise<void> {
  const publicaciones = await leerNivelesUsuario(usuario);
  let existente: NivelBackend | null = null;

  for (let i = 0; i < publicaciones.length; i++) {
    if (publicaciones[i].nombre === nombre) {
      if (nivel !== undefined &&
          (esNivelDelEditorBackend(publicaciones[i]) === false || apiAEditor(publicaciones[i]).id !== nivel.id)) {
        throw new Error("Another published level already has that name. Choose a different name.");
      }
      existente = publicaciones[i];
      break;
    }
  }

  let id: number | undefined;
  if (existente !== null) id = existente.id;
  await comprobarNombrePublicacionBackend(usuario, nombre, id);
  await guardarNivelCreadoBackend(usuario, nombre, nivel);

  if (existente !== null) {
    if (existente.publicado === false) {
      await pedir("/level/show/" + encodeURIComponent(nombre), "PUT");
    }
    return;
  }

  await pedir("/publishLevel/" + encodeURIComponent(usuario), "POST", { nombre: nombre });
}

////////////////////////
// HIDE A PUBLICATION //
////////////////////////

export async function despublicarNivelBackend(nombre: string): Promise<void> {
  await pedir("/level/hide/" + encodeURIComponent(nombre), "PUT");
}

//////////////////////////
// RENAME A PUBLICATION //
//////////////////////////

// Checks for duplicate titles before renaming.
export async function renombrarPublicacionBackend(id: number, nombre: string): Promise<void> {
  const publicaciones = await leerPublicaciones();
  for (let i = 0; i < publicaciones.length; i++) {
    if (publicaciones[i].nombre === nombre && publicaciones[i].id !== id) {
      throw new Error("Another published level already has that name. Choose a different name.");
    }
  }
  await pedir("/level/name/online/" + id, "PATCH", { nombre: nombre });
}

//////////////////////////
// UPDATE A PUBLICATION //
//////////////////////////

// Updates the public copy from the draft.
export async function actualizarPublicacionBackend(
  usuario: string,
  nivel: NivelEditor,
  publicacion: NivelBackend
): Promise<void> {
  if (publicacion.usuario !== usuario) {
    throw new Error("This published level belongs to another user.");
  }
  await comprobarNombrePublicacionBackend(usuario, nivel.nombre, publicacion.id);
  await guardarNivelCreadoBackend(usuario, nivel.nombre, nivel);
  const datos = editorAApi(nivel, usuario, publicacion);
  if (nivel.nombre !== publicacion.nombre) {
    await renombrarPublicacionBackend(
      publicacion.id,
      nivel.nombre
    );
  }
  await pedir(
    "/level/" + encodeURIComponent(nivel.nombre),
    "PUT",
    datos
  );
}

// DESCARGAS Y PROGRESO DE COMMUNITY

///////////////////////
// DOWNLOADED LEVELS //
///////////////////////

export async function leerNivelesGuardadosBackend(usuario: string): Promise<NivelBackend[]> {
  const archivo = await leerArchivoGuardadoBackend(usuario);
  return archivo.nivelesGuardados;
}

//////////////////////
// DOWNLOAD A LEVEL //
//////////////////////

// Fetches the latest published version.
export async function descargarNivelBackend(usuario: string, nombre: string): Promise<NivelBackend> {
  const publicado = await leerNivelPublicadoBackend(nombre);
  const guardados = await leerNivelesGuardadosBackend(usuario);

  for (let i = 0; i < guardados.length; i++) {
    const anterior = guardados[i];
    if (anterior.id === publicado.id && anterior.usuario === publicado.usuario) {
      if (anterior.version === publicado.version && anterior.nombre === publicado.nombre) {
        return anterior;
      }

      await pedir("/deleteLevelUser/" + encodeURIComponent(anterior.nombre), "DELETE", {
        username: usuario
      });
      break;
    }
  }

  await pedir("/saveLevelUser/" + encodeURIComponent(publicado.nombre), "POST", {
    username: usuario
  });

  const nuevas = await leerNivelesGuardadosBackend(usuario);
  for (let i = 0; i < nuevas.length; i++) {
    if (nuevas[i].id === publicado.id && nuevas[i].usuario === publicado.usuario) {
      return nuevas[i];
    }
  }
  throw new Error("The server did not register the download.");
}

///////////////////////
// DELETE A DOWNLOAD //
///////////////////////

// Finds a download by ID and removes it.
export async function eliminarNivelGuardadoBackend(usuario: string, id: number): Promise<void> {
  const guardados = await leerNivelesGuardadosBackend(usuario);
  for (let i = 0; i < guardados.length; i++) {
    if (guardados[i].id === id) {
      await pedir("/deleteLevelUser/" + encodeURIComponent(guardados[i].nombre), "DELETE", {
        username: usuario
      });
      return;
    }
  }
  throw new Error("Could not find the download to uninstall.");
}

/////////////////////////
// COMPLETE A DOWNLOAD //
/////////////////////////

// Saves the win and verifies it on the server.
export async function completarNivelDescargadoBackend(usuario: string, id: number): Promise<void> {
  const guardados = await leerNivelesGuardadosBackend(usuario);
  let descarga: NivelBackend | null = null;

  for (let i = 0; i < guardados.length; i++) {
    if (guardados[i].id === id) {
      descarga = guardados[i];
      break;
    }
  }

  if (descarga === null) throw new Error("Could not find the downloaded level.");
  if (descarga.usuariosQueCompletaron.indexOf(usuario) !== -1) return;

  await pedir("/level/" + encodeURIComponent(descarga.nombre), "POST", { username: usuario });

  const actualizados = await leerNivelesGuardadosBackend(usuario);
  for (let i = 0; i < actualizados.length; i++) {
    if (actualizados[i].id === id &&
        actualizados[i].usuariosQueCompletaron.indexOf(usuario) !== -1) {
      return;
    }
  }
  throw new Error("The server did not save progress for the downloaded level.");
}

// NIVELES ORIGINALES (OG)

//////////////////////
// OFFICIAL CATALOG //
//////////////////////

export async function leerNivelesOriginalesBackend(): Promise<NivelBackend[]> {
  return await pedir("/loadLevels/original/all");
}

////////////////////
// OFFICIAL LEVEL //
////////////////////

export async function leerNivelOriginalBackend(numero: number): Promise<NivelBackend> {
  return await pedir("/level/original/" + numero);
}

////////////////////////////////
// COMPLETE AN OFFICIAL LEVEL //
////////////////////////////////

// Records a win in the selected slot.
export async function completarNivelOriginalBackend(
  usuario: string, numero: number, archivo: number
): Promise<void> {
  const respuesta = await pedir("/level/original/" + numero, "POST", {
    username: usuario,
    saveFile: String(archivo)
  });

  const progreso = await leerProgresoOriginalBackend(usuario, archivo);

  console.log("Resultado del POST:", respuesta);
  console.log("Nivel completado:", numero);
  console.log("Progreso real del backend:", progreso);
}

////////////////////////
// SAVE SLOT PROGRESS //
////////////////////////

// Reads completion flags for slots 1–3.
export async function leerProgresoOriginalBackend(
  usuario: string, archivo: number
): Promise<boolean[]> {
  const guardado = await leerArchivoGuardadoBackend(usuario);
  if (archivo === 1) return guardado.nivelesOG1;
  if (archivo === 2) return guardado.nivelesOG2;
  if (archivo === 3) return guardado.nivelesOG3;
  throw new Error("The save slot must be 1, 2 or 3.");
}
