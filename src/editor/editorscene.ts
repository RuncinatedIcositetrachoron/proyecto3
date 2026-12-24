// editorscene.ts - Coordinates the editor board, tools and controls.

import Phaser from "phaser";
import type { BoardCamera } from "../ux-ui/boardCamera.ts";
import { DEFAULT_COLUMNS, DEFAULT_ROWS } from "../levels/boardSize.ts";
import { HOLE } from "../game/board/terrain.ts";
import { COLORES } from "../ux-ui/colores.ts";
import { GamePrepare } from "../game/gamePrepare.ts";
import type { EstadoEditor, TransformacionSeleccion } from "./editorTypes.ts";
import { panelMargin, toolsWidth, textosEditor, formasPared, relieves, variantesTiles } from "./editorConfig.ts";
import { iniciarEditor, actualizarEditor, crearEditor } from "./editorSetup.ts";
import { getEditorState, restoreEditorState } from "./editorHistory.ts";
import { solicitarSalida, guardarNivelActual, nivelValido, testearNivel } from "./editorLevel.ts";
import { actualizarInterfaz } from "./ui/editorUI.ts";

export class EditorScene extends Phaser.Scene {
  textoOpciones = textosEditor();
  nivelId: string | null = null;

  // GRID AND PANEL DIMENSIONS
  columns = DEFAULT_COLUMNS;
  rows = DEFAULT_ROWS;
  cellsize = 28;
  view!: BoardCamera;
  sizeText!: Phaser.GameObjects.Text;
  darkLayer?: number[][];
  boardDirty = true;
  tileGraphicSize = 16;
  tileScale = this.cellsize / this.tileGraphicSize;
  board_offset_x = 40;
  board_offset_y = 104;
  board_width = this.columns * this.cellsize;
  board_height = this.rows * this.cellsize;

  margenPanel = panelMargin;
  arribaPaneles = 88;
  anchoPanelHerramientas = toolsWidth;
  altoPanelHotbar = 68;
  separacionHotbar = 12;
  anchoPanelTablero = 0;
  yHotbar = 0;

  // SAVE STATUS AND EXIT DIALOG
  estadoGuardado: EstadoEditor | null = null;
  popupSalida: Phaser.GameObjects.GameObject | null = null;
  bloquearMouseHastaSoltar = false;
  puedeGuardarAnterior = false;
  nivelValidoAnterior = false;

  // SELECTION DRAG AND PIVOT
  arrastrandoSeleccion = false;
  posibleArrastreSeleccion = false;
  arrastreInicioX = -1;
  arrastreInicioY = -1;
  arrastreOffsetX = 0;
  arrastreOffsetY = 0;
  transformacionesArrastre: TransformacionSeleccion[] = [];
  centroSeleccion: { x: number; y: number } | null = null;
  centroAntesArrastre: { x: number; y: number } | null = null;
  controlesSeleccion: Phaser.GameObjects.Container | null = null;
  botonesTransformacion: Phaser.GameObjects.Rectangle[] = [];
  controlSeleccionPulsado: number | null = null;
  punteroArrastre: number | null = null;

  // TOOL AND TILE CODES
  tileInvisible = 1;
  sinHerramienta = -1;
  selectTool = 100;
  pasteTool = 101;
  linkTool = 103;
  tilesSinPortal: number[] = [2, 5, 6, 7, 8];
  tileJugador = 66;
  tileBandera = 68;
  tileSalidaArriba = 69;
  formaSalida: number[][] = [
    [0, 0, this.tileBandera],
    [0, -1, this.tileSalidaArriba]
  ];
  tilePlaca = 2;

  // FLOOR AND WALL PREVIEWS
  capaPiso!: Phaser.Tilemaps.TilemapLayer;
  vistaTerrenoPegado: number[] = [];
  casillasBorradas: boolean[] = [];
  colorLinkEmisor = COLORES.amarillo;
  colorLinkPortales = COLORES.verde;
  colorLinkPlaca = COLORES.violeta;

