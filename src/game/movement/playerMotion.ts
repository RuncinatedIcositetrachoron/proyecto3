// playerMotion.ts - Controls Lindsey's animations and step timing.

import Phaser from "phaser";
import type { Entity } from "../gameTypes.ts";
import type { GameMovement } from "./gameMovement.ts";
import type { GameSound } from "../gameSound.ts";
import type { GameUI } from "../ui/gameUI.ts";
import type { BoardRender } from "../board/boardRender.ts";
import type { GameObjectCreate } from "../board/gameObjectCreate.ts";
import { MoveAnimation, lindseyAnimation } from "./moveAnimation.ts";

/////////////////////////
//FUNCIONES ANIMACIONES//
/////////////////////////

export class PlayerMotion {
    private scene: Phaser.Scene;
    private animation: MoveAnimation;
    private movement: GameMovement;
    private sounds: GameSound;
    private ui: GameUI;
    private render: BoardRender;
    private creation: GameObjectCreate;
    private playerTween?: Phaser.Tweens.Tween;
    private coyoteId = 0;
    public coyotewindow = false;
    public holdBufferOpen = false;
    public inputBuffer = "";
    public moving = false;
    public dead = false;
    public finishing = false;
    public movenumber = false;
    public menu = 0;

    /////////////////////
    // PLAYER CONTROLS //
    /////////////////////

    // Connects Lindsey's movements to sound and UI.
    constructor(scene: Phaser.Scene, animation: MoveAnimation, movement: GameMovement, sounds: GameSound, ui: GameUI) {
        this.scene = scene;
        this.animation = animation;
        this.movement = movement;
        this.sounds = sounds;
        this.ui = ui;
        this.render = animation.render;
        this.creation = animation.board.creation;
    }

    /////////////////////
    // ALTERNATE STEPS //
    /////////////////////

    // Switches the leading foot.
    public toggleMovenumber() {
        this.movenumber = !this.movenumber;
    }

    /////////////////
    // CLEAR INPUT //
    /////////////////

    // Drops held and queued directions.
    public stopInput() {
        this.menu = 0;
        this.moving = false;
        this.inputBuffer = "";
        this.holdBufferOpen = false;
    }

    ///////////////////
    // CANCEL A STEP //
    ///////////////////

    // Resets movement and death effects on undo.
    public cancel() {
        this.coyoteId++;
        this.coyotewindow = false;
        if (this.playerTween) {
            this.playerTween.stop();
        }
        this.playerTween = undefined;
        this.animation.stop();
        this.moving = false;
        this.holdBufferOpen = false;
        this.inputBuffer = "";
        this.dead = false;
        this.sounds.stopDeadSound();

        if (this.menu === 2) {
            this.menu = 0;
            this.scene.tweens.killTweensOf(this.ui.pantallaMuerte);
            this.ui.pantallaMuerte.setVisible(false).setAlpha(0);
            this.ui.ayudaMovimiento.setVisible(this.ui.ayudaPendiente());
        }
    }

    //////////////////
    // BLOCKED STEP //
    //////////////////

