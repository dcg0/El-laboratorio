"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

const catalogContext = { window: {} };
vm.runInNewContext(read("assets/js/lucy-catalog.js"), catalogContext, {
  filename: path.join(root, "assets/js/lucy-catalog.js"),
});
const catalog = catalogContext.window.LUCY_CATALOG;
assert.ok(Array.isArray(catalog), "LUCY_CATALOG debe ser un arreglo");
assert.equal(catalog.length, 36, "Lucy debe tener exactamente 36 entradas");

// Aísla las funciones puras de búsqueda/respuesta de index.js. No ejecuta el DOM
// ni modifica el archivo de producción. Se corta antes de la lógica de eventos.
const source = read("assets/js/index.js");
const helperStart = source.indexOf("const normalize=");
const helperEnd = source.indexOf("\nlet closeTimer", helperStart);
assert.notEqual(helperStart, -1, "no se encontró el helper normalize de Lucy");
assert.notEqual(helperEnd, -1, "no se encontró el límite de los helpers de Lucy");
const helperSource = [
  "const catalog=window.LUCY_CATALOG;",
  source.slice(helperStart, helperEnd),
  "globalThis.__lucyReply=lucyReply;",
  "globalThis.__lucyAnswerFor=lucyAnswerFor;",
].join("\n");
const replyContext = { window: { LUCY_CATALOG: catalog } };
vm.runInNewContext(helperSource, replyContext, {
  filename: path.join(root, "assets/js/index.js") + " [lucy helpers]",
});
const reply = replyContext.__lucyReply;
assert.equal(typeof reply, "function", "lucyReply debe ser una función");

