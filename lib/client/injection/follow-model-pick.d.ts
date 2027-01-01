import type { ModelDirectoryLike } from '../types.js';
export declare function followModelPick(menu: HTMLElement, directory: ModelDirectoryLike, stillCurrent: () => boolean, openSlider: (trigger: HTMLButtonElement) => void): (afterClose?: boolean) => void;
