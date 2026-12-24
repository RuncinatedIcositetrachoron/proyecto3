// gameCamera.ts - Follows Lindsey on large boards.

import Phaser from "phaser";
import { BoardCamera } from "../../ux-ui/boardCamera.ts";
import { zoomControls } from "../../ux-ui/viewControls.ts";
import type { GameObjectCreate } from "./gameObjectCreate.ts";
import type { Entity } from "../gameTypes.ts";

export class GameCamera extends BoardCamera {
    private player?: Entity;
    private board: GameObjectCreate;
    private playerX = 0;
    private playerY = 0;

    ///////////////////
    // VIEW CONTROLS //
    ///////////////////

    constructor(scene: Phaser.Scene, board: GameObjectCreate, canMove: () => boolean) {
        super(scene, 0, 68, scene.scale.width, scene.scale.height - 68, 12);
        this.board = board;
        const controls = zoomControls(scene, this, scene.scale.width - 76, scene.scale.height - 33, {
            enabled: canMove,
            focus: () => this.focusPlayer()
        });
        this.toolbar = controls.area;
        const bounds = board.bounds;
        this.setBoard(bounds.x, bounds.y, bounds.width, bounds.height, board.tilesize);
        this.zoomAt(1);

        const keyboard = scene.input.keyboard;
        if (keyboard) {
            keyboard.on("keydown-SPACE", (event: KeyboardEvent) => {
                if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
                if (!canMove() || this.dragging) return;
                event.preventDefault();
                event.stopPropagation();
                this.focusPlayer();
            });
        }
        scene.input.on("pointerdown", (mouse: Phaser.Input.Pointer) => {
            if (!canMove() || mouse.button > 1 || !this.contains(mouse.x, mouse.y)) return;
            if (controls.area.contains(mouse.x, mouse.y)) return;
            this.startDrag(mouse);
            scene.input.setDefaultCursor("grabbing");
        });
        scene.input.on("pointermove", (mouse: Phaser.Input.Pointer) => {
            if (this.dragging && canMove()) this.drag(mouse);
        });
    }

    ///////////////////
    // FOLLOW PLAYER //
    ///////////////////

    track(player?: Entity) {
        this.player = player;
        this.follow(true);
    }

    private focusPlayer() {
        this.zoomAt(1.5);
        this.follow(true);
    }

    // Leave the view alone until Lindsey moves or the player recenters it.
    follow(recenter = false) {
        const player = this.player;
        if (!player || this.dragging) return;

        const half = this.board.tilesize / 2;
        const x = player.sprite.x - half;
        const y = player.sprite.y - half + this.board.heightOffset(player.visualZ);
        if (!recenter && this.playerX === x && this.playerY === y) return;
        this.playerX = x;
        this.playerY = y;

        const point = this.screen(x, y);
        if (recenter || !this.contains(point.x, point.y)) {
            this.center(x, y);
            return;
        }

        const camera = this.camera;
        const marginX = camera.width * 0.2;
        const marginY = camera.height * 0.2;
        const left = camera.centerX - marginX;
        const right = camera.centerX + marginX;
        const top = camera.centerY - marginY;
        const bottom = camera.centerY + marginY;
        let dx = 0;
        let dy = 0;
        if (point.x < left) dx = point.x - left;
        if (point.x > right) dx = point.x - right;
        if (point.y < top) dy = point.y - top;
        if (point.y > bottom) dy = point.y - bottom;
        if (dx || dy) this.pan(dx, dy);
    }
}