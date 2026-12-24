// laserLogic.ts - Traces beams, updates receivers and detects signal loops.

import { DX, DY, opposite } from "../board/gameBoard.ts";
import type { GameBoard } from "../board/gameBoard.ts";
import type { Entity } from "../gameTypes.ts";

interface LogicState { // serves to save a snapshot of the logic state of the game (what's on, what isn't) mid-turn, lists of each type [id, on/off]
    emitters: [number, boolean][];
    receivers: [number, boolean][];
    plates: [number, boolean][];
    portals: [number, boolean][];
}

//////////////////////
// MIRROR DIRECTION //
//////////////////////

// Returns −1 for a hit on the mirror's back.
export function getMirrorDirection(mirror: Entity, dir: number): number {
    switch (dir) {
        case 0:
            if (mirror.dir === 2) return 1;
            if (mirror.dir === 3) return 3;
            break;
        case 1:
            if (mirror.dir === 0) return 0;
            if (mirror.dir === 3) return 2;
            break;
        case 2:
            if (mirror.dir === 0) return 3;
            if (mirror.dir === 1) return 1;
            break;
        case 3:
            if (mirror.dir === 1) return 0;
            if (mirror.dir === 2) return 2;
            break;
    }
    return -1;
}

export class LaserLogic {
    private board: GameBoard;

    /////////////////
    // LASER SETUP //
    /////////////////

    constructor(board: GameBoard) {
        this.board = board;
    }

    ////////////////////
    // LASER MOVEMENT //
    ////////////////////

    // Follows beams through mirrors and portals.
    private traceGrid() {
        const hits: boolean[] = [];
        const reflections: string[] = [];
        const player = this.board.entities.find(entity => entity.type === "player");
        let playerHit = false;
        const queue: { source: Entity; dir: number }[] = [];
        const fired: boolean[][] = [[], [], [], []];

        for (let i = 0; i < this.board.entities.length; i++) {
            const emitter = this.board.entities[i];
            if (emitter.type === "laserEmissor" && emitter.dir !== undefined && this.board.hasSignal(emitter)) {
                queue.push({ source: emitter, dir: emitter.dir });
            }
        }
        for (let i = 0; i < queue.length; i++) {
            const source = queue[i].source;
            const dir = queue[i].dir;
            if (source.x >= this.board.creation.boardColumns || fired[dir][source.id]) {
                continue;
            }
            fired[dir][source.id] = true;
            const z = source.z;
            let x = source.x;
            let y = source.y;
            while (true) {
                x += DX[dir];
                y += DY[dir];
                const entry = this.board.getPortalAt(x, y, z, opposite(dir));
                if (entry) {
                    const exit = this.board.findPair(entry.links);
                    if (exit && exit.portal !== undefined) {
                        queue.push({ source: exit, dir: exit.portal });
                    }
                    break;
                }
                if (this.board.isWall(x, y, z)) {
                    break;
                }
                const obstacle = this.board.getEntityAt(x, y, z);
                if (obstacle) {
                    if (obstacle.type === "laserReciever" && obstacle.dir === opposite(dir)) {
                        hits[obstacle.id] = true;
                    }
                    if (obstacle.type === "mirror") {
                        const out = getMirrorDirection(obstacle, dir);
                        if (out !== -1) {
                            reflections.push([x, y, dir, out].join(","));
                            queue.push({ source: obstacle, dir: out });
                        }
                    }
                    break;
                }
                if (player && player.x === x && player.y === y && player.z === z) {
                    playerHit = true;
                }
            }
        }
        return { hits, reflections, playerHit };
    }

    ///////////////////
    // CIRCUIT STATE //
    ///////////////////

    private currentState(): LogicState {
        const state: LogicState = { plates: [], receivers: [], emitters: [], portals: [] };
        for (const entity of this.board.entities) {
            if (entity.type === "goal") state.plates.push([entity.id, this.board.isPlatePressed(entity)]);
            if (entity.type === "laserReciever") state.receivers.push([entity.id, entity.receiving === true]);
            if (entity.type === "laserEmissor") state.emitters.push([entity.id, this.board.hasSignal(entity)]);
            if (entity.portal !== undefined) state.portals.push([entity.id, this.board.isPortalActive(entity)]);
        }
        return state;
    }

    ///////////////////////
    // UNSTABLE CIRCUITS //
    ///////////////////////

    private burnLoop(history: LogicState[], start: number) { // checks what emitters/recievers changed power state during a tick loop and turns them into boxes
        const first = history[start];
        const devices = first.emitters.concat(first.receivers);
        for (let i = start + 1; i < history.length; i++) {
            const current = history[i].emitters.concat(history[i].receivers);
            for (let j = 0; j < devices.length; j++) {
                if (current[j][1] === devices[j][1]) continue;
                const entity = this.board.entities.find(item => item.id === devices[j][0]);
                if (entity) {
                    entity.type = "box";
                    entity.receiving = false;
                }
            }
        }
    }

    /////////////////////
    // RESOLVE SIGNALS //
    /////////////////////

    // Retraces beams until signals settle.
    public resolve() {
        const receivers = this.board.entities.filter(entity => entity.type === "laserReciever");
        const inactive = receivers.filter(entity => entity.receiving === false);
        const history: LogicState[] = [];

        while (true) {
            const light = this.traceGrid();
            for (const receiver of receivers) {
                if (receiver.type === "laserReciever") {
                    receiver.receiving = light.hits[receiver.id] === true;
                }
            }

            const state = this.currentState();
            const key = JSON.stringify(state);

            // checks if a tick is the same as one before to see if logic is looping, stable or running
            const start = history.findIndex(previous => JSON.stringify(previous) === key);
            if (start === -1) { // new state
                history.push(state);
            } else if (start === history.length - 1) { // stable
                const activated = inactive.some(receiver => receiver.receiving);
                return { playerHit: light.playerHit, reflections: light.reflections, activated };
            } else { // looping
                this.burnLoop(history, start);
                history.length = 0;
            }
        }
    }
}
