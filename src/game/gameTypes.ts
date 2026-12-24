// gameTypes.ts - Defines types for game state, entities and portal bounds.

import type Phaser from "phaser";

/////////////////////
// ENTITY GRAPHICS //
/////////////////////

// Sprites and properties for one object.
export interface EntityData {
    type: string;
    pushable: boolean;
    dir?: number;
    portal?: number;
    secret?: string;
    sprite: Phaser.GameObjects.Sprite;
    sprite2?: Phaser.GameObjects.Sprite;
    shadow?: Phaser.GameObjects.Sprite;
    outline?: Phaser.GameObjects.Image;
    portalcolor?: number;
    outside?: boolean;
    receiving?: boolean;
}

//////////////////
// BOARD ENTITY //
//////////////////

// Collisions use z and drawing uses visualZ.
export interface Entity extends EntityData {
    id: number; // unique identifier assigned at birth
    visualZ: number;
    exitPlane?: PortalPlane;
    x: number;
    y: number;
    z: number;
    links: number[][]; // [[linked object 1 id, NOT?], [linked object 2 id, NOT?]...]
}

// PIT POSITIONS
export interface Pit {
    x: number;
    y: number;
}

//////////////////
// MOVE HISTORY //
//////////////////

// Undo stores values without copying sprites.
interface SavedEntity {
    type: string;
    x: number;
    y: number;
    z: number;
    dir?: number;
    portal?: number;
    receiving: boolean;
}

export interface GameState {
    entities: SavedEntity[];
}

/////////////////////
// PORTAL CLIPPING //
/////////////////////

// Tracks the portal face and its moving support.
export interface PortalPlane {
    host: Entity;
    dir: number;
    exterior: boolean;
}

export interface Bounds {
    left: number;
    top: number;
    right: number;
    bottom: number;
}
