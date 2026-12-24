// sizeDialog.ts - Chooses the dimensions of a new or existing level.

import Phaser from "phaser";
import { spanish } from "../core/ajustes.ts";
import { MIN_COLUMNS, MIN_ROWS, MAX_SIZE, validSize } from "../levels/boardSize.ts";
import { crearBoton } from "./botones.ts";
import { crearCampoTexto } from "./camposTexto.ts";
import { COLORES, colorTexto } from "./colores.ts";

/////////////////
// SIZE DIALOG //
/////////////////

export function sizeDialog(
  escena: Phaser.Scene,
  columnas: number,
  filas: number,
  editando: boolean,
  aceptar: (ancho: number, alto: number) => boolean,
  validar?: (ancho: number, alto: number) => boolean
) {
  const campos: Phaser.GameObjects.DOMElement[] = [];
  for (const objeto of escena.children.list) {
    if (objeto instanceof Phaser.GameObjects.DOMElement && objeto.visible) {
      objeto.setVisible(false);
      campos.push(objeto);
    }
  }

  const ventana = escena.add.container(0, 0).setDepth(2000);
  const fondo = escena.add.rectangle(400, 300, 800, 600, COLORES.sombraPopup, 0.72);
  ventana.add(fondo.setInteractive());
  const altura = editando ? 264 : 244;
  ventana.add(escena.add.rectangle(406, 306, 528, altura + 4, COLORES.sombraPopup));
  const panel = escena.add.rectangle(400, 300, 524, altura, COLORES.panel);
  ventana.add(panel.setStrokeStyle(4, COLORES.verde));

  function texto(x: number, y: number, valor: string, tamano: number) {
    const etiqueta = escena.add.text(x, y, valor, {
      fontFamily: "Fuente",
      fontSize: tamano + "px",
      color: colorTexto(COLORES.blanco),
      align: "center",
      padding: { top: 6, bottom: 6 },
      wordWrap: { width: 476 },
      resolution: 1
    }).setOrigin(0.5);
    ventana.add(etiqueta);
    return etiqueta;
  }

  function boton(x: number, y: number, ancho: number, titulo: string, accion: () => void) {
    const inicio = escena.children.list.length;
    const control = crearBoton(escena, x, y, ancho, titulo, accion);
    ventana.add(escena.children.list.slice(inicio));
    return control;
  }

  function habilitar(control: Phaser.GameObjects.Rectangle, activo: boolean, color = COLORES.normal) {
    if (control.input && control.input.enabled === activo) return;
    if (activo) control.setInteractive({ useHandCursor: true });
    else control.disableInteractive();
    control.setFillStyle(activo ? color : COLORES.desactivado);
  }

  const titulo = editando ? ["Resize level", "Cambiar tamaño"] : ["New level", "Nuevo nivel"];
  texto(400, 217, titulo[spanish], 24);
  texto(400, 297, "x", 16).setColor(colorTexto(COLORES.azul));

  //////////////////
  // SIZE INPUTS //
  //////////////////

  function campo(x: number, nombre: string, valor: number, minimo: number) {
    texto(x, 258, nombre, 16);
    const control = crearCampoTexto(escena, x - 48, 299, 96, nombre, 3, actualizar);
    const input = control.input;
    input.inputMode = "numeric";
    input.pattern = "[0-9]+";
    input.value = String(valor);
    input.removeAttribute("title");
    input.style.textAlign = "center";
    input.onfocus = () => input.select();

    function cambiar(paso: number) {
      let numero = Number(input.value) + paso;
      if (!input.validity.valid || !input.value) numero = minimo;
      input.value = String(Phaser.Math.Clamp(numero, minimo, MAX_SIZE));
      actualizar();
    }

    const menos = boton(x - 78, 299, 40, "-", () => cambiar(-1));
    const mas = boton(x + 78, 299, 40, "+", () => cambiar(1));
    input.onkeydown = evento => {
      if (evento.key === "ArrowUp") cambiar(1);
      if (evento.key === "ArrowDown") cambiar(-1);
      tecla(evento);
    };
    return { input, objeto: control.objeto, menos, mas };
  }

  const ancho = campo(279, ["Width", "Ancho"][spanish], columnas, MIN_COLUMNS);
  const alto = campo(521, ["Height", "Alto"][spanish], filas, MIN_ROWS);
  const aviso = texto(400, 343, "", 14).setColor(colorTexto(COLORES.rojo));
  const accion = editando ? ["Apply", "Aplicar"] : ["Create", "Crear"];
  const cancelar = boton(282, 380, 218, ["Cancel", "Cancelar"][spanish], cerrar);
  cancelar.setFillStyle(COLORES.hover);
  const confirmar = boton(518, 380, 218, accion[spanish], aplicar);
  confirmar.setFillStyle(COLORES.verde);

  ////////////////////
  // VALIDATE SIZE //
  ////////////////////

  const errorTamano = [
    `Width and height must be between ${MIN_COLUMNS} and ${MAX_SIZE}.`,
    `El ancho y el alto deben estar entre ${MIN_COLUMNS} y ${MAX_SIZE}.`
  ][spanish];

  const errorRecorte = [
    "Some pieces would be outside the level.",
    "Algunas piezas quedarían fuera del nivel."
  ][spanish];

  function actualizar() {
    const w = Number(ancho.input.value) || 0;
    const h = Number(alto.input.value) || 0;
    const sinCambios = editando && w === columnas && h === filas;
    let error = "";

    habilitar(ancho.menos, w > MIN_COLUMNS);
    habilitar(ancho.mas, w < MAX_SIZE);
    habilitar(alto.menos, h > MIN_ROWS);
    habilitar(alto.mas, h < MAX_SIZE);

    if (!ancho.input.validity.valid || !alto.input.validity.valid || !validSize(w, h)) {
      error = errorTamano;
    } else if (!sinCambios && validar && !validar(w, h)) {
      error = errorRecorte;
    }

    aviso.setText(error);
    habilitar(confirmar, !error && !sinCambios, COLORES.verde);
  }

  //////////////////////
  // APPLY OR CANCEL //
  //////////////////////

  function aplicar() {
    if (!confirmar.input || !confirmar.input.enabled) return;
    const w = Number(ancho.input.value);
    const h = Number(alto.input.value);
    if (aceptar(w, h)) cerrar();
    else aviso.setText(errorRecorte);
  }

  function cerrar() {
    ventana.destroy();
  }

  function tecla(evento: KeyboardEvent) {
    if (evento.key === "Escape") cerrar();
    if (evento.key === "Enter" && !evento.repeat) aplicar();
  }

  const teclado = escena.input.keyboard;
  if (teclado) teclado.on("keydown", tecla);
  ventana.once("destroy", () => {
    if (teclado) teclado.off("keydown", tecla);
    ancho.objeto.destroy();
    alto.objeto.destroy();
    for (const campo of campos) {
      if (campo.scene) campo.setVisible(true);
    }
  });
  actualizar();
  ancho.input.focus();
  return ventana;
}
