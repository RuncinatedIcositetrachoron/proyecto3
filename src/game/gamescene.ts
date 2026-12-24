// gamescene.ts - Runs each turn and handles animations and level completion.

import Phaser from "phaser";
import type { TransitionScene } from "../core/transitionScene.ts";
import { GameLevel } from "./gameLevel.ts";
import { avanzarNivel, registrarVictoriaDescargada, reiniciarNivel } from "./gameProgress.ts";
import { PlayerMotion } from "./movement/playerMotion.ts";
import { crearUI } from "./ui/gameUI.ts";
import type { GameUI } from "./ui/gameUI.ts";
import { GamePrepare } from "./gamePrepare.ts";
import { GameObjectCreate } from "./board/gameObjectCreate.ts";
import { GameInputs } from "./gameInputs.ts";
import { GameCamera } from "./board/gameCamera.ts";
import { GameBoard } from "./board/gameBoard.ts";
import { BoardRender } from "./board/boardRender.ts";
import { GameMovement } from "./movement/gameMovement.ts";
import { GameSound } from "./gameSound.ts";
import { LaserLogic } from "./lasers/laserLogic.ts";
import { MoveAnimation } from "./movement/moveAnimation.ts";
import type { GameState } from "./gameTypes.ts";

/////////////////////
//CLASS STARTS HERE//
/////////////////////

export class GameScene extends Phaser.Scene {
    private board!: GameBoard;
    private view?: GameCamera;
    private render!: BoardRender;
    private movement!: GameMovement;
    private animation!: MoveAnimation;
    private laserLogic!: LaserLogic;
    private sounds!: GameSound;
    private nivel!: GameLevel;
    private motion!: PlayerMotion;
    private history: GameState[] = [];
    private saliendoDelNivel = false;
    private cargandoNivel = true;
    private animationspeed = 18;
    private lindseyspeed = this.animationspeed * 11.94;
    private playerHit = false;
    private currentMoveDirection = "";
    private ui!: GameUI;
    private preparation!: GamePrepare;
    private inputs!: GameInputs;

    ////////////////
    // GAME SCENE //
    ////////////////

    constructor() {
        super("game");
    }

    /////////////////
    // LEVEL ENTRY //
    /////////////////

    init(data: any) {
        this.nivel = new GameLevel(data);
        this.saliendoDelNivel = false;
        this.cargandoNivel = true;
    }

    ////////////////////
    //PRELOAD & CREATE//
    ////////////////////

    preload() {
        this.preparation = new GamePrepare(this, this.animationspeed);
        this.preparation.prepare();
    }

    /////////////////////
    // START THE LEVEL //
    /////////////////////

