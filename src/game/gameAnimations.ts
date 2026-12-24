// gameAnimations.ts - Registers animations for Lindsey, lasers and portals.

import type Phaser from "phaser";
import { COLORES_PORTALES } from "./portals/portales.ts";

//////////////////////////
// LINDSEY'S ANIMATIONS //
//////////////////////////

// Sets Lindsey's frames for each direction.
export function playerAnimations(scene: Phaser.Scene, animationspeed: number) {
    function add(key: string, texture: string, numbers: number[], frameRate: number, repeat = -1) {
        const frames = scene.anims.generateFrameNumbers(texture, { frames: numbers });
        scene.anims.create({ key, frames, frameRate, repeat });
    }

    add("lindseyi0", "lindseyi", [0, 4], animationspeed / 12);
    add("lindseyi1", "lindseyi", [1, 5], animationspeed / 12);
    add("lindseyi2", "lindseyi", [2, 6], animationspeed / 12);
    add("lindseyi3", "lindseyi", [3, 7], animationspeed / 12);

    add("lindsey-up", "lindsey", [0, 4, 8, 12], animationspeed);
    add("lindsey-up2", "lindsey", [16, 20, 24, 28], animationspeed);
    add("lindsey-right", "lindsey", [1, 5, 9, 13], animationspeed);
    add("lindsey-right2", "lindsey", [17, 21, 25, 29], animationspeed);
    add("lindsey-down", "lindsey", [2, 6, 10, 14], animationspeed);
    add("lindsey-down2", "lindsey", [18, 22, 26, 30], animationspeed);
    add("lindsey-left", "lindsey", [3, 7, 11, 15], animationspeed);
    add("lindsey-left2", "lindsey", [19, 23, 27, 31], animationspeed);

    add("lindseyenter", "lindseyi", [0, 1, 2, 3], animationspeed / 2.5);

    add("lindseypush0", "lindseypush1", [0, 4, 8, 12, 16, 20, 24, 28], animationspeed * 2);
    add("lindseypush0b", "lindseypush2", [0, 4, 8, 12, 16, 20, 24, 28], animationspeed * 2);
    add("lindseypush2", "lindseypush1", [1, 5, 9, 13, 17, 21, 25, 29], animationspeed * 2);
    add("lindseypush2b", "lindseypush2", [1, 5, 9, 13, 17, 21, 25, 29], animationspeed * 2);
    add("lindseypush3", "lindseypush1", [2, 6, 10, 18, 22, 22, 18, 10], animationspeed * 2);
    add("lindseypush3b", "lindseypush2", [2, 6, 10, 18, 22, 22, 18, 10], animationspeed * 2);
    add("lindseypush1", "lindseypush1", [3, 7, 11, 19, 23, 23, 19, 11], animationspeed * 2);
    add("lindseypush1b", "lindseypush2", [3, 7, 11, 19, 23, 23, 19, 11], animationspeed * 2);

    add("lindseywall0", "lindseypush1", [0, 4, 8, 12, 16, 20, 24, 28], animationspeed * 2, 0);
    add("lindseywall2", "lindseypush1", [1, 5, 9, 13, 17, 21, 25, 29], animationspeed * 2, 0);
    add("lindseywall3", "lindseypush1", [2, 6, 10, 18, 22, 22, 18, 10], animationspeed * 2, 0);
    add("lindseywall1", "lindseypush1", [3, 7, 11, 19, 23, 23, 19, 11], animationspeed * 2, 0);

    add("lindseydie1", "lindseydie", [3, 7, 11, 15, 19, 23, 27, 31, 35, 39], animationspeed, 0);
    add("lindseydie2", "lindseydie", [0, 4, 8, 12, 16, 20, 24, 28, 32, 36], animationspeed, 0);
    add("lindseydie0", "lindseydie", [1, 5, 9, 13, 17, 21, 25, 29, 33, 37], animationspeed, 0);
    add("lindseydie3", "lindseydie", [2, 6, 10, 14, 18, 22, 26, 30, 34, 38], animationspeed, 0);

    add("lindseydied1", "lindseydied", [3, 7, 11, 15, 19, 23, 27, 31], animationspeed);
    add("lindseydied2", "lindseydied", [0, 4, 8, 12, 16, 20, 24, 28], animationspeed);
    add("lindseydied0", "lindseydied", [1, 5, 9, 13, 17, 21, 25, 29], animationspeed);
    add("lindseydied3", "lindseydied", [2, 6, 10, 14, 18, 22, 26, 30], animationspeed);
}

//////////////////////
// LASER ANIMATIONS //
//////////////////////

