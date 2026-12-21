////////////////////////////////////////////////////////////////////////////////////////////////////////
// This file takes in the level, reads it and creates its entities.                                   //
// When i say creates entities i mean like it makes them and then adds all their necessary properties //
// BUT it does not update their gravities or do stuff like that to prepare them for gameplay          //
////////////////////////////////////////////////////////////////////////////////////////////////////////

import Phaser from "phaser";
import type { GameTypeLevel } from "../parser.ts";
import type { Entity, Pit } from "./gamescene.ts";

export class GameObjectCreate {

    private scene: Phaser.Scene;
    private level: GameTypeLevel;

    private entities: Entity[] = [];
    private pits: Pit[] = [];

    private findPair: Function;

    public boardRows: number;
    public boardColumns: number;
    public pixelmultiplier: number;
    public tilesize: number;
    public offsetX: number;
    public offsetY: number;

    constructor(scene: Phaser.Scene, level: GameTypeLevel, findPair: (links: number[][]) => Entity | undefined) {
        this.scene = scene;
        this.level = level;
        this.findPair = findPair;
    }

    private sizingCalculation() { // calculates screen and object sizes based on level size
        this.boardRows = 0;
        this.boardColumns = 0;

        for (let i = 0; i < this.level.length; i++) {
            const x = this.level[i][1];
            const y = this.level[i][2];

            if (x + 1 > this.boardColumns) {
                this.boardColumns = x + 1;
            }

            if (y + 1 > this.boardRows) {
                this.boardRows = y + 1;
            }
        }

        const altoBarra = 68;
        const margen = 12;
        const anchoDisponible = this.scene.scale.width - margen * 2;
        const altoDisponible = this.scene.scale.height - altoBarra - margen * 2;
        const extraSuperior = 8;
        this.pixelmultiplier = Math.min(3.33, anchoDisponible / (this.boardColumns * 16), altoDisponible / (this.boardRows * 16 + extraSuperior));
        this.tilesize = 16 * this.pixelmultiplier;
        const anchoTablero = this.boardColumns * this.tilesize;
        const altoTablero = this.boardRows * this.tilesize;
        const extra = extraSuperior * this.pixelmultiplier;
        this.offsetX = (this.scene.scale.width - anchoTablero) / 2 + this.tilesize;
        this.offsetY = altoBarra + margen + (altoDisponible - altoTablero - extra) / 2 + extra + this.tilesize;
    }

