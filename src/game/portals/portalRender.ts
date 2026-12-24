// portalRender.ts - Clips sprites on both sides of a portal crossing.

import Phaser from "phaser";
import { configurarPortal, esParedExteriorPortal, actualizarEstadoPortal } from "./portales.ts";
import { DX, DY } from "../board/gameBoard.ts";
import type { GameObjectCreate } from "../board/gameObjectCreate.ts";
import type { Bounds, Entity, PortalPlane } from "../gameTypes.ts";
import { BoardLayers, visualPlane } from "../board/boardLayers.ts";

/////////////////////
// ENTRANCE COPIES //
/////////////////////

// Temporary sprites on the entrance side.
interface PortalEntry {
    tween?: Phaser.Tweens.Tween;
    copy: Entity;
    edge: PortalPlane;
    row: number;
    entering: boolean;
    parts: Phaser.GameObjects.Sprite[];
}

export class PortalRender {
    private scene: Phaser.Scene;
    private creation: GameObjectCreate;
    private duration: number;
    public entries: PortalEntry[] = [];

    /////////////////////
    // PORTAL RENDERER //
    /////////////////////

    constructor(scene: Phaser.Scene, creation: GameObjectCreate, duration: number) {
        this.scene = scene;
        this.creation = creation;
        this.duration = duration;
    }

    /////////////////////
    // CLEAR CROSSINGS //
    /////////////////////

    // Removes unfinished portal crossings.
    public clear() {
        while (this.entries.length > 0) {
            const entry = this.entries[0];
            if (entry.tween) entry.tween.stop();
            this.removePortalEntry(entry);
        }
    }

    //////////////////////////
    // PORTAL POWER DISPLAY //
    //////////////////////////

    public showPortal(entity: Entity, active: boolean) {
        if (entity.sprite2 && entity.portal !== undefined) {
            actualizarEstadoPortal(entity.sprite2, entity.portalcolor || 1, entity.portal,
                this.isExteriorPortal(entity), active);
        }
    }

    ////////////////
    // OUTER WALL //
    ////////////////

    private isExteriorPortal(entity: Entity) {
        return entity.type === "wall" && entity.sprite.texture.key === "tileset-fogo" &&
            esParedExteriorPortal(Number(entity.sprite.frame.name) + 1);
    }

    ////////////////////////
    // PORTAL ORIENTATION //
    ////////////////////////

    // Rebuilds the portal sprite when its face changes.
    public actualizarPortal(entity: Entity, reset = false) {
        if (entity.portal === undefined) return;
        if (entity.sprite2 && (reset || entity.sprite2.getData("face") !== entity.portal)) {
            entity.sprite2.destroy();
            entity.sprite2 = undefined;
        }
        if (!entity.sprite2) {
            entity.sprite2 = this.scene.add.sprite(entity.sprite.x, entity.sprite.y, "portal-normal-green", 0).setData("face", entity.portal);
        }
        configurarPortal(entity.sprite2, entity.portalcolor || 1, entity.portal, this.isExteriorPortal(entity));
        entity.sprite2.setScale(this.creation.pixelmultiplier);
    }

    /////////////////
    // PORTAL FACE //
    /////////////////

    // Tracks the face used for this crossing.
    private portalPlane(portal: Entity): PortalPlane {
        let dir = 0;
        if (portal.portal !== undefined) {
            dir = portal.portal;
        }
        return {
            host: portal,
            dir: dir,
            exterior: this.isExteriorPortal(portal)
        };
    }

    ////////////////////
    // VISIBLE BOUNDS //
    ////////////////////

