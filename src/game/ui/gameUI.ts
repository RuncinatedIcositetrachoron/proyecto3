// gameUI.ts - Builds the pause menu and in-game prompts.

/////////////////////////////////////////////////////////////////////////////////////////////
// This file creates the top bar, tutorials, and pause menu                                //
// Basically everything that goes around the gameplay but isn't directly part of it        //
/////////////////////////////////////////////////////////////////////////////////////////////

import Phaser from "phaser";
import { COLORES, colorTexto as textoColor } from "../../ux-ui/colores.ts";
import { spanish } from "../../core/ajustes.ts";
import { crearBarraSuperior, crearBotonJuego } from "./gameBar.ts";
import { crearAyudaMovimiento, crearPantallaMuerte } from "./gameHints.ts";

export interface TutorialNivel {
    nivel: number;
    nombre: string;
    partes: string[][];
    movimientos: number;
}

// the info it gets from gamescene, the functions it needs to run, etc.
export interface GameUIOptions {
    textoOpciones: string[][];
    largeBoard: boolean;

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

    /////////////////////
    // INTERFACE SETUP //
    /////////////////////

    constructor(scene: Phaser.Scene, opciones: GameUIOptions) {
        this.scene = scene;
        this.opciones = opciones;
    }

    ////////////////////
    // GAME INTERFACE //
    ////////////////////

    public crear() {
        this.pantallaMuerte = crearPantallaMuerte(this.scene, this.opciones);
        this.ayudaMovimiento = crearAyudaMovimiento(this.scene, this.opciones);
        crearBarraSuperior(this.scene, this.opciones);
    }

    ///////////////////
    // HINT DURATION //
    ///////////////////

    // Checks the tutorial's move limit.
    public ayudaPendiente() {
        const tutorial = this.opciones.tutorial;
        return tutorial !== null && this.opciones.movimientosAyuda < tutorial.movimientos;
    }

    ///////////////////////
    // TUTORIAL PROGRESS //
    ///////////////////////

    // Fades hints after the last tutorial step.
    public registrarMovimiento() {
        if (!this.ayudaPendiente()) return;
        this.opciones.movimientosAyuda++;
        if (this.ayudaPendiente()) return;
        this.scene.tweens.add({
            targets: this.ayudaMovimiento,
            alpha: 0,
            duration: 350,
            ease: "Sine.Out",
            onComplete: () => this.ayudaMovimiento.setVisible(false)
        });
    }

    ////////////////
    // PAUSE MENU //
    ////////////////

    // Opens the menu above the board.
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

        let objetosBoton = crearBotonJuego(
            this.scene, this.opciones,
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

        objetosBoton = crearBotonJuego(
            this.scene, this.opciones,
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

        objetosBoton = crearBotonJuego(
            this.scene, this.opciones,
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

    ////////////////////
    // CLOSE THE MENU //
    ////////////////////

    // Removes the pause overlay and buttons.
    public cerrarMenuPausa() {
        for (let i = 0; i < this.objetosMenuPausa.length; i++) {
            if (this.objetosMenuPausa[i].scene) {
                this.objetosMenuPausa[i].destroy();
            }
        }

        this.objetosMenuPausa = [];
    }
}

////////////////////////
// INTERFACE CREATION //
////////////////////////

export function crearUI(scene: Phaser.Scene, opciones: GameUIOptions): GameUI {
    const ui = new GameUI(scene, opciones);
    ui.crear();
    return ui;
}
