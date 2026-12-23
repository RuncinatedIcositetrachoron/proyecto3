// gameMovement.ts - Resolves steps, pushes, falls and portal crossings.

import { DX, DY, opposite } from "../board/gameBoard.ts";
import type { GameBoard } from "../board/gameBoard.ts";
import type { Entity } from "../gameTypes.ts";
import type { BoardRender } from "../board/boardRender.ts";
import { MoveAnimation, lindseyAnimation } from "./moveAnimation.ts";

////////////////////////
//FUNCIONES MOVIMIENTO//
////////////////////////

export class GameMovement {
    private board: GameBoard;
    private render: BoardRender;
    private animation: MoveAnimation;
    private alternate = false;
    public pushing = false;
    public usedPortal = false;
    public paradox = false;

    ////////////////////
    // MOVEMENT SETUP //
    ////////////////////

    constructor(board: GameBoard, render: BoardRender, animation: MoveAnimation) {
        this.board = board;
        this.render = render;
        this.animation = animation;
    }

    //////////////
    // ONE STEP //
    //////////////

    // Drops unsupported objects after a valid step.
    public step(player: Entity, dir: number, alternate: boolean): boolean {
        this.alternate = alternate;
        this.pushing = false;
        this.usedPortal = false;
        this.paradox = false;
        if (!this.tryStep(player, dir)) return false;
        this.settleObjects();
        return true;
    }

    ///////////////////
    // LANDING LAYER //
    ///////////////////

    // Finds the highest support below the object.
    private landingHeight(entity: Entity, x: number, y: number, fromZ: number): number {
        let height = this.board.creation.floorZ(x, y);
        for (let i = 0; i < this.board.entities.length; i++) {
            const other = this.board.entities[i];
            if (other === entity || other.x !== x || other.y !== y || other.z >= fromZ) {
                continue;
            }
            if (other.pushable || other.type === "wall" || other.type === "player") {
                height = Math.max(height, other.z + 1);
            }
        }
        return height;
    }

    /////////////////////
    // FALLING OBJECTS //
    /////////////////////

    // Settles stacks from the bottom up.
    private settleObjects() {
        let highest = 0;
        for (let i = 0; i < this.board.entities.length; i++) {
            highest = Math.max(highest, this.board.entities[i].z);
        }

        for (let z = 0; z <= highest; z++) {
            for (let i = 0; i < this.board.entities.length; i++) {
                const object = this.board.entities[i];
                if (object.z !== z || !object.pushable || object.x >= this.board.creation.boardColumns) {
                    continue;
                }
                object.z = this.landingHeight(object, object.x, object.y, z);
            }
        }
    }

    ////////////////////
    // STACK CONTENTS //
    ////////////////////

    // Stops at the first gap in the stack.
    private getStack(base: Entity): Entity[] {
        const stack = [base];
        let z = base.z + 1;
        let object = this.board.getEntityAt(base.x, base.y, z);
        while (object) {
            stack.push(object);
            z++;
            object = this.board.getEntityAt(base.x, base.y, z);
        }
        return stack;
    }

    /////////////////////
    // STACK CLEARANCE //
    /////////////////////

    // Checks every layer the stack would occupy.
    private canMoveStack(stack: Entity[], x: number, y: number, z: number, leaving?: Entity): boolean {
        if (this.board.isDoor(x, y)) {
            return false;
        }
        for (let i = 0; i < stack.length; i++) {
            if (this.board.isWall(x, y, z + i)) {
                return false;
            }
            const blocker = this.board.getEntityAt(x, y, z + i);
            if (blocker && !stack.includes(blocker) && blocker !== leaving) {
                return false;
            }
        }
        return true;
    }

    //////////////////
    // MOVE A STACK //
    //////////////////

    // Moves the stack without changing its order.
    private moveStack(stack: Entity[], x: number, y: number, z: number) {
        const height = this.landingHeight(stack[0], x, y, z);
        for (let i = 0; i < stack.length; i++) {
            const object = stack[i];
            object.x = x;
            object.y = y;
            object.z = height + i;
            this.animation.tweenEntity(object);
        }
    }

    //////////////////////
    // REMOVE FROM PLAY //
    //////////////////////

    // Keeps removed objects for undo.
    private moveOffBoard(entity: Entity) {
        entity.x = 1000;
        entity.y = 0;
        entity.z = 0;
        entity.visualZ = 0;
        entity.sprite.setPosition(this.board.creation.worldX(entity.x), this.board.creation.worldY(entity.y));
        this.render.syncEntity(entity);
    }

    ////////////////////
    // PORTAL PARADOX //
    ////////////////////

    // Removes both objects and triggers the flash.
    private removeParadoxPair(a: Entity, b: Entity) {
        this.paradox = true;
        this.moveOffBoard(a);
        this.moveOffBoard(b);
    }

