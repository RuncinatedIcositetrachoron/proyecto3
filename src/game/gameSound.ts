// gameSound.ts - Plays sounds for movement, pressure plates, reflections and doors.

import type Phaser from "phaser";
import { ajustes } from "../core/ajustes.ts";
import { fadeOutMusica, fadeInMusica } from "../core/music.ts";
import type { GamePrepare } from "./gamePrepare.ts";
import type { GameBoard } from "./board/gameBoard.ts";

export class GameSound {
    private scene: Phaser.Scene;
    private preparation: GamePrepare;

    ///////////////////
    // EFFECT VOLUME //
    ///////////////////

    private get volumenEfectos(): number {
        return 1.6 * ajustes.efectos;
    }
    public sonidosPreparados = false;
    private reflejosSonido: string[] = [];
    private deadSound: Phaser.Sound.BaseSound | undefined;
    private pushSound: Phaser.Sound.WebAudioSound | Phaser.Sound.HTML5AudioSound | Phaser.Sound.NoAudioSound | undefined;
    public entrySound: Phaser.Sound.BaseSound | undefined;
    private pushsoundFade: Phaser.Tweens.Tween | undefined;

    /////////////////
    // ENTRY SOUND //
    /////////////////

    constructor(scene: Phaser.Scene, preparation: GamePrepare) {
        this.scene = scene;
        this.preparation = preparation;
        if (this.scene.cache.audio.exists("game-entrar")) {
            this.entrySound = this.scene.sound.add("game-entrar", {
                volume: 0.4 * this.volumenEfectos,
                loop: false
            });
        }
    }

    ////////////////////
    // ENABLE EFFECTS //
    ////////////////////

    // Sets up the looping push sound.
    public start() {
        if (this.scene.cache.audio.exists("game-empujar")) {
            this.pushSound = this.scene.sound.add("game-empujar", {
                volume: 0,
                loop: true
            });
        }
        this.sonidosPreparados = true;
    }

    ////////////////////
    // RELEASE SOUNDS //
    ////////////////////

    // Stops and releases the level's sounds.
    public destroy() {
        this.stopDeadSound(false);
        this.stopPushSound(true);
        if (this.pushSound) {
            this.pushSound.destroy();
            this.pushSound = undefined;
        }
        if (this.entrySound) {
            this.entrySound.stop();
            this.entrySound.destroy();
            this.entrySound = undefined;
        }
        this.pushsoundFade = undefined;
        for (let i = 0; i < this.preparation.sonidos.length; i++) {
            this.scene.sound.removeByKey("game-" + this.preparation.sonidos[i].nombre);
        }
    }

    ////////////////////
    // PLAY AN EFFECT //
    ////////////////////

    // Checks the delay before replaying an effect.
    public reproducirSonido(nombre: string) {
        if (!this.sonidosPreparados || this.volumenEfectos <= 0 || this.scene.sound.locked) {
            return;
        }
        if (nombre === "paso") {
            const chance = Math.floor(Math.random() * 6);
            switch (chance) {
                case 0: nombre = "paso1"; break;
                case 1: nombre = "paso2"; break;
                case 2: nombre = "paso3"; break;
                case 3: nombre = "paso4"; break;
                case 4: nombre = "paso5"; break;
                case 5: nombre = "paso6"; break;
            }
        }
        for (let i = 0; i < this.preparation.sonidos.length; i++) {
            const sonido = this.preparation.sonidos[i];
            if (sonido.nombre !== nombre) {
                continue;
            }
            let clave = "game-" + nombre;
            if (sonido.archivo === "" || !this.scene.cache.audio.exists(clave)) {
                return;
            }
            if (this.scene.time.now - sonido.ultimo < sonido.espera) {
                return;
            }
            let tono = 0; // for later
            this.scene.sound.play(clave, {
                volume: sonido.volumen * this.volumenEfectos,
                detune: tono,
                loop: false
            });
            sonido.ultimo = this.scene.time.now;
            return;
        }
    }

    /////////////////
    // DEATH SOUND //
    /////////////////

    // Fades the music as Lindsey dies.
    public startDeadSound() {
        if (this.deadSound || !this.scene.cache.audio.exists("game-muerta")) return;
        this.deadSound = this.scene.sound.add("game-muerta", {
            volume: 0.3 * this.volumenEfectos,
            loop: true
        });
        fadeOutMusica(this.scene, 450);
        this.deadSound.play();
    }

    /////////////////////
    // END DEATH SOUND //
    /////////////////////

    // Stops the effect and optionally restores music.
    public stopDeadSound(restaurarMusica = true) {
        if (!this.deadSound) return;
        this.deadSound.stop();
        this.deadSound.destroy();
        this.deadSound = undefined;
        if (restaurarMusica) {
            fadeInMusica(this.scene, "game", 450);
        }
    }

    ////////////////
    // PUSH SOUND //
    ////////////////

    // Loops the sliding sound during a push.
    public startPushSound() {
        if (!this.pushSound) return;
        if (this.pushsoundFade) {
            this.pushsoundFade.stop();
            this.pushsoundFade = undefined;
        }
        const volumen = 0.45 * this.volumenEfectos;
        if (!this.pushSound.isPlaying) {
            this.pushSound.setVolume(0);
            this.pushSound.play();
        }
        this.pushsoundFade = this.scene.tweens.add({
            targets: this.pushSound,
            volume: volumen,
            duration: 25,
            ease: "Linear",
            onComplete: () => {
                this.pushsoundFade = undefined;
            }
        });
    }

    ////////////////////
    // END PUSH SOUND //
    ////////////////////

    // Fades the slide out or cuts it off on undo.
    public stopPushSound(immediate: boolean = false) {
        if (!this.pushSound) return;

        if (this.pushsoundFade) {
            this.pushsoundFade.stop();
            this.pushsoundFade = undefined;
        }

        if (!this.pushSound.isPlaying) {
            return;
        }

        if (immediate) {
            this.pushSound.stop();
            this.pushSound.setVolume(0);
            return;
        }

        const sonido = this.pushSound;

        this.pushsoundFade = this.scene.tweens.add({
            targets: sonido,
            volume: 0,
            duration: 55,
            ease: "Linear",
            onComplete: () => {
                sonido.stop();
                this.pushsoundFade = undefined;
            }
        });
    }

    //////////////////
    // PLATE SOUNDS //
    //////////////////

    // Plays a sound when a plate changes state.
    public actualizarSonidosPlacas(board: GameBoard) {
        for (let i = 0; i < board.entities.length; i++) {
            const placa = board.entities[i];
            if (placa.type !== "goal") continue;

            const presionada = board.isPlatePressed(placa);
            const anterior = placa.sprite.getData("placaSonido");
            placa.sprite.setData("placaSonido", presionada);

            if (this.sonidosPreparados && typeof anterior === "boolean" && anterior !== presionada) {
                if (presionada) this.reproducirSonido("placaPisar");
                else this.reproducirSonido("placaSoltar");
            }
        }
    }

    ///////////////////
    // MIRROR SOUNDS //
    ///////////////////

    // Plays a sound for new reflections only.
    public actualizarSonidosReflejos(reflejosActuales: string[]) {
        for (let i = 0; i < reflejosActuales.length; i++) {
            if (this.sonidosPreparados && !this.reflejosSonido.includes(reflejosActuales[i])) {
                this.reproducirSonido("rebote");
                break;
            }
        }
        this.reflejosSonido = reflejosActuales;
    }
}
