// gameHints.ts - Displays movement keys and the death screen.

import type Phaser from "phaser";
import { COLORES, colorTexto as textoColor } from "../../ux-ui/colores.ts";
import { spanish } from "../../core/ajustes.ts";
import type { GameUIOptions } from "./gameUI.ts";

const altoAvisos = 92;

/////////////////
// KEY GRAPHIC //
/////////////////

function crearTecla(scene: Phaser.Scene, contenedor: Phaser.GameObjects.Container, x: number, y: number, texto: string) { // creates visual-only button asset

    // create button background and shape
    const sombra = scene.add.rectangle(x, y + 3, 28, 28, COLORES.sombraPopup);
    const tecla = scene.add.rectangle(x, y, 28, 28, COLORES.tecla);
    tecla.setStrokeStyle(2, COLORES.bordeTecla);
    contenedor.add([sombra, tecla]);

    // replace direction text with arrow graphics
    if (texto === "up" || texto === "left" || texto === "down" || texto === "right") {
        const flecha = scene.add.graphics();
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
    const etiqueta = scene.add.text(x, y, texto, {
        padding: { top: 6, bottom: 6 },
        fontFamily: "Fuente, Arial",
        fontSize: "18px",
        color: textoColor(COLORES.blanco)
    }).setOrigin(0.5);

    contenedor.add(etiqueta);
}

///////////////////
// DEATH OVERLAY //
///////////////////

// Shows controls after a laser hit.
export function crearPantallaMuerte(scene: Phaser.Scene, opciones: GameUIOptions) {
    const centroX = scene.scale.width / 2;
    const centroY = scene.scale.height - altoAvisos / 2;

    const pantallaMuerte = scene.add.container(centroX, centroY);
    pantallaMuerte.setDepth(950).setVisible(false).setAlpha(0);

    const fondo = scene.add.rectangle(
        0,
        0,
        scene.scale.width,
        altoAvisos - 12,
        COLORES.panel,
        0.82
    );
    pantallaMuerte.add(fondo);

    const titulo = scene.add.text(
        0,
        -22,
        opciones.textoOpciones[9][spanish],
        {
            padding: { top: 6, bottom: 6 },
            fontFamily: "Fuente",
            fontSize: "21px",
            color: textoColor(COLORES.rojo)
        }
    ).setOrigin(0.5);
    pantallaMuerte.add(titulo);

    const instrucciones = scene.add.container(0, 15);
    pantallaMuerte.add(instrucciones);
    let x = 0;
    const partes = [opciones.textoOpciones[10][spanish], "Z", opciones.textoOpciones[11][spanish], opciones.textoOpciones[12][spanish], "R", opciones.textoOpciones[13][spanish]];

    for (let i = 0; i < partes.length; i++) {
        if (partes[i] === "Z" || partes[i] === "R") {
            crearTecla(scene, instrucciones, x + 14, 0, partes[i]);
            x += 28;
        } else {
            const texto = scene.add.text(x, 0, partes[i], {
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
    return pantallaMuerte;
}

////////////////////
// MOVEMENT HINTS //
////////////////////

// Displays the level's tutorial keys and text.
export function crearAyudaMovimiento(scene: Phaser.Scene, opciones: GameUIOptions) {
    const centroX = scene.scale.width / 2;
    const centroY = scene.scale.height - altoAvisos / 2;
    const ayudaMovimiento = scene.add.container(centroX, centroY);
    ayudaMovimiento.setDepth(940);

    const tutorial = opciones.tutorial;
    if (tutorial === null || opciones.movimientosAyuda >= tutorial.movimientos) {
        return ayudaMovimiento.setVisible(false);
    }

    const fondo = scene.add.rectangle(
        0, 0, scene.scale.width,
        altoAvisos - 12, COLORES.panel, 0.74
    );
    ayudaMovimiento.add(fondo);

    const instrucciones = scene.add.container(0, 0);
    ayudaMovimiento.add(instrucciones);
    const partes = tutorial.partes[spanish];
    let x = 0;

    for (let i = 0; i < partes.length; i++) {
        if (partes[i] === "arrows" || partes[i] === "WASD") {
            let teclas = ["up", "left", "down", "right"];
            if (partes[i] === "WASD") {
                teclas = ["W", "A", "S", "D"];
            }
            crearTecla(scene, instrucciones, x + 46, -17, teclas[0]);
            crearTecla(scene, instrucciones, x + 14, 15, teclas[1]);
            crearTecla(scene, instrucciones, x + 46, 15, teclas[2]);
            crearTecla(scene, instrucciones, x + 78, 15, teclas[3]);
            x += 92;
        } else {
            const texto = scene.add.text(x, 0, partes[i], {
                padding: { top: 6, bottom: 6 },
                fontFamily: "Fuente",
                fontSize: "16px",
                color: textoColor(COLORES.blanco),
                align: "center",
                wordWrap: { width: scene.scale.width - 64 }
            }).setOrigin(0, 0.5);
            instrucciones.add(texto);
            x += texto.width;
        }
        x += 16;
    }

    instrucciones.setX(-(x - 16) / 2);
    return ayudaMovimiento;
}
