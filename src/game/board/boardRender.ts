// boardRender.ts - Updates board sprites, shadows, portals and lasers.

import Phaser from "phaser";
import type { Entity, GameState } from "../gameTypes.ts";
import type { GameBoard } from "./gameBoard.ts";
import type { GameObjectCreate } from "./gameObjectCreate.ts";
import { BoardLayers, visualPlane } from "./boardLayers.ts";
import { PortalRender } from "../portals/portalRender.ts";
import { ShadowRender } from "./shadowRender.ts";
import { LaserPath } from "../lasers/laserPath.ts";
import { LaserRender } from "../lasers/laserRender.ts";

export class BoardRender {
    private board: GameBoard;
    private creation: GameObjectCreate;
    private layers: BoardLayers;
    private path: LaserPath;
    private shadows: ShadowRender;
    public portals: PortalRender;
    public lasers: LaserRender;
    public dirty = true;

    ////////////////////
    // BOARD RENDERER //
    ////////////////////

    // Sets up layers, portals, beams and shadows.
    constructor(scene: Phaser.Scene, board: GameBoard, duration: number) {
        this.board = board;
        this.creation = board.creation;
        this.layers = new BoardLayers(this.creation);
        this.portals = new PortalRender(scene, this.creation, duration);
        this.shadows = new ShadowRender(scene, board);
        this.path = new LaserPath(board);
        this.lasers = new LaserRender(scene, this.creation, this.layers);
    }

    /////////////////////
    // SPRITE POSITION //
    /////////////////////

    // Aligns the sprite and attachments at visualZ.
    public syncEntity(entity: Entity) {
        const sprite = entity.sprite;
        const scale = this.creation.pixelmultiplier;
        const z = entity.visualZ;
        const plane = visualPlane(entity);
        const row = this.creation.rowAt(sprite.y);
        let depth = this.creation.rowDepth(row, plane);
        if (entity.pushable || entity.type === "player") {
            depth = this.layers.depth(sprite.x, row, plane);
        }
        const offset = this.creation.heightOffset(z);
        const y = sprite.y + offset;
        sprite.setDepth(depth);

        if (entity.type === "player") {
            let origin = sprite.height + 1;
            if (sprite.texture.key === "lindseydied") {
                origin = sprite.height;
            }
            sprite.setDisplayOrigin(sprite.width / 2 + 8, origin - offset / scale);
        } else {
            if (entity.type === "goal") {
                sprite.setDepth(depth - 0.85);
            }
            sprite.setDisplayOrigin(sprite.width, sprite.height - offset / scale);
        }
        if (entity.sprite2) {
            entity.sprite2.setPosition(sprite.x, y).setDepth(depth + 0.2).setAlpha(sprite.alpha);
        }
        if (entity.outline) {
            entity.outline.setPosition(sprite.x - 8 * scale, y - 8 * scale);
            entity.outline.setDepth(depth + 0.1).setAlpha(sprite.alpha);
            if (entity.dir !== undefined) {
                entity.outline.setAngle(entity.dir * 90);
            }
        }
        if (entity.exitPlane) {
            this.portals.clipEntity(entity, entity.exitPlane);
        }
    }

    /////////////////////
    // OPTICAL DEVICES //
    /////////////////////

    // Picks the frame for a mirror, emitter or box.
    private showOptics(entity: Entity, signals: boolean[]) {
        if (entity.type === "box" && entity.sprite.texture.key !== "newbox") {
            entity.sprite.setTexture("newbox", 0).setOrigin(1, 1);
            if (entity.outline) entity.outline.setVisible(false);
        }
        if (entity.dir === undefined) {
            return;
        }
        let frame: number;
        if (entity.type === "mirror") {
            frame = [4, 5, 2, 3][entity.dir];
        } else if (entity.type === "laserEmissor") {
            const active = this.board.hasSignal(entity, signals);
            if (entity.outline) {
                entity.outline.setVisible(active);
            }
            if (active) {
                frame = [10, 13, 11, 12][entity.dir];
            } else {
                frame = [30, 25, 31, 24][entity.dir];
            }
        } else {
            return;
        }

        const sprite = entity.sprite;
        if (sprite.texture.key !== "tileset-fogo" || Number(sprite.frame.name) !== frame) {
            sprite.setTexture("tileset-fogo", frame);
        }
    }

    ////////////////////
    // RECEIVER LIGHT //
    ////////////////////

    // Lights the receiver and its outline together.
    private showReceiver(receiver: Entity, active: boolean) {
        if (receiver.dir === undefined) {
            return;
        }
        let frame = [6, 9, 7, 8][receiver.dir];
        if (!active) {
            frame += 20;
        }
        const sprite = receiver.sprite;
        if (sprite.texture.key !== "tileset-fogo" || Number(sprite.frame.name) !== frame) {
            sprite.setTexture("tileset-fogo", frame);
        }
        if (receiver.outline) {
            receiver.outline.setVisible(active);
        }
    }

    //////////////////
    // UNDO VISUALS //
    //////////////////

    // Snaps sprites back and clears portal crops.
    public restoreSprites() {
        for (const entity of this.board.entities) {
            entity.sprite.setPosition(this.creation.worldX(entity.x), this.creation.worldY(entity.y));
            if (entity.type === "player") {
                entity.sprite.stop();
                entity.sprite.off(Phaser.Animations.Events.ANIMATION_COMPLETE);
                entity.sprite.play("lindseyi" + entity.dir);
            }
            this.portals.clearPortalClip(entity);
            this.portals.actualizarPortal(entity, true);
            this.syncEntity(entity);
        }
    }

    ////////////////////
    // EXIT ANIMATION //
    ////////////////////

    public animateDoor(door: Entity) {
        const closed = door.type === "wall";
        door.sprite.play({ key: closed ? "doorclose" : "dooropen", startFrame: 0 });
        door.sprite.setTexture("door", closed ? 11 : 0).setScale(this.creation.pixelmultiplier);
    }

    ////////////////////
    // DRAW THE BOARD //
    ////////////////////

    // Redraws the board at the current animation frame.
    public draw(before?: GameState, finishing = false) {
        this.dirty = this.portals.entries.length > 0;

        const entities = this.board.entities;
        const visible: Entity[] = [];
        for (const entity of entities) {
            visible.push(this.portals.enteringCopy(entity) || entity);
        }

        const light = this.path.trace(visible, before);
        this.layers.setObjects(visible);
        for (let i = 0; i < entities.length; i++) {
            const entity = entities[i];
            this.showOptics(entity, light.signals);
            if (entity.type === "laserReciever") {
                if (visible[i] !== entity) this.showReceiver(entity, false);
                this.showReceiver(visible[i], light.litReceivers[entity.id] === true);
            }
            if (entity.portal !== undefined) {
                this.portals.showPortal(entity, this.board.isPortalActive(entity, light.signals));
            }
            if (finishing && entity.type === "player") continue;
            this.syncEntity(entity);
        }
        this.portals.drawPortalEntries(this.layers);
        this.shadows.draw(entities, this.portals);
        this.lasers.drawBeams(light.spans);
        const player = visible.find(entity => entity.type === "player");
        if (player) this.lasers.fadeLasersAbovePlayer(player);
    }
}