    // Builds the board and starts Lindsey's entrance.
    async create() {
        this.cargandoNivel = true;
        const nivel = this.nivel;
        this.sounds = new GameSound(this, this.preparation);
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
            nivel.activo = false;
            this.cargandoNivel = true;
            this.sounds.destroy();
        });

        this.history = [];
        this.playerHit = false;
        this.inputs = new GameInputs(
            this,
            direction => this.doMovement(direction),
            () => this.undoMove(),
            () => this.reiniciarNivel(),
            () => this.abrirMenuPausa(),
            () => this.cerrarMenuPausa(),
            direction => this.changeCoyoteDir(direction),
            () => this.motion.toggleMovenumber(),
            () => this.motion.moving,
            () => this.motion.menu,
            () => this.motion.holdBufferOpen
        );

        let level;
        if (nivel.community) {
            level = nivel.cargarLocal();
        } else {
            level = await nivel.cargarOficial(this, this.preparation.textoOpciones);
            if (!nivel.activo) return;
            if (!level) this.volver();
        }
        if (!level) return;

        const creation = new GameObjectCreate(this, level);
        this.view = undefined;
        if (creation.needsScroll) {
            this.view = new GameCamera(this, creation, () => !this.cargandoNivel && this.motion.menu === 0);
        }
        this.doUI();
        if (this.view) this.view.addingBoard = true;

        const entities = creation.create().entities;
        this.board = new GameBoard(creation, entities);
        this.laserLogic = new LaserLogic(this.board);
        this.render = new BoardRender(this, this.board, this.lindseyspeed);
        this.animation = new MoveAnimation(this, this.board, this.render, this.lindseyspeed);
        this.movement = new GameMovement(this.board, this.render, this.animation);
        this.motion = new PlayerMotion(this, this.animation, this.movement, this.sounds, this.ui);
        for (const entity of entities) {
            this.render.portals.actualizarPortal(entity);
        }
        this.resolveBoard();
        for (const entity of entities) {
            entity.visualZ = entity.z;
        }
        this.renderBoard();

        if (this.view) {
            const player = entities.find(entity => entity.type === "player");
            this.view.track(player);
        }
        this.sounds.start();
        this.cargandoNivel = false;
        if (this.playerHit) this.motion.markDead();
        this.motion.animateEntrance(nivel.community);
    }

    ///////////////////
    // GAME CONTROLS //
    ///////////////////

    private doUI() {
        // 2. send necessary functions and data to gameUI.ts
        this.ui = crearUI(this, {
            textoOpciones: this.preparation.textoOpciones,
            largeBoard: this.view !== undefined,

            obtenerNombreNivel: () => this.obtenerNombreNivel(),
            obtenerEtiquetaNivel: () => this.obtenerEtiquetaNivel(),

            hayHistorial: () => this.history.length > 0,
            obtenerEstadoMenu: () => this.cargandoNivel ? 0 : this.motion.menu,

            reproducirSonido: (nombre) => this.sounds.reproducirSonido(nombre),

            deshacer: () => this.undoMove(),
            reiniciar: () => this.reiniciarNivel(),
            pausar: () => this.abrirMenuPausa(),
            continuar: () => this.cerrarMenuPausa(),
            salir: () => this.volver(),

            tutorial: this.nivel.obtenerTutorial(this.preparation.tutoriales),
            movimientosAyuda: 0
        });
    }

    ///////////////////
    // CURRENT TITLE //
    ///////////////////

    private obtenerNombreNivel() {
        return this.nivel.obtenerNombreNivel(this.preparation.textoOpciones);
    }

    ///////////////////
    // CURRENT LABEL //
    ///////////////////

    private obtenerEtiquetaNivel() {
        return this.nivel.obtenerEtiquetaNivel(this.preparation.textoOpciones);
    }

    /////////////
    // RESTART //
    /////////////

    // Stops active sounds and reloads the level.
    private reiniciarNivel() {
        this.sounds.reproducirSonido("click");
        this.sounds.stopPushSound(true);
        this.sounds.stopDeadSound();
        reiniciarNivel(this, this.nivel);
    }

    /////////////////////
    // LEAVE THE LEVEL //
    /////////////////////

    // Returns to the scene that opened the level.
    private volver() {
        if (this.saliendoDelNivel) return;
        this.saliendoDelNivel = true;
        if (!this.cargandoNivel) this.motion.stopInput();
        const transition = this.scene.get("transition") as TransitionScene;
        transition.changeScene(this.sys.settings.key, this.nivel.escenaAnterior);
    }

    //////////////////////
    // FINISH THE LEVEL //
    //////////////////////

    // Saves progress or returns to the editor.
    private ganarNivel() {
        if (this.saliendoDelNivel) return;
        const nivel = this.nivel;
        if (nivel.idGlobalDescargado !== null) {
            this.saliendoDelNivel = true;
            registrarVictoriaDescargada(this, nivel, this.preparation.textoOpciones);
        } else if (nivel.modoTest || nivel.testeando || nivel.nivelId !== "") {
            this.volver();
        } else {
            this.saliendoDelNivel = true;
            avanzarNivel(this, nivel, () => {
                this.saliendoDelNivel = false;
                this.volver();
            });
        }
    }

    //////////
    // UNDO //
    //////////

    // Restores the last successful move.
    private undoMove() {
        if (this.motion.moving && !this.motion.coyotewindow) return;
        const state = this.history.pop();
        if (!state) return;

        this.sounds.stopPushSound(true);
        this.sounds.reproducirSonido("undo");
        this.restoreMove(state);
        this.renderBoard();
    }

    ///////////////////////
    // RESTORE THE BOARD //
    ///////////////////////

    // Cancels motion and recalculates signals silently.
    private restoreMove(state: GameState) {
        this.motion.cancel();
        const sounds = this.sounds.sonidosPreparados;
        this.sounds.sonidosPreparados = false;
        this.board.restore(state);
        this.render.restoreSprites();
        this.resolveBoard();
        this.sounds.sonidosPreparados = sounds;
    }

    ///////////
    // PAUSE //
    ///////////

    // Clears queued moves and opens the menu.
    private abrirMenuPausa() {
        if (this.motion.menu !== 0) return;
        this.sounds.reproducirSonido("click");
        this.motion.menu = 1;
        this.motion.inputBuffer = "";
        this.ui.ayudaMovimiento.setVisible(false);
        if (this.view) this.view.addingBoard = false;
        this.ui.abrirMenuPausa();
        if (this.view) this.view.addingBoard = true;
    }

    ////////////
    // RESUME //
    ////////////

    // Restores controls and any remaining hints.
    private cerrarMenuPausa() {
        if (this.motion.menu != 1) return;
        this.sounds.reproducirSonido("click");
        this.motion.menu = 0;
        this.ui.ayudaMovimiento.setVisible(this.ui.ayudaPendiente());
        this.ui.cerrarMenuPausa();
    }

    ///////////////////////
    // RESOLVE THE BOARD //
    ///////////////////////

    // Checks lasers, plates and the exit.
    private resolveBoard() {
        const light = this.laserLogic.resolve();
        this.playerHit = light.playerHit;
        this.sounds.actualizarSonidosReflejos(light.reflections);
        if (light.activated) this.sounds.reproducirSonido("receptor");
        const door = this.board.updateExit();
        if (door) {
            this.sounds.reproducirSonido(door.type === "wall" ? "puertaCerrar" : "puerta");
            this.render.animateDoor(door);
        }
        this.sounds.actualizarSonidosPlacas(this.board);
        this.render.dirty = true;
    }

    //////////////////
    // DRAW A FRAME //
    //////////////////

    // Draws motion using the previous board state.
    private renderBoard() {
        let before: GameState | undefined;
        if (this.animation.moving.length > 0) {
            before = this.history[this.history.length - 1];
        }
        this.render.draw(before, this.motion.finishing);
        this.render.lasers.syncLaserClock(this.animationspeed);
    }

    ////////////////////////////
    // EARLY DIRECTION CHANGE //
    ////////////////////////////

    // Redirects a new step unless it used a portal.
    private changeCoyoteDir(newDir: string): boolean {
        if (!this.motion.coyotewindow || !this.motion.moving || newDir === this.currentMoveDirection || this.movement.usedPortal) {
            return false;
        }
        const state = this.history.pop();
        if (!state) return false;
        this.restoreMove(state);
        this.doMovement(newDir);
        return true;
    }

    /////////////////////
    // PLAYER MOVEMENT //
    /////////////////////

    // Moves Lindsey and checks for hits or victory.
    private doMovement(direction: string) {
        const player = this.board.entities.find(entity => entity.type === "player");
        const dir = ["up", "right", "down", "left"].indexOf(direction);
        if (!player || dir < 0 || this.saliendoDelNivel || this.cargandoNivel || this.motion.moving) return;
        this.currentMoveDirection = direction;
        this.motion.dead = false;
        const state = this.board.snapshot();
        if (!this.movement.step(player, dir, this.motion.movenumber)) {
            this.motion.pushwall(player, dir);
            return;
        }
        this.history.push(state);
        if (this.movement.paradox) {
            if (this.view) this.view.addingBoard = false;
            this.motion.flashbang();
            if (this.view) this.view.addingBoard = true;
        }
        this.resolveBoard();
        this.animation.animateHeightChanges(player);
        this.sounds.reproducirSonido("paso");
        if (this.movement.usedPortal) this.sounds.reproducirSonido("portal");
        const flag = this.board.entities.find(entity => entity.type === "flag");
        if (flag && player.x === flag.x && player.y === flag.y && player.z === flag.z) {
            this.motion.animateLindseyExit(player, flag, () => this.ganarNivel());
            return;
        }
        if (player.dir !== undefined) {
            this.motion.animatePlayer(player, player.dir);
        }
        if (this.playerHit) this.motion.markDead();
        this.ui.registrarMovimiento();
    }

    ///////////////
    // GAME LOOP //
    ///////////////

    // Reads input and redraws changed frames.
    update() {
        if (this.saliendoDelNivel || this.cargandoNivel) return;
        this.motion.inputBuffer = this.inputs.doInput(this.motion.inputBuffer);
        if (this.render.dirty) {
            this.renderBoard();
        } else {
            this.render.lasers.syncLaserClock(this.animationspeed);
        }
        if (this.view) this.view.follow();
    }
}
