import type { RunnerFamily, RunnerId } from './runners.js';
export interface RadiationFrame {
    progress: number;
    time: number;
    waveTime: number;
    particleDistance: number;
    dragAmount: number;
    family: RunnerFamily;
    chibi: boolean;
    runner?: RunnerId;
}
export declare function drawRadiation(context: CanvasRenderingContext2D, width: number, height: number, { progress, time, waveTime, particleDistance, dragAmount, family, chibi, runner }: RadiationFrame): void;
