// Types for "circle-loader/element": the <circle-loader> custom element, with every built-in variant registered.
// Importing it defines the element. Attributes: active, fullscreen, text, variant, background, speed, color,
// secondary-color, track-color, text-color, size, thickness, text-size, z-index, progress, block-input,
// preset, text-interval, delay, min-duration, nonce.
import type { LoaderBackground, LoaderSpeed, LoaderVariant } from "./core.js";
export { Loader } from "./core.js";
export type {
	LoaderBackground,
	LoaderConfig,
	LoaderDefaults,
	LoaderOptions,
	LoaderSpeed,
	LoaderStyleOptions,
	LoaderStyles,
	LoaderTarget,
	LoaderText,
	LoaderVariant,
	LoaderVariantDefinition
} from "./core.js";

/** Define the element under another name. Runs on import as "circle-loader". Does nothing without a browser or if the name is taken. */
export declare function defineElement(name?: string): void;

/** The <circle-loader> element. */
export interface CircleLoaderElement extends HTMLElement {
	/** True while the loader is shown. Same as the `active` attribute. */
	active: boolean;
}

/** A boolean attribute: present or `"true"` is on; absent or `"false"` is off. */
type BooleanAttribute = boolean | "true" | "false";

/** The attributes of <circle-loader>. Numbers can also be written as strings, as in HTML. */
export interface CircleLoaderAttributes {
	/** Shows the loader over the parent element (or the page with `fullscreen`). */
	active?: BooleanAttribute;
	/** Covers the whole page instead of the parent element. */
	fullscreen?: BooleanAttribute;
	/** Makes what is behind the overlay inert. Default on. */
	"block-input"?: BooleanAttribute;
	text?: string;
	variant?: LoaderVariant;
	background?: LoaderBackground | (string & {});
	speed?: LoaderSpeed | (string & {});
	color?: string;
	"secondary-color"?: string;
	"track-color"?: string;
	"text-color"?: string;
	size?: number | string;
	thickness?: number | string;
	"text-size"?: number | string;
	"z-index"?: number | string;
	/** 0 to 100 shows a progress bar. */
	progress?: number | string;
	preset?: string;
	"text-interval"?: number | string;
	delay?: number | string;
	"min-duration"?: number | string;
	nonce?: string;
}

declare global {
	interface HTMLElementTagNameMap {
		"circle-loader": CircleLoaderElement;
	}
}

/** The usual element props, so <circle-loader> takes them in JSX too. */
interface CircleLoaderJSXProps extends CircleLoaderAttributes {
	id?: string;
	className?: string;
	style?: unknown;
	slot?: string;
	hidden?: boolean;
	ref?: unknown;
	[attribute: `data-${string}` | `aria-${string}`]: string | number | boolean | undefined;
}

// JSX (React 18.3+ and 19): <circle-loader active="true" variant="dots" /> type-checks.
// Self-contained on purpose: it names nothing from React's types, so projects without React still compile.
declare module "react" {
	namespace JSX {
		interface IntrinsicElements {
			"circle-loader": CircleLoaderJSXProps;
		}
	}
}
