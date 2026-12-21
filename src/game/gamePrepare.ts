////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// This file stores/preloads all the assets that the game will use, be that text, sound, images,                              //
// and also it creates all animations with those assets it loaded. Basically it prepares everything that will be used in-game //
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

import Phaser from "phaser";
import { COLORES_PORTALES } from "../portales.ts";
import type { TutorialNivel } from "./gameUI.ts";

export class GamePrepare {
    private scene: Phaser.Scene;
    private animationspeed: number;

    constructor(scene: Phaser.Scene, animationspeed?: number) {
        this.scene = scene;
        this.animationspeed = animationspeed;
    }

    public sonidos = [
        // 1. WALKING:
        {
            nombre: "paso1",
            archivo: "lindsey_sfx/step01.wav",
            volumen: 0.3,
            espera: 70,
            ultimo: -1000
        },
        {
            nombre: "paso2",
            archivo: "lindsey_sfx/step02.wav",
            volumen: 0.3,
            espera: 70,
            ultimo: -1000
        },
        {
            nombre: "paso3",
            archivo: "lindsey_sfx/step03.wav",
            volumen: 0.3,
            espera: 70,
            ultimo: -1000
        },
        {
            nombre: "paso4",
            archivo: "lindsey_sfx/step04.wav",
            volumen: 0.3,
            espera: 70,
            ultimo: -1000
        },
        {
            nombre: "paso5",
            archivo: "lindsey_sfx/step05.wav",
            volumen: 0.3,
            espera: 70,
            ultimo: -1000
        },
        {
            nombre: "paso6",
            archivo: "lindsey_sfx/step06.wav",
            volumen: 0.3,
            espera: 70,
            ultimo: -1000
        },
        // 2. PUSHING
        {
            nombre: "empujar",
            archivo: "lindsey_sfx/pushpickup.wav",
            volumen: 0.45,
            espera: 10,
            ultimo: -1000
        },
        // 3. TRANSITION
        {
            nombre: "entrar",
            archivo: "lindsey_sfx/exitdoor.wav",
            volumen: 0.18,
            espera: 0,
            ultimo: -1000
        },
        // 3.1. TRANSITION
        {
            nombre: "salir",
            archivo: "lindsey_sfx/enterdoor.wav",
            volumen: 0.18,
            espera: 0,
            ultimo: -1000
        },
        // 4. DEATH
        {
            nombre: "morir",
            archivo: "lindsey_sfx/lindseydying.wav",
            volumen: 0.2,
            espera: 150,
            ultimo: -1000
        },
        // 4.1. DEAD
        {
            nombre: "muerta",
            archivo: "lindsey_sfx/lindseydead.wav",
            volumen: 0.01,
            espera: 150,
            ultimo: -1000
        },
        // 5. RECEIVER ACTIVATION
        {
            nombre: "receptor",
            archivo: "",
            volumen: 0.45,
            espera: 80,
            ultimo: -1000
        },
        // 6. PORTAL
        {
            nombre: "portal",
            archivo: "",
            volumen: 0.35,
            espera: 100,
            ultimo: -1000
        },
        // 7. DOOR OPENING
        {
            nombre: "puerta",
            archivo: "lindsey_sfx/unlockdoor.wav",
            volumen: 0.4,
            espera: 100,
            ultimo: -1000
        },
        // 7b. DOOR CLOSING
        {
            nombre: "puertaCerrar",
            archivo: "lindsey_sfx/roodkcolnu.wav",
            volumen: 0.3,
            espera: 100,
            ultimo: -1000
        },
        // 9a. UI HOVER
        {
            nombre: "hover",
            archivo: "",
            volumen: 0.12,
            espera: 60,
            ultimo: -1000
        },
        // 9b. UI CLICK
        {
            nombre: "click",
            archivo: "",
            volumen: 0.12,
            espera: 70,
            ultimo: -1000
        },
        {
            nombre: "undo",
            archivo: "lindsey_sfx/undo.wav",
            volumen: 0.3,
            espera: 50,
            ultimo: -1000
        },
        {
            nombre: "placaPisar",
            archivo: "pressureplatepress.wav",
            volumen: 0.3,
            espera: 45,
            ultimo: -1000
        },
        {
            nombre: "placaSoltar",
            archivo: "pressureplaterelease.wav",
            volumen: 0.3,
            espera: 45,
            ultimo: -1000
        },
        // 10. PARADOX EXPLOSION
        {
            nombre: "paradoxexplosion",
            archivo: "lindsey_sfx/paradoxexplosion.wav",
            volumen: 0.5,
            espera: 70,
            ultimo: -1000
        },
        // 11. UNDO
        {
            nombre: "undo",
            archivo: "lindsey_sfx/undo.wav",
            volumen: 0.5,
            espera: 70,
            ultimo: -1000
        }
    ];

