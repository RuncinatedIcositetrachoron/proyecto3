// gameBoard.ts - Handles collisions, links and signals on the board.

import type { Entity, GameState } from "../gameTypes.ts";
import type { GameObjectCreate } from "./gameObjectCreate.ts";

//////////////////////////
//LUCAS HELPERS DEL GAME//
//////////////////////////

export const DX = [0, 1, 0, -1];
export const DY = [-1, 0, 1, 0];

////////////////////////
// OPPOSITE DIRECTION //
////////////////////////

export function opposite(dir: number): number {
    return (dir + 2) % 4;
}

export class GameBoard {
    public creation: GameObjectCreate;
    public entities: Entity[];

    /////////////////
    // BOARD SETUP //
    /////////////////

    constructor(creation: GameObjectCreate, entities: Entity[]) {
        this.creation = creation;
        this.entities = entities;
    }

    ////////////////////
    // DOOR FOOTPRINT //
    ////////////////////

    // Checks both cells of the door.
    public isDoor(x: number, y: number): boolean {
        if (this.entities.find(entity => (entity.secret === "flag" && entity.x === x && (entity.y === y || entity.y - 1 === y)))) return true;
        return false;
    }

    ////////////////////
    // WALL COLLISION //
    ////////////////////

    // Checks for walls, higher floors and board edges.
    public isWall(x: number, y: number, z: number): boolean {
        if (y < 0 || y >= this.creation.boardRows || x < 0 || x >= this.creation.boardColumns) {
            return true;
        }
        if (this.creation.floorZ(x, y) > z) {
            return true;
        }
        for (let i = 0; i < this.entities.length; i++) {
            const wall = this.entities[i];
            if (wall.x !== x || wall.y !== y) {
                continue;
            }
            if (wall.outside || (wall.type === "wall" && wall.z === z)) {
                return true;
            }
        }
        return false;
    }

    /////////////////////
    // PUSHABLE OBJECT //
    /////////////////////

    // Finds the pushable object at this exact height.
    public getEntityAt(x: number, y: number, z: number): Entity | undefined {
        return this.entities.find(entity => entity.pushable === true && entity.x === x && entity.y === y && entity.z === z);
    }

    ////////////////////
    // PORTAL PARTNER //
    ////////////////////

    public findPair(links: number[][]): Entity | undefined { //for portals only, finds its linked portal.
        for (let i = 0; i < links.length; i++) {
            const pair = this.entities.find(entity => entity.portal !== undefined && entity.id === links[i][0]);
            if (pair) return pair;
        }
    }

    ////////////////////
    // PORTAL CONTROL //
    ////////////////////

    private findNonPair(link: number[]): Entity | undefined { //for portals with activators, finds linked activator.
        return this.entities.find(entity => entity.portal === undefined && entity.id === link[0]);
    }

    //LOGIC STUFF

    //////////////////
    // PORTAL POWER //
    //////////////////

    // Uncontrolled pairs stay open by default.
    public isPortalActive(portal: Entity, signals?: boolean[]): boolean {
        const pair = this.findPair(portal.links);
        if (!pair) {
            return false;
        }

        const portals = [portal, pair];
        let controlled = false;
        for (let i = 0; i < portals.length; i++) {
            const links = portals[i].links;
            for (let j = 0; j < links.length; j++) {
                const control = this.findNonPair(links[j]);
                if (!control) {
                    continue;
                }
                controlled = true;
                if (this.controlActive(control, links[j][1] === 1, signals)) {
                    return true;
                }
            }
        }
        return !controlled;
    }

    ////////////////////
    // PRESSURE PLATE //
    ////////////////////

    // Only objects on the plate's layer count.
    public isPlatePressed(plate: Entity, inverse = false): boolean {
        if (plate.type !== "goal") return false;
        for (let i = 0; i < this.entities.length; i++) {
            const entity = this.entities[i];
            if ((entity.type === "player" || entity.pushable) &&
                entity.x === plate.x && entity.y === plate.y && entity.z === plate.z) {
                return !inverse;
            }
        }
        return inverse;
    }

    /////////////////////
    // RECEIVER SIGNAL //
    /////////////////////

    // Reads the beam state, inverted for NOT links.
    public isReceiverActive(receiver: Entity, inverse = false): boolean {
        if (receiver.type !== "laserReciever") return false;
        const active = receiver.receiving === true;
        return inverse ? !active : active;
    }

    ////////////////////
    // CONTROL SIGNAL //
    ////////////////////

    // Reads the signal or checks the device.
    private controlActive(control: Entity, inverse: boolean, signals?: boolean[]): boolean {
        if (signals && signals[control.id] !== undefined) {
            return signals[control.id] !== inverse;
        }
        return this.isPlatePressed(control, inverse) || this.isReceiverActive(control, inverse);
    }

    //////////////////
    // DEVICE POWER //
    //////////////////

    // An unlinked emitter stays on.
    public hasSignal(target: Entity, signals?: boolean[]): boolean {
        let controlled = false;
        for (let i = 0; i < target.links.length; i++) {
            const link = target.links[i];
            const control = this.entities.find(entity => entity.id === link[0]);
            if (!control) {
                continue;
            }
            if (target.portal !== undefined && control.portal !== undefined) {
                continue;
            }
            controlled = true;
            if (this.controlActive(control, link[1] === 1, signals)) {
                return true;
            }
        }

        return !controlled && target.type === "laserEmissor";
    }

    /////////////////////
    // PORTAL ENTRANCE //
    /////////////////////

    // Matches the portal's cell, layer and face.
    public getPortalAt(x: number, y: number, z: number, dir: number): Entity | undefined {
        for (let i = 0; i < this.entities.length; i++) {
            const entity = this.entities[i];
            if (entity.x === x && entity.y === y && entity.z === z &&
                entity.portal === dir && this.isPortalActive(entity)) {
                return entity;
            }
        }
    }

    /////////////////
    // SAVE A MOVE //
    /////////////////

    // Saves the board before a move.
    public snapshot(): GameState {
        const state: GameState = { entities: [] };
        for (let i = 0; i < this.entities.length; i++) {
            const entity = this.entities[i];
            state.entities.push({
                type: entity.type,
                x: entity.x,
                y: entity.y,
                z: entity.z,
                dir: entity.dir,
                portal: entity.portal,
                receiving: entity.receiving === true
            });
        }
        return state;
    }

    ////////////////////
    // RESTORE A MOVE //
    ////////////////////

    // Restores positions, layers and signals.
    public restore(state: GameState) {
        for (let i = 0; i < this.entities.length; i++) {
            const entity = this.entities[i];
            const old = state.entities[i];
            if (entity.secret !== "flag") entity.type = old.type;
            entity.x = old.x;
            entity.y = old.y;
            entity.z = old.z;
            entity.visualZ = old.z;
            entity.dir = old.dir;
            entity.portal = old.portal;
            entity.receiving = old.receiving;
        }
    }

    ////////////////
    // EXIT STATE //
    ////////////////

    // Opens the door when all receivers are lit.
    public updateExit(): Entity | undefined {
        const flag = this.entities.find(entity => entity.secret === "flag");
        if (!flag) return;
        const closed = this.entities.some(entity => entity.type === "laserReciever" && !this.isReceiverActive(entity));
        if (closed === (flag.type === "wall")) return;
        flag.type = closed ? "wall" : "flag";
        return flag;
    }
}
