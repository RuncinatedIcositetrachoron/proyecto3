/////////////////////////////////////////////////////////////////////////////////////////////
// This file creates the top bar, tutorials, and pause menu                                //
// Basically everything that goes around the gameplay but isn't directly part of it        //
// So it doesn't need to import anything from gamescene, it just inherits a few parameters //
/////////////////////////////////////////////////////////////////////////////////////////////

import Phaser from "phaser";
import { COLORES, colorTexto as textoColor, oscurecerColor } from "../colores";
import { spanish } from "../configs.ts";
import { crearBoton } from "../niveles";

export interface TutorialNivel {
    nivel: number;
    nombre: string;
    partes: string[][];
    movimientos: number;
}


// the info it gets from gamescene, the functions it needs to run, etc.

interface GameUIOptions {
    textoOpciones: string[][];

    obtenerNombreNivel: () => string;
    obtenerEtiquetaNivel: () => { texto: string; color: string };

    hayHistorial: () => boolean;
    obtenerEstadoMenu: () => number;

    tutorial: TutorialNivel | null;
    movimientosAyuda: number;

    reproducirSonido: (nombre: string) => void;
    deshacer: () => void;
    reiniciar: () => void;
    pausar: () => void;
    continuar: () => void;
    salir: () => void;
}

export class GameUI {
    private scene: Phaser.Scene;
    private opciones: GameUIOptions;
    pantallaMuerte!: Phaser.GameObjects.Container;
    ayudaMovimiento!: Phaser.GameObjects.Container;
    private objetosMenuPausa: Phaser.GameObjects.GameObject[] = [];
    private altoBarra = 68;
    private altoAvisos = 92;

    constructor(scene: Phaser.Scene, opciones: GameUIOptions) {
        this.scene = scene;
        this.opciones = opciones;
    }

    public crear() {
        this.crearPantallaMuerte();
        this.crearAyudaMovimiento();
        this.crearBarraSuperior();
    }

