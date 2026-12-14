// zIndex, progress, blockInput, nonce and state shared between two copies of the package (full bundle, jsdom).
const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { JSDOM } = require("jsdom");

const dom = new JSDOM("<!doctype html><html><head></head><body><button id='btn'>Go</button><div id='box'><input id='field'></div><aside inert id='own'></aside></body></html>");
global.window = dom.window;
global.document = dom.window.document;

const { Loader } = require("../dist/all.js");

const overlay = () => document.querySelector(".loading-overlay");
const quiet = (fn) => {
	const warn = console.warn;
	const warnings = [];
	console.warn = (m) => warnings.push(m);
	try {
		fn();
	} finally {
		console.warn = warn;
	}
	return warnings;
};

beforeEach(() => {
	Loader.forceClose();
	Loader.configure(null);
});

test("zIndex sets the z-index variable and setStyle can change it", () => {
	Loader.start({ zIndex: 5000 });
	assert.equal(overlay().style.getPropertyValue("--circle-loader-z-index"), "5000");
	Loader.setStyle({ zIndex: null });
	assert.equal(overlay().style.getPropertyValue("--circle-loader-z-index"), "");
	assert.match(document.getElementById("circle-loader-core").textContent, /z-index:var\(--circle-loader-z-index,1000\)/);
});

test("progress shows a progressbar, updates, clamps and hides", () => {
	Loader.start();
	assert.equal(document.querySelector(".loading-progress"), null);
	Loader.progress(42.4);
	const bar = document.querySelector(".loading-progress");
	assert.equal(bar.getAttribute("role"), "progressbar");
	assert.equal(bar.getAttribute("aria-valuenow"), "42");
	assert.equal(bar.textContent, "42%");
	assert.equal(overlay().style.getPropertyValue("--circle-loader-progress"), "42.4");
	Loader.progress(150);
	assert.equal(bar.textContent, "100%");
	Loader.progress(null);
	assert.equal(document.querySelector(".loading-progress"), null);
	assert.equal(overlay().style.getPropertyValue("--circle-loader-progress"), "");
	Loader.close();

	Loader.start({ progress: 10 });
	assert.equal(document.querySelector(".loading-progress").textContent, "10%");
	const warnings = quiet(() => Loader.progress("abc"));
	assert.match(warnings[0], /Invalid progress/);
	assert.equal(document.querySelector(".loading-progress"), null);
});

test("progressStyle inside puts the percentage on top of the spinner, in a stage", () => {
	Loader.start({ progress: 30, progressStyle: "inside", variant: "dots" });
	const stage = overlay().querySelector(".loading-stage");
	assert.ok(stage && !stage.classList.contains("loading-stage--ring"));
	assert.equal(overlay().firstElementChild, stage); // the stage takes the spinner's place
	assert.ok(stage.querySelector(".loading-spinner--dots"));
	const label = stage.querySelector(".loading-progress-inside");
	assert.equal(label.textContent, "30%");
	assert.equal(label.getAttribute("role"), "progressbar");
	assert.equal(label.getAttribute("aria-valuenow"), "30");
	assert.equal(document.querySelector(".loading-progress"), null); // no bar
	Loader.progress(75.4);
	assert.equal(label.textContent, "75%");
	assert.equal(overlay().style.getPropertyValue("--circle-loader-progress"), "75.4");
	Loader.setStyle({ variant: "ring" }); // swapping the spinner keeps it in the stage
	assert.ok(stage.querySelector(".loading-spinner--ring"));
	assert.equal(stage.querySelectorAll(".loading-spinner").length, 1);
	Loader.progress(null); // hiding the progress takes the stage away too
	assert.equal(overlay().querySelector(".loading-stage"), null);
	assert.equal(overlay().firstElementChild.className, "loading-spinner loading-spinner--ring");
});

test("progressStyle ring adds the ring class, and setStyle switches between bar, inside and ring", () => {
	Loader.start({ progress: 20, progressStyle: "ring" });
	assert.ok(overlay().querySelector(".loading-stage--ring .loading-progress-inside"));
	Loader.setStyle({ progressStyle: "bar" });
	assert.equal(overlay().querySelector(".loading-stage"), null);
	assert.equal(document.querySelector(".loading-progress-label").textContent, "20%");
	Loader.setStyle({ progressStyle: "inside" });
	assert.equal(document.querySelector(".loading-progress"), null);
	assert.equal(document.querySelector(".loading-progress-inside").textContent, "20%");
	Loader.setStyle({ progressStyle: null }); // back to the default, a bar
	assert.equal(overlay().querySelector(".loading-stage"), null);
	assert.ok(document.querySelector(".loading-progress"));
	assert.equal(overlay().querySelectorAll(".loading-spinner").length, 1);
});

