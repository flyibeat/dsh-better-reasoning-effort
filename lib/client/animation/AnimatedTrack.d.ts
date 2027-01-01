import { type ReactElement } from 'react';
interface TrackProps {
    progress: number;
    dragging: boolean;
    peak: boolean;
    model?: string;
    modelName?: string;
    provider?: string;
    title?: string;
    busy?: boolean;
    error?: string | null;
    children: ReactElement;
}
/** Only the input owner selects a model or effort; the track is presentation only. */
export declare function AnimatedTrack(props: TrackProps): import("react").JSX.Element;
export {};
