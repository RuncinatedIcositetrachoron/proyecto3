// gamePrepare.ts - Loads textures and sounds for gameplay.

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// This file stores/preloads all the assets that the game will use, be that text, sound, images,                              //
// and also it creates all animations with those assets it loaded. Basically it prepares everything that will be used in-game //
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

import Phaser from "phaser";
import {
    loadPortalSprites,
    createPortalAnimations,
    playerAnimations,
    laserAnimations
} from "./gameAnimations.ts";
import type { TutorialNivel } from "./ui/gameUI.ts";

////////////////////
// SOUND SETTINGS //
////////////////////

function sonido(nombre: string, archivo: string, volumen: number, espera: number) {
    return { nombre, archivo, volumen, espera, ultimo: -1000 };
}

export class GamePrepare {
    private scene: Phaser.Scene;
    private animationspeed: number;

    /////////////////
    // GAME ASSETS //
    /////////////////

    constructor(scene: Phaser.Scene, animationspeed = 18) {
        this.scene = scene;
        this.animationspeed = animationspeed;
    }

    // SOUND FILES, VOLUMES AND DELAYS
    public sonidos = [
        // 1. WALKING:
        sonido("paso1", "lindsey_sfx/step01.wav", 0.3, 70),
        sonido("paso2", "lindsey_sfx/step02.wav", 0.3, 70),
        sonido("paso3", "lindsey_sfx/step03.wav", 0.3, 70),
        sonido("paso4", "lindsey_sfx/step04.wav", 0.3, 70),
        sonido("paso5", "lindsey_sfx/step05.wav", 0.3, 70),
        sonido("paso6", "lindsey_sfx/step06.wav", 0.3, 70),
        // 2. PUSHING
        sonido("empujar", "lindsey_sfx/pushpickup.wav", 0.45, 10),
        // 3. TRANSITION
        sonido("entrar", "lindsey_sfx/exitdoor.wav", 0.18, 0),
        // 3.1. TRANSITION
        sonido("salir", "lindsey_sfx/enterdoor.wav", 0.18, 0),
        // 4. DEATH
        sonido("morir", "lindsey_sfx/lindseydying.wav", 0.2, 150),
        // 4.1. DEAD
        sonido("muerta", "lindsey_sfx/lindseydead.wav", 0.01, 150),
        // 5. RECEIVER ACTIVATION
        sonido("receptor", "", 0.45, 80),
        // 6. PORTAL
        sonido("portal", "", 0.35, 100),
        // 7. DOOR OPENING
        sonido("puerta", "lindsey_sfx/unlockdoor.wav", 0.4, 100),
        // 7b. DOOR CLOSING
        sonido("puertaCerrar", "lindsey_sfx/roodkcolnu.wav", 0.3, 100),
        // 9a. UI HOVER
        sonido("hover", "", 0.12, 60),
        // 9b. UI CLICK
        sonido("click", "", 0.12, 70),
        sonido("undo", "lindsey_sfx/undo.wav", 0.3, 50),
        sonido("placaPisar", "pressureplatepress.wav", 0.3, 45),
        sonido("placaSoltar", "pressureplaterelease.wav", 0.3, 45),
        // 10. PARADOX EXPLOSION
        sonido("paradoxexplosion", "lindsey_sfx/paradoxexplosion.wav", 0.5, 70),
        // 11. UNDO
        sonido("undo", "lindsey_sfx/undo.wav", 0.5, 70)
    ];

    // GAME LABELS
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

    // TUTORIAL TEXT AND MOVE LIMITS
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

    /////////////////
    // BOARD TILES //
    /////////////////

    private loadBoardTiles(key: string) {
        if (!this.scene.textures.exists("iconosMenu")) {
            this.scene.load.image("iconosMenu", "assets/icons.png");
        }
        if (!this.scene.textures.exists("playerFocus")) {
            this.scene.load.image("playerFocus", "assets/player-focus.png");
        }
        this.scene.load.spritesheet(key, "assets/tileset.png", {
            frameWidth: 16,
            frameHeight: 16,
        });
    }

    ///////////////////////
    // EXTRA TILE FRAMES //
    ///////////////////////

    // Defines the frames for adjacent wall shadows.
    private addTallTiles(key: string) {
        const sheet = this.scene.textures.get(key);
        if (sheet.has("shadow-left")) {
            return;
        }

        sheet.add("shadow-left", 0, 32, 96, 16, 24);
        sheet.add("shadow-middle", 0, 48, 96, 16, 24);
        sheet.add("shadow-right", 0, 64, 96, 20, 24);
        sheet.add("shadow-right-tall", 0, 96, 96, 20, 24);
        sheet.setFilter(Phaser.Textures.FilterMode.NEAREST);
    }

    ///////////////////
    // GAME TEXTURES //
    ///////////////////

    // Queues character, board and laser textures.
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
        this.loadBoardTiles("tileset-fogo");
        this.scene.load.spritesheet("dark", "assets/dark.spr.png", {
            frameWidth: 16,
            frameHeight: 28,
        });
        this.scene.load.spritesheet("door", "assets/door.anim1.png", {
            frameWidth: 16,
            frameHeight: 32,
        });
    }

    /////////////////////
    // GAME ANIMATIONS //
    /////////////////////

    // Registers movement, beam and door animations.
    private createOtherAnimations() {
        if (!this.scene.anims.exists("lindsey-up")) {
            playerAnimations(this.scene, this.animationspeed);
            laserAnimations(this.scene, this.animationspeed);
            this.scene.anims.create({
                key: "dooropen",
                frames: this.scene.anims.generateFrameNumbers("door", { start: 0, end: 11 }),
                frameRate: this.animationspeed * 0.7,
                repeat: 0
            });
            this.scene.anims.create({
                key: "doorclose",
                frames: this.scene.anims.generateFrameNumbers("door", { start: 11, end: 0 }),
                frameRate: this.animationspeed * 0.7,
                repeat: 0
            });
        }
    }

    /////////////////
    // SOUND FILES //
    /////////////////

    // Skips sounds already in the cache.
    private loadSFX() {
        for (let i = 0; i < this.sonidos.length; i++) {
            const sonido = this.sonidos[i];
            const clave = "game-" + sonido.nombre;
            if (sonido.archivo !== "" && !this.scene.cache.audio.exists(clave)) {
                this.scene.load.audio(clave, "assets/sound/" + sonido.archivo);
            }
        }
    }

    //////////////////
    // GAME PRELOAD //
    //////////////////

    // Loads the level assets before creating animations.
    public prepare() {
        this.loadSprites();
        loadPortalSprites(this.scene);
        this.loadSFX();
        this.scene.load.once("complete", () => {
            this.addTallTiles("tileset-fogo");
            for (let i = 0; i < this.sonidos.length; i++) {
                this.sonidos[i].ultimo = -1000;
            }
            createPortalAnimations(this.scene);
            this.createOtherAnimations();
        })
    }

    ////////////////////
    // EDITOR PRELOAD //
    ////////////////////

    // Loads editor tiles and animated portals.
    public prepareEditor() {
        this.loadBoardTiles("editorTiles");
        loadPortalSprites(this.scene);
        this.scene.load.once("complete", () => {
            this.addTallTiles("editorTiles");
            createPortalAnimations(this.scene);
        })
    }
}