    private crearBotonJuego(
        x: number,
        y: number,
        ancho: number,
        texto: string,
        color: number,
        profundidad: number,
        accion: () => void
    ) {
        const cantidadAnterior = this.scene.children.list.length;
        const fondo = crearBoton(this.scene, x, y, ancho, texto, () => {
            this.opciones.reproducirSonido("click");
            accion();
        });

        fondo.setFillStyle(color);

        if (texto === this.opciones.textoOpciones[5][spanish]) {
            fondo.setData("atajo", "Z");
        }

        if (texto === this.opciones.textoOpciones[6][spanish]) {
            fondo.setData("atajo", "R");
        }

        if (texto === this.opciones.textoOpciones[7][spanish] || texto === this.opciones.textoOpciones[8][spanish]) {
            fondo.setData("atajo", "Esc");
        }

        const objetos: Phaser.GameObjects.GameObject[] = [];

        for (let i = cantidadAnterior; i < this.scene.children.list.length; i++) {
            const objeto = this.scene.children.list[i] as
                Phaser.GameObjects.Rectangle | Phaser.GameObjects.Text;

            objeto.setDepth(profundidad + i - cantidadAnterior);
            objetos.push(objeto);
        }

        fondo.on("pointerover", () => {
            if (fondo.input && fondo.input.enabled) {
                this.opciones.reproducirSonido("hover");
                fondo.setFillStyle(oscurecerColor(color));
            }
        });

        fondo.on("pointerout", () => {
            if (fondo.input && fondo.input.enabled) {
                fondo.setFillStyle(color);
            }
        });

        const teclado = this.scene.input.keyboard;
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

    private crearBarraSuperior() {
        const alto = this.altoBarra;

        const separacion = 12;
        const margen = separacion / 2;

        const anchoBoton = 96;

        const y = 30;

        const xPausa =
            this.scene.scale.width -
            margen -
            anchoBoton / 2 -
            5;

        const xReset =
            xPausa -
            anchoBoton -
            separacion -
            5;

        const xDeshacer =
            xReset -
            anchoBoton -
            separacion -
            5;

        const barra = this.scene.add.rectangle(
            this.scene.scale.width / 2,
            alto / 2,
            this.scene.scale.width,
            alto,
            0x171a2e
        );

        barra.setDepth(-0.000002);

        const bordeInferior = this.scene.add.rectangle(
            this.scene.scale.width / 2,
            alto - 2,
            this.scene.scale.width,
            4,
            0x6f87b0
        );

        bordeInferior.setDepth(-0.0000000002);

        const nombreCompleto = this.opciones.obtenerNombreNivel();

        const nombre = this.scene.add.text(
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

        const datosEtiqueta = this.opciones.obtenerEtiquetaNivel();
        const etiqueta = this.scene.add.text(nombre.x, nombre.y, datosEtiqueta.texto, {
            padding: { top: 6, bottom: 6 },
            fontFamily: "Fuente",
            fontSize: "18px",
            color: datosEtiqueta.color
        }).setOrigin(0, 0.5).setDepth(902);

        if (datosEtiqueta.texto !== "") {
            nombre.setX(etiqueta.x + etiqueta.width + 16);
        }

        let nombreVisible = nombreCompleto;

        const anchoMaximo =
            xDeshacer -
            anchoBoton / 2 -
            separacion -
            nombre.x;

        while (
            nombre.width > anchoMaximo &&
            nombreVisible.length > 0
        ) {
            nombreVisible = nombreVisible.substring(
                0,
                nombreVisible.length - 1
            );

            nombre.setText(nombreVisible + "...");
        }
        const objetosDeshacer = this.crearBotonJuego(
            xDeshacer,
            y,
            anchoBoton,
            this.opciones.textoOpciones[5][spanish],
            0x9ccc65,
            903,
            () => {
                if (!this.opciones.hayHistorial()) {
                    return;
                }

                this.opciones.deshacer();
            }
        );

        const objetosReset = this.crearBotonJuego(
            xReset,
            y,
            anchoBoton,
            this.opciones.textoOpciones[6][spanish],
            0xe6c56a,
            903,
            () => {
                if (!this.opciones.hayHistorial()) {
                    return;
                }

                this.opciones.reiniciar();
            }
        );

        const objetosPausa = this.crearBotonJuego(
            xPausa,
            y,
            anchoBoton,
            this.opciones.textoOpciones[7][spanish],
            0xb39ddb,
            903,
            () => {
                this.opciones.pausar();
            }
        );

        const botonDeshacer =
            objetosDeshacer[1] as Phaser.GameObjects.Rectangle;

        const botonReset =
            objetosReset[1] as Phaser.GameObjects.Rectangle;

        const botonPausa =
            objetosPausa[1] as Phaser.GameObjects.Rectangle;

        const actualizarBotones = () => {
            if (this.opciones.obtenerEstadoMenu() === 2) {
                botonPausa.disableInteractive();
                botonPausa.setFillStyle(0x79869e);
                botonPausa.setAlpha(1);
                botonPausa.emit("ocultarTooltip");
            } else {
                botonPausa.setInteractive({ useHandCursor: true });
                botonPausa.setFillStyle(0xb39ddb);
            }

            if (!this.opciones.hayHistorial()) {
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

        this.scene.events.on(
            Phaser.Scenes.Events.UPDATE,
            actualizarBotones
        );

        this.scene.events.once(
            Phaser.Scenes.Events.SHUTDOWN,
            () => {
                this.scene.events.off(
                    Phaser.Scenes.Events.UPDATE,
                    actualizarBotones
                );
            }
        );
    }

    private crearTecla(contenedor: Phaser.GameObjects.Container, x: number, y: number, texto: string) { // creates visual-only button asset 

        // create button background and shape

        const sombra = this.scene.add.rectangle(x, y + 3, 28, 28, COLORES.sombraPopup);
        const tecla = this.scene.add.rectangle(x, y, 28, 28, COLORES.tecla);
        tecla.setStrokeStyle(2, COLORES.bordeTecla);
        contenedor.add([sombra, tecla]);

        // replace direction text with arrow graphics

        if (texto === "up" || texto === "left" || texto === "down" || texto === "right") {
            const flecha = this.scene.add.graphics();
            flecha.lineStyle(3, COLORES.blanco, 1);
            flecha.beginPath();
            flecha.moveTo(-6, 3);
            flecha.lineTo(0, -3);
            flecha.lineTo(6, 3);
            flecha.strokePath();
            flecha.setPosition(x, y);

            if (texto === "right") {
                flecha.setAngle(90);
            } else if (texto === "down") {
                flecha.setAngle(180);
            } else if (texto === "left") {
                flecha.setAngle(270);
            }

            contenedor.add(flecha);
            return;
        }

        // create text object and add it to button

        const etiqueta = this.scene.add.text(x, y, texto, {
            padding: { top: 6, bottom: 6 },
            fontFamily: "Fuente, Arial",
            fontSize: "18px",
            color: textoColor(COLORES.blanco)
        }).setOrigin(0.5);

        contenedor.add(etiqueta);
    }

    private crearPantallaMuerte() {
        const centroX = this.scene.scale.width / 2;
        const centroY = this.scene.scale.height - this.altoAvisos / 2;

        this.pantallaMuerte = this.scene.add.container(centroX, centroY);
        this.pantallaMuerte.setDepth(950).setVisible(false).setAlpha(0);

        const fondo = this.scene.add.rectangle(
            0,
            0,
            this.scene.scale.width,
            this.altoAvisos - 12,
            COLORES.panel,
            0.82
        );
        this.pantallaMuerte.add(fondo);

        const titulo = this.scene.add.text(
            0,
            -22,
            this.opciones.textoOpciones[9][spanish],
            {
                padding: { top: 6, bottom: 6 },
                fontFamily: "Fuente",
                fontSize: "21px",
                color: textoColor(COLORES.rojo)
            }
        ).setOrigin(0.5);
        this.pantallaMuerte.add(titulo);

        const instrucciones = this.scene.add.container(0, 15);
        this.pantallaMuerte.add(instrucciones);
        let x = 0;
        const partes = [this.opciones.textoOpciones[10][spanish], "Z", this.opciones.textoOpciones[11][spanish], this.opciones.textoOpciones[12][spanish], "R", this.opciones.textoOpciones[13][spanish]];

        for (let i = 0; i < partes.length; i++) {
            if (partes[i] === "Z" || partes[i] === "R") {
                this.crearTecla(instrucciones, x + 14, 0, partes[i]);
                x += 28;
            } else {
                const texto = this.scene.add.text(x, 0, partes[i], {
                    padding: { top: 6, bottom: 6 },
                    fontFamily: "Fuente",
                    fontSize: "16px",
                    color: textoColor(COLORES.blanco)
                }).setOrigin(0, 0.5);
                instrucciones.add(texto);
                x += texto.width;
            }
            x += 12;
        }

        instrucciones.setX(-(x - 12) / 2);
    }

    private crearAyudaMovimiento() {
        const centroX = this.scene.scale.width / 2;
        const centroY = this.scene.scale.height - this.altoAvisos / 2;
        this.ayudaMovimiento = this.scene.add.container(centroX, centroY);
        this.ayudaMovimiento.setDepth(940);

        const tutorial = this.opciones.tutorial;
        if (tutorial === null || this.opciones.movimientosAyuda >= tutorial.movimientos) {
            this.ayudaMovimiento.setVisible(false);
            return;
        }

        const fondo = this.scene.add.rectangle(
            0, 0, this.scene.scale.width,
            this.altoAvisos - 12, COLORES.panel, 0.74
        );
        this.ayudaMovimiento.add(fondo);

        const instrucciones = this.scene.add.container(0, 0);
        this.ayudaMovimiento.add(instrucciones);
        const partes = tutorial.partes[spanish];
        let x = 0;

        for (let i = 0; i < partes.length; i++) {
            if (partes[i] === "arrows" || partes[i] === "WASD") {
                let teclas = ["up", "left", "down", "right"];
                if (partes[i] === "WASD") {
                    teclas = ["W", "A", "S", "D"];
                }
                this.crearTecla(instrucciones, x + 46, -17, teclas[0]);
                this.crearTecla(instrucciones, x + 14, 15, teclas[1]);
                this.crearTecla(instrucciones, x + 46, 15, teclas[2]);
                this.crearTecla(instrucciones, x + 78, 15, teclas[3]);
                x += 92;
            } else {
                const texto = this.scene.add.text(x, 0, partes[i], {
                    padding: { top: 6, bottom: 6 },
                    fontFamily: "Fuente",
                    fontSize: "16px",
                    color: textoColor(COLORES.blanco),
                    align: "center",
                    wordWrap: { width: this.scene.scale.width - 64 }
                }).setOrigin(0, 0.5);
                instrucciones.add(texto);
                x += texto.width;
            }
            x += 16;
        }

        instrucciones.setX(-(x - 16) / 2);
    }

    public abrirMenuPausa() {
        const centroX = this.scene.scale.width / 2;
        const centroY = this.scene.scale.height / 2;

        const capa = this.scene.add.rectangle(
            centroX,
            centroY,
            this.scene.scale.width,
            this.scene.scale.height,
            COLORES.sombraPopup,
            0.72
        );

        capa.setDepth(1000);
        capa.setInteractive();

        this.objetosMenuPausa.push(capa);

        const sombra = this.scene.add.rectangle(
            centroX + 6,
            centroY + 6,
            424,
            364,
            COLORES.sombraPopup
        );

        sombra.setDepth(1001);
        this.objetosMenuPausa.push(sombra);

        const panel = this.scene.add.rectangle(
            centroX,
            centroY,
            420,
            360,
            COLORES.panel
        );

        panel.setStrokeStyle(4, COLORES.violeta);
        panel.setDepth(1002);

        this.objetosMenuPausa.push(panel);

        const titulo = this.scene.add.text(
            centroX,
            centroY - 135,
            this.opciones.textoOpciones[14][spanish],
            {
                padding: { top: 6, bottom: 6 },
                fontFamily: "Fuente",
                fontSize: "26px",
                color: textoColor(COLORES.blanco),
            }
        );

        titulo.setOrigin(0.5);
        titulo.setDepth(1003);

        this.objetosMenuPausa.push(titulo);

        const datosEtiqueta = this.opciones.obtenerEtiquetaNivel();

        let detalleNivel = datosEtiqueta.texto;

        if (detalleNivel === "") {
            detalleNivel = this.opciones.textoOpciones[15][spanish];
        }

        const etiquetaNivel = this.scene.add.text(
            centroX,
            centroY - 95,
            detalleNivel,
            {
                padding: { top: 6, bottom: 6 },
                fontFamily: "Fuente",
                fontSize: "17px",
                color: datosEtiqueta.color
            }
        ).setOrigin(0.5).setDepth(1003);

        this.objetosMenuPausa.push(etiquetaNivel);

        let nombreVisible = this.opciones.obtenerNombreNivel();

        const nombreNivel = this.scene.add.text(
            centroX,
            centroY - 65,
            nombreVisible,
            {
                padding: { top: 6, bottom: 6 },
                fontFamily: "Fuente",
                fontSize: "18px",
                color: textoColor(COLORES.blanco)
            }
        ).setOrigin(0.5).setDepth(1003);

        while (nombreNivel.width > 356 && nombreVisible.length > 0) {
            nombreVisible = nombreVisible.substring(0, nombreVisible.length - 1);
            nombreNivel.setText(nombreVisible + "...");
        }

        this.objetosMenuPausa.push(nombreNivel);

        let objetosBoton = this.crearBotonJuego(
            centroX,
            centroY - 10,
            260,
            this.opciones.textoOpciones[8][spanish],
            COLORES.normal,
            1004,
            () => {
                this.opciones.continuar();
            }
        );

        for (let i = 0; i < objetosBoton.length; i++) {
            this.objetosMenuPausa.push(objetosBoton[i]);
        }

        objetosBoton = this.crearBotonJuego(
            centroX,
            centroY + 50,
            260,
            this.opciones.textoOpciones[6][spanish],
            COLORES.amarillo,
            1004,
            () => {
                this.opciones.continuar();
                this.opciones.reiniciar();
            }
        );

        for (let i = 0; i < objetosBoton.length; i++) {
            this.objetosMenuPausa.push(objetosBoton[i]);
        }

        objetosBoton = this.crearBotonJuego(
            centroX,
            centroY + 110,
            260,
            this.opciones.textoOpciones[16][spanish],
            COLORES.rojo,
            1004,
            () => {
                this.opciones.salir();
            }
        );

        for (let i = 0; i < objetosBoton.length; i++) {
            this.objetosMenuPausa.push(objetosBoton[i]);
        }
    }

    public cerrarMenuPausa() {
        for (let i = 0; i < this.objetosMenuPausa.length; i++) {
            if (this.objetosMenuPausa[i].scene) {
                this.objetosMenuPausa[i].destroy();
            }
        }

        this.objetosMenuPausa = [];
    }
}

// this runs in gamescene and fetches all the necesary parameters as gameUIoptions
export function crearUI(scene: Phaser.Scene, opciones: GameUIOptions): GameUI {
    const ui = new GameUI(scene, opciones);
    ui.crear();
    return ui;
}
