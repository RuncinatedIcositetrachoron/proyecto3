// laserRender.ts - Draws laser segments, reflections and endpoints.

import type Phaser from "phaser";
import { DX, DY } from "../board/gameBoard.ts";
import type { Entity } from "../gameTypes.ts";
import type { GameObjectCreate } from "../board/gameObjectCreate.ts";
import { BoardLayers, visualPlane } from "../board/boardLayers.ts";
import { reflectedPhase } from "./laserPath.ts";
import type { BeamSpan } from "./laserPath.ts";

///////////////////
// LASER SPRITES //
///////////////////

// The body, ends and timing of one beam.
interface LaserVisual {
    animation: string;
    sprite: Phaser.GameObjects.Sprite;
    z: number;
    incomingDir: number;
    outgoingDir: number;
    incomingPhase: number;
    outgoingPhase: number;
    cap?: Phaser.GameObjects.Sprite;
    tail?: Phaser.GameObjects.Sprite;
    source: Entity;
}

/////////////////////
//FUNCIONES LASERES//
/////////////////////

export class LaserRender {
    private scene: Phaser.Scene;
    private creation: GameObjectCreate;
    private layers: BoardLayers;
    private lasers: LaserVisual[] = [];
    private beams: LaserVisual[][] = [];
    private laserCount = 0;

    ////////////////////
    // LASER RENDERER //
    ////////////////////

    constructor(scene: Phaser.Scene, creation: GameObjectCreate, layers: BoardLayers) {
        this.scene = scene;
        this.creation = creation;
        this.layers = layers;
    }

    ///////////////
    // BEAM BODY //
    ///////////////

    // Matches the beam animation to its direction.
    private createLaserBody(source: Entity, dir: number, phase: number): LaserVisual {
        const animations = ["laser-vertical2", "laser-horizontal", "laser-vertical", "laser-horizontal2"];
        const body = this.scene.add.sprite(0, 0, "laserBody", 0);
        body.setOrigin(1, 1).setScale(this.creation.pixelmultiplier);
        return {
            animation: animations[dir],
            sprite: body,
            source: source,
            z: source.z,
            incomingDir: dir,
            outgoingDir: dir,
            incomingPhase: phase,
            outgoingPhase: phase
        };
    }

    ///////////////
    // BEAM ENDS //
    ///////////////

    // Turns the head or tail to face along the beam.
    private createEnd(laser: LaserVisual, texture: string, dir: number) {
        const body = laser.sprite;
        const end = this.scene.add.sprite(body.x, body.y, texture, 1);
        switch (dir) {
            case 0: end.setAngle(-90).setOrigin(0, 1); break;
            case 1: end.setAngle(0).setOrigin(1, 1); break;
            case 2: end.setAngle(90).setOrigin(1, 0); break;
            case 3: end.setAngle(180).setOrigin(0, 0); break;
        }
        end.setScale(this.creation.pixelmultiplier);
        return end;
    }

    /////////////////
    // BEAM LENGTH //
    /////////////////

    // Trims the beam without repeating the tail.
    private cropLaser(laser: LaserVisual, length: number) {
        const dir = laser.incomingDir;
        let start = 0;
        if (laser.tail) {
            start = Math.min(4, length);
            laser.tail.setCrop(0, 0, length, 16);
        }

        const extent = Math.max(0, length - start);
        let offset = 16 - length;
        if (dir === 1 || dir === 2) {
            offset = start;
        }

        if (extent >= 16) {
            laser.sprite.setCrop();
        } else if (dir % 2 === 0) {
            laser.sprite.setCrop(0, offset, 16, extent);
        } else {
            laser.sprite.setCrop(offset, 0, extent, 16);
        }
    }

    //////////////////
    // REUSE A BEAM //
    //////////////////

    // Reuses a matching segment or creates one.
    private getLaser(source: Entity, incomingDir: number, outgoingDir: number, phase: number, first: boolean): LaserVisual {
        const index = this.laserCount;
        this.laserCount++;
        let laser = this.lasers[index];

        if (laser && laser.source === source &&
            laser.incomingDir === incomingDir && laser.outgoingDir === outgoingDir &&
            laser.incomingPhase === phase && Boolean(laser.tail) === first) {
            if (laser.cap) {
                laser.cap.setVisible(false);
            }
            return laser;
        }

        if (laser) {
            this.destroyLaser(laser);
        }
        if (incomingDir === outgoingDir) {
            laser = this.createLaserBody(source, incomingDir, phase);
        } else {
            laser = this.addLaserTurn(source, incomingDir, outgoingDir, phase);
        }
        if (first) {
            laser.tail = this.createEnd(laser, "lasertails", incomingDir);
        }
        this.lasers[index] = laser;
        return laser;
    }

