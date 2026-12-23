// shadowRender.ts - Clips shadows in pits and portals and prevents overlap.

import Phaser from "phaser";
import type { Bounds, Entity } from "../gameTypes.ts";
import type { GameObjectCreate } from "./gameObjectCreate.ts";
import type { GameBoard } from "./gameBoard.ts";
import type { PortalRender } from "../portals/portalRender.ts";

type Shadow = Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;

export class ShadowRender {
    private scene: Phaser.Scene;
    private board: GameObjectCreate;
    private pieces: Phaser.GameObjects.Image[] = [];
    private used = 0;
    private roundPixels: boolean;

    //////////////////
    // SHADOW SETUP //
    //////////////////

    // Sets up wall shadows and pixel rounding.
    constructor(scene: Phaser.Scene, board: GameBoard) {
        this.scene = scene;
        this.board = board.creation;
        this.roundPixels = scene.game.renderer.type === Phaser.CANVAS && scene.cameras.main.roundPixels;
        this.joinWalls(board);
    }

    ////////////////
    // WALL SEAMS //
    ////////////////

    // Joins adjacent wall shadows without overlap.
    private joinWalls(board: GameBoard) {
        const walls: Entity[] = [];
        for (const entity of board.entities) {
            const key = entity.shadow?.texture.key;
            if (key !== "wallshadow" && key !== "wallshadow2") continue;
            walls.push(entity);
        }

        for (const wall of walls) {
            const shadow = wall.shadow;
            if (!shadow) continue;
            const left = walls.some(other => other.x === wall.x - 1 && other.y === wall.y && other.z === wall.z);
            const right = walls.some(other => other.x === wall.x + 1 && other.y === wall.y && other.z === wall.z);
            if (left && right) {
                shadow.setTexture("tileset-fogo", "shadow-middle");
            } else if (right) {
                shadow.setTexture("tileset-fogo", "shadow-left");
            } else if (left) {
                const tall = shadow.texture.key === "wallshadow2";
                shadow.setTexture("tileset-fogo", tall ? "shadow-right-tall" : "shadow-right");
            }
        }
    }

    ///////////////////
    // BOARD SHADOWS //
    ///////////////////

    // Shows shadows on both sides of a crossing.
    public draw(entities: Entity[], portals: PortalRender) {
        this.used = 0;
        const objects = entities.filter(entity => !entity.outside && (entity.pushable || entity.type === "wall" || entity.type === "player"));
        for (const entry of portals.entries) {
            objects.push(entry.copy);
        }

        for (const entity of entities) {
            if (!entity.shadow) continue;
            let clip: Bounds | undefined;
            if (entity.exitPlane) clip = portals.clipBounds(entity.exitPlane);
            this.drawShadow(entity, objects, clip);
        }
        for (const entry of portals.entries) {
            this.drawShadow(entry.copy, objects, portals.clipBounds(entry.edge));
        }
        for (let i = this.used; i < this.pieces.length; i++) {
            this.pieces[i].setVisible(false);
        }
    }

    ////////////////////
    // SHADOW OPACITY //
    ////////////////////

    // Fades shadows during falls and overlaps.
    private opacity(entity: Entity, objects: Entity[]): number {
        const sprite = entity.sprite;
        const size = this.board.tilesize;
        let alpha = Math.max(0, 1 - Math.abs(entity.visualZ) * 2);
        if (alpha === 0 || sprite.alpha === 0) return 0;

        for (const other of objects) {
            if (other.id === entity.id || other.visualZ === entity.visualZ) continue;
            const dx = Math.abs(other.sprite.x - sprite.x);
            const dy = Math.abs(other.sprite.y - sprite.y);
            if (dx >= size || dy >= size) continue;
            const overlap = (1 - dx / size) * (1 - dy / size);
            alpha = Math.min(alpha, 1 - overlap * other.sprite.alpha);
        }
        if (alpha > 0.99999) return sprite.alpha;
        return alpha * sprite.alpha;
    }

    //////////////////////
    // SHADOW FOOTPRINT //
    //////////////////////

