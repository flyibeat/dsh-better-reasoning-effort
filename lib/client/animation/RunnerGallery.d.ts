import type { SliderToggleProps } from '../SliderToggle.js';
import { type RunnerPreference } from './runners.js';
interface GalleryProps extends SliderToggleProps {
    mode: RunnerPreference;
}
/** Native radios provide a single tab stop and keyboard navigation across all twelve choices. */
export declare const RunnerGallery: import("react").NamedExoticComponent<GalleryProps>;
export {};
