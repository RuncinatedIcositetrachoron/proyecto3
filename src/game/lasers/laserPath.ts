// laserPath.ts - Tracks beam paths as objects move.

import { DX, DY, opposite } from "../board/gameBoard.ts";
import type { GameBoard } from "../board/gameBoard.ts";
import type { Entity, GameState } from "../gameTypes.ts";
import type { GameObjectCreate } from "../board/gameObjectCreate.ts";
import { visualPlane } from "../board/boardLayers.ts";
import { getMirrorDirection } from "./laserLogic.ts";

////////////////////////////
// VISIBLE LASER SEGMENTS //
////////////////////////////

// A ray's start, end and next turn.
interface VisualRay {
    source: Entity;
    emitterId: number;
    dir: number;
    phase: number;
    fromPortal?: boolean;
    x?: number;
    y?: number;
}

export interface BeamSpan {
    ray: VisualRay;
    sourceX: number;
    sourceY: number;
    distance: number;
    target?: Entity;
    outgoingDir: number;
    turnX: number;
    turnY: number;
    portal: boolean;
}

//////////////////////
// REFLECTED FRAMES //
//////////////////////

// Keeps the beam in phase after a turn.
export function reflectedPhase(incoming: number, outgoing: number, phase: number): number {
    const shifts = [
        [0, 6, 0, 3],
        [0, 0, 3, 0],
        [0, 3, 0, 0],
        [3, 0, 6, 0]
    ];
    return (phase + shifts[incoming][outgoing]) % 8;
}

export class LaserPath {
    private board: GameBoard;
    private creation: GameObjectCreate;

    ///////////////////
    // VISIBLE PATHS //
    ///////////////////

    constructor(board: GameBoard) {
        this.board = board;
        this.creation = board.creation;
    }

    ///////////////////
    // PLATE CONTACT //
    ///////////////////

    // Checks when a moving sprite reaches the plate.
    private visiblePlatePressed(plate: Entity, objects: Entity[]): boolean {
        const half = this.creation.tilesize / 2;
        for (let i = 0; i < objects.length; i++) {
            const object = objects[i];
            if (!object.pushable && object.type !== "player") {
                continue;
            }
            if (visualPlane(object) !== plate.z) {
                continue;
            }
            const dx = Math.abs(object.sprite.x - plate.sprite.x);
            const dy = Math.abs(object.sprite.y - plate.sprite.y);
            const distance = Math.max(dx, dy);
            if (Math.abs(distance - half) <= 0.001) {
                if (object.x === plate.x && object.y === plate.y) {
                    return true;
                }
            } else if (distance < half) {
                return true;
            }
        }
        return false;
    }

    /////////////////////
    // VISIBLE SIGNALS //
    /////////////////////

    // Pairs current plate hits with previous receiver states.
    private displayedSignals(visible: Entity[], before?: GameState): boolean[] {
        const signals: boolean[] = [];
        if (!before) {
            return signals;
        }

        for (let i = 0; i < this.board.entities.length; i++) {
            const entity = this.board.entities[i];
            if (entity.type === "goal") {
                signals[entity.id] = this.visiblePlatePressed(entity, visible);
            } else if (entity.type === "laserReciever") {
                signals[entity.id] = before.entities[i].receiving;
            }
        }
        return signals;
    }

    //////////////////////
    // RECEIVER CHANGES //
    //////////////////////

    // Checks which receiver lights changed.
    private updateReceivers(signals: boolean[], lit: boolean[]): boolean {
        let changed = false;
        for (let i = 0; i < this.board.entities.length; i++) {
            const receiver = this.board.entities[i];
            if (receiver.type !== "laserReciever") {
                continue;
            }
            const active = lit[receiver.id] === true;
            if (active !== signals[receiver.id] && active === this.board.isReceiverActive(receiver)) {
                signals[receiver.id] = active;
                changed = true;
            }
        }
        return changed;
    }

    /////////////////////////
    // DISTANCE TO TERRAIN //
    /////////////////////////

    // Measures the clear path at the ray's height.
    private beamDistance(x: number, y: number, z: number, dir: number): number {
        const size = this.creation.tilesize;
        const dx = DX[dir];
        const dy = DY[dir];
        let col = Math.round((x - this.creation.offsetX) / size);
        let row = Math.round(this.creation.rowAt(y));

        while (col + dx >= 0 && col + dx < this.creation.boardColumns &&
               row + dy >= 0 && row + dy < this.creation.boardRows) {
            if (this.creation.floorZ(col + dx, row + dy) > z) {
                break;
            }
            col += dx;
            row += dy;
        }
        return (this.creation.worldX(col) - x) * dx + (this.creation.worldY(row) - y) * dy;
    }

    ///////////////////
    // BEAM ENDPOINT //
    ///////////////////

