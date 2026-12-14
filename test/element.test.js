// The <circle-loader> custom element ("circle-loader/element"), in jsdom.
const { test, beforeEach } = require("node:test");
const assert = require("node:assert/strict");
const { JSDOM } = require("jsdom");

// Without a DOM, importing defines nothing and doesn't throw (SSR).
assert.doesNotThrow(() => require("../dist/element.js"));
for (const key of Object.keys(require.cache)) if (key.includes("/dist/")) delete require.cache[key];

const dom = new JSDOM("<!doctype html><html><head></head><body><div id='card'></div></body></html>");
global.window = dom.window;
global.document = dom.window.document;

const { Loader, defineElement } = require("../dist/element.js");
const card = document.getElementById("card");
const overlay = () => document.querySelector(".loading-overlay");

beforeEach(() => {
	card.innerHTML = "";
	Loader.forceClose();
});

test("the element is defined on import, and again under another name", () => {
	assert.ok(window.customElements.get("circle-loader"));
	defineElement("my-loader");
	assert.ok(window.customElements.get("my-loader"));
	assert.doesNotThrow(() => defineElement()); // already defined: no error
});

test("active shows the loader over the parent; removing it closes", () => {
	card.innerHTML = '<circle-loader active text="Saving" variant="dots" size="60"></circle-loader>';
	const el = card.firstElementChild;
	assert.equal(el.style.display, "none");
	assert.equal(overlay().parentElement, card);
	assert.equal(document.querySelector(".loading-text").textContent, "Saving");
	assert.ok(document.querySelector(".loading-spinner--dots"));
	assert.equal(overlay().style.getPropertyValue("--circle-loader-size"), "60px");
	el.removeAttribute("active");
	assert.equal(overlay(), null);
	el.active = true;
	assert.ok(overlay());
	el.remove();
	assert.equal(overlay(), null);
});

test('active="false" counts as off, and attributes update an open loader', () => {
	card.innerHTML = '<circle-loader active="false"></circle-loader>';
	const el = card.firstElementChild;
	assert.equal(overlay(), null);
	el.setAttribute("active", "true");
	assert.ok(overlay());
	el.setAttribute("text", "Almost");
	assert.equal(document.querySelector(".loading-text").textContent, "Almost");
	el.setAttribute("color", "red");
	assert.equal(overlay().style.getPropertyValue("--circle-loader-color"), "red");
	el.setAttribute("progress", "30");
	assert.equal(document.querySelector(".loading-progress").textContent, "30%");
	el.setAttribute("progress-style", "ring");
	assert.equal(document.querySelector(".loading-stage--ring .loading-progress-inside").textContent, "30%");
	el.removeAttribute("progress-style");
	assert.ok(document.querySelector(".loading-progress"));
	el.removeAttribute("progress");
	assert.equal(document.querySelector(".loading-progress"), null);
});

test("fullscreen covers the page, and toggling it moves the loader", () => {
	card.innerHTML = "<circle-loader active fullscreen></circle-loader>";
	assert.equal(overlay().parentElement, document.body);
	card.firstElementChild.removeAttribute("fullscreen");
	assert.equal(document.querySelectorAll(".loading-overlay").length, 1);
	assert.equal(overlay().parentElement, card);
});

test("inline draws the spinner in place, updates in place and removes it on close", () => {
	document.body.innerHTML = "<p id='line'>Saving <circle-loader id='el' active inline variant='dots' text='wait'></circle-loader></p>";
	const el = document.getElementById("el");
	assert.equal(el.style.display, "contents");
	assert.ok(el.querySelector(".loading-inline .loading-spinner--dots"));
	assert.equal(document.querySelector(".loading-overlay"), null);
	assert.equal(el.querySelector(".loading-inline-text").textContent, "wait");
	el.setAttribute("variant", "ring");
	assert.ok(el.querySelector(".loading-spinner--ring"));
	el.setAttribute("progress", "40");
	assert.equal(el.querySelector(".loading-progress-inside").textContent, "40%");
	el.removeAttribute("inline"); // reopens as an overlay on the parent
	assert.equal(el.querySelector(".loading-inline"), null);
	assert.ok(document.querySelector("#line .loading-overlay"));
	el.removeAttribute("active");
	assert.equal(document.querySelector(".loading-overlay"), null);
	assert.equal(el.style.display, "none");
});

test("cancelable adds a Cancel button: clicking it turns active off and fires a cancel event", () => {
	document.body.innerHTML = "<div id='box'><circle-loader id='el' active cancelable cancel-text='Stop' fade='0'></circle-loader></div>";
	const el = document.getElementById("el");
	let events = 0;
	el.addEventListener("cancel", () => events++);
	const button = document.querySelector(".loading-cancel");
	assert.equal(button.textContent, "Stop");
	button.click();
	assert.equal(events, 1);
	assert.equal(el.active, false);
	assert.equal(document.querySelector(".loading-overlay"), null);
});