    ///////////////////
    // BEAM POSITION //
    ///////////////////

    // Sets the segment's height, depth and length.
    private positionLaser(laser: LaserVisual, x: number, y: number, length: number) {
        const turn = laser.incomingDir !== laser.outgoingDir;
        const z = laser.source.visualZ;
        laser.z = visualPlane(laser.source);
        let depth: number;
        if (turn) {
            depth = laser.source.sprite.depth + 0.04;
        } else {
            depth = this.layers.depth(x, this.creation.rowAt(y), laser.z, true);
        }
        const screenY = y + this.creation.heightOffset(z);
        laser.sprite.setPosition(x, screenY).setDepth(depth);
        if (laser.tail) {
            laser.tail.setPosition(x, screenY).setDepth(depth);
        }
        this.cropLaser(laser, Math.min(16, length / this.creation.pixelmultiplier));
    }

    //////////////
    // BEAM CAP //
    //////////////

    // Places the cap where the beam stops.
    private positionLaserCap(span: BeamSpan, last: LaserVisual | undefined) {
        const ray = span.ray;
        const source = ray.source;

        if (!last && source.type === "mirror") {
            for (let i = 0; i < this.laserCount; i++) {
                const laser = this.lasers[i];
                if (laser.source === source && laser.outgoingDir === ray.dir && laser.incomingDir !== ray.dir) {
                    last = laser;
                    break;
                }
            }
        }
        if (!last) {
            return;
        }

        let cap = last.cap;
        if (!cap) {
            cap = this.createEnd(last, "laserheads", last.outgoingDir);
            last.cap = cap;
        }
        const x = span.sourceX + DX[ray.dir] * span.distance;
        const y = span.sourceY + DY[ray.dir] * span.distance + this.creation.heightOffset(source.visualZ);
        cap.setPosition(x, y).setVisible(true);
        cap.setDepth(last.sprite.depth + 0.02);
        if (source.type === "mirror") {
            cap.setCrop();
        } else {
            const length = Math.min(16, span.distance / this.creation.pixelmultiplier);
            cap.setCrop(16 - length, 0, length, 16);
        }
    }

    ////////////////
    // DRAW BEAMS //
    ////////////////

    // Draws current paths and removes stale segments.
    public drawBeams(spans: BeamSpan[]) {
        const size = this.creation.tilesize;
        this.laserCount = 0;
        this.beams = [];
        for (let i = 0; i < spans.length; i++) {
            const span = spans[i];
            const ray = span.ray;
            if (!this.beams[ray.emitterId]) {
                this.beams[ray.emitterId] = [];
            }
            const beam = this.beams[ray.emitterId];
            const startsAtEmitter = ray.source.type === "laserEmissor" && !ray.fromPortal;
            let last: LaserVisual | undefined;

            for (let travelled = 0; travelled < span.distance - 0.001; travelled += size) {
                const length = Math.min(size, span.distance - travelled);
                const x = span.sourceX + DX[ray.dir] * (travelled + size);
                const y = span.sourceY + DY[ray.dir] * (travelled + size);
                const first = startsAtEmitter && travelled === 0;
                last = this.getLaser(ray.source, ray.dir, ray.dir, ray.phase, first);
                this.positionLaser(last, x, y, length);
                beam.push(last);
            }

            if (span.target && span.outgoingDir !== -1) {
                const first = startsAtEmitter && span.distance < 0.001;
                const turn = this.getLaser(span.target, ray.dir, span.outgoingDir, ray.phase, first);
                this.positionLaser(turn, span.turnX, span.turnY, size);
                beam.push(turn);
            } else if (!span.portal) {
                this.positionLaserCap(span, last);
            }
        }

        while (this.lasers.length > this.laserCount) {
            const laser = this.lasers.pop();
            if (laser) {
                this.destroyLaser(laser);
            }
        }
    }

    /////////////////////////
    // BEAMS ABOVE LINDSEY //
    /////////////////////////