    ///////////////////////////
    // PUSH THROUGH A PORTAL //
    ///////////////////////////

    // Only the object at the portal's height crosses.
    private tryPushThrough(object: Entity, entry: Entity, movingPortal: boolean): boolean {
        const visited: Entity[] = [];
        let current = entry;
        let rotation = 0;

        while (current.portal !== undefined) {
            if (visited.includes(current) || object === current) {
                return false;
            }
            visited.push(current);

            const exit = this.board.findPair(current.links);
            if (!exit || exit === object || exit.portal === undefined) {
                return false;
            }
            rotation = (rotation + exit.portal - opposite(current.portal) + 4) % 4;
            const x = exit.x + DX[exit.portal];
            const y = exit.y + DY[exit.portal];
            const z = exit.z;

            const next = this.board.getPortalAt(x, y, z, opposite(exit.portal));
            if (next && next !== object) {
                current = next;
                continue;
            }
            if (!this.canMoveStack([object], x, y, z)) {
                return false;
            }

            const sameCell = x === object.x && y === object.y;
            if (sameCell && (!movingPortal || z !== object.z)) {
                return false;
            }
            if (movingPortal) {
                const incoming = this.getStack(entry);
                if (!this.canMoveStack(incoming, object.x, object.y, object.z, object)) {
                    return false;
                }
            }
            this.usedPortal = true;
            this.render.portals.animatePortalCopy(object, entry, movingPortal);
            if (sameCell) {
                this.moveOffBoard(object);
                return true;
            }
            if (object.dir !== undefined) {
                object.dir = (object.dir + rotation) % 4;
            }
            if (object.portal !== undefined) {
                object.portal = (object.portal + rotation) % 4;
            }
            this.render.portals.actualizarPortal(object);
            this.render.portals.beginPortalExit(object, exit);
            this.moveStack([object], x, y, z);
            return true;
        }
        return false;
    }

    ////////////////////
    // PUSH AN OBJECT //
    ////////////////////

    // Tries the portal before a regular push.
    private tryPush(object: Entity, dir: number): boolean {
        const x = object.x + DX[dir];
        const y = object.y + DY[dir];
        const z = object.z;
        if (this.board.isDoor(x, y)) {
            return false;
        }

        const entry = this.board.getPortalAt(x, y, z, opposite(dir));
        if (entry) {
            if (this.board.findPair(entry.links) === object) {
                this.usedPortal = true;
                this.removeParadoxPair(entry, object);
                return true;
            }
            if (this.tryPushThrough(object, entry, false)) {
                return true;
            }
        }

        const stack = this.getStack(object);
        const other = this.board.getEntityAt(x, y, z);
        if (other && object.portal === dir && this.board.isPortalActive(object)) {
            if (this.board.findPair(object.links) === other) {
                this.usedPortal = true;
                this.removeParadoxPair(object, other);
                return true;
            }
            if (!this.tryPushThrough(other, object, true)) {
                return false;
            }
        } else if (!this.canMoveStack(stack, x, y, z)) {
            return false;
        }

        this.moveStack(stack, x, y, z);
        return true;
    }

    ////////////////////
    // LINDSEY'S STEP //
    ////////////////////

    // Checks walls, pushes and chained portals.
    private tryStep(player: Entity, dir: number, visited: Entity[] = []): boolean {
        const x = player.x + DX[dir];
        const y = player.y + DY[dir];
        const z = player.z;
        const entry = this.board.getPortalAt(x, y, z, opposite(dir));
        if (entry) {
            if (visited.includes(entry)) {
                return false;
            }
            const exit = this.board.findPair(entry.links);
            if (!exit || exit.portal === undefined) {
                return false;
            }
            const startX = player.x;
            const startY = player.y;
            const first = visited.length === 0;
            visited.push(entry);
            player.x = exit.x;
            player.y = exit.y;
            player.z = exit.z;
            if (this.tryStep(player, exit.portal, visited)) {
                if (!player.exitPlane) {
                    this.render.portals.beginPortalExit(player, exit);
                }
                if (first) {
                    const animation = lindseyAnimation(dir, this.pushing, this.alternate);
                    this.render.portals.animatePortalCopy(player, entry, false, animation);
                }
                this.usedPortal = true;
                return true;
            }
            player.x = startX;
            player.y = startY;
            player.z = z;
            if (!entry.pushable) {
                return false;
            }
        }

        if (this.board.isWall(x, y, z)) {
            return false;
        }
        const object = this.board.getEntityAt(x, y, z);
        if (object) {
            if (!this.tryPush(object, dir)) {
                return false;
            }
            this.pushing = true;
        }
        player.x = x;
        player.y = y;
        player.dir = dir;
        player.z = this.landingHeight(player, x, y, z);
        return true;
    }
}