    public textoOpciones: string[][] = [
        ["Untitled Level", "Nivel sin título"],
        ["Level ", "Nivel "],
        ["Test Mode", "Modo de prueba"],
        ["No active session.", "No hay una sesión activa."],
        ["Level completed, but your progress could not be saved:\n\n", "Nivel completado, pero no se pudo guardar tu progreso:\n\n"],
        ["Undo", "Deshacer"],
        ["Reset", "Reiniciar"],
        ["Pause", "Pausa"],
        ["Continue", "Continuar"],
        ["YOU DIED", "MORISTE"],
        ["Press", "Presioná"],
        ["to undo", "para deshacer"],
        ["or", "o"],
        ["to restart", "para reiniciar"],
        ["PAUSED", "PAUSA"],
        ["COMMUNITY LEVEL", "NIVEL DE LA COMUNIDAD"],
        ["Exit", "Salir"],
        ["Loading level...", "Cargando nivel..."],
        ["Could not load the official level:\n\n", "No se pudo cargar el nivel oficial:\n\n"]
    ];

    public tutoriales: TutorialNivel[] = [
        {
            nivel: 1,
            nombre: "Footwork",
            partes: [["Use", "arrows", "or", "WASD", "to move"], ["Usá", "arrows", "o", "WASD", "para moverte"]],
            movimientos: 3
        },
        {
            nivel: 2,
            nombre: "Umbrella",
            partes: [["Push boxes to block lasers."], ["Empujá cajas para bloquear los láseres."]],
            movimientos: 6
        },
        {
            nivel: 3,
            nombre: "Deflect",
            partes: [["Mirrors reflect lasers."], ["Los espejos reflejan láseres."]],
            movimientos: 5
        },
        {
            nivel: 5,
            nombre: "Glint",
            partes: [["Activate all receivers simultaneously to open the door."], ["Activá todos los receptores a la vez para abrir la puerta."]],
            movimientos: 8
        },
        {
            nivel: 18,
            nombre: "Contact",
            partes: [["Pressure plates need weight to activate their linked emitter."], ["Las placas de presión necesitan peso para activar el emisor conectado."]],
            movimientos: 8
        },
        {
            nivel: 28,
            nombre: "Cover",
            partes: [["Some emitters and receivers can be pushed."], ["Algunos emisores y receptores se pueden empujar."]],
            movimientos: 7
        },
        {
            nivel: 34,
            nombre: "Transit",
            partes: [["Enter a portal from the front to emerge from the other one."], ["Entrá por el frente de un portal para salir por el otro."]],
            movimientos: 8
        },
        {
            nivel: 52,
            nombre: "Breach",
            partes: [["Some portals need pressure plates to activate."], ["Algunos portales necesitan placas de presión para activarse."]],
            movimientos: 8
        },
        {
            nivel: 67,
            nombre: "Slide",
            partes: [["Portals on boxes can be moved."], ["Los portales sobre cajas se pueden mover."]],
            movimientos: 8
        }
    ];

    private loadSprites() {
        this.scene.load.spritesheet("lindsey", "assets/lindsey.walking.anim.sheet.png", {
            frameWidth: 16,
            frameHeight: 28,
        });
        this.scene.load.spritesheet("lindseypush1", "assets/lindsey.pushing1.anim.png", {
            frameWidth: 18,
            frameHeight: 28,
        });
        this.scene.load.spritesheet("lindseypush2", "assets/lindsey.pushing2.anim.png", {
            frameWidth: 18,
            frameHeight: 28,
        });
        this.scene.load.spritesheet("lindseydie", "assets/lindsey.dying.png", {
            frameWidth: 18,
            frameHeight: 35,
        });
        this.scene.load.spritesheet("lindseydied", "assets/lindsey.dead.png", {
            frameWidth: 18,
            frameHeight: 42,
        });
        this.scene.load.spritesheet("lindseyi", "assets/lindsey.idle-sheet.png", {
            frameWidth: 16,
            frameHeight: 28,
        });
        this.scene.load.spritesheet("spritestall", "assets/boxes&walls.png", {
            frameWidth: 16,
            frameHeight: 28,
        });
        this.scene.load.spritesheet("newbox", "assets/newbox.png", {
            frameWidth: 16,
            frameHeight: 24,
        })
        this.scene.load.spritesheet("printershadow", "assets/printershadow.png", {
            frameWidth: 36,
            frameHeight: 56,
        });
        this.scene.load.spritesheet("boxshadow", "assets/crateshadow.png", {
            frameWidth: 20,
            frameHeight: 23,
        });
        this.scene.load.spritesheet("wallshadow", "assets/wallshadow.png", {
            frameWidth: 20,
            frameHeight: 24,
        });
        this.scene.load.spritesheet("wallshadow2", "assets/wallshadow2.png", {
            frameWidth: 20,
            frameHeight: 24,
        });
        this.scene.load.spritesheet("sewingshadow", "assets/sewingshadow.png", {
            frameWidth: 33,
            frameHeight: 18,
        });
        this.scene.load.image("dario", "assets/dariojumpscare.jpg");
        this.scene.load.image("white", "assets/white.jpg");
        this.scene.load.image("laserOutlineSender", "assets/laser.outline(sender).png");
        this.scene.load.image("laserOutlineReceiver", "assets/laser.outline(reciever).png");
        this.scene.load.spritesheet("laserBody", "assets/laser.body.spritesheet.png", {
            frameWidth: 16,
            frameHeight: 16,
        });
        this.scene.load.spritesheet("lasertails", "assets/laser.tail.sprsheet.png", {
            frameWidth: 16,
            frameHeight: 16,
        });
        this.scene.load.spritesheet("laserheads", "assets/laser.head.anim.png", {
            frameWidth: 16,
            frameHeight: 16,
        });
        this.scene.load.spritesheet("laserTurn", "assets/laser.turn.spritesheet.png", {
            frameWidth: 16,
            frameHeight: 16,
        });
        this.scene.load.spritesheet("tileset-fogo", "assets/tileset.png", {
            frameWidth: 16,
            frameHeight: 16,
        });
        this.scene.load.spritesheet("dark", "assets/dark.spr.png", {
            frameWidth: 16,
            frameHeight: 28,
        });
        this.scene.load.spritesheet("door", "assets/door.anim1.png", {
            frameWidth: 16,
            frameHeight: 32,
        });
    }

