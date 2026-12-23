// gameInputs.ts - Reads movement, pause, restart and undo keys.

/////////////////////////////////////////////////////////////////////////////////////////////////
// This file checks for player inputs and runs the necessary functions based on that           //
/////////////////////////////////////////////////////////////////////////////////////////////////

import Phaser from "phaser";

export class GameInputs {
    private arribaSostenida = false;
    private abajoSostenida = false;
    private izquierdaSostenida = false;
    private derechaSostenida = false;
    private arribaNueva = false;
    private abajoNueva = false;
    private izquierdaNueva = false;
    private derechaNueva = false;

    private cursors: Phaser.Types.Input.Keyboard.CursorKeys;
    private rKey!: Phaser.Input.Keyboard.Key;
    private zKey!: Phaser.Input.Keyboard.Key;
    private escKey!: Phaser.Input.Keyboard.Key;
    private wKey!: Phaser.Input.Keyboard.Key;
    private aKey!: Phaser.Input.Keyboard.Key;
    private sKey!: Phaser.Input.Keyboard.Key;
    private dKey!: Phaser.Input.Keyboard.Key;

    private doMovement: (direction: string) => void;
    private undoMove: () => void;
    private restartLevel: () => void;
    private openPauseMenu: () => void;
    private closePauseMenu: () => void;
    private changeCoyoteDir: (direction: string) => boolean;
    private toggleMovenumber: () => void;
    private getPlayerMoving: () => boolean;
    private getMenuState: () => number;
    private getHoldBufferOpen: () => boolean;

    ////////////////////
    // KEYBOARD SETUP //
    ////////////////////

    // Binds arrows, WASD and game shortcuts.
    constructor(
        scene: Phaser.Scene,
        doMovement: (direction: string) => void,
        undoMove: () => void,
        restartLevel: () => void,
        openPauseMenu: () => void,
        closePauseMenu: () => void,
        changeCoyoteDir: (direction: string) => boolean,
        toggleMovenumber: () => void,
        getPlayerMoving: () => boolean,
        getMenuState: () => number,
        getHoldBufferOpen: () => boolean
    ) {
        this.doMovement = doMovement;
        this.undoMove = undoMove;
        this.restartLevel = restartLevel;
        this.openPauseMenu = openPauseMenu;
        this.closePauseMenu = closePauseMenu;
        this.changeCoyoteDir = changeCoyoteDir;
        this.toggleMovenumber = toggleMovenumber;
        this.getPlayerMoving = getPlayerMoving;
        this.getMenuState = getMenuState;
        this.getHoldBufferOpen = getHoldBufferOpen;

        this.cursors = scene.input.keyboard!.createCursorKeys();
        this.rKey = scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.R);
        this.zKey = scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.Z);
        this.escKey = scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
        this.wKey = scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W);
        this.aKey = scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A);
        this.sKey = scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S);
        this.dKey = scene.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D);
    }

    ////////////////////
    // DIRECTION KEYS //
    ////////////////////

    // Checks whether the key was just pressed.
    private registerKeys() {
        const flechaIzquierda = Phaser.Input.Keyboard.JustDown(this.cursors.left!);
        const flechaDerecha = Phaser.Input.Keyboard.JustDown(this.cursors.right!);
        const flechaArriba = Phaser.Input.Keyboard.JustDown(this.cursors.up!);
        const flechaAbajo = Phaser.Input.Keyboard.JustDown(this.cursors.down!);
        const teclaA = Phaser.Input.Keyboard.JustDown(this.aKey);
        const teclaD = Phaser.Input.Keyboard.JustDown(this.dKey);
        const teclaW = Phaser.Input.Keyboard.JustDown(this.wKey);
        const teclaS = Phaser.Input.Keyboard.JustDown(this.sKey);

        this.izquierdaNueva = (flechaIzquierda || teclaA) && !this.izquierdaSostenida;
        this.derechaNueva = (flechaDerecha || teclaD) && !this.derechaSostenida;
        this.arribaNueva = (flechaArriba || teclaW) && !this.arribaSostenida;
        this.abajoNueva = (flechaAbajo || teclaS) && !this.abajoSostenida;

        this.izquierdaSostenida = this.cursors.left!.isDown || this.aKey.isDown;
        this.derechaSostenida = this.cursors.right!.isDown || this.dKey.isDown;
        this.arribaSostenida = this.cursors.up!.isDown || this.wKey.isDown;
        this.abajoSostenida = this.cursors.down!.isDown || this.sKey.isDown;
    }

    //////////////////
    // PLAYER INPUT //
    //////////////////

    // Handles shortcuts before the next step.
    public doInput(inputBuffer: string) {
        this.registerKeys();

        //////////////////////
        // MENU, UNDO, RESET//
        //////////////////////

        if (Phaser.Input.Keyboard.JustDown(this.escKey)) {
            if (this.getMenuState() !== 1) {
                this.openPauseMenu();
            } else if (this.getMenuState() == 1) {
                this.closePauseMenu();
            }
            return inputBuffer;
        }

        if (Phaser.Input.Keyboard.JustDown(this.rKey) && this.getMenuState() !== 1) {
            this.restartLevel();
            return inputBuffer;
        }

        if (Phaser.Input.Keyboard.JustDown(this.zKey) && this.getMenuState() !== 1) {
            this.undoMove();
            return inputBuffer;
        }

        //////////////
        // MOVEMENT //
        //////////////

        if (this.getMenuState() === 0) {
            if (this.getPlayerMoving() === true) {
                let nuevaDireccion = "";
                if (this.izquierdaNueva) {
                    nuevaDireccion = "left";
                }
                else if (this.derechaNueva) {
                    nuevaDireccion = "right";
                }
                else if (this.arribaNueva) {
                    nuevaDireccion = "up";
                }
                else if (this.abajoNueva) {
                    nuevaDireccion = "down";
                }
                if (nuevaDireccion !== "") {
                    if (this.changeCoyoteDir(nuevaDireccion) === true) {
                        return inputBuffer;
                    }
                }

                if (this.getHoldBufferOpen() === true && inputBuffer === "") {
                    if (this.izquierdaSostenida) {
                        inputBuffer = "left";
                    }

                    else if (this.derechaSostenida) {
                        inputBuffer = "right";
                    }

                    else if (this.arribaSostenida) {
                        inputBuffer = "up";
                    }

                    else if (this.abajoSostenida) {
                        inputBuffer = "down";
                    }
                }
                return inputBuffer;
            }

            if (inputBuffer !== "") {
                this.toggleMovenumber();
                this.doMovement(inputBuffer);
                inputBuffer = "";
                return inputBuffer;
            }

            if (this.izquierdaNueva) {
                this.toggleMovenumber();
                this.doMovement("left");
                return inputBuffer;
            }

            if (this.derechaNueva) {
                this.toggleMovenumber();
                this.doMovement("right");
                return inputBuffer;
            }

            if (this.arribaNueva) {
                this.toggleMovenumber();
                this.doMovement("up");
                return inputBuffer;
            }

            if (this.abajoNueva) {
                this.toggleMovenumber();
                this.doMovement("down");
                return inputBuffer;
            }
        }
        return inputBuffer;
    }
}
