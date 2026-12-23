// main.ts - Configures Phaser and registers the game scenes.

import Phaser from "phaser";
import "./ux-ui/style.css";
import { LoadingScene } from "./core/loadingscene.ts";
import { MenuScene } from "./menus/menuscene.ts";
import { GameScene } from "./game/gamescene.ts";
import { OptionsScene } from "./menus/optionsscene.ts";
import { CreditsScene } from "./menus/creditsscene.ts";
import { EditorScene } from "./editor/editorscene.ts";
import { LevelselectScene } from "./menus/levels/levelselectscene.ts";
import { LevelsScene } from "./menus/levels/levelsscene.ts";
import { UsuariosDemoScene } from "./menus/account/usuariosDemoScene.ts";
import { CommunityDemoScene } from "./menus/community/communityDemoScene.ts";
import { TransitionScene } from "./core/transitionScene.ts";

//////////////////
// GAME STARTUP //
//////////////////

// Waits for fonts before measuring text.
await document.fonts.ready;

Phaser.GameObjects.TextStyle.prototype.resolution = 10;

/////////////////
// GAME WINDOW //
/////////////////

// Fits the 800 × 600 canvas to the window.
const config: Phaser.Types.Core.GameConfig = {
    type: Phaser.AUTO,

    parent: "game-container",

    width: 800,
    height: 600,

    backgroundColor: "#222034",

    dom: {
        createContainer: true
    },

    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
    },

    pixelArt: true,

    scene: [
        LoadingScene,
        MenuScene,
        GameScene,
        OptionsScene,
        CreditsScene,
        EditorScene,
        LevelselectScene,
        LevelsScene,
        UsuariosDemoScene,
        CommunityDemoScene,
        TransitionScene
    ]
};

new Phaser.Game(config);