    private loadPortalSprites(): void {
        for (let i = 0; i < COLORES_PORTALES.length; i++) {
            const color = COLORES_PORTALES[i];
            const normal = "portal-normal-" + color;
            const normalopening = "portal-normal-opening-" + color;
            const topdown = "portal-topdown-" + color;
            const topdownopening = "portal-topdown-opening-" + color;
            if (!this.scene.textures.exists(normal)) {
                this.scene.load.image(normal, "./assets/portals/portal " + color + ".sprsheet.png");
            }
            if (!this.scene.textures.exists(normalopening)) {
                this.scene.load.image(normalopening, "./assets/portals/portal " + color + " open.sprsheet.png");
            }
            if (!this.scene.textures.exists(topdown)) {
                this.scene.load.image(topdown, "./assets/portals/portals " + color + " topdownview.sprsheet.png");
            }
            if (!this.scene.textures.exists(topdownopening)) {
                this.scene.load.image(topdownopening, "./assets/portals/portal " + color + " topdownview open.anim.png");
            }
        }
    }

    private createPortalAnimations() {
        const filas = [0, 48, 16, 64];
        const alturas = [16, 12, 32, 12];
        for (let i = 0; i < COLORES_PORTALES.length; i++) {
            const color = COLORES_PORTALES[i];
            const normal = "portal-normal-" + color;
            const topdown = "portal-topdown-" + color;
            const normalopening = "portal-normal-opening-" + color;
            const topdownopening = "portal-topdown-opening-" + color;

            if (this.scene.textures.exists(normal)) {
                const textura = this.scene.textures.get(normal);
                const frames = [];
                for (let frame = 0; frame < 10; frame++) {
                    if (!textura.has(String(frame))) {
                        textura.add(frame, 0, frame * 16, 0, 16, 16);
                    }
                    frames.push({ key: normal, frame: frame });
                }
                if (!this.scene.anims.exists(normal)) {
                    this.scene.anims.create({ key: normal, frames: frames, frameRate: 12, repeat: -1 });
                }
            }

            if (this.scene.textures.exists(topdown)) {
                const textura = this.scene.textures.get(topdown);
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
                    if (!this.scene.anims.exists(animacion)) {
                        this.scene.anims.create({ key: animacion, frames: frames, frameRate: 6, repeat: -1 });
                    }
                }
            }

            if (this.scene.textures.exists(normalopening)) {
                const textura = this.scene.textures.get(normalopening);
                const frames = [];
                const cantidadFrames = Math.floor(textura.source[0].width / 16);
                for (let frame = 0; frame < cantidadFrames; frame++) {
                    if (!textura.has(String(frame))) {
                        textura.add(frame, 0, frame * 16, 0, 16, 16);
                    }
                    frames.push({ key: normalopening, frame: frame });
                }
                if (!this.scene.anims.exists(normalopening)) {
                    this.scene.anims.create({ key: normalopening, frames: frames, frameRate: 36, repeat: 0 });
                }
            }

            if (this.scene.textures.exists(topdownopening)) {
                const textura = this.scene.textures.get(topdownopening);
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
                    if (!this.scene.anims.exists(animacion)) {
                        this.scene.anims.create({ key: animacion, frames: frames, frameRate: 36, repeat: 0 });
                    }
                }
            }
        }
    }

    private createOtherAnimations() {
        if (!this.scene.anims.exists("lindsey-up")) {
            this.scene.anims.create({
                key: "lindseyi0",
                frames: [
                    { key: "lindseyi", frame: 0 },
                    { key: "lindseyi", frame: 4 }
                ],
                frameRate: this.animationspeed / 12,
                repeat: -1
            });
            this.scene.anims.create({
                key: "lindseyi1",
                frames: [
                    { key: "lindseyi", frame: 1 },
                    { key: "lindseyi", frame: 5 }
                ],
                frameRate: this.animationspeed / 12,
                repeat: -1
            });
            this.scene.anims.create({
                key: "lindseyi2",
                frames: [
                    { key: "lindseyi", frame: 2 },
                    { key: "lindseyi", frame: 6 }
                ],
                frameRate: this.animationspeed / 12,
                repeat: -1
            });
            this.scene.anims.create({
                key: "lindseyi3",
                frames: [
                    { key: "lindseyi", frame: 3 },
                    { key: "lindseyi", frame: 7 }
                ],
                frameRate: this.animationspeed / 12,
                repeat: -1
            });
            this.scene.anims.create({
                key: "lindsey-up",
                frames: [
                    { key: "lindsey", frame: 0 },
                    { key: "lindsey", frame: 4 },
                    { key: "lindsey", frame: 8 },
                    { key: "lindsey", frame: 12 }
                ],
                frameRate: this.animationspeed,
                repeat: -1
            });
            this.scene.anims.create({
                key: "lindsey-up2",
                frames: [
                    { key: "lindsey", frame: 16 },
                    { key: "lindsey", frame: 20 },
                    { key: "lindsey", frame: 24 },
                    { key: "lindsey", frame: 28 }
                ],
                frameRate: this.animationspeed,
                repeat: -1
            });
            this.scene.anims.create({
                key: "lindsey-right",
                frames: [
                    { key: "lindsey", frame: 1 },
                    { key: "lindsey", frame: 5 },
                    { key: "lindsey", frame: 9 },
                    { key: "lindsey", frame: 13 }
                ],
                frameRate: this.animationspeed,
                repeat: -1
            });
            this.scene.anims.create({
                key: "lindsey-right2",
                frames: [
                    { key: "lindsey", frame: 17 },
                    { key: "lindsey", frame: 21 },
                    { key: "lindsey", frame: 25 },
                    { key: "lindsey", frame: 29 }
                ],
                frameRate: this.animationspeed,
                repeat: -1
            });
            this.scene.anims.create({
                key: "lindsey-down",
                frames: [
                    { key: "lindsey", frame: 2 },
                    { key: "lindsey", frame: 6 },
                    { key: "lindsey", frame: 10 },
                    { key: "lindsey", frame: 14 }
                ],
                frameRate: this.animationspeed,
                repeat: -1
            });
            this.scene.anims.create({
                key: "lindsey-down2",
                frames: [
                    { key: "lindsey", frame: 18 },
                    { key: "lindsey", frame: 22 },
                    { key: "lindsey", frame: 26 },
                    { key: "lindsey", frame: 30 }
                ],
                frameRate: this.animationspeed,
                repeat: -1
            });
            this.scene.anims.create({
                key: "lindsey-left",
                frames: [
                    { key: "lindsey", frame: 3 },
                    { key: "lindsey", frame: 7 },
                    { key: "lindsey", frame: 11 },
                    { key: "lindsey", frame: 15 }
                ],
                frameRate: this.animationspeed,
                repeat: -1
            });
            this.scene.anims.create({
                key: "lindsey-left2",
                frames: [
                    { key: "lindsey", frame: 19 },
                    { key: "lindsey", frame: 23 },
                    { key: "lindsey", frame: 27 },
                    { key: "lindsey", frame: 31 }
                ],
                frameRate: this.animationspeed,
                repeat: -1
            });
            this.scene.anims.create({
                key: "lindseyenter",
                frames: [
                    { key: "lindseyi", frame: 0 },
                    { key: "lindseyi", frame: 1 },
                    { key: "lindseyi", frame: 2 },
                    { key: "lindseyi", frame: 3 }
                ],
                frameRate: this.animationspeed / 2.5,
                repeat: -1
            });
            this.scene.anims.create({
                key: "lindseypush0",
                frames: [
                    { key: "lindseypush1", frame: 0 },
                    { key: "lindseypush1", frame: 4 },
                    { key: "lindseypush1", frame: 8 },
                    { key: "lindseypush1", frame: 12 },
                    { key: "lindseypush1", frame: 16 },
                    { key: "lindseypush1", frame: 20 },
                    { key: "lindseypush1", frame: 24 },
                    { key: "lindseypush1", frame: 28 }
                ],
                frameRate: this.animationspeed * 2,
                repeat: -1
            });
            this.scene.anims.create({
                key: "lindseypush0b",
                frames: [
                    { key: "lindseypush2", frame: 0 },
                    { key: "lindseypush2", frame: 4 },
                    { key: "lindseypush2", frame: 8 },
                    { key: "lindseypush2", frame: 12 },
                    { key: "lindseypush2", frame: 16 },
                    { key: "lindseypush2", frame: 20 },
                    { key: "lindseypush2", frame: 24 },
                    { key: "lindseypush2", frame: 28 }
                ],
                frameRate: this.animationspeed * 2,
                repeat: -1
            });
            this.scene.anims.create({
                key: "lindseypush2",
                frames: [
                    { key: "lindseypush1", frame: 1 },
                    { key: "lindseypush1", frame: 5 },
                    { key: "lindseypush1", frame: 9 },
                    { key: "lindseypush1", frame: 13 },
                    { key: "lindseypush1", frame: 17 },
                    { key: "lindseypush1", frame: 21 },
                    { key: "lindseypush1", frame: 25 },
                    { key: "lindseypush1", frame: 29 },
                ],
                frameRate: this.animationspeed * 2,
                repeat: -1
            });
            this.scene.anims.create({
                key: "lindseypush2b",
                frames: [
                    { key: "lindseypush2", frame: 1 },
                    { key: "lindseypush2", frame: 5 },
                    { key: "lindseypush2", frame: 9 },
                    { key: "lindseypush2", frame: 13 },
                    { key: "lindseypush2", frame: 17 },
                    { key: "lindseypush2", frame: 21 },
                    { key: "lindseypush2", frame: 25 },
                    { key: "lindseypush2", frame: 29 },
                ],
                frameRate: this.animationspeed * 2,
                repeat: -1
            });
            this.scene.anims.create({
                key: "lindseypush3",
                frames: [
                    { key: "lindseypush1", frame: 2 },
                    { key: "lindseypush1", frame: 6 },
                    { key: "lindseypush1", frame: 10 },
                    { key: "lindseypush1", frame: 18 },
                    { key: "lindseypush1", frame: 22 },
                    { key: "lindseypush1", frame: 22 },
                    { key: "lindseypush1", frame: 18 },
                    { key: "lindseypush1", frame: 10 }
                ],
                frameRate: this.animationspeed * 2,
                repeat: -1
            });
            this.scene.anims.create({
                key: "lindseypush3b",
                frames: [
                    { key: "lindseypush2", frame: 2 },
                    { key: "lindseypush2", frame: 6 },
                    { key: "lindseypush2", frame: 10 },
                    { key: "lindseypush2", frame: 18 },
                    { key: "lindseypush2", frame: 22 },
                    { key: "lindseypush2", frame: 22 },
                    { key: "lindseypush2", frame: 18 },
                    { key: "lindseypush2", frame: 10 }
                ],
                frameRate: this.animationspeed * 2,
                repeat: -1
            });
            this.scene.anims.create({
                key: "lindseypush1",
                frames: [
                    { key: "lindseypush1", frame: 3 },
                    { key: "lindseypush1", frame: 7 },
                    { key: "lindseypush1", frame: 11 },
                    { key: "lindseypush1", frame: 19 },
                    { key: "lindseypush1", frame: 23 },
                    { key: "lindseypush1", frame: 23 },
                    { key: "lindseypush1", frame: 19 },
                    { key: "lindseypush1", frame: 11 }
                ],
                frameRate: this.animationspeed * 2,
                repeat: -1
            });
            this.scene.anims.create({
                key: "lindseypush1b",
                frames: [
                    { key: "lindseypush2", frame: 3 },
                    { key: "lindseypush2", frame: 7 },
                    { key: "lindseypush2", frame: 11 },
                    { key: "lindseypush2", frame: 19 },
                    { key: "lindseypush2", frame: 23 },
                    { key: "lindseypush2", frame: 23 },
                    { key: "lindseypush2", frame: 19 },
                    { key: "lindseypush2", frame: 11 }
                ],
                frameRate: this.animationspeed * 2,
                repeat: -1
            });
            this.scene.anims.create({
                key: "lindseywall0",
                frames: [
                    { key: "lindseypush1", frame: 0 },
                    { key: "lindseypush1", frame: 4 },
                    { key: "lindseypush1", frame: 8 },
                    { key: "lindseypush1", frame: 12 },
                    { key: "lindseypush1", frame: 16 },
                    { key: "lindseypush1", frame: 20 },
                    { key: "lindseypush1", frame: 24 },
                    { key: "lindseypush1", frame: 28 }
                ],
                frameRate: this.animationspeed * 2,
                repeat: 0
            });
            this.scene.anims.create({
                key: "lindseywall2",
                frames: [
                    { key: "lindseypush1", frame: 1 },
                    { key: "lindseypush1", frame: 5 },
                    { key: "lindseypush1", frame: 9 },
                    { key: "lindseypush1", frame: 13 },
                    { key: "lindseypush1", frame: 17 },
                    { key: "lindseypush1", frame: 21 },
                    { key: "lindseypush1", frame: 25 },
                    { key: "lindseypush1", frame: 29 },
                ],
                frameRate: this.animationspeed * 2,
                repeat: 0
            });
            this.scene.anims.create({
                key: "lindseywall3",
                frames: [
                    { key: "lindseypush1", frame: 2 },
                    { key: "lindseypush1", frame: 6 },
                    { key: "lindseypush1", frame: 10 },
                    { key: "lindseypush1", frame: 18 },
                    { key: "lindseypush1", frame: 22 },
                    { key: "lindseypush1", frame: 22 },
                    { key: "lindseypush1", frame: 18 },
                    { key: "lindseypush1", frame: 10 }
                ],
                frameRate: this.animationspeed * 2,
                repeat: 0
            });
            this.scene.anims.create({
                key: "lindseywall1",
                frames: [
                    { key: "lindseypush1", frame: 3 },
                    { key: "lindseypush1", frame: 7 },
                    { key: "lindseypush1", frame: 11 },
                    { key: "lindseypush1", frame: 19 },
                    { key: "lindseypush1", frame: 23 },
                    { key: "lindseypush1", frame: 23 },
                    { key: "lindseypush1", frame: 19 },
                    { key: "lindseypush1", frame: 11 }
                ],
                frameRate: this.animationspeed * 2,
                repeat: 0
            });
            this.scene.anims.create({
                key: "lindseydie1",
                frames: [
                    { key: "lindseydie", frame: 3 },
                    { key: "lindseydie", frame: 7 },
                    { key: "lindseydie", frame: 11 },
                    { key: "lindseydie", frame: 15 },
                    { key: "lindseydie", frame: 19 },
                    { key: "lindseydie", frame: 23 },
                    { key: "lindseydie", frame: 27 },
                    { key: "lindseydie", frame: 31 },
                    { key: "lindseydie", frame: 35 },
                    { key: "lindseydie", frame: 39 },
                ],
                frameRate: this.animationspeed * 1,
                repeat: 0
            });
            this.scene.anims.create({
                key: "lindseydie2",
                frames: [
                    { key: "lindseydie", frame: 0 },
                    { key: "lindseydie", frame: 4 },
                    { key: "lindseydie", frame: 8 },
                    { key: "lindseydie", frame: 12 },
                    { key: "lindseydie", frame: 16 },
                    { key: "lindseydie", frame: 20 },
                    { key: "lindseydie", frame: 24 },
                    { key: "lindseydie", frame: 28 },
                    { key: "lindseydie", frame: 32 },
                    { key: "lindseydie", frame: 36 },
                ],
                frameRate: this.animationspeed * 1,
                repeat: 0
            });
            this.scene.anims.create({
                key: "lindseydie0",
                frames: [
                    { key: "lindseydie", frame: 1 },
                    { key: "lindseydie", frame: 5 },
                    { key: "lindseydie", frame: 9 },
                    { key: "lindseydie", frame: 13 },
                    { key: "lindseydie", frame: 17 },
                    { key: "lindseydie", frame: 21 },
                    { key: "lindseydie", frame: 25 },
                    { key: "lindseydie", frame: 29 },
                    { key: "lindseydie", frame: 33 },
                    { key: "lindseydie", frame: 37 },
                ],
                frameRate: this.animationspeed * 1,
                repeat: 0
            });
            this.scene.anims.create({
                key: "lindseydie3",
                frames: [
                    { key: "lindseydie", frame: 2 },
                    { key: "lindseydie", frame: 6 },
                    { key: "lindseydie", frame: 10 },
                    { key: "lindseydie", frame: 14 },
                    { key: "lindseydie", frame: 18 },
                    { key: "lindseydie", frame: 22 },
                    { key: "lindseydie", frame: 26 },
                    { key: "lindseydie", frame: 30 },
                    { key: "lindseydie", frame: 34 },
                    { key: "lindseydie", frame: 38 },
                ],
                frameRate: this.animationspeed * 1,
                repeat: 0
            }); this.scene.anims.create({
                key: "lindseydied1",
                frames: [
                    { key: "lindseydied", frame: 3 },
                    { key: "lindseydied", frame: 7 },
                    { key: "lindseydied", frame: 11 },
                    { key: "lindseydied", frame: 15 },
                    { key: "lindseydied", frame: 19 },
                    { key: "lindseydied", frame: 23 },
                    { key: "lindseydied", frame: 27 },
                    { key: "lindseydied", frame: 31 },
                ],
                frameRate: this.animationspeed * 1,
                repeat: -1
            });
            this.scene.anims.create({
                key: "lindseydied2",
                frames: [
                    { key: "lindseydied", frame: 0 },
                    { key: "lindseydied", frame: 4 },
                    { key: "lindseydied", frame: 8 },
                    { key: "lindseydied", frame: 12 },
                    { key: "lindseydied", frame: 16 },
                    { key: "lindseydied", frame: 20 },
                    { key: "lindseydied", frame: 24 },
                    { key: "lindseydied", frame: 28 },
                ],
                frameRate: this.animationspeed * 1,
                repeat: -1
            });
            this.scene.anims.create({
                key: "lindseydied0",
                frames: [
                    { key: "lindseydied", frame: 1 },
                    { key: "lindseydied", frame: 5 },
                    { key: "lindseydied", frame: 9 },
                    { key: "lindseydied", frame: 13 },
                    { key: "lindseydied", frame: 17 },
                    { key: "lindseydied", frame: 21 },
                    { key: "lindseydied", frame: 25 },
                    { key: "lindseydied", frame: 29 },
                ],
                frameRate: this.animationspeed * 1,
                repeat: -1
            });
            this.scene.anims.create({
                key: "lindseydied3",
                frames: [
                    { key: "lindseydied", frame: 2 },
                    { key: "lindseydied", frame: 6 },
                    { key: "lindseydied", frame: 10 },
                    { key: "lindseydied", frame: 14 },
                    { key: "lindseydied", frame: 18 },
                    { key: "lindseydied", frame: 22 },
                    { key: "lindseydied", frame: 26 },
                    { key: "lindseydied", frame: 30 },
                ],
                frameRate: this.animationspeed * 1,
                repeat: -1
            });

            this.scene.anims.create({
                key: "laser-horizontal",
                frames: [
                    { key: "laserBody", frame: 0 },
                    { key: "laserBody", frame: 2 },
                    { key: "laserBody", frame: 4 },
                    { key: "laserBody", frame: 6 },
                    { key: "laserBody", frame: 8 },
                    { key: "laserBody", frame: 10 },
                    { key: "laserBody", frame: 12 },
                    { key: "laserBody", frame: 14 },
                ],
                frameRate: this.animationspeed * 1.5,
                repeat: -1
            });
            this.scene.anims.create({
                key: "laser-vertical",
                frames: [
                    { key: "laserBody", frame: 1 },
                    { key: "laserBody", frame: 3 },
                    { key: "laserBody", frame: 5 },
                    { key: "laserBody", frame: 7 },
                    { key: "laserBody", frame: 9 },
                    { key: "laserBody", frame: 11 },
                    { key: "laserBody", frame: 13 },
                    { key: "laserBody", frame: 15 },
                ],
                frameRate: this.animationspeed * 1.5,
                repeat: -1
            });
            this.scene.anims.create({
                key: "laser-horizontal2",
                frames: [
                    { key: "laserBody", frame: 14 },
                    { key: "laserBody", frame: 12 },
                    { key: "laserBody", frame: 10 },
                    { key: "laserBody", frame: 8 },
                    { key: "laserBody", frame: 6 },
                    { key: "laserBody", frame: 4 },
                    { key: "laserBody", frame: 2 },
                    { key: "laserBody", frame: 0 },
                ],
                frameRate: this.animationspeed * 1.5,
                repeat: -1
            });
            this.scene.anims.create({
                key: "laser-vertical2",
                frames: [
                    { key: "laserBody", frame: 15 },
                    { key: "laserBody", frame: 13 },
                    { key: "laserBody", frame: 11 },
                    { key: "laserBody", frame: 9 },
                    { key: "laserBody", frame: 7 },
                    { key: "laserBody", frame: 5 },
                    { key: "laserBody", frame: 3 },
                    { key: "laserBody", frame: 1 },
                ],
                frameRate: this.animationspeed * 1.5,
                repeat: -1
            });
            this.scene.anims.create({
                key: "lasermirrores",
                frames: [
                    { key: "laserTurn", frame: 0 },
                    { key: "laserTurn", frame: 28 },
                    { key: "laserTurn", frame: 24 },
                    { key: "laserTurn", frame: 20 },
                    { key: "laserTurn", frame: 16 },
                    { key: "laserTurn", frame: 12 },
                    { key: "laserTurn", frame: 8 },
                    { key: "laserTurn", frame: 4 },
                ],
                frameRate: this.animationspeed * 1.5,
                repeat: -1
            });
            this.scene.anims.create({
                key: "lasermirrorsw",
                frames: [
                    { key: "laserTurn", frame: 1 },
                    { key: "laserTurn", frame: 29 },
                    { key: "laserTurn", frame: 25 },
                    { key: "laserTurn", frame: 21 },
                    { key: "laserTurn", frame: 17 },
                    { key: "laserTurn", frame: 13 },
                    { key: "laserTurn", frame: 9 },
                    { key: "laserTurn", frame: 5 },
                ],
                frameRate: this.animationspeed * 1.5,
                repeat: -1
            });
            this.scene.anims.create({
                key: "lasermirrornw",
                frames: [
                    { key: "laserTurn", frame: 14 },
                    { key: "laserTurn", frame: 10 },
                    { key: "laserTurn", frame: 6 },
                    { key: "laserTurn", frame: 2 },
                    { key: "laserTurn", frame: 30 },
                    { key: "laserTurn", frame: 26 },
                    { key: "laserTurn", frame: 22 },
                    { key: "laserTurn", frame: 18 },
                ],
                frameRate: this.animationspeed * 1.5,
                repeat: -1
            });
            this.scene.anims.create({
                key: "lasermirrorne",
                frames: [
                    { key: "laserTurn", frame: 15 },
                    { key: "laserTurn", frame: 11 },
                    { key: "laserTurn", frame: 7 },
                    { key: "laserTurn", frame: 3 },
                    { key: "laserTurn", frame: 31 },
                    { key: "laserTurn", frame: 27 },
                    { key: "laserTurn", frame: 23 },
                    { key: "laserTurn", frame: 19 },
                ],
                frameRate: this.animationspeed * 1.5,
                repeat: -1
            });
            this.scene.anims.create({
                key: "lasermirrorse",
                frames: [
                    { key: "laserTurn", frame: 28 },
                    { key: "laserTurn", frame: 0 },
                    { key: "laserTurn", frame: 4 },
                    { key: "laserTurn", frame: 8 },
                    { key: "laserTurn", frame: 12 },
                    { key: "laserTurn", frame: 16 },
                    { key: "laserTurn", frame: 20 },
                    { key: "laserTurn", frame: 24 },
                ],
                frameRate: this.animationspeed * 1.5,
                repeat: -1
            });
            this.scene.anims.create({
                key: "lasermirrorws",
                frames: [
                    { key: "laserTurn", frame: 17 },
                    { key: "laserTurn", frame: 21 },
                    { key: "laserTurn", frame: 25 },
                    { key: "laserTurn", frame: 29 },
                    { key: "laserTurn", frame: 1 },
                    { key: "laserTurn", frame: 5 },
                    { key: "laserTurn", frame: 9 },
                    { key: "laserTurn", frame: 13 },
                ],
                frameRate: this.animationspeed * 1.5,
                repeat: -1
            });
            this.scene.anims.create({
                key: "lasermirrorwn",
                frames: [
                    { key: "laserTurn", frame: 18 },
                    { key: "laserTurn", frame: 22 },
                    { key: "laserTurn", frame: 26 },
                    { key: "laserTurn", frame: 30 },
                    { key: "laserTurn", frame: 2 },
                    { key: "laserTurn", frame: 6 },
                    { key: "laserTurn", frame: 10 },
                    { key: "laserTurn", frame: 14 },
                ],
                frameRate: this.animationspeed * 1.5,
                repeat: -1
            });
            this.scene.anims.create({
                key: "lasermirroren",
                frames: [
                    { key: "laserTurn", frame: 31 },
                    { key: "laserTurn", frame: 3 },
                    { key: "laserTurn", frame: 7 },
                    { key: "laserTurn", frame: 11 },
                    { key: "laserTurn", frame: 15 },
                    { key: "laserTurn", frame: 19 },
                    { key: "laserTurn", frame: 23 },
                    { key: "laserTurn", frame: 27 },
                ],
                frameRate: this.animationspeed * 1.5,
                repeat: -1
            });
            this.scene.anims.create({
                key: "laserhead",
                frames: [
                    { key: "laserheads", frame: 0 },
                    { key: "laserheads", frame: 1 },
                    { key: "laserheads", frame: 2 },
                    { key: "laserheads", frame: 3 },
                    { key: "laserheads", frame: 4 },
                    { key: "laserheads", frame: 5 },
                    { key: "laserheads", frame: 6 },
                    { key: "laserheads", frame: 7 }
                ],
                frameRate: this.animationspeed * 1.5,
                repeat: -1
            });
            this.scene.anims.create({
                key: "lasertail",
                frames: [
                    { key: "lasertails", frame: 0 },
                    { key: "lasertails", frame: 1 },
                    { key: "lasertails", frame: 2 },
                    { key: "lasertails", frame: 3 },
                    { key: "lasertails", frame: 4 },
                    { key: "lasertails", frame: 5 },
                    { key: "lasertails", frame: 6 },
                    { key: "lasertails", frame: 7 }
                ],
                frameRate: this.animationspeed * 1.5,
                repeat: -1
            });
            this.scene.anims.create({
                key: "dooropen",
                frames: [
                    { key: "door", frame: 0 },
                    { key: "door", frame: 1 },
                    { key: "door", frame: 2 },
                    { key: "door", frame: 3 },
                    { key: "door", frame: 4 },
                    { key: "door", frame: 5 },
                    { key: "door", frame: 6 },
                    { key: "door", frame: 7 },
                    { key: "door", frame: 8 },
                    { key: "door", frame: 9 },
                    { key: "door", frame: 10 },
                    { key: "door", frame: 11 },
                ],
                frameRate: this.animationspeed * 0.7,
                repeat: 0
            });
            this.scene.anims.create({
                key: "doorclose",
                frames: [
                    { key: "door", frame: 11 },
                    { key: "door", frame: 10 },
                    { key: "door", frame: 9 },
                    { key: "door", frame: 8 },
                    { key: "door", frame: 7 },
                    { key: "door", frame: 6 },
                    { key: "door", frame: 5 },
                    { key: "door", frame: 4 },
                    { key: "door", frame: 3 },
                    { key: "door", frame: 2 },
                    { key: "door", frame: 1 },
                    { key: "door", frame: 0 },
                ],
                frameRate: this.animationspeed * 0.7,
                repeat: 0
            });
        }
    }

    private loadSFX() {
        for (let i = 0; i < this.sonidos.length; i++) {
            const sonido = this.sonidos[i];
            const clave = "game-" + sonido.nombre;
            if (sonido.archivo !== "" && !this.scene.cache.audio.exists(clave)) {
                this.scene.load.audio(clave, "assets/sound/" + sonido.archivo);
            }
        }
    }

    public prepare() {
        this.loadSprites();
        this.loadPortalSprites();
        this.loadSFX();
        this.scene.load.once("complete", () => {
            for (let i = 0; i < this.sonidos.length; i++) {
                this.sonidos[i].ultimo = -1000;
            }
            this.createPortalAnimations();
            this.createOtherAnimations();
        })
    }

    public prepareEditor() {
        this.loadPortalSprites();
        this.scene.load.once("complete", () => {
            this.createPortalAnimations();
        })
    }
}