    // Follows the portal face at its current height.
    public clipBounds(plane: PortalPlane, player = false): Bounds {
        const unit = this.creation.pixelmultiplier;
        const x = plane.host.sprite.x;
        const y = plane.host.sprite.y + this.creation.heightOffset(plane.host.visualZ);
        const board = this.creation.bounds;
        const margin = this.creation.tilesize * 2;
        const bounds = {
            left: board.left - margin,
            top: board.top - margin,
            right: board.right + margin,
            bottom: board.bottom + margin
        };
        switch (plane.dir) {
            case 0:
                bounds.bottom = y - 23 * unit;
                if (plane.exterior) {
                    bounds.bottom += 8 * unit;
                }
                break;
            case 1:
                bounds.left = x;
                if (plane.exterior) {
                    bounds.left -= 8 * unit;
                }
                break;
            case 2:
                bounds.top = y - 13 * unit;
                if (player) {
                    bounds.top -= 6 * unit;
                }
                if (plane.exterior) {
                    bounds.top += 4 * unit;
                }
                break;
            case 3:
                bounds.right = x - 16 * unit;
                if (plane.exterior) {
                    bounds.right += 8 * unit;
                }
                break;
        }
        return bounds;
    }

    ///////////////////
    // CROP A SPRITE //
    ///////////////////

    // Converts the portal edge to local sprite coordinates.
    private clipSprite(sprite: Phaser.GameObjects.Sprite | Phaser.GameObjects.Image, plane: PortalPlane, player = false, outline = false) {
        const bounds = this.clipBounds(plane, player);
        const a = sprite.getLocalPoint(bounds.left, bounds.top);
        const b = sprite.getLocalPoint(bounds.right, bounds.bottom);
        let left = Math.max(0, Math.min(a.x, b.x));
        let top = Math.max(0, Math.min(a.y, b.y));
        let right = Math.min(sprite.width, Math.max(a.x, b.x));
        let bottom = Math.min(sprite.height, Math.max(a.y, b.y));
        if (outline) {
            left = Math.max(15, left);
            top = Math.max(15, top);
            right = Math.min(33, right);
            bottom = Math.min(26, bottom);
        }
        sprite.setCrop(left, top, Math.max(0, right - left), Math.max(0, bottom - top));
    }

    ////////////////////
    // CROP AN OBJECT //
    ////////////////////

    // Clips all parts at the same edge.
    public clipEntity(entity: Entity, plane: PortalPlane) {
        this.clipSprite(entity.sprite, plane, entity.type === "player");
        if (entity.sprite2) {
            this.clipSprite(entity.sprite2, plane);
        }
        if (entity.outline) {
            this.clipSprite(entity.outline, plane, false, true);
        }
    }

    ////////////////////
    // CLEAR THE CROP //
    ////////////////////

    // Restores the full sprite and its opacity.
    public clearPortalClip(entity: Entity) {
        entity.exitPlane = undefined;
        entity.sprite.setCrop().setAlpha(1);
        if (entity.sprite2) {
            entity.sprite2.setCrop().setAlpha(1);
        }
        if (entity.shadow) {
            entity.shadow.setCrop().setAlpha(1);
        }
        if (entity.outline) {
            entity.outline.setCrop(15, 15, 18, 11).setAlpha(1);
        }
    }

    ///////////////////
    // START AN EXIT //
    ///////////////////

    // Starts the object at the exit's height.
    public beginPortalExit(entity: Entity, exit: Entity) {
        entity.exitPlane = this.portalPlane(exit);
        entity.visualZ = exit.z;
        entity.sprite.setPosition(this.creation.worldX(exit.x), this.creation.worldY(exit.y)).setAlpha(0);
    }

    ///////////////////
    // COPY A SPRITE //
    ///////////////////

    // Copies the sprite and its animation frame.
    private copySprite(original: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite) {
        const sprite = this.scene.add.sprite(original.x, original.y, original.texture.key, original.frame.name);
        sprite.setScale(original.scaleX, original.scaleY);
        sprite.setRotation(original.rotation);
        sprite.setDepth(original.depth);
        sprite.setAlpha(original.alpha);
        if (original instanceof Phaser.GameObjects.Sprite && original.anims.isPlaying && original.anims.currentAnim) {
            sprite.play(original.anims.currentAnim.key);
            sprite.anims.setProgress(original.anims.getProgress());
        }
        sprite.setDisplayOrigin(original.displayOriginX, original.displayOriginY);
        return sprite;
    }

    /////////////////////
    // REMOVE AN ENTRY //
    /////////////////////

    // Destroys the temporary entrance sprites.
    private removePortalEntry(entry: PortalEntry) {
        for (let i = 0; i < entry.parts.length; i++) {
            entry.parts[i].destroy();
        }
        const index = this.entries.indexOf(entry);
        if (index !== -1) {
            this.entries.splice(index, 1);
        }
    }