test("an invalid progressStyle warns once and falls back to the bar", () => {
	const warnings = quiet(() => {
		Loader.start({ progress: 5, progressStyle: "square" });
		Loader.progress(6);
		Loader.progress(7);
	});
	assert.equal(warnings.length, 1);
	assert.match(warnings[0], /Invalid progressStyle/);
	assert.ok(document.querySelector(".loading-progress"));
});

test("progressFormat sets the label text and aria-valuetext, and a throwing format falls back", () => {
	Loader.start({ progress: 50, progressStyle: "inside", progressFormat: (v) => v * 2 + " MB" });
	const label = document.querySelector(".loading-progress-inside");
	assert.equal(label.textContent, "100 MB");
	assert.equal(label.getAttribute("aria-valuetext"), "100 MB");
	Loader.setStyle({ progressFormat: (v) => v + " of 100" });
	assert.equal(label.textContent, "50 of 100");
	const warnings = quiet(() => Loader.setStyle({ progressFormat: () => { throw new Error("boom"); } }));
	assert.match(warnings[0], /progressFormat threw: boom/);
	assert.equal(label.textContent, "50%");
	Loader.setStyle({ progressFormat: null }); // no format: the plain percentage, no valuetext
	assert.equal(label.getAttribute("aria-valuetext"), null);
});

test("progress styles work inside a target and are removed with the loader", () => {
	Loader.start({ target: "#box", progress: 10, progressStyle: "ring" });
	assert.ok(document.querySelector("#box .loading-stage--ring"));
	Loader.forceClose();
	assert.equal(document.querySelector(".loading-stage"), null);
});

test("progressStyle ring-only hides the spinner behind the ring and still shows the percentage", () => {
	Loader.start({ progress: 40, progressStyle: "ring-only" });
	const stage = overlay().querySelector(".loading-stage");
	assert.ok(stage.classList.contains("loading-stage--ring") && stage.classList.contains("loading-stage--solo"));
	assert.equal(stage.querySelector(".loading-progress-inside").textContent, "40%");
	Loader.setStyle({ progressStyle: "ring" });
	assert.ok(!overlay().querySelector(".loading-stage").classList.contains("loading-stage--solo"));
});

test("content sits in the middle of the spinner, with or without progress", () => {
	Loader.start({ content: "GO", variant: "dots" });
	const stage = overlay().querySelector(".loading-stage");
	assert.equal(stage.querySelector(".loading-content").textContent, "GO");
	assert.ok(stage.querySelector(".loading-spinner--dots"));
	Loader.progress(50); // a bar under the text: the stage stays for the content
	assert.ok(overlay().querySelector(".loading-progress"));
	assert.equal(overlay().querySelectorAll(".loading-stage").length, 1);
	assert.equal(overlay().querySelectorAll(".loading-content").length, 1);
	Loader.setStyle({ progressStyle: "ring" });
	assert.equal(overlay().querySelectorAll(".loading-stage").length, 1);
	assert.ok(overlay().querySelector(".loading-stage--ring .loading-content"));
	assert.equal(overlay().querySelector(".loading-stage .loading-content").textContent, "GO");
	Loader.progress(null);
	assert.ok(overlay().querySelector(".loading-stage .loading-content")); // content keeps its stage
	Loader.forceClose();

	const img = document.createElement("img");
	Loader.start({ content: () => img });
	assert.equal(overlay().querySelector(".loading-content").firstChild, img);
	Loader.forceClose();
	const warnings = quiet(() => Loader.start({ content: () => { throw new Error("nope"); } }));
	assert.match(warnings[0], /content threw: nope/);
	assert.equal(overlay().querySelector(".loading-stage"), null);
});

test("fade keeps the overlay for the fade-out, and forceClose skips it", async () => {
	Loader.start({ fade: 30, target: "#box" });
	assert.ok(overlay().classList.contains("loading-overlay--fade"));
	assert.equal(overlay().style.getPropertyValue("--circle-loader-fade"), "30ms");
	Loader.close("#box");
	assert.ok(overlay().classList.contains("loading-overlay--out")); // still there, fading
	assert.equal(Loader.isActive("#box"), false);
	await new Promise((resolve) => setTimeout(resolve, 80));
	assert.equal(overlay(), null);
	Loader.start({ fade: 5000 });
	Loader.forceClose();
	assert.equal(overlay(), null);
});