    // Plays a push in place.
    public pushwall(player: Entity, facing: number): boolean {
        player.dir = facing;
        this.moving = true;
        this.inputBuffer = "";
        this.holdBufferOpen = false;
        this.sounds.stopPushSound();

        player.sprite.stop();
        player.sprite.setTexture("lindseyi", facing);
        player.sprite.play("lindseywall" + String(facing));
        this.render.syncEntity(player);

        player.sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
            player.sprite.stop();
            player.sprite.setTexture("lindseyi", facing);
            player.sprite.play("lindseyi" + facing);
            this.render.syncEntity(player);
            this.moving = false;
            this.holdBufferOpen = false;
        });
        return false;
    }

    ///////////////
    // LASER HIT //
    ///////////////

    // Starts the death sequence unless the step is undone.
    public markDead() {
        this.menu = 2;
        this.inputBuffer = "";
        this.holdBufferOpen = false;
        this.ui.ayudaMovimiento.setVisible(false);
        this.dead = true;
        const turn = this.coyoteId;
        this.scene.time.delayedCall(40, () => {
            if (!this.dead || this.coyoteId !== turn) return;
            this.sounds.reproducirSonido("morir");
            this.sounds.startDeadSound();
        });
    }

    ///////////////////
    // END OF A STEP //
    ///////////////////

    // Ends on the idle or death animation.
    private finishPlayerMove(player: Entity, facing: number) {
        player.sprite.stop();
        if (this.dead) {
            player.sprite.play("lindseydie" + facing);
            player.sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
                if (!this.dead) return;
                player.sprite.play("lindseydied" + facing);
                this.render.syncEntity(player);
            });
            this.scene.tweens.killTweensOf(this.ui.pantallaMuerte);
            this.ui.pantallaMuerte.setAlpha(0).setVisible(true);
            this.scene.tweens.add({
                targets: this.ui.pantallaMuerte, alpha: 1, duration: 280, ease: "Sine.Out"
            });
        } else {
            player.sprite.play("lindseyi" + facing);
        }
        this.render.syncEntity(player);
        this.render.dirty = true;
        this.moving = false;
        this.holdBufferOpen = false;
        this.coyotewindow = false;
        this.playerTween = undefined;
        if (this.movement.pushing && this.inputBuffer === "") this.sounds.stopPushSound();
    }

    /////////////////////////
    // WALKING AND PUSHING //
    /////////////////////////

    // Times each step and the next input window.
    public animatePlayer(player: Entity, facing: number) {
        if (this.movement.pushing) this.sounds.startPushSound();
        else this.sounds.stopPushSound();
        this.moving = true;
        this.holdBufferOpen = false;
        player.sprite.stop().play(lindseyAnimation(facing, this.movement.pushing, this.movenumber));
        this.render.syncEntity(player);
        const turn = ++this.coyoteId;
        this.coyotewindow = true;
        this.scene.time.delayedCall(90, () => {
            if (this.coyoteId === turn) this.coyotewindow = false;
        });
        this.scene.time.delayedCall(200, () => {
            if (this.moving && this.coyoteId === turn) this.holdBufferOpen = true;
        });
        this.animation.tweenEntity(player, () => this.finishPlayerMove(player, facing));
    }

    ////////////////////
    // LEVEL ENTRANCE //
    ////////////////////

    // Walks Lindsey onto the board.
    public animateEntrance(community: boolean) {
        const player = this.animation.board.entities.find(entity => entity.type === "player");
        if (!player) return;
        if (player.z < 0) {
            this.finishPlayerMove(player, 0);
            return;
        }
        if (this.sounds.entrySound) {
            this.sounds.entrySound.play();
        }
        const x = this.creation.worldX(player.x);
        const finalY = this.creation.worldY(player.y);
        if (community) {
            player.sprite.setPosition(x, finalY - 4 * this.creation.tilesize);
            player.sprite.play("lindseyenter").setAlpha(0);
        } else {
            player.sprite.setPosition(x, finalY + 3 * this.creation.tilesize);
            player.sprite.play("lindsey-up").setAlpha(1);
        }
        this.moving = true;
        this.render.syncEntity(player);
        this.playerTween = this.scene.tweens.add({
            targets: player.sprite, y: finalY, duration: this.animation.duration * 3, alpha: 1, ease: "Linear",

            onUpdate: () => {
                this.render.syncEntity(player);
                if (community) {
                    player.sprite.setDepth(this.creation.boardRows + 1);
                } else {
                    const bottom = this.creation.needsScroll ? this.creation.bounds.bottom + 12 : this.scene.scale.height;
                    const height = (bottom - player.sprite.y) / this.creation.pixelmultiplier +
                        player.sprite.displayOriginY - 6;
                    player.sprite.setCrop(0, 0, player.sprite.width, Math.max(0, height));
                }
            },

            onComplete: () => {
                player.dir = 0;
                player.sprite.setCrop();
                this.finishPlayerMove(player, 0);
                if (this.sounds.entrySound) {
                    this.sounds.entrySound.stop();
                }
            }
        });
    }

    ////////////////
    // LEVEL EXIT //
    ////////////////

    // Hides Lindsey behind the door as she leaves.
    public animateLindseyExit(player: Entity, flag: Entity, done: () => void) {
        if (this.finishing) return;
        this.sounds.reproducirSonido("salir");
        this.finishing = true;
        this.moving = true;
        this.inputBuffer = "";
        this.render.portals.clearPortalClip(player);
        player.sprite.play("lindsey-up");
        this.render.syncEntity(player);
        player.sprite.setDepth(flag.sprite.depth - 0.01);
        const maskY = flag.sprite.getTopLeft().y;
        this.playerTween = this.scene.tweens.add({
            targets: player.sprite,
            x: flag.sprite.x,
            y: flag.sprite.y - this.creation.tilesize * 3,
            duration: this.animation.duration * 3, ease: "Linear",
            onUpdate: () => {
                const top = Math.max(0, player.sprite.getLocalPoint(player.sprite.x, maskY).y);
                player.sprite.setCrop(0, top, player.sprite.width, Math.max(0, player.sprite.height - top));
            },
            onComplete: () => {
                player.sprite.stop().setVisible(false);
                done();
            }
        });
    }

    ///////////////////
    // PARADOX FLASH //
    ///////////////////

    // Flashes the screen after a portal paradox.
    public flashbang() {
        this.sounds.reproducirSonido("paradoxexplosion");
        const special = Math.floor(Math.random() * 10) === 0;
        const screen = this.scene.scale;
        const flash = this.scene.add.image(screen.width / 2, screen.height / 2, special ? "dario" : "white");
        const scale = special ? screen.height / flash.height : screen.width / flash.width;
        flash.setDepth(80000000).setScale(scale).setOrigin(0.5, 0.5);
        this.scene.tweens.add({
            targets: flash,
            alpha: 0,
            duration: this.animation.duration * 5,
            ease: "Linear",
            onComplete: () => flash.destroy()
        });
    }
}
