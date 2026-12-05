// src/logic.ts
var e = /* @__PURE__ */ new Set([
	"unknown",
	"unavailable",
	""
]);
function t(t) {
	return typeof t?.state == "string" && !e.has(t.state);
}
function n(e) {
	if (typeof e != "number" && (typeof e != "string" || !e.trim())) return null;
	let t = Number(e);
	return Number.isFinite(t) ? t : null;
}
function r(e) {
	if (e == null || e < 0) return "—";
	let t = Math.floor(e / 60);
	return `${String(t).padStart(2, "0")}:${String(e % 60).padStart(2, "0")}`;
}
function i(e, n, i, a) {
	if (!t(e) || !["on", "off"].includes(e.state)) return { text: "Door unavailable" };
	if (e.state === "on") return { text: "Door open" };
	if (n?.state === "pause" || n?.state === "paused") return { text: "Paused" };
	if (![
		"active",
		"cooking",
		"on"
	].includes(n?.state ?? "")) return { text: "Door closed" };
	let o = Date.parse(i?.state ?? "") - a;
	return !Number.isFinite(o) || o <= 0 ? {
		text: "—:—",
		caption: "Waiting for finish time"
	} : {
		text: r(Math.ceil(o / 1e3)),
		caption: "Estimated time left",
		delay: o % 1e3 || 1e3
	};
}
var a = /* @__PURE__ */ new Map([
	[100, 75],
	[75, 50],
	[50, 25],
	[25, 0]
]);
function o(e) {
	return e?.state === "off" ? 100 : e?.state === "on" ? a.get(n(e.attributes?.percentage)) ?? null : null;
}
function s(e) {
	return e?.state === "off" ? "high" : ["low", "high"].includes(e?.state ?? "") ? "off" : null;
}
function c(e, t) {
	let r = n(e);
	if (r == null || t !== "°F" && t !== "°C") return "—";
	let i = t === "°F" ? r : r * 9 / 5 + 32, a = t === "°C" ? r : (r - 32) * 5 / 9;
	return `${Math.round(i)}°F / ${Math.round(a)}°C`;
}
function l(e, t, r) {
	let i = n(e);
	if (i == null || t !== "°F" && t !== "°C" || r?.temperature_unit !== t) return null;
	let a = t === "°C" ? (i - 32) * 5 / 9 : i, o = n(r.min_temp), s = n(r.max_temp);
	return o != null && s != null && a >= o - .05 && a <= s + .05 ? a : null;
}
// src/layout-countdown.ts
var u = class extends HTMLElement {
	display;
	time;
	caption;
	config;
	states;
	tick;
	constructor() {
		super();
		let e = this.attachShadow({ mode: "open" }), t = document.createElement("style");
		t.textContent = "\n      :host { display: block; pointer-events: none; text-align: center; }\n      .layout-countdown { color: #daefff; }\n      .layout-countdown__time { display: block; font: 700 clamp(22px, 5vw, 38px)/1.05 ui-monospace, monospace; font-variant-numeric: tabular-nums; }\n      .layout-countdown__caption { display: block; margin-top: 4px; font: 600 12px/1.2 system-ui, sans-serif; color: #b0c8da; }\n      .layout-countdown__caption:empty { display: none; }\n    ", this.display = document.createElement("div"), this.display.className = "layout-countdown", this.display.hidden = !0, this.time = document.createElement("span"), this.time.className = "layout-countdown__time", this.caption = document.createElement("span"), this.caption.className = "layout-countdown__caption", this.display.append(this.time, this.caption), e.append(t, this.display);
	}
	setConfig(e) {
		this.config = e, this.update();
	}
	set hass(e) {
		this.states = e.states, this.update();
	}
	connectedCallback() {
		this.update();
	}
	disconnectedCallback() {
		clearTimeout(this.tick);
	}
	update() {
		if (clearTimeout(this.tick), !this.isConnected || !this.config || !this.states) return;
		let { door: e, machine: t, finish: n } = this.config, r = this.states[t], a = this.states[e];
		if (this.display.hidden = a?.state !== "off" || ![
			"active",
			"pause",
			"paused",
			"cooking",
			"on"
		].includes(r?.state ?? ""), this.display.hidden) return;
		let o = i(a, r, this.states[n], Date.now());
		this.time.textContent = o.text, this.caption.textContent = o.caption ?? "", o.delay && (this.tick = setTimeout(() => this.update(), o.delay));
	}
};
typeof window < "u" && !customElements.get("kitchen-microwave-layout-countdown") && customElements.define("kitchen-microwave-layout-countdown", u);
// src/cooktop.svg?raw
var d = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 680 350\"><defs><linearGradient id=\"glass\" x1=\"0\" y1=\"0\" x2=\"1\" y2=\"1\" gradientUnits=\"objectBoundingBox\"><stop stop-color=\"#212a35\"/><stop offset=\".46\" stop-color=\"#121920\"/><stop offset=\"1\" stop-color=\"#090e14\"/></linearGradient></defs><rect width=\"680\" height=\"350\" rx=\"16\" fill=\"#0b1118\"/><rect x=\"16\" y=\"15\" width=\"648\" height=\"320\" rx=\"9\" fill=\"url(#glass)\" stroke=\"#566473\"/><path d=\"M24 16h630M24 334h630\" stroke=\"#9aa6b2\" opacity=\".55\" stroke-width=\"2\"/><g fill=\"none\" stroke=\"#7e8996\" stroke-width=\"2\"><rect x=\"72\" y=\"48\" width=\"163\" height=\"225\" rx=\"14\"/><path d=\"M81 160h145\" stroke-dasharray=\"5 7\"/><circle cx=\"382\" cy=\"130\" r=\"89\"/><circle cx=\"382\" cy=\"130\" r=\"62\"/><circle cx=\"554\" cy=\"224\" r=\"55\"/></g><g fill=\"none\" stroke=\"#35414e\"><rect x=\"82\" y=\"58\" width=\"143\" height=\"205\" rx=\"10\"/><circle cx=\"554\" cy=\"224\" r=\"46\"/></g><path d=\"M35 287H645\" stroke=\"#3c4b5a\"/><g font-family=\"system-ui,sans-serif\" text-anchor=\"middle\" fill=\"#dbe5ef\" font-size=\"19\" font-weight=\"650\"></g><g font-family=\"system-ui,sans-serif\" text-anchor=\"middle\" fill=\"#b1becb\" font-size=\"16\"></g></svg>\n", f = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 680 350\"><defs><linearGradient id=\"bezel\" x2=\"0\" y2=\"1\"><stop stop-color=\"#616e7a\"/><stop offset=\".14\" stop-color=\"#a5adb5\"/><stop offset=\".23\" stop-color=\"#454f59\"/><stop offset=\".83\" stop-color=\"#353e49\"/><stop offset=\".94\" stop-color=\"#919ba4\"/><stop offset=\"1\" stop-color=\"#4d5761\"/></linearGradient><linearGradient id=\"panel\" x2=\"1\" y2=\"1\"><stop stop-color=\"#25313d\"/><stop offset=\"1\" stop-color=\"#0b121b\"/></linearGradient></defs><rect width=\"680\" height=\"350\" rx=\"17\" fill=\"#0b1118\"/><rect x=\"16\" y=\"15\" width=\"648\" height=\"320\" rx=\"10\" fill=\"url(#bezel)\" stroke=\"#71808d\"/><rect x=\"24\" y=\"37\" width=\"632\" height=\"275\" rx=\"9\" fill=\"#101923\" stroke=\"#2f3b47\"/><path d=\"M444 49v251\" stroke=\"#52606c\"/><rect x=\"457\" y=\"52\" width=\"184\" height=\"134\" rx=\"7\" fill=\"url(#panel)\" stroke=\"#425565\"/><path d=\"M469 113h160M469 224h160\" stroke=\"#415364\"/><g fill=\"#b5c4d2\" font-family=\"system-ui,sans-serif\" text-anchor=\"middle\" font-size=\"19\" font-weight=\"650\"></g></svg>\n", p = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 680 350\"><defs><linearGradient id=\"glass\" x2=\"1\" y2=\"1\"><stop stop-color=\"#283c4d\"/><stop offset=\".55\" stop-color=\"#101e2c\"/><stop offset=\"1\" stop-color=\"#0b111b\"/></linearGradient><pattern id=\"mesh\" width=\"6\" height=\"6\" patternUnits=\"userSpaceOnUse\"><circle cx=\"2\" cy=\"2\" r=\"1\" fill=\"#8398ac\" opacity=\".19\"/></pattern></defs><rect x=\"40\" y=\"55\" width=\"390\" height=\"232\" rx=\"13\" fill=\"#192531\" stroke=\"#5a6b7b\" stroke-width=\"2\"/><rect x=\"64\" y=\"78\" width=\"311\" height=\"183\" rx=\"8\" fill=\"url(#glass)\" stroke=\"#536779\"/><rect x=\"64\" y=\"78\" width=\"311\" height=\"183\" rx=\"8\" fill=\"url(#mesh)\"/><path d=\"M66 80h287L67 143z\" fill=\"#a2b5c9\" opacity=\".07\"/><rect x=\"396\" y=\"85\" width=\"13\" height=\"167\" rx=\"6\" fill=\"#94a0ab\" stroke=\"#c0c6cc\"/></svg>\n", m = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 680 350\"><defs><linearGradient id=\"warm\" x2=\"1\" y2=\"1\"><stop stop-color=\"#9b7650\"/><stop offset=\"1\" stop-color=\"#3c342e\"/></linearGradient></defs><rect x=\"45\" y=\"58\" width=\"361\" height=\"220\" rx=\"12\" fill=\"#111419\" stroke=\"#7a8490\" stroke-width=\"3\"/><path d=\"M55 68h337L375 244H98z\" fill=\"url(#warm)\" stroke=\"#c59d70\" stroke-width=\"2\"/><path d=\"M117 94h248v115H117z\" fill=\"#79614b\" stroke=\"#b8926b\" stroke-width=\"2\"/><ellipse cx=\"246\" cy=\"225\" rx=\"112\" ry=\"18\" fill=\"#374253\" stroke=\"#c2a68c\" stroke-width=\"2\"/><ellipse cx=\"245\" cy=\"224\" rx=\"82\" ry=\"11\" fill=\"none\" stroke=\"#7d8d9b\" stroke-width=\"2\"/><path d=\"M42 57l71 31v172L42 288z\" fill=\"#243140\" stroke=\"#95a2af\" stroke-width=\"3\"/><path d=\"M55 89l43 16v139l-43 15z\" fill=\"#111c28\" stroke=\"#55687b\"/><path d=\"M62 104v139\" stroke=\"#adb8c2\" stroke-width=\"5\" stroke-linecap=\"round\"/></svg>\n", h = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 680 350\"><rect x=\"40\" y=\"55\" width=\"390\" height=\"232\" rx=\"13\" fill=\"#182530\" stroke=\"#5a6b7b\" stroke-width=\"2\"/></svg>\n", g = "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 540 530\"><defs><linearGradient id=\"steel\" x2=\"0\" y2=\"1\"><stop stop-color=\"#838d97\"/><stop offset=\".14\" stop-color=\"#333f4a\"/><stop offset=\".84\" stop-color=\"#3e4955\"/><stop offset=\"1\" stop-color=\"#7d8792\"/></linearGradient><linearGradient id=\"glass\" x2=\"1\" y2=\"1\"><stop stop-color=\"#263b4d\"/><stop offset=\"1\" stop-color=\"#0d1723\"/></linearGradient></defs><rect width=\"540\" height=\"530\" rx=\"15\" fill=\"#0b1118\"/><rect x=\"46\" y=\"17\" width=\"448\" height=\"496\" rx=\"10\" fill=\"url(#steel)\" stroke=\"#687987\"/><rect x=\"56\" y=\"37\" width=\"428\" height=\"111\" rx=\"8\" fill=\"#131d28\"/><rect x=\"139\" y=\"54\" width=\"228\" height=\"76\" rx=\"9\" fill=\"#1d2d3c\" stroke=\"#496174\"/><rect x=\"56\" y=\"157\" width=\"428\" height=\"334\" rx=\"11\" fill=\"#172431\" stroke=\"#596a7a\"/><rect x=\"86\" y=\"230\" width=\"368\" height=\"232\" rx=\"14\" fill=\"url(#glass)\" stroke=\"#5b7083\"/><path d=\"M93 235h330L94 332z\" fill=\"#c0d7e7\" opacity=\".07\"/><g stroke=\"#718496\" stroke-width=\"2\" opacity=\".48\"><path d=\"M102 350h29m279 0h29M102 376h29m279 0h29M102 402h29m279 0h29\"/></g><rect x=\"83\" y=\"178\" width=\"374\" height=\"25\" rx=\"11\" fill=\"#9ca7b3\" stroke=\"#c2cad1\"/><g font-family=\"system-ui,sans-serif\" font-size=\"18\" fill=\"#c8d5e0\" text-anchor=\"middle\" font-weight=\"650\"></g></svg>\n", _ = (e) => `data:image/svg+xml,${encodeURIComponent(e.trim())}`, v = {
	cooktop: _(d),
	microwave: _(f),
	doorClosed: _(p),
	doorOpen: _(m),
	doorUnknown: _(h),
	oven: _(g)
}, y = ":host{min-width:0;display:block}ha-card{display:block;overflow:hidden}.appliance-card__heading{margin:0;padding:.65rem .9rem;font-size:1.05rem}.appliance-card__scene{isolation:isolate;color:#e9f4ff;background:#0b1118;position:relative;container-type:inline-size}.appliance-card__artwork{-webkit-user-select:none;user-select:none;pointer-events:none;width:100%;display:block}.appliance-card__artwork--overlay{position:absolute;inset:0}.appliance-card__pin{box-sizing:border-box;text-align:center;position:absolute;transform:translate(-50%,-50%)}.appliance-card__control{color:#e9f4ff;white-space:nowrap;cursor:pointer;background:#254153;border:1px solid #7998ad;border-radius:100px;min-height:30px;padding:.3em .65em;font:650 clamp(10px,2.7cqw,15px)/1.05 system-ui}.appliance-card__control:focus-visible,.appliance-card__dialog button:focus-visible{outline-offset:2px;outline:2px solid #a0e9ff}.appliance-card__control:disabled{color:#b4c1ca;opacity:.7;cursor:default}.appliance-card__control--danger{background:#552b38;border-color:#e2a6b4}.appliance-card__control--zone{white-space:normal;background:#1c2e3dcc;max-width:32%;min-height:38px}.appliance-card__zone-value{margin-top:.3em;font-size:1.1em;display:block}.appliance-card__control--hot{background:#562d14;border-color:#ffc589}.appliance-card__control--active{border-color:#76dcef}.appliance-card__control--with-icon{justify-content:center;align-items:center;gap:.32em;display:inline-flex}.appliance-card__accessory-icon{fill:none;stroke:currentColor;stroke-width:1.7px;stroke-linecap:round;stroke-linejoin:round;flex:none;width:1.2em;height:1.2em}.appliance-card__indicator{width:max-content;max-width:47%;font:650 clamp(10px,2.6cqw,16px)/1.15 system-ui}.appliance-card__caption{color:#adc4d5;margin-top:.25em;display:block}.appliance-card__countdown{font:700 clamp(20px,6cqw,42px)/1 ui-monospace,monospace}.appliance-card__door-label{font-family:system-ui,sans-serif;font-size:clamp(11px,3.1cqw,19px)}.appliance-card__temperature{font-size:clamp(16px,5cqw,29px)}.appliance-card__readout-title{color:#adc4d5;text-transform:uppercase;font-size:clamp(10px,2.45cqw,15px)}.appliance-card__dialog{color:var(--primary-text-color,#edf7ff);background:var(--card-background-color,#172532);border:1px solid var(--divider-color,#617381);box-sizing:border-box;border-radius:16px;width:min(30rem,100% - 32px);max-height:82dvh;padding:18px}.appliance-card__dialog::backdrop{background:#0009}.appliance-card__dialog h3{margin:0 0 12px}.appliance-card__dialog label{gap:.3em;margin:10px 0;display:grid}.appliance-card__dialog input,.appliance-card__dialog select,.appliance-card__dialog button{color:inherit;background:var(--secondary-background-color,#2a3d50);border:1px solid var(--divider-color,#8096a9);font:inherit;border-radius:7px;padding:9px}.appliance-card__dialog button{cursor:pointer;margin:6px 6px 0 0}.appliance-card__dialog button:disabled{opacity:.55;cursor:default}.appliance-card__dialog p{margin:.5rem 0}.appliance-card__message{color:var(--error-color,#ffb4b4);margin:0;padding:.55rem .8rem}";
// src/cards.ts
function b(e, t, n) {
	let r = document.createElement(e);
	return t != null && (r.textContent = t), n && (r.className = n), r;
}
var x = (e, t, n) => ({
	name: e,
	selector: { entity: { filter: [{ domain: t }] } },
	label: n
}), S = (e) => ({
	schema: [{
		name: "name",
		selector: { text: {} }
	}, ...e],
	computeLabel: (e) => e.label || "Card name"
}), C = {
	light: "M9 18h6m-5 4h4m-5-7c0-2-3-3-3-7a6 6 0 0 1 12 0c0 4-3 5-3 7",
	vent: "M12 9V5a2 2 0 1 0-4 0c0 2 2 4 4 4Zm3 3h4a2 2 0 1 0 0-4c-2 0-4 2-4 4Zm-3 3v4a2 2 0 1 0 4 0c0-2-2-4-4-4Zm-3-3H5a2 2 0 1 0 0 4c2 0 4-2 4-4Zm6 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
};
function w(e, t) {
	let n = document.createElementNS("http://www.w3.org/2000/svg", "svg");
	n.setAttribute("viewBox", "0 0 24 24"), n.setAttribute("aria-hidden", "true"), n.classList.add("appliance-card__accessory-icon");
	let r = document.createElementNS(n.namespaceURI, "path");
	r.setAttribute("d", C[t]), n.append(r), e.classList.add("appliance-card__control--with-icon"), e.prepend(n);
}
var T = [
	[
		"zone_1",
		"hot_1",
		"Left rear Flex",
		22.5,
		29
	],
	[
		"zone_2",
		"hot_2",
		"Left front Flex",
		22.5,
		63
	],
	[
		"zone_3",
		"hot_3",
		"Center",
		56.2,
		37
	],
	[
		"zone_4",
		"hot_4",
		"Right front",
		81.4,
		67
	]
], E = class extends HTMLElement {
	config = {};
	home;
	tick;
	configured = !1;
	root;
	card;
	heading;
	scene;
	message;
	dialog;
	picture;
	signature;
	constructor() {
		super(), this.root = this.attachShadow({ mode: "open" }), this.root.append(b("style", y)), this.card = b("ha-card"), this.heading = b("h2", null, "appliance-card__heading"), this.scene = b("div", null, "appliance-card__scene"), this.message = b("p", null, "appliance-card__message"), this.message.setAttribute("role", "status"), this.message.hidden = !0, this.dialog = b("dialog", null, "appliance-card__dialog"), this.card.append(this.heading, this.scene, this.message), this.root.append(this.card, this.dialog);
	}
	setConfig(e) {
		if (e.picture_elements && e.picture_elements.type !== "picture-elements") throw Error("picture_elements must be a Home Assistant picture-elements card.");
		this.config = e, this.configured = !0, e.picture_elements ? (clearTimeout(this.tick), this.card.remove(), this.loadPictureElements(e.picture_elements)) : (this.picture?.remove(), this.picture = void 0, this.card.parentNode || this.root.insertBefore(this.card, this.dialog), this.refresh(!0));
	}
	async loadPictureElements(e) {
		try {
			let t = await window.loadCardHelpers?.();
			if (!t) throw Error("Home Assistant card helpers are unavailable.");
			if (this.config.picture_elements !== e) return;
			let n = t.createCardElement(e);
			this.picture?.remove(), this.picture = n, this.home && (n.hass = this.home), this.root.insertBefore(n, this.dialog);
		} catch (t) {
			if (this.config.picture_elements !== e) return;
			this.picture?.remove(), this.picture = b("ha-card", "Could not load the appliance layout."), this.root.insertBefore(this.picture, this.dialog), console.error("Kitchen Appliance Cards: failed to load picture elements", t);
		}
	}
	set hass(e) {
		this.home = e, this.picture && (this.picture.hass = e), this.refresh();
	}
	connectedCallback() {
		this.refresh(!0);
	}
	disconnectedCallback() {
		clearTimeout(this.tick);
	}
	getCardSize() {
		return this.picture?.getCardSize?.() ?? 5;
	}
	state(e) {
		let t = this.config[e];
		return t ? this.home?.states[t] : void 0;
	}
	refresh(e = !1) {
		if (!this.isConnected || !this.configured || this.config.picture_elements) return;
		let t = Object.values(this.config).flatMap((e) => {
			let t = typeof e == "string" ? this.home?.states[e] : void 0;
			return t ? [t] : [];
		}), n = this.signature;
		if (!e && t.length === n?.length && t.every((e, t) => e === n[t])) return;
		this.signature = t;
		let r = this.root.activeElement instanceof HTMLElement ? this.root.activeElement.dataset.button : void 0;
		this.heading.textContent = this.config.name || this.label, this.scene.replaceChildren(), clearTimeout(this.tick), this.draw(), r && [...this.scene.querySelectorAll("button")].find((e) => e.dataset.button === r)?.focus({ preventScroll: !0 });
	}
	image(e, t = !1) {
		let n = b("img", null, "appliance-card__artwork");
		t && n.classList.add("appliance-card__artwork--overlay"), n.alt = "", n.src = v[e], this.scene.append(n);
	}
	pin(e, t, n) {
		return e.classList.add("appliance-card__pin"), e.style.left = `${t}%`, e.style.top = `${n}%`, this.scene.append(e), e;
	}
	button(e, t, n, r, { disabled: i = !1, modifiers: a = [] } = {}) {
		let o = b("button", e, "appliance-card__control");
		return o.classList.add(...a.map((e) => `appliance-card__control--${e}`)), o.type = "button", o.dataset.button = e, o.disabled = i, o.addEventListener("click", r), this.pin(o, t, n);
	}
	info(e) {
		let t = this.config[e];
		t && this.dispatchEvent(new CustomEvent("hass-more-info", {
			bubbles: !0,
			composed: !0,
			detail: { entityId: t }
		}));
	}
	showError(e) {
		this.message.textContent = e, this.message.hidden = !e;
	}
	async send(e, n, r = {}, i) {
		let a = this.config[e];
		if (!a || !this.home || !t(this.state(e))) return this.showError("This control is unavailable.");
		this.showError("");
		try {
			await this.home.callService(i ?? a.split(".")[0], n, r, { entity_id: a });
		} catch (e) {
			this.showError(e instanceof Error ? e.message : "Home Assistant could not apply that change.");
		}
	}
	open(e, t) {
		let n = b("button", "Close");
		n.type = "button", n.addEventListener("click", () => this.dialog.close()), this.dialog.replaceChildren(b("h3", e), ...t, n), this.dialog.setAttribute("aria-label", e), this.dialog.open || this.dialog.showModal(), n.focus();
	}
	confirm(e, t, n) {
		let r = b("button", "Confirm");
		r.type = "button", r.addEventListener("click", () => {
			this.dialog.close(), n();
		}), this.open(e, [b("p", t), r]);
	}
	lamp(e, n, r = !1) {
		let i = this.config.lamp_level ? "lamp_level" : "lamp";
		if (!this.config[i]) return;
		let a = this.state(i), o = {
			off: "0%",
			low: "50%",
			high: "100%"
		}, c = !["off", "Off"].includes(a?.state ?? ""), l = i === "lamp_level" ? o[a?.state ?? ""] : c ? "On" : "Off", u = this.button(`Light ${t(a) && l || "—"}`, e, n, () => {
			let e = this.state(i);
			if (i === "lamp_level") {
				let t = s(e);
				t && this.send(i, "select_option", { option: t });
			} else if (this.config.lamp?.startsWith("select.")) {
				let t = ["off", "Off"].includes(e?.state ?? "") ? "High" : "Off";
				e?.attributes?.options?.includes(t) && this.send(i, "select_option", { option: t });
			} else this.send(i, "toggle");
		}, { disabled: !t(a) });
		r && w(u, "light");
	}
	vent(e, t, r = !1) {
		if (!this.config.fan) return;
		let i = this.state("fan"), a = i?.state === "off" ? 0 : n(i?.attributes?.percentage), s = this.button(`Vent ${a == null ? "—" : `${a}%`}`, e, t, () => {
			let e = o(this.state("fan"));
			e != null && this.send("fan", "set_percentage", { percentage: e });
		}, { disabled: o(i) == null });
		r && w(s, "vent");
	}
}, D = [
	[
		"kitchen-cooktop-card",
		class e extends E {
			static label = "Cooktop";
			label = e.label;
			static getConfigForm() {
				return S([
					...T.flatMap(([e, t, n]) => [x(e, "sensor", `${n} power`), x(t, "binary_sensor", `${n} residual heat`)]),
					x("activity", "binary_sensor", "Burner activity"),
					x("lock", "binary_sensor", "Child lock"),
					x("timer", "sensor", "Timer"),
					x("lamp_level", "select", "Work light level"),
					x("lamp", "light", "Work light switch"),
					x("fan", "fan", "Four-speed vent")
				]);
			}
			draw() {
				this.image("cooktop"), T.forEach(([e, n, r, i, a]) => {
					let o = this.state(n)?.state === "on", s = this.state(e), c = t(s) && ![
						"off",
						"0",
						"ready"
					].includes(s.state.toLowerCase()), l = this.button(r, i, a, () => this.info(this.config[e] ? e : n), {
						disabled: !this.config[e] && !this.config[n],
						modifiers: ["zone", ...o ? ["hot"] : c ? ["active"] : []]
					}), u = t(s) ? s.state : "—";
					l.append(b("strong", `${u}${o ? " · Hot" : ""}`, "appliance-card__zone-value"));
				});
				for (let [e, n, r] of [
					[
						"activity",
						"Burners",
						19
					],
					[
						"lock",
						"Lock",
						50
					],
					[
						"timer",
						"Timer",
						81
					]
				]) {
					if (!this.config[e]) continue;
					let i = this.state(e), a = t(i) ? this.home?.formatEntityState?.(i) ?? i.state : "—";
					this.button(`${n} · ${a}`, r, 89, () => this.info(e));
				}
				this.lamp(79, 25, !0), this.vent(79, 38, !0);
			}
		},
		"Top-down cooktop with configurable zones and residual-heat indicators."
	],
	[
		"kitchen-microwave-card",
		class e extends E {
			static label = "Microwave";
			label = e.label;
			static getConfigForm() {
				return S([
					x("door", "binary_sensor", "Door sensor"),
					x("machine", ["sensor", "binary_sensor"], "Cooking state"),
					x("finish", "sensor", "Estimated finish timestamp"),
					x("power", "sensor", "Reported power"),
					x("stop", "button", "Stop button"),
					x("lamp_level", "select", "Work light level"),
					x("lamp", "light", "Work light switch"),
					x("fan", "fan", "Four-speed vent")
				]);
			}
			draw() {
				this.image("microwave");
				let e = this.state("door")?.state;
				this.image(e === "on" ? "doorOpen" : e === "off" ? "doorClosed" : "doorUnknown", !0);
				let r = this.pin(b("div", null, "appliance-card__indicator"), 35, 43), a = b("span"), o = b("small", null, "appliance-card__caption");
				r.append(a, o);
				let s = () => {
					let e = i(this.state("door"), this.state("machine"), this.state("finish"), Date.now());
					a.textContent = e.text, a.className = e.caption ? "appliance-card__countdown" : "appliance-card__door-label", o.textContent = e.caption || "", e.delay && this.isConnected && (this.tick = setTimeout(s, e.delay));
				};
				s();
				let c = this.state("machine"), l = [
					"active",
					"cooking",
					"on",
					"pause",
					"paused"
				], u = l.includes(c?.state ?? "");
				if (this.pin(b("span", {
					active: "Cooking",
					on: "Cooking",
					cooking: "Cooking",
					pause: "Paused",
					paused: "Paused",
					off: "Idle",
					idle: "Idle"
				}[c?.state ?? ""] ?? "—", "appliance-card__indicator"), 81, 26), this.config.power) {
					let e = this.state("power"), r = t(e) && n(e.state) != null ? `${e.state} ${e.attributes?.unit_of_measurement || ""}`.trim() : "—";
					this.pin(b("span", `Power · ${r}`, "appliance-card__indicator"), 81, 44);
				}
				u && this.config.stop && this.button("■ Stop", 35, 67, () => this.confirm("Stop microwave?", "This ends the current cooking cycle.", () => {
					if (l.includes(this.state("machine")?.state ?? "")) {
						let e = this.config.stop, t = this.state("stop");
						e && t && t.state !== "unavailable" && this.home?.callService("button", "press", {}, { entity_id: e }).catch((e) => {
							this.showError(e instanceof Error ? e.message : "Home Assistant could not apply that change.");
						});
					}
				}), { modifiers: ["danger"] }), this.lamp(81, 69), this.vent(81, 83);
			}
		},
		"Microwave door, live countdown and accessory controls."
	],
	[
		"kitchen-wall-oven-card",
		class e extends E {
			static label = "Wall oven";
			label = e.label;
			draftTemperature;
			static getConfigForm() {
				return S([
					x("oven", "water_heater", "Oven"),
					x("status", "sensor", "Oven status"),
					x("remote", "binary_sensor", "Remote Enable"),
					x("lamp", [
						"select",
						"light",
						"switch"
					], "Oven light"),
					x("timer", "sensor", "Cook time left (seconds)"),
					x("probe", "sensor", "Food probe temperature"),
					x("convection", "switch", "Convection conversion"),
					x("sound", "select", "Sound level"),
					x("tone", "select", "End tone"),
					x("clock", "select", "Clock format"),
					{
						name: "ge_home_controls",
						selector: { boolean: {} },
						label: "Enable heat controls for compatible GE Home ovens"
					}
				]);
			}
			canHeat() {
				return this.config.ge_home_controls === !0 && this.state("remote")?.state === "on" && t(this.state("oven"));
			}
			draw() {
				this.image("oven");
				let e = this.state("oven"), i = e?.attributes, a = this.state("status");
				this.pin(b("span", t(a) ? a.state : t(e) ? e.state : "Unavailable", "appliance-card__indicator"), 46.8, 18.5);
				let o = (e, t, n) => {
					let r = b("div", null, "appliance-card__indicator");
					r.append(b("div", e, "appliance-card__readout-title"), b("div", t, "appliance-card__temperature")), this.pin(r, 50, n);
				}, s = i?.temperature_unit, l = i?.operation_mode ?? e?.state, u = t(e) && l && (i?.operation_list ?? []).includes(l) && l !== "off";
				o("Cavity temperature", c(t(e) ? i?.current_temperature : null, s), 53), o("Target", c(u ? i?.temperature : null, s), 66);
				let d = n(this.state("timer")?.state);
				d != null && d > 0 && this.pin(b("span", `Cook time left · ${r(Math.ceil(d))}`, "appliance-card__indicator"), 50, 75), this.button("Cook", 18, 16, () => this.cookingPanel()), this.lamp(72, 16), this.button("⚙", 84, 16, () => this.settingsPanel()).setAttribute("aria-label", "Oven settings"), u && this.config.ge_home_controls === !0 && this.button("Turn off", 50, 84, () => this.confirm("Turn oven off?", "This stops the current cooking cycle.", () => {
					this.send("oven", "set_operation_mode", { operation_mode: "off" });
				}), { modifiers: ["danger"] });
			}
			cookingPanel() {
				let e = this.state("oven")?.attributes || {}, r = e.operation_mode ?? "", i = (e.operation_list ?? []).filter((e) => e !== "off"), a = i.includes(r), o = this.home?.config?.unit_system?.temperature, s = b("input");
				s.type = "number", s.step = "1";
				let u = n(e.temperature);
				s.value = this.draftTemperature ?? String(a && u != null ? Math.round(o === "°C" ? u * 9 / 5 + 32 : u) : 350);
				let d = b("label", "Temperature (°F)");
				d.append(s);
				let f = b("p", c(s.value, "°F"));
				s.addEventListener("input", () => {
					this.draftTemperature = s.value, f.textContent = c(s.value, "°F");
				});
				let p = b("select");
				for (let e of i) {
					let t = b("option", e);
					t.value = e, p.append(t);
				}
				p.value = a ? r : i.includes("Bake") ? "Bake" : i[0] || "";
				let m = b("label", "Cooking mode");
				m.append(p);
				let h = b("p", this.canHeat() ? "Remote Enable is on. Cook duration and delayed start are set at the oven." : "Remote heat controls are unavailable."), g = this.state("probe"), _ = b("p", t(g) ? `Food probe · ${c(g.state, g.attributes?.unit_of_measurement)}` : ""), v = b("button", r === "off" ? "Start Bake" : "Apply temperature"), y = b("button", "Change running mode"), x = () => {
					v.disabled = !this.canHeat() || r === "off" && p.value !== "Bake" || r !== "off" && !a, y.disabled = !this.canHeat() || !a || p.value === r, r === "off" && p.value !== "Bake" && this.canHeat() ? h.textContent = "Start this mode at the oven. Bake can start here at the selected temperature." : h.textContent = this.canHeat() ? "Remote Enable is on. Cook duration and delayed start are set at the oven." : "Remote heat controls are unavailable.";
				};
				p.addEventListener("change", x), x(), v.addEventListener("click", () => {
					let e = l(s.value, o, this.state("oven")?.attributes);
					if (e == null) {
						h.textContent = "Enter a temperature within the limits reported by the oven.";
						return;
					}
					let t = r === "off";
					this.confirm(t ? "Start Bake?" : "Change oven temperature?", `Set ${c(s.value, "°F")}.`, () => {
						this.canHeat() && this.state("oven")?.attributes?.operation_mode === r ? this.send("oven", "set_temperature", { temperature: e }) : this.showError("Oven status changed. Open Cook to review the current state.");
					});
				}), y.addEventListener("click", () => {
					let e = p.value;
					this.confirm(`Switch to ${e}?`, "The oven keeps its current target temperature when changing modes.", () => {
						let t = this.state("oven")?.attributes;
						this.canHeat() && t?.operation_mode === r && t.operation_list?.includes(e) && e !== "off" && this.send("oven", "set_operation_mode", { operation_mode: e });
					});
				}), this.open("Oven cooking", [
					m,
					d,
					f,
					h,
					_,
					v,
					...a ? [y] : []
				]);
			}
			settingsPanel() {
				let e = [
					["convection", "Convection conversion"],
					["sound", "Sound level"],
					["tone", "End tone"],
					["clock", "Clock format"]
				].filter(([e]) => this.config[e]).map(([e, t]) => {
					let n = b("button", t);
					return n.type = "button", n.addEventListener("click", () => {
						this.dialog.close(), this.info(e);
					}), n;
				});
				this.open("Oven settings", e.length ? e : [b("p", "Choose settings entities in the card editor.")]);
			}
		},
		"Wall oven with dual-unit temperatures and optional GE Home controls."
	]
];
if (typeof window < "u") {
	window.customCards ??= [];
	for (let [e, t, n] of D) customElements.get(e) || (customElements.define(e, t), window.customCards.push({
		type: e,
		name: `Kitchen · ${t.label}`,
		description: n,
		preview: !0
	}));
}
