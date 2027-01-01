import type { RunnerFamily, RunnerId } from './runners.js';
export interface TrackState {
    progress: number;
    dragging: boolean;
    family: RunnerFamily;
    runner?: RunnerId;
    scale: number;
}
/** Bind one visible track. Only resize handlers measure layout, never the frame loop. */
export declare function animateTrack(canvas: HTMLCanvasElement, overlay: HTMLCanvasElement | null, state: {
    current: TrackState;
}): {
    redraw: () => void;
    dispose: () => void;
} | undefined;
