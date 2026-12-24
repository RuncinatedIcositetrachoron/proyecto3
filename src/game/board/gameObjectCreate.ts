// gameObjectCreate.ts - Builds the board and its objects from level data.

////////////////////////////////////////////////////////////////////////////////////////////////////////
// This file takes in the level, reads it and creates its entities.                                   //
// When i say creates entities i mean like it makes them and then adds all their necessary properties //
// BUT it does not update their gravities or do stuff like that to prepare them for gameplay          //
////////////////////////////////////////////////////////////////////////////////////////////////////////

import Phaser from "phaser";
import { PIT_DROP, FLOOR, HOLE, floorHeight, terrainFrame } from "./terrain.ts";
import type { GameTypeEntity, GameTypeLevel } from "../../levels/parser.ts";
import { createEntity, addEntityOutlines } from "./entitySprites.ts";
import type { Entity, Pit } from "../gameTypes.ts";

export class GameObjectCreate {
    private scene: Phaser.Scene;
    private level: GameTypeEntity[];

    private entities: Entity[] = [];
    private pits: Pit[] = [];
    private terrain: number[][] = [];

    public boardRows = 0;
    public boardColumns = 0;
    public pixelmultiplier = 0;
    public tilesize = 0;
    public offsetX = 0;
    public offsetY = 0;
    public needsScroll = false;
    public bounds = new Phaser.Geom.Rectangle();

    /////////////////
    // LEVEL SETUP //
    /////////////////

    constructor(scene: Phaser.Scene, level: GameTypeLevel) {
        this.scene = scene;
        this.level = level.entities;
        this.boardColumns = level.columns;
        this.boardRows = level.rows;
        this.sizingCalculation();
    }

    //////////////////////
    // BOARD DIMENSIONS //
    //////////////////////

    private sizingCalculation() { // calculates screen and object sizes based on level size
        const altoBarra = 68;
        const margen = 12;
        const anchoDisponible = this.scene.scale.width - margen * 2;
        const altoDisponible = this.scene.scale.height - altoBarra - margen * 2;
        const extraSuperior = 8;
        this.pixelmultiplier = Math.min(3.33, anchoDisponible / (this.boardColumns * 16), altoDisponible / (this.boardRows * 16 + extraSuperior));
        this.needsScroll = this.pixelmultiplier < 2;
        if (this.needsScroll) this.pixelmultiplier = 2;
        this.tilesize = 16 * this.pixelmultiplier;
        const anchoTablero = this.boardColumns * this.tilesize;
        const altoTablero = this.boardRows * this.tilesize;
        const extra = extraSuperior * this.pixelmultiplier;
        this.offsetX = (this.scene.scale.width - anchoTablero) / 2 + this.tilesize;
        this.offsetY = altoBarra + margen + (altoDisponible - altoTablero - extra) / 2 + extra + this.tilesize;
        this.bounds.setTo(this.offsetX - this.tilesize, this.offsetY - this.tilesize - extra, anchoTablero, altoTablero + extra);
    }

    //////////////////
    // TERRAIN GRID //
    //////////////////

    // Sets the floor height of every cell.
    private readTerrain() {
        for (let y = 0; y < this.boardRows; y++) {
            this.terrain[y] = [];
            for (let x = 0; x < this.boardColumns; x++) {
                this.terrain[y][x] = FLOOR;
            }
        }

        for (let i = 0; i < this.level.length; i++) {
            const data = this.level[i];
            const type = data[0];
            const x = data[1];
            const y = data[2];

            if (type === "pit" || type === "water") {
                if (this.terrain[y][x] !== HOLE) {
                    this.pits.push({ x: x, y: y });
                }
                this.terrain[y][x] = HOLE;
            }
        }
    }

    ///////////////////
    // LEVEL OBJECTS //
    ///////////////////

    private entityCreation() { // reads level and creates entities based on most properties (see inside)
        for (let i = 0; i < this.level.length; i++) {
            const data = this.level[i];
            const x = data[1];
            const y = data[2];
            const portal = data[4];
            const entity = createEntity(this.scene, this, data);

            // add generic entity properties and create entity
            if (entity) {
                if (portal != null && portal >= 0 && portal <= 3) {
                    entity.portal = portal;
                    entity.portalcolor = data[7];
                }
                const z = this.floorZ(x, y);
                this.entities.push({
                    ...entity,
                    x: x,
                    y: y,
                    z: z,
                    visualZ: z,
                    id: i,
                    links: []
                });
            }
        }
    }

    //////////////////
    // BOARD LIMITS //
    //////////////////

    private insideBoard(x: number, y: number): boolean {
        return x >= 0 && y >= 0 && x < this.boardColumns && y < this.boardRows;
    }

    //////////////////////
    // COLLISION HEIGHT //
    //////////////////////

    public floorZ(x: number, y: number): number {
        if (!this.insideBoard(x, y)) {
            return 0;
        }
        return floorHeight(this.terrain[y][x]);
    }

