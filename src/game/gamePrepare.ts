import Phaser from "phaser";
import { COLORES_PORTALES } from "../portales.ts";

export class GamePrepare {
    private scene: Phaser.Scene;

    constructor(scene: Phaser.Scene) {
        this.scene = scene;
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
        this.scene.load.spritesheet("tileset-fogo", "./tileset.png", {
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
        })
    }
    public prepareEditor() {
        this.loadPortalSprites();
        this.scene.load.once("complete", () => {
            this.createPortalAnimations();
        })
    }
}