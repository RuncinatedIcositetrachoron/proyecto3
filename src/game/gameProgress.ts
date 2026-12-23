// gameProgress.ts - Records victories and manages restart and progression to the next level.

import type Phaser from "phaser";
import { spanish } from "../core/ajustes.ts";
import { demo, completarNivelInvitado } from "../data/datosDemo.ts";
import { completarNivelDescargadoBackend, completarNivelOriginalBackend } from "../data/api.ts";
import type { TransitionScene } from "../core/transitionScene.ts";
import type { GameLevel } from "./gameLevel.ts";

///////////////////
// RESTART LEVEL //
///////////////////

// Restarts the board in the same mode.
export function reiniciarNivel(scene: Phaser.Scene, nivel: GameLevel) {
    const transition = scene.scene.get("transition") as TransitionScene;
    transition.changeScene(scene.sys.settings.key, "game", {
        modoTest: nivel.modoTest,
        nivelTest: nivel.nivelTest,
        nivelId: nivel.nivelId,
        testeando: nivel.testeando,
        nivelDescargado: nivel.nivelDescargado,
        escenaAnterior: nivel.escenaAnterior,
        level: nivel.levelNumber,
        idGlobal: nivel.idGlobalDescargado,
        idsNivelesOficiales: nivel.idsNivelesOficiales
    });
}

///////////////////////
// COMMUNITY VICTORY //
///////////////////////

// Saves the win and returns to Downloads.
export async function registrarVictoriaDescargada(scene: Phaser.Scene, nivel: GameLevel, textos: string[][]) {
    if (nivel.idGlobalDescargado === null) return;
    try {
        const usuario = demo.usuarioActual;

        if (usuario === null || usuario === undefined) {
            throw new Error(textos[3][spanish]);
        }

        await completarNivelDescargadoBackend(
            usuario.nombre,
            nivel.idGlobalDescargado
        );
        for (let i = 0; i < demo.descargas.length; i++) {
            const descarga = demo.descargas[i];
            if (
                descarga.usuarioId === usuario.id &&
                descarga.nivelId === nivel.idGlobalDescargado
            ) {
                descarga.completado = true;
            }
        }
        if (nivel.nivelDescargado !== null) {
            nivel.nivelDescargado.completado = true;
        }
    } catch (error: any) {
        window.alert(
            textos[4][spanish] +
            String(error)
        );
    }
    const transition = scene.scene.get("transition") as TransitionScene;

    transition.changeScene(
        scene.sys.settings.key,
        "communityDemo",
        {
            pestana: "Descargados"
        }
    );
}

///////////////////////
// OFFICIAL PROGRESS //
///////////////////////

// Tries to save before opening the next level.
export async function avanzarNivel(scene: Phaser.Scene, nivel: GameLevel, alTerminar: () => void) {
    let progresoGuardado = false;

    try {
        const usuario = demo.usuarioActual;
        if (usuario === null || usuario === undefined) {
            throw new Error("No active session.");
        }
        if (usuario.id === 0) {
            completarNivelInvitado(nivel.levelNumber, 1);
        } else {
            await completarNivelOriginalBackend(
                usuario.nombre,
                nivel.levelNumber,
                1
            );
        }
        progresoGuardado = true;
    } catch (error) {
        if (!nivel.activo) {
            return;
        }
        window.alert(
            "Level completed, but your progress could not be saved:\n\n" +
            String(error)
        );
    }

    if (!nivel.activo) {
        return;
    }

    if (progresoGuardado && nivel.escenaAnterior === "selectscene") {
        const selector: any = scene.scene.get("selectscene");
        if (typeof selector.marcarNivelCompletado === "function") {
            selector.marcarNivelCompletado(nivel.levelNumber);
        }
    }

    let siguienteNivel = 0;

    for (let i = 0; i < nivel.idsNivelesOficiales.length; i++) {
        const id = nivel.idsNivelesOficiales[i];
        if (id > nivel.levelNumber && (siguienteNivel === 0 || id < siguienteNivel)) {
            siguienteNivel = id;
        }
    }
    if (siguienteNivel === 0) {
        alTerminar();
        return;
    }

    const transition = scene.scene.get("transition") as TransitionScene;
    transition.changeScene(scene.sys.settings.key, "game",
        {
            level: siguienteNivel,
            escenaAnterior: nivel.escenaAnterior,
            idsNivelesOficiales: nivel.idsNivelesOficiales
        }
    );
}