    //////////////////////
    // COLUMN TO SCREEN //
    //////////////////////

    public worldX(col: number) {
        return this.offsetX + col * this.tilesize;
    }

    ///////////////////
    // ROW TO SCREEN //
    ///////////////////

    public worldY(row: number) {
        return this.offsetY + row * this.tilesize;
    }

    //////////////////
    // LAYER OFFSET //
    //////////////////

    public heightOffset(z: number) {
        return -z * PIT_DROP * this.pixelmultiplier;
    }

    ///////////////////
    // SCREEN TO ROW //
    ///////////////////

    public rowAt(y: number) {
        return this.tileCoordinate(y - this.offsetY);
    }

    /////////////////////
    // TILE BOUNDARIES //
    /////////////////////

    // Snaps rounding errors to the nearest tile edge.
    public tileCoordinate(distance: number) {
        const cell = distance / this.tilesize;
        const integer = Math.round(cell);
        if (Math.abs(cell - integer) < 0.00000001) {
            return integer;
        }
        return cell;
    }

    ///////////////
    // ROW DEPTH //
    ///////////////

    public rowDepth(row: number, z: number): number {
        return row + z * 0.45;
    }

    /////////////////
    // FLOOR TILES //
    /////////////////

    // Draws the floor and front edges of pits.
    private addFloors() {
        for (let y = 0; y < this.boardRows; y++) {
            for (let x = 0; x < this.boardColumns; x++) {
                const tile = this.terrain[y][x];
                let above = FLOOR;
                if (y > 0) {
                    above = this.terrain[y - 1][x];
                }
                const frame = terrainFrame(tile, above);

                const spriteX = this.offsetX + x * this.tilesize;
                const spriteY = this.offsetY + y * this.tilesize;
                const floor = this.scene.add.sprite(spriteX, spriteY, "tileset-fogo", frame);
                floor.setOrigin(1, 1);
                floor.setScale(this.pixelmultiplier);

                if (tile === FLOOR && above === HOLE) {
                    floor.setDepth(y - 1.2);
                } else {
                    floor.setDepth(-4);
                }
            }
        }
    }

    //////////////////////
    // LINK DESTINATION //
    //////////////////////

    // Picks the right target in a shared cell.
    private linkedEntity(entity: Entity, x: number, y: number): Entity | undefined {
        let first: Entity | undefined;
        let control: Entity | undefined;

        for (let i = 0; i < this.entities.length; i++) {
            const other = this.entities[i];
            if (other === entity || other.x !== x || other.y !== y) {
                continue;
            }

            if (entity.portal !== undefined && other.portal !== undefined) {
                return other;
            }
            if (!control && (other.type === "goal" || other.type === "laserReciever")) {
                control = other;
            }
            if (!first) {
                first = other;
            }
        }

        if (control) {
            return control;
        }
        return first;
    }

    /////////////////
    // LEVEL LINKS //
    /////////////////

    // Converts link coordinates to entity IDs.
    private assignLinks(): void {
        for (let i = 0; i < this.entities.length; i++) {
            const entity = this.entities[i];
            const links = this.level[entity.id][5];
            if (!links) {
                continue;
            }

            for (let j = 0; j < links.length; j++) {
                const link = links[j];
                const target = this.linkedEntity(entity, link[0], link[1]);
                if (target) {
                    entity.links.push([target.id, link[2]]);
                }
            }
        }
    }

    ////////////////////
    // PORTAL PAIRING //
    ////////////////////

    // Finds the partner for color assignment.
    private findPair(portal: Entity): Entity | undefined {
        for (let i = 0; i < this.entities.length; i++) {
            const other = this.entities[i];
            if (other.portal === undefined) {
                continue;
            }
            for (let j = 0; j < portal.links.length; j++) {
                if (portal.links[j][0] === other.id) {
                    return other;
                }
            }
        }
    }

    /////////////////
    // PAIR COLORS //
    /////////////////

    private assignPortalColors(): void { // iterates over portals and assigns colors based on apparition
        let color = 1;
        for (let i = 0; i < this.entities.length; i++) {
            const portal = this.entities[i];
            if (portal.portal === undefined || portal.portalcolor !== undefined) {
                continue;
            }

            portal.portalcolor = color;
            const pair = this.findPair(portal);
            if (pair) {
                pair.portalcolor = color;
            }

            color++;
            if (color > 4) {
                color = 1;
            }
        }
    }

    /////////////////////
    // BUILD THE LEVEL //
    /////////////////////

    // Builds the board and connects its devices.
    public create() {
        this.readTerrain();
        this.entityCreation();
        this.addFloors();
        this.assignLinks();
        this.assignPortalColors();
        addEntityOutlines(this.scene, this.entities, this.pixelmultiplier);
        return { entities: this.entities, pits: this.pits };
    }
}
