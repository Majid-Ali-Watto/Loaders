// Compiled by test/types.test.js against the built package, in every module resolution mode. Not run, only type-checked.
import { Loader } from "circle-loader";
import type { LoaderOptions, LoaderInline, LoaderProgressStyle, LoaderVariant, LoaderVariantDefinition, LoaderStyleOptions } from "circle-loader";
import { Loader as AllLoader } from "circle-loader/all";
import { dots, arc, allVariants } from "circle-loader/variants";
import { Loader as ElLoader, defineElement } from "circle-loader/element";
import { Loader as CoreLoader } from "circle-loader/core";

const style: LoaderProgressStyle = "ring-only";
const options: LoaderOptions = {
	variant: dots, text: ["a", "b"], progress: 40, progressStyle: style, progressFormat: (v) => `${v}%`,
	content: () => document.createElement("img"), fade: 150, onCancel: () => {}, cancelText: "Stop", size: "3rem", target: "#box"
};
Loader.start("Saving", options);
Loader.start({ variant: "ring" }, "Saving");
Loader.progress(10);
Loader.setStyle({ progressStyle: null, color: "red" } satisfies LoaderStyleOptions);
Loader.configure({ variant: "arc", presets: { save: { variant: "dots" } } });
const spinner: LoaderInline | null = Loader.inline({ variant: "dots" });
spinner?.update("x").progress(5).setStyle({ size: 12 }).el.classList.add("a");
const v: LoaderVariant = "orbit";
const def: LoaderVariantDefinition = arc;
const result: Promise<number> = AllLoader.wrap(async () => 1, "x");
void [v, def, result, allVariants.length, ElLoader, CoreLoader, defineElement];

// @ts-expect-error not a progress style
Loader.start({ progressStyle: "square" });
// @ts-expect-error progress is a number
Loader.progress("10");
// @ts-expect-error unknown option
Loader.start({ colour: "red" });
const el = document.querySelector("circle-loader"); // typed through HTMLElementTagNameMap
el?.active;
const made = document.createElement("circle-loader");
made.active = true;