    private entityCreation() { // reads level and creates entities based on most properties (see inside)
        for (let i = 0; i < this.level.length; i++) {
            const data = this.level[i];

            const type = data[0];
            const x = data[1];
            const y = data[2];
            const dir = data[3];
            const portal = data[4];
            const variant = data[6];

            const spriteX = this.offsetX + x * this.tilesize;
            const spriteY = this.offsetY + y * this.tilesize;

            let entity: Entity | undefined;

            // switch for unique type-based entity properties 

            switch (type) {
                case "player":
                    entity = {
                        type: "player",
                        dir: dir,
                        pushable: false,
                        sprite: this.scene.add.sprite(spriteX, spriteY, "lindsey", 0).setDisplayOrigin(16, 29).setScale(this.pixelmultiplier)
                    };
                    break;

                case "exit":
                    entity = {
                        type: "wall",
                        dir: dir,
                        pushable: false,
                        secret: "flag",
                        sprite: this.scene.add.sprite(spriteX, spriteY, "door", 0).setOrigin(1, 1).setScale(this.pixelmultiplier)
                    };
                    break;

                case "box":
                    entity = {
                        type: "box",
                        dir: dir,
                        pushable: true,
                        sprite: this.scene.add.sprite(spriteX, spriteY, "newbox", 0).setOrigin(1, 1).setScale(this.pixelmultiplier),
                        shadow: this.scene.add.sprite(spriteX - this.tilesize, spriteY - this.tilesize, "boxshadow", 0).setOrigin(0, 0).setScale(this.pixelmultiplier)
                    };
                    break;

                case "mirror":
                    let mirrorFrame = 4;
                    switch (dir) {
                        case 1: mirrorFrame = 5; break;
                        case 2: mirrorFrame = 2; break;
                        case 3: mirrorFrame = 3; break;
                    }
                    entity = {
                        type: "mirror",
                        dir: dir,
                        pushable: true,
                        sprite: this.scene.add.sprite(spriteX, spriteY, "tileset-fogo", mirrorFrame).setOrigin(1, 1).setScale(this.pixelmultiplier)
                    };
                    break;

                case "laserEmissor":
                    let emitterFrame = 10;
                    switch (dir) {
                        case 1: emitterFrame = 13; break;
                        case 2: emitterFrame = 11; break;
                        case 3: emitterFrame = 12; break;
                    }
                    entity = {
                        type: "laserEmissor",
                        dir: dir,
                        emitting: dir,
                        pushable: true,
                        sprite: this.scene.add.sprite(spriteX, spriteY, "tileset-fogo", emitterFrame).setOrigin(1, 1).setScale(this.pixelmultiplier)
                    };
                    break;

                case "laserReciever":
                    let recieverFrame = 27;
                    switch (dir) {
                        case 1: recieverFrame = 30; break;
                        case 2: recieverFrame = 28; break;
                        case 3: recieverFrame = 29; break;
                    }
                    entity = {
                        type: "laserReciever",
                        dir: dir,
                        pushable: true,
                        sprite: this.scene.add.sprite(spriteX, spriteY, "tileset-fogo", recieverFrame).setOrigin(1, 1).setScale(this.pixelmultiplier)
                    };
                    break;

                case "goal":
                    entity = {
                        type: "goal",
                        pushable: false,
                        sprite: this.scene.add.sprite(spriteX, spriteY, "tileset-fogo", 1).setOrigin(1, 1).setScale(this.pixelmultiplier)
                    };
                    break;

                case "wall":
                    if (variant >= 16 && variant <= 24) {
                        entity = {
                            type: "wall",
                            pushable: false,
                            sprite: this.scene.add.sprite(spriteX, spriteY, "tileset-fogo", variant - 1).setOrigin(1, 1).setScale(this.pixelmultiplier)
                        };
                    }

                    if (variant === 39) {
                        entity = {
                            type: "wall",
                            pushable: false,
                            sprite: this.scene.add.sprite(spriteX, spriteY, "spritestall", 1).setOrigin(1, 1).setScale(this.pixelmultiplier),
                            shadow: this.scene.add.sprite(spriteX - this.tilesize, spriteY - this.tilesize, "wallshadow", 0).setOrigin(0, 0).setScale(this.pixelmultiplier)
                        };
                    }

                    if (variant === 64) {
                        entity = {
                            type: "wall",
                            pushable: false,
                            sprite: this.scene.add.sprite(spriteX, spriteY, "spritestall", 3).setOrigin(1, 1).setScale(this.pixelmultiplier),
                            shadow: this.scene.add.sprite(spriteX - this.tilesize, spriteY - this.tilesize, "wallshadow2", 0).setOrigin(0, 0).setScale(this.pixelmultiplier)
                        };
                    }
                    break;

                case "machine":
                    let machineFrame = 0;

                    switch (variant) {
                        case 33:
                            machineFrame = 4;
                            break;

                        case 34:
                            machineFrame = 5;
                            break;

                        case 41:
                            machineFrame = 2;
                            break;

                        case 43:
                            machineFrame = 6;
                            break;

                        case 44:
                            machineFrame = 7;
                            break;

                        case 45:
                            machineFrame = 8;
                            break;

                        case 46:
                            machineFrame = 9;
                            break;

                        case 47:
                            machineFrame = 10;
                            break;
                    }

                    entity = {
                        type: "wall",
                        pushable: false,
                        sprite: this.scene.add.sprite(spriteX, spriteY, "spritestall", machineFrame).setOrigin(1, 1).setScale(this.pixelmultiplier)
                    };

                    if (variant === 33) {
                        entity.shadow = this.scene.add.sprite(spriteX - this.tilesize, spriteY - this.tilesize, "sewingshadow", 0).setOrigin(0, 0).setScale(this.pixelmultiplier);
                    }

                    if (variant === 41) {
                        entity.shadow = this.scene.add.sprite(spriteX - this.tilesize, spriteY - this.tilesize, "boxshadow", 0).setOrigin(0, 0).setScale(this.pixelmultiplier);
                    }

                    if (variant === 46) {
                        entity.shadow = this.scene.add.sprite(spriteX - this.tilesize, spriteY - this.tilesize, "printershadow", 0).setOrigin(0, 0).setScale(this.pixelmultiplier);
                    }

                    break;

                case "raisedfloor":
                    entity = {
                        type: "raisedfloor",
                        pushable: false,
                        sprite: this.scene.add.sprite(spriteX, spriteY, "tileset-fogo", 69).setOrigin(1, 1).setScale(this.pixelmultiplier)
                    };
                    break;

                case "water":
                    this.pits.push({
                        x: x,
                        y: y,
                    });
                    break;
            }

            // add generic entity properties and create entity

            if (entity) {
                if (portal !== -1) {
                    entity.portal = portal;
                }
                entity.x = x;
                entity.y = y;
                entity.z = 0;
                entity.id = i;
                entity.links = [];
                this.entities.push(entity);
                entity.initialDisplayOriginY = entity.sprite.displayOriginY;
            }
        }
    }

