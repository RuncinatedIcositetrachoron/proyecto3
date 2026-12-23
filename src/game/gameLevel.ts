// gameLevel.ts - Loads the level and chooses its name and tutorial.

import type Phaser from "phaser";
import { COLORES, colorTexto as textoColor } from "../ux-ui/colores.ts";
import { spanish } from "../core/ajustes.ts";
import { obtenerNivel } from "../levels/niveles.ts";
import { convertirNivel } from "../levels/parser.ts";
import type { GameTypeLevel } from "../levels/parser.ts";
import { leerNivelesOriginalesBackend, leerNivelOriginalBackend } from "../data/api.ts";
import { apiAEditor } from "../levels/parserApi.ts";
import type { TutorialNivel } from "./ui/gameUI.ts";

export class GameLevel {
    public levelNumber = 1;
    public escenaAnterior = "menu";
    public nivelId = "";

    //TEST
    public testeando = false;
    public modoTest = false;
    public nivelTest: GameTypeLevel = [];

    public nivelDescargado: any = null;
    public idGlobalDescargado: number | null = null;
    public idsNivelesOficiales: number[] = [];
    public activo = true;
    private nombreNivelOficial = "";

    ///////////////////
    // LEVEL REQUEST //
    ///////////////////

    // Reads the level, mode and return scene.
    constructor(data: any) {
        if (data && typeof data.idGlobal === "number") {
            this.idGlobalDescargado = data.idGlobal;
        }
        if (data === undefined || data === null) {
            return;
        }
        if (typeof data.escenaAnterior === "string") {
            this.escenaAnterior = data.escenaAnterior;
        }
        if (typeof data.nivelId === "string") {
            this.nivelId = data.nivelId;
        }
        if (data.testeando === true) {
            this.testeando = true;
        }
        if (data.modoTest === true) {
            this.modoTest = true;
            if (Array.isArray(data.nivelTest)) {
                this.nivelTest = data.nivelTest;
            }
            return;
        }
        if (typeof data.level === "number") {
            this.levelNumber = data.level;
        }
        if (Array.isArray(data.idsNivelesOficiales)) {
            this.idsNivelesOficiales = data.idsNivelesOficiales.slice();
        }
        if (
            data.nivelDescargado !== undefined &&
            data.nivelDescargado !== null
        ) {
            this.nivelDescargado = data.nivelDescargado;
        }
    }

    //////////////////
    // LEVEL SOURCE //
    //////////////////

    // Checks for a test, download or editor level.
    public get community() {
        return this.modoTest || this.nivelDescargado !== null || this.nivelId !== "";
    }

    /////////////////
    // LOCAL BOARD //
    /////////////////

    public cargarLocal() {
        if (this.modoTest) return this.nivelTest;
        if (this.nivelDescargado !== null) return convertirNivel(this.nivelDescargado);
        const nivel = obtenerNivel(this.nivelId);
        if (nivel !== undefined) return convertirNivel(nivel);
    }

    ////////////////////
    // OFFICIAL BOARD //
    ////////////////////

    // Ignores level data that arrives after leaving.
    public async cargarOficial(scene: Phaser.Scene, textoOpciones: string[][]) {
        const textoCarga = scene.add.text(
            scene.scale.width / 2,
            scene.scale.height / 2,
            textoOpciones[17][spanish],
            { padding: { top: 6, bottom: 6 }, fontFamily: "Fuente", fontSize: "20px", color: textoColor(COLORES.blanco) }
        ).setOrigin(0.5);
        try {
            if (this.idsNivelesOficiales.length === 0) {
                const oficiales = await leerNivelesOriginalesBackend();
                if (!this.activo) {
                    return;
                }
                for (let i = 0; i < oficiales.length; i++) {
                    this.idsNivelesOficiales.push(oficiales[i].id);
                }
            }
            const nivel = await leerNivelOriginalBackend(this.levelNumber);
            if (!this.activo) {
                return;
            }
            this.nombreNivelOficial = nivel.nombre;
            const level = convertirNivel(apiAEditor(nivel));
            textoCarga.destroy();
            return level;
        } catch (error) {
            if (!this.activo) {
                return;
            }
            window.alert(textoOpciones[18][spanish] + String(error));
            return;
        }
    }

    ////////////////////////
    // TUTORIAL SELECTION //
    ////////////////////////

    // select tutorial for level
    public obtenerTutorial(tutoriales: TutorialNivel[]): TutorialNivel | null {
        if (this.community || this.testeando || this.modoTest) return null;
        const nombre = this.nombreNivelOficial.trim().toLowerCase();
        for (const tutorial of tutoriales) {
            // Match the puzzle name even if its backend ID changes.
            if (nombre !== "") {
                if (tutorial.nombre.toLowerCase() === nombre) return tutorial;
            } else if (tutorial.nivel === this.levelNumber) {
                return tutorial;
            }
        }
        return null;
    }

    /////////////////
    // LEVEL TITLE //
    /////////////////

    // Uses the level name or a numbered fallback.
    public obtenerNombreNivel(textoOpciones: string[][]) {
        if (this.nivelDescargado !== null) {
            return this.nivelDescargado.nombre;
        }
        if (this.nivelId !== "") {
            const nivel = obtenerNivel(this.nivelId);
            if (nivel !== undefined) {
                return nivel.nombre;
            }
        }
        if (this.modoTest) {
            return textoOpciones[0][spanish];
        }
        if (this.nombreNivelOficial !== "") {
            return this.nombreNivelOficial;
        }
        return textoOpciones[1][spanish] + this.levelNumber;
    }

    /////////////////
    // LEVEL LABEL //
    /////////////////

    // Picks the text and color beside the title.
    public obtenerEtiquetaNivel(textoOpciones: string[][]) {
        let texto = "";
        let color = textoColor(COLORES.verde);

        if (this.modoTest || this.testeando || (this.nivelId !== "" && this.nivelDescargado === null)) {
            texto = textoOpciones[2][spanish];
            color = textoColor(COLORES.amarillo);
        } else if (this.community === false) {
            texto = textoOpciones[1][spanish] + this.levelNumber;
        }

        return { texto: texto, color: color };
    }

}