const stripHtml = (value) => String(value).replace(/<[^>]+>/g, " ");
const hrefs = (value) => [...String(value).matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
const failures = [];
const check = (label, condition, detail) => {
  if (!condition) failures.push(`${label}: ${detail}`);
};
check("seguridad/salida HTML", !source.includes("item.innerHTML"),
  "las respuestas de Lucy no deben insertarse con innerHTML");
check("seguridad/salida HTML", source.includes("escapeHtml"),
  "falta el escape de datos del catálogo antes de crear enlaces");
const maliciousEntry = {name: 'A<img src=x onerror=alert(1)>', card: 'x" onclick="alert(1)',
  desc: '<img src=x onerror=alert(1)>', platform: 'Web', needs: '<svg onload=alert(1)>',
  links: [['<img src=x onerror=alert(1)>', 'https://example.com/" onclick="alert(1)', 1]]};
for (const intent of ['download', 'need', 'what']) {
  const result = replyContext.__lucyAnswerFor(maliciousEntry, intent);
  check(`seguridad/${intent}`, !result.includes('<img') && !result.includes('<svg') && !result.includes('" onclick='),
    `texto del catálogo no escapado: ${result}`);
}
const rawAnswer = (question) => String(reply(question));
const answer = (question) => stripHtml(rawAnswer(question));

// Las 36 entradas: función, necesidades/plataforma y descarga/enlace.
for (const entry of catalog) {
  // Los nombres compartidos necesitan contexto explícito para evitar confusión.
  const queryName = ["ELM327", "planeta"].includes(entry.name) ? `${entry.name} repo` : entry.name;
  const functionRaw = rawAnswer(`¿Qué hace ${queryName}?`);
  const functionAnswer = stripHtml(functionRaw);
  check(`función/${entry.name}`, functionAnswer.includes(entry.name),
    `no seleccionó la entrada; respuesta: ${functionAnswer}`);
  check(`función/${entry.name}`, functionAnswer.includes(entry.desc.slice(0, 24)),
    `no explicó la función; respuesta: ${functionAnswer}`);
  check(`función/${entry.name}`, functionRaw.includes(`href="#${entry.card}"`),
    `no incluyó la tarjeta #${entry.card}; respuesta: ${functionAnswer}`);

  const needAnswer = answer(`¿Qué necesito para ${queryName}?`);
  check(`necesidades/${entry.name}`, needAnswer.includes(entry.name),
    `no seleccionó la entrada; respuesta: ${needAnswer}`);
  check(`necesidades/${entry.name}`, needAnswer.includes(entry.needs),
    `no incluyó needs="${entry.needs}"; respuesta: ${needAnswer}`);
  check(`necesidades/${entry.name}`, needAnswer.includes(entry.platform.replace(/\.$/, "")),
    `no incluyó platform="${entry.platform}"; respuesta: ${needAnswer}`);

  const downloadRaw = rawAnswer(`¿Cómo descargo ${queryName}?`);
  const downloadAnswer = stripHtml(downloadRaw);
  const expectedLinks = entry.links.filter((link) => link[2]).map((link) => link[1]);
  const expectedDownloadLinks = expectedLinks.length
    ? expectedLinks
    : entry.links.map((link) => link[1]);
  check(`descarga/${entry.name}`, downloadAnswer.includes(entry.name),
    `no seleccionó la entrada; respuesta: ${downloadAnswer}`);
  check(`descarga/${entry.name}`, expectedDownloadLinks.some((href) => downloadRaw.includes(`href="${href}"`)),
    `no incluyó enlace esperado (${expectedDownloadLinks.join(", ")}); respuesta: ${downloadAnswer}`);
  check(`descarga/${entry.name}`, downloadRaw.includes(`href="#${entry.card}"`),
    `no incluyó la tarjeta #${entry.card}; respuesta: ${downloadAnswer}`);
  if (!expectedLinks.length) {
    check(`descarga/${entry.name}`, downloadAnswer.includes("Enlaces de"),
      `una entrada sin APK/release debe ofrecer sus enlaces; respuesta: ${downloadAnswer}`);
  }
}

// Una variante de búsqueda por alias para cada entrada (36 selecciones adicionales).
for (const entry of catalog) {
  const variant = entry.aliases[0];
  const variantRaw = rawAnswer(`¿Qué hace ${variant}?`);
  const variantAnswer = stripHtml(variantRaw);
  check(`variante/${entry.name} (${variant})`, variantAnswer.includes(entry.name),
    `alias no resolvió la entrada; respuesta: ${variantAnswer}`);
  check(`variante/${entry.name} (${variant})`, variantRaw.includes(`href="#${entry.card}"`),
    `alias no llevó a #${entry.card}; respuesta: ${variantAnswer}`);
}

// La consulta compartida no debe producir una selección arbitraria (falso positivo).
const ambiguousRaw = rawAnswer("¿Qué hace ELM327?");
const ambiguous = stripHtml(ambiguousRaw);
check("selección ambigua/ELM327", ambiguous.startsWith("Encontré varias opciones:"),
  `seleccionó una entrada sin pedir precisión; respuesta: ${ambiguous}`);
check("selección ambigua/ELM327", ambiguous.includes("DC-ELM327") && ambiguous.includes("DC-ELM327 HC"),
  `no mostró las opciones ELM327 relevantes; respuesta: ${ambiguous}`);
check("selección ambigua/ELM327", !hrefs(ambiguousRaw).length,
  `falso positivo: una consulta ambigua entregó enlaces accionables; respuesta: ${ambiguous}`);

for (const [question, expected] of [
  ["Hola, ¿cómo descargo PoketGame?", "tarjeta-poketgame"],
  ["¿Cuál es el repositorio ELM327?", "descargas"],
  ["¿Dónde está DCADMIN en GitHub?", "tarjeta-dcadmin"],
]) {
  const result = rawAnswer(question);
  check(`pregunta mixta/${question}`, result.includes(`href="#${expected}"`),
    `no ofreció el proyecto solicitado: ${stripHtml(result)}`);
}

// Desconocidas: no deben reciclar una entrada conocida ni inventar un enlace.
for (const question of [
  "¿Qué hace el unicornio cuántico ZX-999?",
  "descarga la aplicación inexistente Nebula-404",
  "¿Qué necesito para una herramienta que no existe?",
]) {
  const unknownRaw = rawAnswer(question);
  const unknown = stripHtml(unknownRaw);
  check(`desconocida/${question}`, unknown.includes("No tengo ese dato"),
    `no usó el fallback; respuesta: ${unknown}`);
  check(`desconocida/${question}`, hrefs(unknownRaw).length === 0,
    `falso positivo: inventó o devolvió un enlace; respuesta: ${unknown}`);
}

// Sin lanzador fijo: Lucy solo se abre desde el botón Info (data-lucy-open)
check("sin-icono-fijo", !source.includes("lucy-chat-trigger"),
  "index.js aún referencia el icono fijo circular de Lucy");
check("sin-icono-fijo", !source.includes("showInvite"),
  "index.js aún muestra la invitación temporal flotante de Lucy");
check("sin-icono-fijo", source.includes("data-lucy-open"),
  "falta la apertura del chat desde el botón Info de la tarjeta");
if (failures.length) {
  console.error(`lucy-answers.test.cjs: ${failures.length} fallas concretas`);
  for (const failure of failures) console.error(`- ${failure}`);
  assert.fail(`${failures.length} verificaciones fallaron; ver el diagnóstico anterior`);
}

console.log(`lucy-answers.test.cjs OK: ${catalog.length} entradas; ${catalog.length * 3} preguntas base + ${catalog.length} variantes + selección/desconocidas`);