// Sets the frame order for each beam part.
export function laserAnimations(scene: Phaser.Scene, animationspeed: number) {
    function add(key: string, texture: string, numbers: number[]) {
        const frames = scene.anims.generateFrameNumbers(texture, { frames: numbers });
        scene.anims.create({ key, frames, frameRate: animationspeed * 1.5, repeat: -1 });
    }

    add("laser-horizontal", "laserBody", [0, 2, 4, 6, 8, 10, 12, 14]);
    add("laser-vertical", "laserBody", [1, 3, 5, 7, 9, 11, 13, 15]);
    add("laser-horizontal2", "laserBody", [14, 12, 10, 8, 6, 4, 2, 0]);
    add("laser-vertical2", "laserBody", [15, 13, 11, 9, 7, 5, 3, 1]);

    add("lasermirrores", "laserTurn", [0, 28, 24, 20, 16, 12, 8, 4]);
    add("lasermirrorsw", "laserTurn", [1, 29, 25, 21, 17, 13, 9, 5]);
    add("lasermirrornw", "laserTurn", [14, 10, 6, 2, 30, 26, 22, 18]);
    add("lasermirrorne", "laserTurn", [15, 11, 7, 3, 31, 27, 23, 19]);
    add("lasermirrorse", "laserTurn", [28, 0, 4, 8, 12, 16, 20, 24]);
    add("lasermirrorws", "laserTurn", [17, 21, 25, 29, 1, 5, 9, 13]);
    add("lasermirrorwn", "laserTurn", [18, 22, 26, 30, 2, 6, 10, 14]);
    add("lasermirroren", "laserTurn", [31, 3, 7, 11, 15, 19, 23, 27]);

    add("laserhead", "laserheads", [0, 1, 2, 3, 4, 5, 6, 7]);
    add("lasertail", "lasertails", [0, 1, 2, 3, 4, 5, 6, 7]);
}

/////////////////////
// PORTAL TEXTURES //
/////////////////////

// Loads both views of each portal color.
export function loadPortalSprites(scene: Phaser.Scene): void {
    for (let i = 0; i < COLORES_PORTALES.length; i++) {
        const color = COLORES_PORTALES[i];
        const normal = "portal-normal-" + color;
        const normalopening = "portal-normal-opening-" + color;
        const topdown = "portal-topdown-" + color;
        const topdownopening = "portal-topdown-opening-" + color;
        if (!scene.textures.exists(normal)) {
            scene.load.image(normal, "./assets/portals/portal " + color + ".sprsheet.png");
        }
        if (!scene.textures.exists(normalopening)) {
            scene.load.image(normalopening, "./assets/portals/portal " + color + " open.sprsheet.png");
        }
        if (!scene.textures.exists(topdown)) {
            scene.load.image(topdown, "./assets/portals/portals " + color + " topdownview.sprsheet.png");
        }
        if (!scene.textures.exists(topdownopening)) {
            scene.load.image(topdownopening, "./assets/portals/portal " + color + " topdownview open.anim.png");
        }
    }
}

///////////////////////
// PORTAL ANIMATIONS //
///////////////////////

// Sets the opening and idle frames.
export function createPortalAnimations(scene: Phaser.Scene) {
    const filas = [0, 48, 16, 64];
    const alturas = [16, 12, 32, 12];
    for (let i = 0; i < COLORES_PORTALES.length; i++) {
        const color = COLORES_PORTALES[i];
        const normal = "portal-normal-" + color;
        const topdown = "portal-topdown-" + color;
        const normalopening = "portal-normal-opening-" + color;
        const topdownopening = "portal-topdown-opening-" + color;

        if (scene.textures.exists(normal)) {
            const textura = scene.textures.get(normal);
            const frames = [];
            for (let frame = 0; frame < 10; frame++) {
                if (!textura.has(String(frame))) {
                    textura.add(frame, 0, frame * 16, 0, 16, 16);
                }
                frames.push({ key: normal, frame: frame });
            }
            if (!scene.anims.exists(normal)) {
                scene.anims.create({ key: normal, frames: frames, frameRate: 12, repeat: -1 });
            }
        }

        if (scene.textures.exists(topdown)) {
            const textura = scene.textures.get(topdown);
            for (let direccion = 0; direccion < 4; direccion++) {
                const frames = [];
                const animacion = topdown + "-" + direccion;
                for (let frame = 0; frame < 5; frame++) {
                    const numero = direccion * 5 + frame;
                    if (!textura.has(String(numero))) {
                        textura.add(numero, 0, frame * 16, filas[direccion], 16, alturas[direccion]);
                    }
                    frames.push({ key: topdown, frame: numero });
                }
                if (!scene.anims.exists(animacion)) {
                    scene.anims.create({ key: animacion, frames: frames, frameRate: 6, repeat: -1 });
                }
            }
        }

        if (scene.textures.exists(normalopening)) {
            const textura = scene.textures.get(normalopening);
            const frames = [];
            const cantidadFrames = Math.floor(textura.source[0].width / 16);
            for (let frame = 0; frame < cantidadFrames; frame++) {
                if (!textura.has(String(frame))) {
                    textura.add(frame, 0, frame * 16, 0, 16, 16);
                }
                frames.push({ key: normalopening, frame: frame });
            }
            if (!scene.anims.exists(normalopening)) {
                scene.anims.create({ key: normalopening, frames: frames, frameRate: 36, repeat: 0 });
            }
        }

        if (scene.textures.exists(topdownopening)) {
            const textura = scene.textures.get(topdownopening);
            for (let direccion = 0; direccion < 4; direccion++) {
                const frames = [];
                const animacion = topdownopening + "-" + direccion;
                for (let frame = 0; frame < 7; frame++) {
                    const numero = direccion * 7 + frame;
                    if (!textura.has(String(numero))) {
                        textura.add(numero, 0, frame * 16, filas[direccion], 16, alturas[direccion]);
                    }
                    frames.unshift({ key: topdownopening, frame: numero });
                }
                if (!scene.anims.exists(animacion)) {
                    scene.anims.create({ key: animacion, frames: frames, frameRate: 36, repeat: 0 });
                }
            }
        }
    }
}
