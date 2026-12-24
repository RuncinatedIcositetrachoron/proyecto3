// moveAnimation.ts - Animates moving and falling objects.

import type Phaser from "phaser";
import type { Entity } from "../gameTypes.ts";
import type { GameBoard } from "../board/gameBoard.ts";
import type { BoardRender } from "../board/boardRender.ts";

////////////////////
// STEP ANIMATION //
////////////////////

// Picks a walk or push frame sequence.
export function lindseyAnimation(facing: number, pushing: boolean, alternate: boolean): string {
    if (pushing) {
        return "lindseypush" + facing + (alternate ? "b" : "");
    }
    const directions = ["up", "right", "down", "left"];
    return "lindsey-" + directions[facing] + (alternate ? "2" : "");
}

export class MoveAnimation {
    private scene: Phaser.Scene;
    public readonly board: GameBoard;
    public readonly render: BoardRender;
    public readonly duration: number;
    private tweens: Phaser.Tweens.Tween[] = [];
    public moving: Entity[] = [];

    /////////////////////
    // MOVEMENT TIMING //
    /////////////////////

    constructor(scene: Phaser.Scene, board: GameBoard, render: BoardRender, duration: number) {
        this.scene = scene;
        this.board = board;
        this.render = render;
        this.duration = duration;
    }

    ///////////////////
    // CANCEL MOTION //
    ///////////////////

    // Stops tweens and clears portal copies.
    public stop() {
        for (const tween of this.tweens) tween.stop();
        this.tweens = [];
        this.moving = [];
        this.render.portals.clear();
    }

    /////////////////////
    // VERTICAL MOTION //
    /////////////////////

    // Animates objects that only changed height.
    public animateHeightChanges(player: Entity) {
        for (let i = 0; i < this.board.entities.length; i++) {
            const object = this.board.entities[i];
            if (object === player || object.visualZ === object.z || this.moving.includes(object)) {
                continue;
            }
            this.tweenEntity(object);
        }
    }

    //////////////////////
    // OBJECT ANIMATION //
    //////////////////////

    // Moves a sprite to its new cell and height.
    public tweenEntity(entity: Entity, done?: () => void) {
        this.moving.push(entity);
        const sprite = entity.sprite;
        const startX = sprite.x;
        const startY = sprite.y;
        const startZ = entity.visualZ;
        const endX = this.board.creation.worldX(entity.x);
        const endY = this.board.creation.worldY(entity.y);
        const progress = { t: 0 };

        const tween = this.scene.tweens.add({
            targets: progress,
            t: 1,
            duration: this.duration,
            ease: "Linear",

            onUpdate: () => {
                const t = progress.t;
                sprite.setPosition(startX + (endX - startX) * t, startY + (endY - startY) * t);
                const fall = Math.max(0, (t - 0.6) / 0.4);
                const height = fall * fall;
                entity.visualZ = startZ + (entity.z - startZ) * height;
                if (entity.exitPlane) {
                    sprite.setAlpha(Math.min(1, 2 * t));
                }
                this.render.dirty = true;
            },

            onComplete: () => {
                sprite.setPosition(endX, endY);
                entity.visualZ = entity.z;
                this.render.portals.clearPortalClip(entity);
                const index = this.moving.indexOf(entity);
                if (index !== -1) {
                    this.moving.splice(index, 1);
                }
                this.render.dirty = true;
                const indexTween = this.tweens.indexOf(tween);
                if (indexTween !== -1) this.tweens.splice(indexTween, 1);
                if (done) {
                    done();
                }
            }
        });
        this.tweens.push(tween);
    }
}