    // Cuts shadows at pits and portal edges.
    private drawShadow(entity: Entity, objects: Entity[], clip?: Bounds) {
        const shadow = entity.shadow;
        if (!shadow) return;
        const alpha = this.opacity(entity, objects);
        shadow.setVisible(false);
        if (alpha < 0.001 || entity.x >= this.board.boardColumns) return;

        const size = this.board.tilesize;
        const scale = this.board.pixelmultiplier;
        const row = this.board.rowAt(entity.sprite.y);
        shadow.setDepth(row - 0.7);
        shadow.setAlpha(alpha);
        const left = entity.sprite.x - size;
        const top = entity.sprite.y - size + this.board.heightOffset(entity.visualZ);
        const right = left + shadow.width * scale;
        const bottom = top + shadow.height * scale;
        shadow.setPosition(left, top).setOrigin(0, 0).setScale(scale);
        const firstX = Math.floor(this.board.tileCoordinate(left - this.board.offsetX)) + 1;
        const firstY = Math.floor(this.board.rowAt(top)) + 1;
        const lastX = Math.ceil(this.board.tileCoordinate(right - this.board.offsetX));
        const lastY = Math.ceil(this.board.rowAt(bottom));

        let split = false;
        for (let y = firstY; y <= lastY; y++) {
            for (let x = firstX; x <= lastX; x++) {
                if (this.board.floorZ(x, y) !== 0) split = true;
            }
        }
        if (!split && !clip) {
            shadow.setCrop().setVisible(true);
            if (this.roundPixels && entity.type === "wall") {
                this.fitCanvas(shadow, left, top, right, bottom, 0, 0);
            }
            return;
        }

        for (let y = firstY; y <= lastY; y++) {
            for (let x = firstX; x <= lastX; x++) {
                if (this.board.floorZ(x, y) !== 0) continue;

                const tileX = this.board.worldX(x);
                const tileY = this.board.worldY(y);
                const x1 = Math.max(left, tileX - size, clip ? clip.left : left);
                const y1 = Math.max(top, tileY - size, clip ? clip.top : top);
                const x2 = Math.min(right, tileX, clip ? clip.right : right);
                const y2 = Math.min(bottom, tileY, clip ? clip.bottom : bottom);
                if (x2 - x1 < 0.001 || y2 - y1 < 0.001) continue;

                let part: Shadow = shadow;
                if (shadow.visible) part = this.nextPiece(shadow);
                part.setVisible(true).setAlpha(alpha);
                const cropX = (x1 - left) / scale;
                const cropY = (y1 - top) / scale;
                part.setCrop(cropX, cropY, (x2 - x1) / scale, (y2 - y1) / scale);
                if (this.roundPixels) this.fitCanvas(part, x1, y1, x2, y2, cropX, cropY);
            }
        }
    }

    /////////////////////
    // CANVAS ROUNDING //
    /////////////////////

    // Accounts for Phaser's half-pixel rounding.
    private fitCanvas(part: Shadow, left: number, top: number, right: number, bottom: number, cropX: number, cropY: number) {
        const width = (right - left) / this.board.pixelmultiplier;
        const height = (bottom - top) / this.board.pixelmultiplier;
        const pixelsX = Math.floor(right) - Math.floor(left);
        const pixelsY = Math.floor(bottom) - Math.floor(top);
        part.setPosition(left, top).setDisplayOrigin(cropX, cropY);
        part.setScale(pixelsX / (width + 0.5), pixelsY / (height + 0.5));
    }

    ///////////////////
    // SHADOW PIECES //
    ///////////////////

    // Reuses images for cropped shadow pieces.
    private nextPiece(shadow: Phaser.GameObjects.Sprite) {
        let piece = this.pieces[this.used];
        if (!piece) {
            piece = this.scene.add.image(0, 0, shadow.texture.key, shadow.frame.name);
            this.pieces.push(piece);
        } else if (piece.frame !== shadow.frame) {
            piece.setTexture(shadow.texture.key, shadow.frame.name);
        }
        this.used++;
        piece.setPosition(shadow.x, shadow.y).setOrigin(0, 0).setScale(this.board.pixelmultiplier);
        piece.setDepth(shadow.depth);
        return piece;
    }
}
