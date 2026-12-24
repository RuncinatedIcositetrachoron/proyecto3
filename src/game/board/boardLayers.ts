// boardLayers.ts - Sets the draw order of objects and lasers by row and height.

import type { Entity } from "../gameTypes.ts";
import type { GameObjectCreate } from "./gameObjectCreate.ts";

///////////////////
// VISIBLE LAYER //
///////////////////

// Rounds visual height to the nearest layer.
export function visualPlane(entity: Entity): number {
    if (entity.visualZ < 0) {
        return -Math.round(-entity.visualZ);
    }
    return Math.round(entity.visualZ);
}

export class BoardLayers {
    private board: GameObjectCreate;
    private objects: Entity[] = [];

    /////////////////
    // LAYER SETUP //
    /////////////////

    constructor(board: GameObjectCreate) {
        this.board = board;
    }

    /////////////////////
    // OBJECTS IN VIEW //
    /////////////////////

    // Lists visible objects that can overlap.
    public setObjects(entities: Entity[]) {
        this.objects = [];
        for (let i = 0; i < entities.length; i++) {
            const entity = entities[i];
            if (entity.sprite.alpha === 0 || entity.outside) {
                continue;
            }
            if (entity.pushable || entity.type === "player" || entity.type === "wall") {
                this.objects.push(entity);
            }
        }
    }

    ////////////////
    // DRAW ORDER //
    ////////////////

    // Draws the higher object in front.
    public depth(x: number, row: number, z: number, beam = false): number {
        let depth = this.board.rowDepth(row, z);
        if (beam) {
            depth -= 0.12;
        }

        const size = this.board.tilesize;
        for (let i = 0; i < this.objects.length; i++) {
            const other = this.objects[i];
            if (visualPlane(other) >= z || Math.abs(x - other.sprite.x) >= size - 0.001) {
                continue;
            }
            const otherRow = (other.sprite.y - this.board.offsetY) / size;
            if (Math.abs(row - otherRow) < 0.99999) {
                let top = this.board.rowDepth(otherRow, z) - 0.15;
                if (beam) {
                    top -= 0.01;
                }
                depth = Math.max(depth, top);
            }
        }
        return depth;
    }
}