test("without fade nothing changes: no class, removed at once", () => {
	Loader.start();
	assert.ok(!overlay().classList.contains("loading-overlay--fade"));
	Loader.close();
	assert.equal(overlay(), null);
});

test("onCancel adds a Cancel button and the Escape key; cancelling closes whatever the count", () => {
	let cancelled = 0;
	Loader.start({ onCancel: () => cancelled++, cancelText: "Stop" });
	Loader.start();
	const button = overlay().querySelector(".loading-cancel");
	assert.equal(button.textContent, "Stop");
	button.click();
	assert.equal(cancelled, 1);
	assert.equal(overlay(), null);
	assert.equal(Loader.isActive(), false);

	Loader.start({ onCancel: () => cancelled++ });
	assert.equal(overlay().querySelector(".loading-cancel").textContent, "Cancel");
	document.dispatchEvent(new window.KeyboardEvent("keydown", { key: "a" }));
	assert.ok(overlay());
	document.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape" }));
	assert.equal(cancelled, 2);
	assert.equal(overlay(), null);
	document.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape" })); // the listener is gone
	assert.equal(cancelled, 2);
});

test("Escape cancels only the loader opened last", () => {
	const cancelled = [];
	Loader.start({ onCancel: () => cancelled.push("page") });
	Loader.start({ target: "#box", onCancel: () => cancelled.push("box") });
	document.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape" }));
	assert.deepEqual(cancelled, ["box"]);
	assert.ok(Loader.isActive());
	document.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape" }));
	assert.deepEqual(cancelled, ["box", "page"]);
});

test("a loader without onCancel has no button and ignores Escape", () => {
	Loader.start();
	assert.equal(overlay().querySelector(".loading-cancel"), null);
	document.dispatchEvent(new window.KeyboardEvent("keydown", { key: "Escape" }));
	assert.ok(overlay());
});

test("Loader.inline gives a spinner for a button: no overlay, no blocking, own options", () => {
	Loader.configure({ size: 90, text: "Configured", variant: "ring", color: "#10b981" });
	const spinner = Loader.inline({ variant: "dots" });
	document.body.appendChild(spinner.el);
	assert.ok(spinner.el.classList.contains("loading-inline"));
	assert.ok(spinner.el.querySelector(".loading-spinner--dots"));
	assert.equal(spinner.el.style.getPropertyValue("--circle-loader-size"), "20px"); // not the configured 90
	assert.equal(spinner.el.style.getPropertyValue("--circle-loader-color"), "#10b981"); // other defaults apply
	assert.equal(spinner.el.querySelector(".loading-inline-text"), null); // the configured text is for the overlay
	assert.equal(overlay(), null);
	assert.equal(document.getElementById("btn").hasAttribute("inert"), false);
	assert.equal(Loader.isActive(), false);
	assert.ok(document.getElementById("circle-loader-core"));

	spinner.update("Saving").progress(25);
	assert.equal(spinner.el.querySelector(".loading-inline-text").textContent, "Saving");
	assert.equal(spinner.el.querySelector(".loading-progress-inside").textContent, "25%"); // inside by default
	spinner.setStyle({ variant: "pulse", size: 32, progressStyle: "ring" });
	assert.ok(spinner.el.querySelector(".loading-spinner--pulse"));
	assert.ok(spinner.el.querySelector(".loading-stage--ring"));
	assert.equal(spinner.el.style.getPropertyValue("--circle-loader-size"), "32px");
	spinner.update(null).progress(null);
	assert.equal(spinner.el.querySelector(".loading-inline-text"), null);
	assert.equal(spinner.el.querySelector(".loading-stage"), null);
	spinner.remove();
	assert.equal(spinner.el.isConnected, false);
});

