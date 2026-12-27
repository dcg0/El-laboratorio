"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const catalogSource = fs.readFileSync(path.join(root, "assets/js/lucy-catalog.js"), "utf8");
const sandbox = { window: {} };
vm.runInNewContext(catalogSource, sandbox);
const catalog = sandbox.window.LUCY_CATALOG;
assert.ok(Array.isArray(catalog), "LUCY_CATALOG debe ser un arreglo");

const names = catalog.map((e) => e.name);
["DC LINUX","DCTUNERSTUDIO #0","DCTUNERSTUDIO #1","DCSCANNER","DC-ELM327","DC-ELM327 HC","DC STUDIO RED","DC STUDIO BLUE","ROJO","S.I.D.C.","AlternaDC","DCSGPS","DCESP32","DCADMIN","SuperRASP","DCBOT","DCos","LUCY","POKETGAME","DC vs Wizz","3DC","PLANeT-DC","DCNConect","DCNConect XP","DC-LAB","¿Próximamente?","DCTT","DC-link OBDII","Termux Menu M5","D-Car ECU","DCecuelm327","DCemulator","ELM327","planeta","Agente DC Lucy"].forEach((n) => {
  assert.ok(names.includes(n), `falta ${n} en el catálogo`);
});

const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
catalog.forEach((e) => {
  assert.ok(e.desc && e.platform && e.needs, `${e.name}: faltan desc/platform/needs`);
  assert.ok(Array.isArray(e.links) && e.links.length, `${e.name}: faltan enlaces`);
  e.links.forEach((l) => {
    assert.ok(l[0] && l[1], `${e.name}: enlace incompleto`);
  });
  if (e.card !== "descargas") {
    assert.ok(html.includes(`id="${e.card}"`), `${e.name}: ancla #${e.card} no existe en index.html`);
  }
});

// Discrepancias corregidas: textos viejos fuera de la guía
assert.ok(!html.includes("Sistema Integral de Diagnóstico y Control"), "S.I.D.C. viejo sigue presente");
assert.ok(html.includes("Soluciones Integrales Cázares"), "S.I.D.C. corregido ausente");
assert.ok(html.includes('href="dctuner.html"'), "enlace DCTUNERSTUDIO #1 ausente");

// Botón Info en la tarjeta de Lucy
assert.ok(html.includes('id="tarjeta-lucy"'), "tarjeta-lucy ausente");
assert.ok(html.includes('class="lucy-info-button" data-lucy-open'), "botón Info ausente");
assert.ok(html.includes(">Info</button>"), "texto Info ausente");

// Chat: scroll propio, escritura fuera del scroll y campos de 16px
assert.ok(html.includes('id="lucy-chat-scroll"'), "scroll propio ausente");
assert.ok(html.includes('<textarea aria-label="Mensaje para Lucy"'), "textarea ausente");
assert.ok(html.includes("assets/js/lucy-catalog.js"), "carga del catálogo ausente");

const js = fs.readFileSync(path.join(root, "assets/js/index.js"), "utf8");
assert.ok(js.includes("LUCY_CATALOG"), "index.js no usa el catálogo");
assert.ok(js.includes("data-lucy-open"), "index.js no abre el chat desde Info");
assert.ok(js.includes("lucy-suggestion") || js.includes("seedSuggestions"), "preguntas sugeridas ausentes");

// Sin lanzador fijo de Lucy: el chat solo se abre desde el botón Info de su tarjeta
assert.ok(!html.includes('id="lucy-chat-trigger"'), "icono fijo circular de Lucy sigue presente");
assert.ok(!html.includes('id="lucy-invite"'), "invitación flotante de Lucy sigue presente");
assert.ok(!js.includes("lucy-chat-trigger"), "index.js aún referencia el icono fijo de Lucy");
assert.ok(!js.includes("showInvite"), "index.js aún muestra la invitación temporal de Lucy");
console.log(`lucy-catalog.test.cjs OK (${catalog.length} entradas)`);