    // Finds the nearest visible blocker.
    private visibleBeam(ray: VisualRay, visible: Entity[], signals: boolean[]): BeamSpan {
        const source = ray.source;
        const plane = visualPlane(source);
        const dx = DX[ray.dir];
        const dy = DY[ray.dir];
        const half = this.creation.tilesize / 2;
        let sourceX = source.sprite.x;
        let sourceY = source.sprite.y;
        if (ray.x !== undefined && ray.y !== undefined) {
            sourceX = ray.x;
            sourceY = ray.y;
        }

        let distance = this.beamDistance(sourceX, sourceY, plane, ray.dir);
        let target: Entity | undefined;
        let aligned = false;
        let portal = false;
        for (let i = 0; i < visible.length; i++) {
            const entity = visible[i];
            if (entity === source || entity.x >= this.creation.boardColumns || entity.sprite.alpha === 0) {
                continue;
            }
            if (!entity.outside && visualPlane(entity) !== plane) {
                continue;
            }
            const differenceX = entity.sprite.x - sourceX;
            const differenceY = entity.sprite.y - sourceY;
            const across = Math.abs(differenceX * dy - differenceY * dx);
            const ahead = differenceX * dx + differenceY * dy;
            if (across > half + 0.001 || ahead < half - 0.001) {
                continue;
            }

            if (Math.abs(across - half) <= 0.001) {
                if (dx !== 0 && entity.y !== source.y) {
                    continue;
                }
                if (dy !== 0 && entity.x !== source.x) {
                    continue;
                }
            }
            const entry = across < 0.001 && visualPlane(entity) === plane &&
                entity.portal === opposite(ray.dir) && this.board.isPortalActive(entity, signals);
            if (entity.type !== "wall" && !entity.pushable && !entry) {
                continue;
            }
            const gap = Math.max(0, ahead - this.creation.tilesize);
            if (gap < distance || (gap === distance && entry)) {
                distance = gap;
                target = entity;
                aligned = across < 0.001;
                portal = entry;
            }
        }

        const span: BeamSpan = {
            ray: ray,
            sourceX: sourceX,
            sourceY: sourceY,
            target: target,
            distance: Math.max(0, distance),
            portal: portal,
            outgoingDir: -1,
            turnX: 0,
            turnY: 0
        };
        if (target && !portal && target.type === "mirror") {
            this.reflectBeam(span, target);
        }
        if (target && !portal && target.type === "laserReciever" && !aligned) {
            span.target = undefined;
        }
        return span;
    }

    /////////////////
    // MIRROR TURN //
    /////////////////

    // Locates the turn on a moving mirror.
    private reflectBeam(span: BeamSpan, mirror: Entity) {
        const dir = span.ray.dir;
        span.outgoingDir = getMirrorDirection(mirror, dir);
        if (span.outgoingDir === -1) {
            return;
        }

        let slope = -1;
        if (mirror.dir === 1 || mirror.dir === 3) {
            slope = 1;
        }
        if (DX[dir] !== 0) {
            span.turnX = mirror.sprite.x + slope * (span.sourceY - mirror.sprite.y);
            span.turnY = span.sourceY;
        } else {
            span.turnX = span.sourceX;
            span.turnY = mirror.sprite.y + slope * (span.sourceX - mirror.sprite.x);
        }
        const dx = (span.turnX - span.sourceX) * DX[dir];
        const dy = (span.turnY - span.sourceY) * DY[dir];
        span.distance = Math.max(0, dx + dy - this.creation.tilesize);
    }

    ///////////////////
    // TRACE A FRAME //
    ///////////////////

    // Collects visible beams and lit receivers.
    private traceVisible(visible: Entity[], signals: boolean[]) {
        const litReceivers: boolean[] = [];
        const spans: BeamSpan[] = [];
        const queue: VisualRay[] = [];
        const fired: boolean[][] = [[], [], [], []];
        for (let i = 0; i < visible.length; i++) {
            const emitter = visible[i];
            if (emitter.type === "laserEmissor" && emitter.dir !== undefined &&
                emitter.x < this.creation.boardColumns && emitter.sprite.alpha > 0 && this.board.hasSignal(emitter, signals)) {
                queue.push({ source: emitter, emitterId: emitter.id, dir: emitter.dir, phase: 0 });
            }
        }

        for (let i = 0; i < queue.length; i++) {
            const ray = queue[i];
            if (fired[ray.dir][ray.source.id]) {
                continue;
            }
            fired[ray.dir][ray.source.id] = true;
            const span = this.visibleBeam(ray, visible, signals);
            spans.push(span);
            const target = span.target;
            if (!target) {
                continue;
            }
            if (span.portal) {
                const pair = this.board.findPair(target.links);
                if (pair) {
                    const exit = visible.find(entity => entity.id === pair.id) || pair;
                    if (exit.portal !== undefined && exit.x < this.creation.boardColumns) {
                        queue.push({
                            source: exit,
                            emitterId: ray.emitterId,
                            dir: exit.portal,
                            fromPortal: true,
                            phase: ray.phase
                        });
                    }
                }
            } else if (span.outgoingDir !== -1) {
                queue.push({
                    source: target,
                    emitterId: ray.emitterId,
                    dir: span.outgoingDir,
                    x: span.turnX,
                    y: span.turnY,
                    phase: reflectedPhase(ray.dir, span.outgoingDir, ray.phase)
                });
            } else if (target.type === "laserReciever" && target.dir === opposite(ray.dir)) {
                litReceivers[target.id] = true;
            }
        }
        return { spans, litReceivers };
    }

    //////////////////////
    // ANIMATED CIRCUIT //
    //////////////////////

    // Updates linked beams as receivers light up.
    public trace(visible: Entity[], before?: GameState) {
        const signals = this.displayedSignals(visible, before);
        let light = this.traceVisible(visible, signals);
        while (before && this.updateReceivers(signals, light.litReceivers)) {
            light = this.traceVisible(visible, signals);
        }
        return { signals, spans: light.spans, litReceivers: light.litReceivers };
    }
}
