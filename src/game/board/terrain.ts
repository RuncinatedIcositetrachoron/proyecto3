// terrain.ts - Encodes each tile's contents and determines floor height.

export const FLOOR = 15;
export const HOLE = 71;
export const PIT_DROP = 8;

const EMPTY = 1;
const PLATE = 2;
const PLATE_OFFSET = 1000;
const PIT_OFFSET = 2000;

/////////////////////
// STARTING HEIGHT //
/////////////////////

// Pits start at −1 and regular floors at 0.
export function floorHeight(tile: number): number {
    if (tile === HOLE) return -1;
    return 0;
}

/////////////////
// SAVE A CELL //
/////////////////

// Packs an object, plate and floor into one ID.
export function encodeCell(object: number, plate: boolean, floor: number): number {
    if (object <= EMPTY && !plate && floor === HOLE) {
        return HOLE;
    }

    let cell = object;
    if (plate) {
        if (object <= EMPTY) {
            cell = PLATE;
        } else {
            cell += PLATE_OFFSET;
        }
    }

    if (floor === HOLE) {
        cell += PIT_OFFSET;
    }
    return cell;
}

//////////////////
// READ TERRAIN //
//////////////////

export function cellTerrain(cell: number): number {
    if (cell === HOLE || cell >= PIT_OFFSET) return HOLE;
    return FLOOR;
}

/////////////////////
// SPECIAL TERRAIN //
/////////////////////

export function hasTerrain(cell: number): boolean {
    return cellTerrain(cell) !== FLOOR;
}

/////////////////////
// PLATE DETECTION //
/////////////////////

// Finds a plate under a saved object.
export function hasPlate(cell: number): boolean {
    const tile = cell % PIT_OFFSET;
    return tile === PLATE || tile >= PLATE_OFFSET;
}

////////////////////
// READ AN OBJECT //
////////////////////

// Strips the floor and plate from the cell ID.
export function cellObject(cell: number): number {
    if (cell === HOLE) {
        return EMPTY;
    }
    const tile = cell % PLATE_OFFSET;
    if (tile === PLATE) {
        return EMPTY;
    }
    return tile;
}

///////////////
// PIT EDGES //
///////////////

// Matches the pit edge to the tile above.
export function terrainFrame(tile: number, above: number): number {
    if (tile !== HOLE) return FLOOR - 1;
    if (above === HOLE) return 73;
    return 72;
}
