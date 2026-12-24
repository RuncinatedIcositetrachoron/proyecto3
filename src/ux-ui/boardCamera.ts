// boardCamera.ts - Pans and zooms the board independently of the interface.

import Phaser from "phaser";

export const MIN_TILE_PIXELS = 16;

export class BoardCamera {
  protected camera: Phaser.Cameras.Scene2D.Camera;
  protected toolbar?: Phaser.Geom.Rectangle;
  private hud: Phaser.Cameras.Scene2D.Camera;
  readonly bounds = new Phaser.Geom.Rectangle();
  private margin: number;
  tileSize = 1;
  private left = 0;
  private bottom = 0;
  private centerX = 0;
  private centerY = 0;
  private pointerId = -1;
  private lastX = 0;
  private lastY = 0;
  dragMoved = false;
  addingBoard = false;
  fitZoom = 1;
  readonly maxZoom = 2.5;
  onZoom?: () => void;

  //////////////////
  // CAMERA SETUP //
  //////////////////

  // The fixed camera handles buttons and pointer coordinates.
  constructor(scene: Phaser.Scene, x: number, y: number, width: number, height: number, margin: number) {
    this.margin = margin;
    this.camera = scene.cameras.main;
    this.camera.setViewport(x, y, width, height);
    this.camera.inputEnabled = false;
    this.camera.ignore(scene.children.list);
    this.hud = scene.cameras.add();

    const onAdd = (object: Phaser.GameObjects.GameObject) => {
      if (this.addingBoard) this.onBoard(object);
      else object.cameraFilter = this.camera.id;
    };
    scene.events.on(Phaser.Scenes.Events.ADDED_TO_SCENE, onAdd);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.events.off(Phaser.Scenes.Events.ADDED_TO_SCENE, onAdd);
    });
  }

  onBoard(object: Phaser.GameObjects.GameObject) {
    object.cameraFilter = this.hud.id;
  }

  get zoom() {
    return this.camera.zoom;
  }

  get minZoom() {
    return Math.max(this.fitZoom, MIN_TILE_PIXELS / this.tileSize);
  }

  private get tilePixels() {
    return this.tileSize * this.zoom;
  }

  get dragging() {
    return this.pointerId !== -1;
  }

  contains(x: number, y: number) {
    const camera = this.camera;
    if (x < camera.x || y < camera.y) return false;
    return x < camera.x + camera.width && y < camera.y + camera.height;
  }

  ////////////////////////
  // SCREEN COORDINATES //
  ////////////////////////

  world(x: number, y: number) {
    return {
      x: this.bounds.left + (x - this.left) * this.tileSize / this.tilePixels,
      y: this.bounds.bottom + (y - this.bottom) * this.tileSize / this.tilePixels
    };
  }

  screen(x: number, y: number) {
    return {
      x: this.left + (x - this.bounds.left) * this.tilePixels / this.tileSize,
      y: this.bottom + (y - this.bounds.bottom) * this.tilePixels / this.tileSize
    };
  }

  //////////////////
  // BOARD BOUNDS //
  //////////////////

  setBoard(x: number, y: number, width: number, height: number, tileSize: number) {
    this.bounds.setTo(x, y, width, height);
    this.tileSize = tileSize;
    const columns = width / tileSize;
    const rows = height / tileSize;
    const cellWidth = (this.camera.width - this.margin) / columns;
    const cellHeight = (this.camera.height - this.margin) / rows;
    let pixels = Math.floor(Math.min(tileSize, cellWidth, cellHeight));
    if (this.toolbar) {
      const above = (this.toolbar.top - this.camera.y - this.margin) / rows;
      const beside = 2 * (this.toolbar.left - this.camera.centerX) / columns;
      pixels = Math.min(pixels, Math.floor(Math.max(above, beside)));
    }
    this.fitZoom = pixels / tileSize;
    this.camera.setZoom(this.minZoom);
    this.center(this.bounds.centerX, this.bounds.centerY);
    this.onZoom?.();
  }

  // Centers a short axis and limits scrolling on a long one.
  center(x: number, y: number) {
    const board = this.bounds;
    const halfWidth = (this.camera.width / 2 - this.margin) / this.zoom;
    const halfHeight = (this.camera.height / 2 - this.margin) / this.zoom;
    const limitX = Math.min(halfWidth, board.width / 2);
    const limitY = Math.min(halfHeight, board.height / 2);

    if (this.zoom === this.fitZoom) {
      x = board.centerX;
      y = board.centerY;
    }
    let bottom = board.bottom - limitY;
    if (this.toolbar && this.camera.centerX + board.width * this.zoom / 2 > this.toolbar.left) {
      const space = this.toolbar.top - this.camera.centerY - this.margin / 2;
      const above = board.bottom - space / this.zoom;
      bottom = Math.max(bottom, above);
      if (this.zoom === this.fitZoom) y = Math.max(y, above);
    }
    this.centerX = Phaser.Math.Clamp(x, board.left + limitX, board.right - limitX);
    this.centerY = Phaser.Math.Clamp(y, board.top + limitY, bottom);
    this.alignGrid();
  }

  // The game adds half a tile above the board, so align from the bottom.
  private alignGrid() {
    const camera = this.camera;
    this.left = camera.centerX + (this.bounds.left - this.centerX) * this.zoom;
    this.bottom = camera.centerY + (this.bounds.bottom - this.centerY) * this.zoom;
    if (this.zoom < 1) {
      this.left = Math.round(this.left);
      this.bottom = Math.round(this.bottom);
    }
    const center = this.world(camera.centerX, camera.centerY);
    camera.centerOn(center.x, center.y);
  }

  fit() {
    this.zoomAt(this.minZoom);
  }

  centerTile(column: number, row: number) {
    const rows = Math.floor(this.bounds.height / this.tileSize);
    const x = this.bounds.left + (column + 0.5) * this.tileSize;
    const y = this.bounds.bottom - (rows - row - 0.5) * this.tileSize;
    this.center(x, y);
  }

  //////////////////
  // POINTER ZOOM //
  //////////////////

  // Keeps the tile under the cursor in place.
  zoomAt(zoom: number, x = this.camera.centerX, y = this.camera.centerY) {
    const next = Phaser.Math.Clamp(zoom, this.minZoom, this.maxZoom);
    if (next === this.zoom) return;
    const before = this.world(x, y);
    this.camera.setZoom(next);
    const centerX = before.x + (this.camera.centerX - x) / this.zoom;
    const centerY = before.y + (this.camera.centerY - y) / this.zoom;
    this.center(centerX, centerY);
    this.onZoom?.();
  }

  // Below the default zoom, move between even tile sizes.
  zoomStep(direction: number, x?: number, y?: number) {
    if (this.zoom > 1 || (this.zoom === 1 && direction > 0)) {
      this.zoomAt(this.zoom + Math.sign(direction) / 8, x, y);
      return;
    }
    let next = Math.ceil(this.tilePixels / 2) - 1;
    if (direction > 0) next = Math.floor(this.tilePixels / 2) + 1;
    this.zoomAt(next * 2 / this.tileSize, x, y);
  }

  //////////////////
  // DRAG TO MOVE //
  //////////////////

  startDrag(pointer: Phaser.Input.Pointer) {
    this.pointerId = pointer.id;
    this.dragMoved = false;
    this.lastX = pointer.x;
    this.lastY = pointer.y;
  }

  drag(pointer: Phaser.Input.Pointer, threshold = 0) {
    if (pointer.id !== this.pointerId) return;
    const dx = this.lastX - pointer.x;
    const dy = this.lastY - pointer.y;
    if (!this.dragMoved && Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;
    this.dragMoved = true;
    this.pan(dx, dy);
    this.lastX = pointer.x;
    this.lastY = pointer.y;
  }

  stopDrag() {
    this.pointerId = -1;
  }

  pan(dx: number, dy: number) {
    this.center(this.centerX + dx / this.zoom, this.centerY + dy / this.zoom);
  }
}
