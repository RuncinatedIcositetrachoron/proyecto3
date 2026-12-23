// music.ts - Changes the music for each scene and regulates volume transitions.

import type Phaser from "phaser";

type Musica = {
    nombre: string;
    archivo: string;
    volumen: number;
};

const musicas: Musica[] = [
    { nombre: "mainmenu", archivo: "assets/music/mainmenumusic.ogg", volumen: 0.4 },
    { nombre: "menu", archivo: "assets/music/menumusic.ogg", volumen: 0.4 },
    { nombre: "game", archivo: "assets/music/gamemusic.ogg", volumen: 0.35 },
    { nombre: "editor", archivo: "assets/music/editormusic.ogg", volumen: 0.35 }
];

let musicaActual: HTMLAudioElement | undefined;
let nombreActual = "";
let volumenGeneral = 1;
let volumenFade = 0;
let reproduccionDeseada = false;
let numeroReproduccion = 0;
let frameFade: number | undefined;
let resolverFade: (() => void) | undefined;
let eventosPreparados = false;
let ventanaActiva = true;

//////////////////
// TRACK LOOKUP //
//////////////////

function buscarMusica(nombre: string): Musica | undefined {
    for (let i = 0; i < musicas.length; i++) {
        if (musicas[i].nombre === nombre) return musicas[i];
    }
    return undefined;
}

/////////////////////
// PLAYBACK VOLUME //
/////////////////////

// Combines track, slider and fade volumes.
function aplicarVolumen(): void {
    if (!musicaActual) return;
    const musica = buscarMusica(nombreActual);
    const base = musica ? musica.volumen : 0;
    musicaActual.volume = Math.max(0, Math.min(1, base * volumenGeneral * volumenFade));
}

///////////////////
// CANCEL A FADE //
///////////////////

// Cancels the fade and resolves its promise.
function cancelarFade(): void {
    if (frameFade !== undefined) {
        cancelAnimationFrame(frameFade);
        frameFade = undefined;
    }
    const resolver = resolverFade;
    resolverFade = undefined;
    if (resolver) resolver();
}

///////////////////////
// VOLUME TRANSITION //
///////////////////////

// Fades to the target volume.
function cambiarVolumenFade(destino: number, duracion: number): Promise<void> {
    cancelarFade();
    const inicial = volumenFade;
    if (duracion <= 0 || Math.abs(inicial - destino) < 0.001) {
        volumenFade = destino;
        aplicarVolumen();
        return Promise.resolve();
    }

    return new Promise((resolve) => {
        resolverFade = resolve;
        const inicio = performance.now();

        const actualizar = (ahora: number) => {
            const progreso = Math.max(0, Math.min(1, (ahora - inicio) / duracion));
            volumenFade = inicial + (destino - inicial) * progreso;
            aplicarVolumen();
            if (progreso >= 1) {
                frameFade = undefined;
                resolverFade = undefined;
                resolve();
            } else {
                frameFade = requestAnimationFrame(actualizar);
            }
        };
        frameFade = requestAnimationFrame(actualizar);
    });
}

////////////////////
// START PLAYBACK //
////////////////////

// Plays the track if the browser allows it.
function reproducirMusica(): void {
    if (!musicaActual || !reproduccionDeseada || !ventanaActiva || !musicaActual.paused) return;
    const audio = musicaActual;
    const reproduccion = numeroReproduccion;
    audio.play().catch((error: unknown) => {
        if (audio !== musicaActual || reproduccion !== numeroReproduccion) return;
        if (error instanceof DOMException &&
            (error.name === "NotAllowedError" || error.name === "AbortError")) return;
        reproduccionDeseada = false;
        console.warn("Could not play music:", error);
    });
}

////////////////////
// RETRY PLAYBACK //
////////////////////

// Retries playback after a key press or click.
function reintentarMusica(): void {
    if (reproduccionDeseada) reproducirMusica();
}

//////////////////
// MUSIC PLAYER //
//////////////////

// Sets up one audio player for all scenes.
function prepararMusica(): HTMLAudioElement {
    if (!musicaActual) {
        musicaActual = new Audio();
        musicaActual.preload = "metadata";
        musicaActual.loop = true;
        musicaActual.volume = 0;
    }
    if (!eventosPreparados) {
        eventosPreparados = true;
        window.addEventListener("pointerdown", reintentarMusica, true);
        window.addEventListener("keydown", reintentarMusica, true);
        window.addEventListener("blur", () => {
            ventanaActiva = false;
            if (musicaActual) musicaActual.pause();
        });
        window.addEventListener("focus", () => {
            ventanaActiva = true;
            reintentarMusica();
        });
    }
    return musicaActual;
}

/////////////////
// MUSIC SETUP //
/////////////////

export function cargarMusica(_escena: Phaser.Scene): void {
    prepararMusica();
}

//////////////////////
// SCENE SOUNDTRACK //
//////////////////////

export function musicaEscena(escena: string): string {
    switch (escena) {
        case "menu": return "mainmenu";
        case "game": return "game";
        case "editor": return "editor";
        default: return "menu";
    }
}

//////////////////
// MUSIC VOLUME //
//////////////////

// Clamps the music volume to 0–1.
export function setVolumenMusica(volumen: number): void {
    volumenGeneral = Math.max(0, Math.min(1, volumen));
    aplicarVolumen();
    if (volumenGeneral > 0 && volumenFade > 0) reproducirMusica();
}

/////////////
// FADE IN //
/////////////

// Starts or resumes the requested track.
export function fadeInMusica(
    _escena: Phaser.Scene,
    nombre: string,
    duracion: number = 500
): Promise<void> {
    const musica = buscarMusica(nombre);
    if (!musica) return Promise.resolve();

    const audio = prepararMusica();
    if (nombreActual !== nombre) {
        cancelarFade();
        numeroReproduccion++;
        audio.pause();
        nombreActual = nombre;
        volumenFade = 0;
        audio.src = musica.archivo;
        audio.load();
    } else if (audio.error) {
        numeroReproduccion++;
        audio.load();
    }

    reproduccionDeseada = true;
    aplicarVolumen();
    reproducirMusica();
    return cambiarVolumenFade(1, duracion);
}

//////////////
// FADE OUT //
//////////////

export function fadeOutMusica(
    _escena: Phaser.Scene,
    duracion: number = 500
): Promise<void> {
    if (!musicaActual || nombreActual === "") return Promise.resolve();
    return cambiarVolumenFade(0, duracion);
}

////////////////
// STOP MUSIC //
////////////////

// Stops playback and cancels any fade.
export function stopMusica(): void {
    numeroReproduccion++;
    reproduccionDeseada = false;
    cancelarFade();
    volumenFade = 0;
    nombreActual = "";
    if (musicaActual) {
        musicaActual.pause();
        musicaActual.volume = 0;
        musicaActual.removeAttribute("src");
        musicaActual.load();
    }
}

///////////////////
// CURRENT TRACK //
///////////////////

export function getMusicaActual(): string {
    return nombreActual;
}
