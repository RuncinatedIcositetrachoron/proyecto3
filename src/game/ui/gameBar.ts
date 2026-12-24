// gameBar.ts - Builds the top bar and its buttons during play.

import Phaser from "phaser";
import { oscurecerColor } from "../../ux-ui/colores.ts";
import { spanish } from "../../core/ajustes.ts";
import { crearBoton } from "../../ux-ui/botones.ts";
import type { GameUIOptions } from "./gameUI.ts";

/////////////////
// GAME BUTTON //
/////////////////

// Adds a button with a shortcut and click sound.
export function crearBotonJuego(
    scene: Phaser.Scene,
    opciones: GameUIOptions,
    x: number,
    y: number,
    ancho: number,
    texto: string,
    color: number,
    profundidad: number,
    accion: () => void
) {
    const cantidadAnterior = scene.children.list.length;
    const fondo = crearBoton(scene, x, y, ancho, texto, () => {
        opciones.reproducirSonido("click");
        accion();
    });

    fondo.setFillStyle(color);

    if (texto === opciones.textoOpciones[5][spanish]) {
        fondo.setData("atajo", "Z");
    }

    if (texto === opciones.textoOpciones[6][spanish]) {
        fondo.setData("atajo", "R");
    }

    if (texto === opciones.textoOpciones[7][spanish] || texto === opciones.textoOpciones[8][spanish]) {
        fondo.setData("atajo", "Esc");
    }

    const objetos: Phaser.GameObjects.GameObject[] = [];

    for (let i = cantidadAnterior; i < scene.children.list.length; i++) {
        const objeto = scene.children.list[i] as
            Phaser.GameObjects.Rectangle | Phaser.GameObjects.Text;

        objeto.setDepth(profundidad + i - cantidadAnterior);
        objetos.push(objeto);
    }

    fondo.on("pointerover", () => {
        if (fondo.input && fondo.input.enabled) {
            opciones.reproducirSonido("hover");
            fondo.setFillStyle(oscurecerColor(color));
        }
    });

    fondo.on("pointerout", () => {
        if (fondo.input && fondo.input.enabled) {
            fondo.setFillStyle(color);
        }
    });

    const teclado = scene.input.keyboard;

    const ocultarTooltip = () => {
        fondo.emit("ocultarTooltip");
    };

    if (teclado) {
        teclado.on("keydown", ocultarTooltip);

        fondo.once("destroy", () => {
            teclado.off("keydown", ocultarTooltip);
        });
    }

    return objetos;
}

//////////////
// GAME BAR //
//////////////

// Fits the level title beside the controls.
export function crearBarraSuperior(scene: Phaser.Scene, opciones: GameUIOptions) {
    const alto = 68;

    const separacion = 12;
    const margen = separacion / 2;

    const anchoBoton = 96;

    const y = 30;

    const xPausa = scene.scale.width - margen - anchoBoton / 2 - 5;
    const xReset = xPausa - anchoBoton - separacion - 5;
    const xDeshacer = xReset - anchoBoton - separacion - 5;

    const barra = scene.add.rectangle(
        scene.scale.width / 2,
        alto / 2,
        scene.scale.width,
        alto,
        0x171a2e
    );

    barra.setDepth(-0.000002);

    const bordeInferior = scene.add.rectangle(
        scene.scale.width / 2,
        alto - 2,
        scene.scale.width,
        4,
        0x6f87b0
    );

    bordeInferior.setDepth(-0.0000000002);

    const nombreCompleto = opciones.obtenerNombreNivel();

    const nombre = scene.add.text(
        margen * 2,
        alto / 2,
        nombreCompleto,
        {
            padding: { top: 6, bottom: 6 },
            fontFamily: "Fuente",
            fontSize: "18px",
            color: "#ffffff",
        }
    );

    nombre.setOrigin(0, 0.5);
    nombre.setDepth(902);

    const datosEtiqueta = opciones.obtenerEtiquetaNivel();
    const etiqueta = scene.add.text(nombre.x, nombre.y, datosEtiqueta.texto, {
        padding: { top: 6, bottom: 6 },
        fontFamily: "Fuente",
        fontSize: "18px",
        color: datosEtiqueta.color
    }).setOrigin(0, 0.5).setDepth(902);

    if (datosEtiqueta.texto !== "") {
        if (opciones.largeBoard) {
            etiqueta.setFontSize(14).setY(20);
            nombre.setY(44);
        } else {
            nombre.setX(etiqueta.x + etiqueta.width + 16);
        }
    }

    let nombreVisible = nombreCompleto;

    const anchoMaximo = xDeshacer - anchoBoton / 2 - separacion - nombre.x;
    while (nombre.width > anchoMaximo && nombreVisible.length > 0) {
        nombreVisible = nombreVisible.substring(0, nombreVisible.length - 1);
        nombre.setText(nombreVisible + "...");
    }

    const objetosDeshacer = crearBotonJuego(
        scene, opciones,
        xDeshacer,
        y,
        anchoBoton,
        opciones.textoOpciones[5][spanish],
        0x9ccc65,
        903,
        () => {
            if (!opciones.hayHistorial()) {
                return;
            }

            opciones.deshacer();
        }
    );

    const objetosReset = crearBotonJuego(
        scene, opciones,
        xReset,
        y,
        anchoBoton,
        opciones.textoOpciones[6][spanish],
        0xe6c56a,
        903,
        () => {
            if (!opciones.hayHistorial()) {
                return;
            }

            opciones.reiniciar();
        }
    );

    const objetosPausa = crearBotonJuego(
        scene, opciones,
        xPausa,
        y,
        anchoBoton,
        opciones.textoOpciones[7][spanish],
        0xb39ddb,
        903,
        () => {
            opciones.pausar();
        }
    );

    const botonDeshacer =
        objetosDeshacer[1] as Phaser.GameObjects.Rectangle;

    const botonReset =
        objetosReset[1] as Phaser.GameObjects.Rectangle;

    const botonPausa =
        objetosPausa[1] as Phaser.GameObjects.Rectangle;

    const actualizarBotones = () => {
        if (opciones.obtenerEstadoMenu() === 2) {
            botonPausa.disableInteractive();
            botonPausa.setFillStyle(0x79869e);
            botonPausa.setAlpha(1);
            botonPausa.emit("ocultarTooltip");
        } else {
            botonPausa.setInteractive({ useHandCursor: true });
            botonPausa.setFillStyle(0xb39ddb);
        }

        if (!opciones.hayHistorial()) {
            botonDeshacer.disableInteractive();
            botonReset.disableInteractive();

            botonDeshacer.setFillStyle(0x79869e);
            botonReset.setFillStyle(0x79869e);

            botonDeshacer.setAlpha(1);
            botonReset.setAlpha(1);
        } else {
            botonDeshacer.setInteractive({
                useHandCursor: true
            });

            botonReset.setInteractive({
                useHandCursor: true
            });

            botonDeshacer.setFillStyle(0x9ccc65);
            botonReset.setFillStyle(0xe6c56a);
        }
    };

    actualizarBotones();

    scene.events.on(
        Phaser.Scenes.Events.UPDATE,
        actualizarBotones
    );

    scene.events.once(
        Phaser.Scenes.Events.SHUTDOWN,
        () => {
            scene.events.off(
                Phaser.Scenes.Events.UPDATE,
                actualizarBotones
            );
        }
    );
}