  formasPared = formasPared;

  hoverGrupo: Phaser.GameObjects.Image[] = [];
  ocultasGrupo: Phaser.Tilemaps.Tile[] = [];

  relieves = relieves;

  // DEVICE CONNECTIONS
  links: number[][] = [];
  textoLink: Phaser.GameObjects.Text | null = null;
  ayudaLink: Phaser.GameObjects.Text | null = null;
  bordeTooltipLink: Phaser.GameObjects.Rectangle | null = null;
  linkInicioX = -1;
  linkInicioY = -1;
  linkSeArrastro = false;
  ultimoClickLinkX = -1;
  ultimoClickLinkY = -1;
  tiempoUltimoClickLink = 0;
  graficosLinks!: Phaser.GameObjects.Graphics;
  graficosNotLinks!: Phaser.GameObjects.Graphics;
  graficosLinkTemporal!: Phaser.GameObjects.Graphics;
  botonLink!: Phaser.GameObjects.Rectangle;

  // PORTAL DIRECTIONS
  portalTool = 102;
  portalArriba = 50;
  portalAbajo = 51;
  portalIzquierda = 53;
  portalDerecha = 55;

  // UNDO AND REDO
  undoHistory: EstadoEditor[] = [];
  redoHistory: EstadoEditor[] = [];

  lastState: EstadoEditor = {
    tablero: [],
    portales: [],
    links: []
  };

  // BUTTONS AND STATUS LABELS
  botonSeleccionar!: Phaser.GameObjects.Rectangle;
  botonDeseleccionar!: Phaser.GameObjects.Rectangle;
  botonPegar!: Phaser.GameObjects.Rectangle;
  botonBorrar!: Phaser.GameObjects.Rectangle;
  botonCopiar!: Phaser.GameObjects.Rectangle;
  botonRedo!: Phaser.GameObjects.Rectangle;
  botonUndo!: Phaser.GameObjects.Rectangle;
  botonPortal!: Phaser.GameObjects.Rectangle;
  botonGuardar!: Phaser.GameObjects.Rectangle;
  botonVolver!: Phaser.GameObjects.Rectangle;

  botonesInterfaz: Phaser.GameObjects.Rectangle[] = [];
  botonTest: Phaser.GameObjects.Rectangle | null = null;
  textoEstado: Phaser.GameObjects.Text | null = null;
  textoTile: Phaser.GameObjects.Text | null = null;
  bordeTooltipTile: Phaser.GameObjects.Rectangle | null = null;
  zonaTooltipTile: Phaser.GameObjects.Rectangle | null = null;

  // LAYER SPRITES AND TOOLBAR ICONS
  imagenesProfundidad: Phaser.GameObjects.Image[][] = [];
  spritesPortales: Phaser.GameObjects.Sprite[][] = [];
  hoverPortal: Phaser.GameObjects.Sprite | null = null;

  imagenesHotbar: Phaser.GameObjects.Image[] = [];
  objetosSubHotbar: Phaser.GameObjects.GameObject[] = [];
  subHotbarAbierta = -1;

  //CUSTOMIZAR HOTBAR

  tilesHotbar = [37, 3, 11, 27, 41, 66, 2, 17, 21, HOLE];

  variantesTiles = variantesTiles;

  casillasHotbar: Phaser.GameObjects.Rectangle[] = [];

  // CLIPBOARD AND PASTE PREVIEW
  seleccionCopiada: number[][] = [];
  linksTerrenoCopiados: number[][] = [];
  portapapelesArrastre: number[][] | null = null;
  portalesCopiados: number[][] = [];
  portapapelesPortalesArrastre: number[][] | null = null;
  vistaPegado!: Phaser.GameObjects.Rectangle;
  tilesOcultasVistaPegado: Phaser.Tilemaps.Tile[] = [];
  portalesOcultosVistaPegado: Phaser.Tilemaps.Tile[] = [];
  placasOcultasVistaPegado: Phaser.Tilemaps.Tile[] = [];