    private addFloors() {
        for (let y = 0; y < this.boardRows; y++) {
            for (let x = 0; x < this.boardColumns; x++) {
                if (!this.pits.find(pit => (pit.x === x && pit.y === y))) {
                    this.scene.add.sprite(this.offsetX + x * this.tilesize, this.offsetY + y * this.tilesize, "tileset-fogo", 14).setOrigin(1, 1).setScale(this.pixelmultiplier).setDepth(y - (1 * this.boardRows) - 0.1);
                }
            }
        }
    }

    private addPitWalls() { // checks for each pit if there is a pit to the side and otherwise places an invisible wall
        for (const pit of this.pits) {
            if (!this.pits.find(otherPit => otherPit.x === pit.x + 1 && otherPit.y === pit.y)) {
                this.entities.push({
                    type: "wall",
                    x: pit.x + 1,
                    y: pit.y,
                    z: -1,
                    links: [],
                    pushable: false,
                    sprite: this.scene.add.sprite(pit.x, pit.y, "tileset-fogo", 71).setOrigin(1, 1).setScale(this.pixelmultiplier)
                })
            }
            if (!this.pits.find(otherPit => otherPit.x === pit.x - 1 && otherPit.y === pit.y)) {
                this.entities.push({
                    type: "wall",
                    x: pit.x - 1,
                    y: pit.y,
                    z: -1,
                    links: [],
                    pushable: false,
                    sprite: this.scene.add.sprite(pit.x, pit.y, "tileset-fogo", 71).setOrigin(1, 1).setScale(this.pixelmultiplier)
                })
            }
            if (!this.pits.find(otherPit => otherPit.x === pit.x && otherPit.y === pit.y + 1)) {
                this.entities.push({
                    type: "wall",
                    x: pit.x,
                    y: pit.y + 1,
                    z: -1,
                    links: [],
                    pushable: false,
                    sprite: this.scene.add.sprite(pit.x, pit.y, "tileset-fogo", 71).setOrigin(1, 1).setScale(this.pixelmultiplier)
                })
            }
            if (!this.pits.find(otherPit => otherPit.x === pit.x && otherPit.y === pit.y - 1)) {
                this.entities.push({
                    type: "wall",
                    x: pit.x,
                    y: pit.y - 1,
                    z: -1,
                    links: [],
                    pushable: false,
                    sprite: this.scene.add.sprite(pit.x, pit.y, "tileset-fogo", 71).setOrigin(1, 1).setScale(this.pixelmultiplier)
                })
            }
        }
    }

    private assignLinks(): void {
    for(const entity of this.entities) {
    if (!entity.id) continue;
    const link = this.level[entity.id][5];
    for (let i = 0; i < link.length; i++) {
        const linkedEntity = this.entities.find(entity => (entity.x === link[i][0] && entity.y === link[i][1]));
        if (!linkedEntity) { console.log("ERROR in assignlink"); return; }
        entity.links.push([linkedEntity.id, link[i][2]]);
    }
}
    }

    private assignPortalColors(): void { // iterates over portals and assigns colors based on apparition
    let color = 1;
    let portals = this.entities.filter(entity => (entity.portal !== undefined));

    for(let i = 0; i <portals.length; i++) {
    const portal = portals[i];
    if (portal.portalcolor !== undefined) continue;
    portal.portalcolor = color;
    const pair = this.findPair(portal.links);
    if (pair) pair.portalcolor = color;

    color++;
    if (color > 4) color = 1;
}
    }

    private addEntityOutlines() {
    for (const entity of this.entities) {

        let texturaOutline = "";
        if (entity.type === "laserEmissor") texturaOutline = "laserOutlineSender";
        if (entity.type === "laserReciever") texturaOutline = "laserOutlineReceiver";

        if (texturaOutline === "") return;

        const outline = this.scene.add.image(entity.sprite.x, entity.sprite.y, texturaOutline);
        outline.setCrop(15, 15, 18, 11);
        outline.setOrigin(24 / outline.width, 24 / outline.height);
        outline.setScale(this.pixelmultiplier);
        outline.setPosition(
            entity.sprite.x - 8 * this.pixelmultiplier,
            entity.sprite.y - 8 * this.pixelmultiplier
        );
        if (entity.dir !== undefined) outline.setAngle(entity.dir * 90);
        outline.setVisible(false);
        entity.outline = outline;

    }
}

    public create() {
    this.sizingCalculation();
    this.entityCreation();
    this.addFloors();
    this.addPitWalls();
    this.assignLinks();
    this.assignPortalColors();
    this.addEntityOutlines();
    return { entities: this.entities, pits: this.pits };
}
}