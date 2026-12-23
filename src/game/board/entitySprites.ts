// entitySprites.ts - Creates sprites and outlines for each object type.

import type Phaser from "phaser";
import type { GameTypeEntity } from "../../levels/parser.ts";
import type { GameObjectCreate } from "./gameObjectCreate.ts";
import type { Entity, EntityData } from "../gameTypes.ts";

/////////////////////
// ENTITY GRAPHICS //
/////////////////////

// Builds the sprites for one level entry.
export function createEntity(scene: Phaser.Scene, board: GameObjectCreate, data: GameTypeEntity): EntityData | undefined {
    const type = data[0];
    const x = board.worldX(data[1]);
    const y = board.worldY(data[2]);
    const dir = data[3];
    const variant = data[6];

    function sprite(texture: string, frame: number) {
        return scene.add.sprite(x, y, texture, frame).setOrigin(1, 1).setScale(board.pixelmultiplier);
    }

    function shadow(texture: string) {
        return scene.add.sprite(x - board.tilesize, y - board.tilesize, texture, 0)
            .setOrigin(0, 0).setScale(board.pixelmultiplier);
    }

    let entity: EntityData | undefined;

    // switch for unique type-based entity properties
    switch (type) {
        case "player":
            entity = {
                type: "player",
                dir: dir,
                pushable: false,
                sprite: sprite("lindsey", 0).setDisplayOrigin(16, 29)
            };
            break;

        case "exit":
            entity = {
                type: "wall",
                dir: dir,
                pushable: false,
                secret: "flag",
                sprite: sprite("door", 0)
            };
            break;

        case "box":
            entity = {
                type: "box",
                dir: dir,
                pushable: true,
                sprite: sprite("newbox", 0),
                shadow: shadow("boxshadow")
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
                sprite: sprite("tileset-fogo", mirrorFrame)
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
                pushable: true,
                sprite: sprite("tileset-fogo", emitterFrame)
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
                sprite: sprite("tileset-fogo", recieverFrame)
            };
            break;

        case "goal":
            entity = {
                type: "goal",
                pushable: false,
                sprite: sprite("tileset-fogo", 1)
            };
            break;

        case "wall":
            if (variant >= 16 && variant <= 24) {
                entity = {
                    type: "wall",
                    outside: true,
                    pushable: false,
                    sprite: sprite("tileset-fogo", variant - 1)
                };
            }

            if (variant === 39) {
                entity = {
                    type: "wall",
                    pushable: false,
                    sprite: sprite("spritestall", 1),
                    shadow: shadow("wallshadow")
                };
            }

            if (variant === 64) {
                entity = {
                    type: "wall",
                    pushable: false,
                    sprite: sprite("spritestall", 3),
                    shadow: shadow("wallshadow2")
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
                sprite: sprite("spritestall", machineFrame)
            };

            if (variant === 33) {
                entity.shadow = shadow("sewingshadow");
            }

            if (variant === 41) {
                entity.shadow = shadow("boxshadow");
            }

            if (variant === 46) {
                entity.shadow = shadow("printershadow");
            }

            break;
    }
    return entity;
}

/////////////////////
// OBJECT OUTLINES //
/////////////////////

// Adds outlines to emitters and receivers.
export function addEntityOutlines(scene: Phaser.Scene, entities: Entity[], scale: number) {
    for (let i = 0; i < entities.length; i++) {
        const entity = entities[i];
        let texturaOutline = "";
        if (entity.type === "laserEmissor") {
            texturaOutline = "laserOutlineSender";
        } else if (entity.type === "laserReciever") {
            texturaOutline = "laserOutlineReceiver";
        } else {
            continue;
        }

        const outline = scene.add.image(entity.sprite.x, entity.sprite.y, texturaOutline);
        outline.setDisplayOrigin(24, 24);
        outline.setCrop(15, 15, 18, 11);
        outline.setScale(scale);
        if (entity.dir !== undefined) {
            outline.setAngle(entity.dir * 90);
        }
        outline.setVisible(false);
        entity.outline = outline;
    }
}