    /////////////////////
    // ENTRANCE LOOKUP //
    /////////////////////

    // Finds the object's copy at the entrance.
    public enteringCopy(entity: Entity): Entity | undefined {
        for (let i = 0; i < this.entries.length; i++) {
            const entry = this.entries[i];
            if (entry.copy.id === entity.id && entry.entering) {
                return entry.copy;
            }
        }
    }

    ////////////////////////
    // ENTRANCE ANIMATION //
    ////////////////////////

    // Shows the portion still entering the portal.
    public animatePortalCopy(entity: Entity, entry: Entity, movingPortal: boolean, animation?: string) {
        const plane = this.portalPlane(entry);
        const size = this.creation.tilesize;
        const dx = DX[plane.dir] * size;
        const dy = DY[plane.dir] * size;
        const copy: Entity = { ...entity };
        const parts: Phaser.GameObjects.Sprite[] = [];

        if (animation !== undefined) {
            copy.x = entry.x;
            copy.y = entry.y;
            copy.z = entry.z;
            copy.visualZ = entry.z;
            copy.sprite = this.scene.add.sprite(
                this.creation.worldX(entry.x) + dx,
                this.creation.worldY(entry.y) + dy,
                "lindsey", 0
            );
            copy.sprite.play(animation);
            copy.sprite.setScale(this.creation.pixelmultiplier);
            const offset = this.creation.heightOffset(copy.visualZ) / this.creation.pixelmultiplier;
            copy.sprite.setDisplayOrigin(copy.sprite.width / 2 + 8, copy.sprite.height + 1 - offset);
        } else {
            copy.sprite = this.copySprite(entity.sprite);
            if (entity.sprite2) {
                copy.sprite2 = this.copySprite(entity.sprite2);
                parts.push(copy.sprite2);
            }
            if (entity.shadow) {
                copy.shadow = this.copySprite(entity.shadow);
                parts.push(copy.shadow);
            }
            if (entity.outline) {
                const outline = this.copySprite(entity.outline);
                outline.setVisible(entity.outline.visible);
                copy.outline = outline;
                parts.push(outline);
            }
        }
        parts.push(copy.sprite);
        const entrance: PortalEntry = {
            copy: copy,
            parts: parts,
            edge: plane,
            row: entry.y + DY[plane.dir],
            entering: true
        };
        this.entries.push(entrance);

        const startX: number[] = [];
        const startY: number[] = [];
        const alpha: number[] = [];
        for (let i = 0; i < parts.length; i++) {
            startX.push(parts[i].x);
            startY.push(parts[i].y);
            alpha.push(parts[i].alpha);
        }

        const progress = { t: 0 };

        const draw = () => {
            const t = progress.t;
            entrance.entering = t < 0.5;
            if (!movingPortal) {
                entrance.row = entry.y + DY[plane.dir] * (1 - t);
            }

            for (let i = 0; i < parts.length; i++) {
                if (!movingPortal) {
                    parts[i].setPosition(startX[i] - dx * t, startY[i] - dy * t);
                }
                parts[i].setAlpha(alpha[i] * Math.min(1, 2 * (1 - t)));
            }
        };

        draw();
        entrance.tween = this.scene.tweens.add({
            targets: progress,
            t: 1,
            duration: this.duration,
            ease: "Linear",
            onUpdate: draw,
            onComplete: () => this.removePortalEntry(entrance)
        });
    }

    ////////////////////
    // DRAW ENTRANCES //
    ////////////////////

    // Clips entrance copies at their current depth.
    public drawPortalEntries(layers: BoardLayers) {
        for (let i = 0; i < this.entries.length; i++) {
            const entry = this.entries[i];
            const copy = entry.copy;
            const depth = layers.depth(copy.sprite.x, entry.row, visualPlane(copy));
            this.clipEntity(copy, entry.edge);
            copy.sprite.setDepth(depth);
            if (copy.sprite2) {
                copy.sprite2.setDepth(depth + 0.2);
            }
            if (copy.outline) {
                copy.outline.setDepth(depth + 0.1);
            }
        }
    }
}