    private setSectionAlpha(beam: LaserVisual[], start: number, end: number, overlap: number) {
        const alpha = 1 - 0.65 * Math.min(1, overlap);

        for (let i = start; i < end; i++) {
            const segment = beam[i];
            segment.sprite.setAlpha(alpha);
            if (segment.tail) segment.tail.setAlpha(alpha);
            if (segment.cap) segment.cap.setAlpha(alpha);
        }
    }

    // Fades only the stretch above Lindsey's pit.
    public fadeLasersAbovePlayer(player: Entity) {
        const size = this.creation.tilesize;

        for (const beam of this.beams) {
            if (!beam) continue;

            let start = 0;
            let overlap = 0;
            let wasPit = false;

            for (let i = 0; i < beam.length; i++) {
                const segment = beam[i];
                const z = segment.source.visualZ;
                const rowY = segment.sprite.y - this.creation.heightOffset(z);

                const col = Math.round((segment.sprite.x - this.creation.offsetX) / size);
                const row = Math.round(this.creation.rowAt(rowY));
                const overPit = this.creation.floorZ(col, row) < 0;

                if (i > 0 && (overPit !== wasPit || segment.source !== beam[i - 1].source)) {
                    this.setSectionAlpha(beam, start, i, overlap);
                    start = i;
                    overlap = 0;
                }

                wasPit = overPit;

                if (!overPit || z <= player.visualZ) continue;

                const dx = Math.abs(segment.sprite.x - player.sprite.x) / size;
                const dy = Math.abs(rowY - player.sprite.y) / size;

                if (dx >= 1 || dy >= 1) continue;

                const height = Math.min(1, z - player.visualZ);
                overlap += height * (1 - dx) * (1 - dy);
            }

            this.setSectionAlpha(beam, start, beam.length, overlap);
        }
    }

    ///////////////////
    // MIRROR CORNER //
    ///////////////////

    // Picks the turn for this pair of directions.
    private addLaserTurn(mirror: Entity, incomingDir: number, outgoingDir: number, phase: number): LaserVisual {
        const animations = [
            ["", "lasermirrorse", "", "lasermirrorsw"],
            ["lasermirrornw", "", "lasermirrorws", ""],
            ["", "lasermirrorne", "", "lasermirrorwn"],
            ["lasermirroren", "", "lasermirrores", ""]
        ];
        const animation = animations[incomingDir][outgoingDir];
        const outgoingPhase = reflectedPhase(incomingDir, outgoingDir, phase);
        const turn = this.scene.add.sprite(0, 0, "laserTurn", 0);
        turn.setOrigin(1, 1).setScale(this.creation.pixelmultiplier);
        return {
            animation: animation,
            sprite: turn,
            z: mirror.z,
            source: mirror,
            incomingDir: incomingDir,
            outgoingDir: outgoingDir,
            incomingPhase: phase,
            outgoingPhase: outgoingPhase
        };
    }

    ///////////////////
    // REMOVE A BEAM //
    ///////////////////

    // Removes the beam and both end sprites.
    private destroyLaser(laser: LaserVisual) {
        if (laser.cap) {
            laser.cap.destroy();
        }
        if (laser.tail) {
            laser.tail.destroy();
        }
        laser.sprite.destroy();
    }

    /////////////////////
    // ANIMATION FRAME //
    /////////////////////

    // Picks the frame for the current tick.
    private setLaserFrame(sprite: Phaser.GameObjects.Sprite, name: string, tick: number) {
        const animation = this.scene.anims.get(name);
        if (!animation) {
            return;
        }
        const frames = animation.frames;
        const frame = frames[tick % frames.length];
        if (sprite.frame !== frame.frame) {
            sprite.setFrame(frame.frame, false, false);
        }
    }

    /////////////////
    // LASER CLOCK //
    /////////////////

    // Keeps every segment on the same clock.
    public syncLaserClock(speed: number) {
        const tick = Math.floor(this.scene.time.now * speed * 1.5 / 1000);
        for (let i = 0; i < this.lasers.length; i++) {
            const laser = this.lasers[i];
            this.setLaserFrame(laser.sprite, laser.animation, tick + laser.incomingPhase);
            if (laser.tail) {
                this.setLaserFrame(laser.tail, "lasertail", tick + laser.incomingPhase);
            }
            if (laser.cap && laser.cap.visible) {
                this.setLaserFrame(laser.cap, "laserhead", tick + laser.outgoingPhase);
            }
        }
    }
}