  // POINTER AND HOVER STATE
  mouseX = -1;
  mouseY = -1;
  hoverCell!: Phaser.GameObjects.Rectangle;
  hoverTile!: Phaser.GameObjects.Image;
  tileOcultaHover: Phaser.Tilemaps.Tile | null = null;
  portalOcultoHover: Phaser.Tilemaps.Tile | null = null;

  // SELECTION BOUNDS
  haySeleccion = false;
  seleccionando = false;
  seleccionInicioX = -1;
  seleccionInicioY = -1;
  rectanguloSeleccion!: Phaser.GameObjects.Rectangle;

  seleccionIzquierda = -1;
  seleccionDerecha = -1;
  seleccionArriba = -1;
  seleccionAbajo = -1;

  // TILEMAP LAYERS
  mapa!: Phaser.Tilemaps.Tilemap;
  tablero!: Phaser.Tilemaps.TilemapLayer;
  capaPlacas!: Phaser.Tilemaps.TilemapLayer;
  capaVistaPlacasPegado!: Phaser.Tilemaps.TilemapLayer;
  capaPortales!: Phaser.Tilemaps.TilemapLayer;
  capaVistaPegado!: Phaser.Tilemaps.TilemapLayer;
  capaVistaPortalesPegado!: Phaser.Tilemaps.TilemapLayer;
  capaRelieve: Phaser.Tilemaps.TilemapLayer | null = null;
  capaRelievePegado: Phaser.Tilemaps.TilemapLayer | null = null;
  capaRelievePortales: Phaser.Tilemaps.TilemapLayer | null = null;
  capaRelievePortalesPegado: Phaser.Tilemaps.TilemapLayer | null = null;

  herramienta = 1;

  clickEnHotbar = false;

  //////////////////
  // EDITOR SCENE //
  //////////////////

  constructor() {
    super("editor");
  }

  //////////////////
  // OPEN A LEVEL //
  //////////////////

  init(data: { nivelId?: string } = {}) {
    iniciarEditor(this, data);
  }

  ///////////////////
  // EDITOR ASSETS //
  ///////////////////

  // Loads tiles, portals and transform icons.
  preload() {
    const preparation = new GamePrepare(this);
    preparation.prepareEditor();
    this.load.spritesheet("iconosTransformacion", "./assets/iconos-transformacion.png", {
      frameWidth: 20,
      frameHeight: 20
    });
  }

  //////////////////////
  // BUILD THE EDITOR //
  //////////////////////

  create() {
    crearEditor(this);
  }

  /////////////////
  // EDITOR LOOP //
  /////////////////

  update() {
    actualizarEditor(this);
  }

  /////////////////
  // BACK BUTTON //
  /////////////////

  solicitarSalida(): void {
    solicitarSalida(this);
  }

  /////////////////
  // TEST BUTTON //
  /////////////////

  testearNivel(): void {
    testearNivel(this);
  }

  /////////////////
  // SAVE BUTTON //
  /////////////////

  guardarNivelActual(): Promise<void> {
    return guardarNivelActual(this);
  }

  //////////////////////
  // REFRESH CONTROLS //
  //////////////////////

  actualizarInterfaz(): void {
    actualizarInterfaz(this);
  }

  /////////////////////
  // CHECK THE LEVEL //
  /////////////////////

  nivelValido(): boolean {
    return nivelValido(this);
  }

  ///////////////////////
  // CAPTURE THE LEVEL //
  ///////////////////////

  getEditorState(): EstadoEditor {
    return getEditorState(this);
  }

  //////////////////////
  // APPLY A SNAPSHOT //
  //////////////////////

  restoreEditorState(state: EstadoEditor): void {
    restoreEditorState(this, state);
  }
}
