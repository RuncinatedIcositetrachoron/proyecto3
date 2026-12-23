// transitionScene.ts - Animates scene changes and hides HTML controls during transitions.

import Phaser from "phaser";
import { ajustes } from "./ajustes.ts";
import { fadeInMusica, fadeOutMusica, musicaEscena, stopMusica } from "./music.ts";

export class TransitionScene extends Phaser.Scene {

    private transition!: Phaser.GameObjects.Sprite;
    private blocker!: Phaser.GameObjects.Rectangle;
    private changing = false;
    private oldDomZIndex = "";
    private oldCanvasPosition = "";
    private oldCanvasZIndex = "";

    ///////////////////////
    // TRANSITION VOLUME //
    ///////////////////////

    private get volumenEfectos(): number {
        return 0.7 * ajustes.efectos;
    }

    //////////////////////
    // TRANSITION SCENE //
    //////////////////////

    // Keeps transitions running between scenes.
    constructor() {
        super({
            key: "transition",
            active: true
        });
    }

    ///////////////////////
    // TRANSITION ASSETS //
    ///////////////////////

    // Loads the frames and sound effects.
    preload() {
        this.load.spritesheet(
            "transition",
            "assets/transition.anim.png",
            {
                frameWidth: 192,
                frameHeight: 108,
            }
        );
        this.load.audio("open", "assets/sound/ui_sfx/screentransitionopen.wav",);
        this.load.audio("close", "assets/sound/ui_sfx/screentransitionclose.wav",);
    }

    ////////////////////////
    // TRANSITION OVERLAY //
    ////////////////////////

    // Sets up the cover and input blocker.
    create() {
        if (!this.anims.exists("transitionclose")) {
            this.anims.create({
                key: "transitionclose",
                frames: [
                    { key: "transition", frame: 0 },
                    { key: "transition", frame: 1 },
                    { key: "transition", frame: 2 },
                    { key: "transition", frame: 3 },
                    { key: "transition", frame: 4 },
                    { key: "transition", frame: 5 },
                ],
                frameRate: 18,
                repeat: 0
            });
        }

        if (!this.anims.exists("transitionopen")) {
            this.anims.create({
                key: "transitionopen",
                frames: [
                    { key: "transition", frame: 5 },
                    { key: "transition", frame: 4 },
                    { key: "transition", frame: 3 },
                    { key: "transition", frame: 2 },
                    { key: "transition", frame: 1 },
                    { key: "transition", frame: 0 },
                ],
                frameRate: 18,
                repeat: 0
            });
        }

        this.transition = this.add.sprite(
            this.scale.width / 2,
            this.scale.height / 2,
            "transition",
            0
        );

        this.transition.setOrigin(0.5);

        const scaleX =
            this.scale.width / this.transition.width;

        const scaleY =
            this.scale.height / this.transition.height;

        const scale =
            Math.max(scaleX, scaleY);

        this.transition.setScale(scale);
        this.transition.setVisible(false);

        this.blocker = this.add.rectangle(
            this.scale.width / 2,
            this.scale.height / 2,
            this.scale.width,
            this.scale.height,
            0x000000,
            0
        );

        this.blocker.setInteractive();
        this.blocker.setVisible(false);
    }

    ///////////////////////
    // COVER FORM FIELDS //
    ///////////////////////

    // Moves HTML inputs behind the canvas.
    private putDomBehindCanvas() {
        const domContainer = this.game.domContainer;
        const canvas = this.game.canvas;

        if (!domContainer) {
            return;
        }

        this.oldDomZIndex = domContainer.style.zIndex;
        this.oldCanvasPosition = canvas.style.position;
        this.oldCanvasZIndex = canvas.style.zIndex;

        domContainer.style.zIndex = "0";
        canvas.style.position = "relative";
        canvas.style.zIndex = "1";
    }

    /////////////////////////
    // RESTORE FORM FIELDS //
    /////////////////////////

    // Restores the original stacking order.
    private restoreDom() {
        const domContainer = this.game.domContainer;
        const canvas = this.game.canvas;

        if (!domContainer) {
            return;
        }

        domContainer.style.zIndex = this.oldDomZIndex;
        canvas.style.position = this.oldCanvasPosition;
        canvas.style.zIndex = this.oldCanvasZIndex;
    }

    /////////////////////////
    // PLAY THE TRANSITION //
    /////////////////////////

    // Waits for the animation to finish.
    private playTransition(animation: string): Promise<void> {

        return new Promise((resolve) => {

            this.transition.setVisible(true);

            this.transition.once(
                Phaser.Animations.Events.ANIMATION_COMPLETE,
                () => {
                    resolve();
                }
            );

            this.transition.play(animation);
        });
    }

    //////////////////////
    // WAIT FOR A FRAME //
    //////////////////////

    private waitFrame(): Promise<void> {
        return new Promise((resolve) => {
            this.time.delayedCall(
                0,
                () => {
                    resolve();
                }
            );
        });
    }

    /////////////////
    // TIMED PAUSE //
    /////////////////

    private wait(ms: number): Promise<void> {
        return new Promise((resolve) => {
            this.time.delayedCall(ms, () => {
                resolve();
            });
        });
    }

    ///////////////////////
    // TRANSITION STATUS //
    ///////////////////////

    estaCambiando(): boolean {
        return this.changing;
    }

    ///////////////////
    // CHANGE SCENES //
    ///////////////////

    // Switches scenes while the screen is covered.
    async changeScene(
        oldScene: string,
        newScene: string,
        data: any = {},
        sleepOld: boolean = false
    ) {
        const mismaEscena = musicaEscena(oldScene) === musicaEscena(newScene);
        const musicaDestino = musicaEscena(newScene);
        if (this.changing) {
            return;
        }

        this.changing = true;

        this.blocker.setVisible(true);

        this.scene.bringToTop("transition");

        this.putDomBehindCanvas();

        const fadeOut = mismaEscena ? Promise.resolve() : fadeOutMusica(this, 450);
        await Promise.all([
            this.playTransition("transitionclose"),
            this.sound.play("close", {
                volume: this.volumenEfectos
            }),
            fadeOut
        ]);
        await this.wait(240);

        const destinationSleeping = this.scene.isSleeping(newScene);

        if (destinationSleeping) {

            if (sleepOld) {
                this.scene.sleep(oldScene);
            } else {
                this.scene.stop(oldScene);
            }

            this.scene.wake(newScene);

        } else {

            const nextScene =
                this.scene.get(newScene);

            const sceneCreated =
                new Promise<void>((resolve) => {

                    nextScene.events.once(
                        Phaser.Scenes.Events.CREATE,
                        () => {
                            resolve();
                        }
                    );
                });

            if (sleepOld) {
                this.scene.sleep(oldScene);
            } else {
                this.scene.stop(oldScene);
            }

            this.scene.launch(
                newScene,
                data
            );

            await sceneCreated;
        }

        if (!mismaEscena) {
            stopMusica();
        }

        this.scene.bringToTop("transition");

        await this.waitFrame();

        const fadeIn = mismaEscena ? Promise.resolve() : fadeInMusica(this, musicaDestino, 450);
        await Promise.all ([
            this.sound.play("open", {
                volume: this.volumenEfectos
            }),
            this.playTransition("transitionopen"),
            fadeIn
        ]);

        this.transition.setVisible(false);
        this.blocker.setVisible(false);

        this.restoreDom();

        this.changing = false;
    }
}