test("Loader.inline takes a preset and content, and warns about options it can't change", () => {
	Loader.configure({ presets: { tiny: { size: 14, color: "red" } } });
	const spinner = Loader.inline({ preset: "tiny", content: "!" });
	assert.equal(spinner.el.style.getPropertyValue("--circle-loader-size"), "14px");
	assert.equal(spinner.el.querySelector(".loading-content").textContent, "!");
	const warnings = quiet(() => spinner.setStyle({ delay: 5 }));
	assert.match(warnings[0], /can't change "delay"/);
	assert.doesNotThrow(() => Loader.inline());
});

test("progress skips changes too small to see, and ignores missing loaders", () => {
	Loader.start({ progress: 10 });
	const label = document.querySelector(".loading-progress-label");
	let writes = 0;
	const observer = new window.MutationObserver((records) => (writes += records.length));
	observer.observe(overlay(), { attributes: true, childList: true, subtree: true, characterData: true });
	Loader.progress(10.01); // rounds to 10.0: nothing changes
	Loader.progress(10);
	assert.equal(observer.takeRecords().length + writes, 0);
	Loader.progress(10.4); // the bar moves, the label stays "10%"
	const records = observer.takeRecords();
	assert.ok(records.every((r) => r.target === overlay() && r.attributeName === "style"));
	assert.equal(label.textContent, "10%");
	observer.disconnect();
	assert.doesNotThrow(() => Loader.progress(50, "#nothing-here-" + Date.now()));
});

test("blockInput makes the content behind the overlay inert, then restores it", () => {
	const btn = document.getElementById("btn");
	btn.focus();
	Loader.start();
	assert.ok(btn.hasAttribute("inert"));
	assert.ok(document.getElementById("box").hasAttribute("inert"));
	assert.ok(!overlay().hasAttribute("inert"));
	assert.notEqual(document.activeElement, btn);
	Loader.close();
	assert.ok(!btn.hasAttribute("inert"));
	assert.ok(!document.getElementById("box").hasAttribute("inert"));
	assert.ok(document.getElementById("own").hasAttribute("inert")); // the page's own inert is kept
	assert.equal(document.activeElement, btn); // focus goes back
});

test("blockInput inside a target blocks only the target's content", () => {
	Loader.start({ target: "#box" });
	assert.ok(document.getElementById("field").hasAttribute("inert"));
	assert.ok(!document.getElementById("btn").hasAttribute("inert"));
	Loader.close("#box");
	assert.ok(!document.getElementById("field").hasAttribute("inert"));
});

test("blockInput is counted between loaders and can be turned off", () => {
	const box = document.getElementById("box");
	Loader.start(); // fullscreen: body's children inert
	Loader.start({ target: document.body }); // a second loader over the same children
	Loader.close();
	assert.ok(box.hasAttribute("inert")); // still blocked by the second one
	Loader.close(document.body);
	assert.ok(!box.hasAttribute("inert"));
	Loader.start({ blockInput: false });
	assert.ok(!box.hasAttribute("inert"));
	Loader.forceClose();
	Loader.configure({ blockInput: false });
	Loader.start();
	assert.ok(!box.hasAttribute("inert"));
});

test("nonce is set on added styles, from the option or from the page", () => {
	document.querySelectorAll("style").forEach((s) => s.remove());
	Loader.start({ nonce: "abc123", variant: "dots" });
	assert.equal(document.getElementById("circle-loader-core").getAttribute("nonce"), "abc123");
	assert.equal(document.getElementById("circle-loader-variant-dots").getAttribute("nonce"), "abc123");
	Loader.forceClose();
	const script = document.createElement("script");
	script.setAttribute("nonce", "fromPage");
	document.head.appendChild(script);
	Loader.start({ variant: "ring" });
	assert.equal(document.getElementById("circle-loader-variant-ring").getAttribute("nonce"), "fromPage");
	script.remove();
});

test("an element in the page with a style's id doesn't receive the CSS or block the real <style>", () => {
	// e.g. user content (comments, CMS HTML) that keeps id attributes
	const fake = document.createElement("div");
	fake.id = "circle-loader-variant-pulse";
	fake.textContent = "user content";
	document.body.appendChild(fake);
	Loader.start({ variant: "pulse", blockInput: false });
	Loader.forceClose();
	Loader.start({ variant: "pulse", blockInput: false }); // shown again: no second <style>
	assert.equal(fake.textContent, "user content");
	const styles = document.head.querySelectorAll("style#circle-loader-variant-pulse");
	assert.equal(styles.length, 1);
	assert.ok(styles[0].textContent.length > 0);
	fake.remove();
});

test("an invalid target selector warns instead of throwing", () => {
	const warnings = quiet(() => {
		Loader.start({ target: "##bad[" });
		Loader.close("##bad[");
		assert.equal(Loader.isActive("##bad["), false);
	});
	assert.equal(overlay(), null);
	assert.match(warnings[0], /No element matches "##bad\["/);
});

test("two copies of the package share loaders, config and variants", () => {
	Loader.configure({ text: "Shared" });
	Loader.start();
	// A second, separate copy of the package (as with two bundles on one page).
	for (const key of Object.keys(require.cache)) if (key.includes("/dist/")) delete require.cache[key];
	const Other = require("../dist/core.js").Loader;
	assert.notEqual(Other, Loader);
	assert.ok(Other.isActive());
	assert.equal(Other.getConfig().text, "Shared");
	assert.ok(Other.variants.includes("dots"));
	Other.close(); // closes the loader the first copy opened
	assert.equal(overlay(), null);
});
