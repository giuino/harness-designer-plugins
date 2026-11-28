const ID = "0xdevdav.automotive-pinout";
const key = (name) => `plugin.${ID}.${name}`;
const SVG_NS = "http://www.w3.org/2000/svg";

// Coordinates are taken from the supplied draw.io groups (DTM04-8P: 160x100;
// DTM06-8P: 139x87). Pin positions are cavity centres in group coordinates.
const CONNECTORS = [
  {
    match: /DTM04\s*[- ]?\s*8P/i,
    name: "DTM04-8P",
    width: 160,
    height: 100,
    pins: {
      "1": [113, 38.25], "2": [92, 38.25], "3": [70, 38.25], "4": [49, 38.25],
      "5": [49, 61.75], "6": [70, 61.75], "7": [92, 61.75], "8": [113, 61.75],
    },
  },
  {
    match: /DTM06\s*[- ]?\s*8P/i,
    name: "DTM06-8P",
    width: 139,
    height: 87,
    pins: {
      "1": [37, 29], "2": [58, 29], "3": [80, 29], "4": [101, 29],
      "5": [101, 59], "6": [79, 59], "7": [58, 59], "8": [37, 59],
    },
  },
];

const COLORS = {
  black: "#222222", bk: "#222222", sw: "#222222", nero: "#222222",
  white: "#ffffff", wt: "#ffffff", ws: "#ffffff", bianco: "#ffffff",
  red: "#d32f2f", rd: "#d32f2f", rt: "#d32f2f", rosso: "#d32f2f",
  blue: "#1976d2", bu: "#1976d2", bl: "#1976d2", blu: "#1976d2",
  green: "#388e3c", gn: "#388e3c", ge: "#fbc02d", yellow: "#fbc02d", giallo: "#fbc02d",
  brown: "#795548", bn: "#795548", br: "#795548", marrone: "#795548",
  grey: "#757575", gray: "#757575", gy: "#757575", gr: "#757575", grigio: "#757575",
  orange: "#ef6c00", og: "#ef6c00", arancione: "#ef6c00",
  violet: "#7b1fa2", purple: "#7b1fa2", vt: "#7b1fa2",
  pink: "#ec407a", pk: "#ec407a", rosa: "#ec407a",
};

function svgEl(tag, attrs = {}) {
  const element = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs)) element.setAttribute(name, String(value));
  return element;
}

function normalizeHeader(value) {
  return String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

function columnIndex(headers, pattern, fallback = -1) {
  const index = headers.findIndex((header) => pattern.test(normalizeHeader(header)));
  return index < 0 ? fallback : index;
}

function colorParts(value) {
  const raw = String(value ?? "").trim();
  if (!raw) return [];
  return raw.split("/").map((part) => {
    const token = part.trim().toLowerCase();
    if (/^#[0-9a-f]{3,8}$/i.test(token)) return token;
    if (/^(rgb|hsl)a?\(/i.test(token)) return token;
    return COLORS[token] ?? COLORS[token.split(/\s+/)[0]] ?? "#777777";
  }).slice(0, 2);
}

function makeText(tag, attrs, value) {
  const element = svgEl(tag, attrs);
  element.textContent = value;
  return element;
}

function drawConnector(svg, connector, originX, originY, scale) {
  const shell = svgEl("g", { transform: `translate(${originX} ${originY}) scale(${scale})` });
  // Simplified vector tracing of the supplied draw.io connector artwork.
  shell.append(svgEl("rect", { x: 10, y: connector === CONNECTORS[0] ? 0 : 4, width: connector === CONNECTORS[0] ? 140 : 118, height: 90, rx: 16, fill: "#dedede", stroke: "#555", "stroke-width": 2 }));
  shell.append(svgEl("rect", { x: connector === CONNECTORS[0] ? 20 : 20, y: connector === CONNECTORS[0] ? 10 : 14, width: connector === CONNECTORS[0] ? 120 : 98, height: 70, rx: 14, fill: "#eeeeee", stroke: "#777", "stroke-width": 1.5 }));
  shell.append(svgEl("rect", { x: connector === CONNECTORS[0] ? 30 : 20, y: connector === CONNECTORS[0] ? 20 : 14, width: connector === CONNECTORS[0] ? 100 : 98, height: 60, rx: 11, fill: "#fad7ac", stroke: "#b46504", "stroke-width": 2 }));

  // Rear-view cavity markers, numbered as in the source drawing.
  for (const [number, [x, y]] of Object.entries(connector.pins)) {
    shell.append(svgEl("circle", { cx: x, cy: y, r: 5.2, fill: "#fff8ed", stroke: "#8a5a27", "stroke-width": 0.8 }));
    shell.append(makeText("text", { x, y: y + 2.7, "text-anchor": "middle", "font-family": "sans-serif", "font-size": 6.5, fill: "#222" }, number));
  }
  svg.append(shell);
}

function getPinTable(doc, node) {
  return doc.tables.find((table) => table.node === node.id)
    ?? doc.tables.find((table) => table.kind === "table" && normalizeHeader(table.title).includes(normalizeHeader(node.name)));
}

function pinRecords(table) {
  const headers = table.head ?? [];
  const cavityCol = columnIndex(headers, /cavity|cavita|pin|kammer/, 0);
  const colorCol = columnIndex(headers, /color|colour|colore/, 1);
  const functionCol = columnIndex(headers, /function|funzione|signal|segnale/, -1);
  const destCol = columnIndex(headers, /dest|destination/, -1);

  return table.rows.flatMap((row) => {
    const cavity = String(row[cavityCol] ?? "").trim();
    if (!cavity) return [];
    const label = String(row[functionCol] ?? row[destCol] ?? "").trim();
    return [{ cavity, label, colors: colorParts(row[colorCol]) }];
  });
}

function drawTag(svg, record, pin, side, index, endpointX) {
  const tagY = 44 + index * 78;
  const tagX = side === "left" ? 3 : 317;
  const tagW = 100;
  const tagH = 38;
  const centerY = tagY + tagH / 2;
  const primary = record.colors[0] ?? "#777777";

  // White outline keeps colored tails legible over the connector artwork.
  svg.append(svgEl("line", { x1: pin.x, y1: pin.y, x2: endpointX, y2: centerY, stroke: "#fff", "stroke-width": 6, "stroke-linecap": "round" }));
  svg.append(svgEl("line", {
    x1: pin.x, y1: pin.y, x2: endpointX, y2: centerY,
    stroke: primary, "stroke-width": 3.5, "stroke-linecap": "round",
    ...(record.colors.length > 1 ? { "stroke-dasharray": "6 4" } : {}),
  }));

  svg.append(svgEl("rect", { x: tagX, y: tagY, width: tagW, height: tagH, rx: 7, fill: "#fff", stroke: primary, "stroke-width": 1.5 }));
  if (record.colors.length > 1) {
    svg.append(svgEl("rect", { x: tagX + 2, y: tagY + 2, width: 5, height: tagH - 4, rx: 2, fill: primary }));
    svg.append(svgEl("rect", { x: tagX + 7, y: tagY + 2, width: 5, height: tagH - 4, rx: 2, fill: record.colors[1] }));
  }
  const textX = tagX + (record.colors.length > 1 ? 17 : 8);
  svg.append(makeText("text", { x: textX, y: tagY + 16, "font-family": "sans-serif", "font-size": 12, "font-weight": 700, fill: "#222" }, record.cavity));
  if (record.label) {
    const short = record.label.length > 11 ? `${record.label.slice(0, 10)}…` : record.label;
    const detail = makeText("text", { x: textX, y: tagY + 30, "font-family": "sans-serif", "font-size": 9, fill: "#444" }, short);
    detail.setAttribute("title", record.label);
    svg.append(detail);
  }
}

function render(container, selection, app, api) {
  container.replaceChildren();
  const heading = document.createElement("h3");
  heading.textContent = api.t(key("title"));
  container.append(heading);

  const node = selection?.type === "node" ? app.doc.nodes.find((item) => item.id === selection.id) : null;
  if (!node || node.kind !== "connector") {
    const hint = document.createElement("p");
    hint.textContent = api.t(key("select"));
    container.append(hint);
    return;
  }

  const table = getPinTable(app.doc, node);
  if (!table) {
    const hint = document.createElement("p");
    hint.textContent = api.t(key("noTable"));
    container.append(hint);
    return;
  }

  const matchName = `${node.name} ${table.title ?? ""} ${table.housing ?? ""}`;
  const connector = CONNECTORS.find((item) => item.match.test(matchName));
  if (!connector) {
    const hint = document.createElement("p");
    hint.textContent = api.t(key("unsupported"));
    container.append(hint);
    return;
  }

  const records = pinRecords(table);
  if (!records.length) {
    const hint = document.createElement("p");
    hint.textContent = api.t(key("noPins"));
    container.append(hint);
    return;
  }

  const title = document.createElement("p");
  title.textContent = `${connector.name} — ${api.t(key("rear"))}`;
  container.append(title);

  const svg = svgEl("svg", { viewBox: "0 0 420 370", role: "img", "aria-label": `${connector.name}, ${api.t(key("rear"))}`, style: "width:100%;height:auto;max-width:520px;display:block;margin:auto;background:#fafafa;border:1px solid #ddd;border-radius:8px" });
  const scale = 1.32;
  const originX = (420 - connector.width * scale) / 2;
  const originY = 130;
  drawConnector(svg, connector, originX, originY, scale);

  const left = [];
  const right = [];
  for (const record of records) {
    const position = connector.pins[record.cavity];
    if (!position) continue;
    const pin = { x: originX + position[0] * scale, y: originY + position[1] * scale };
    (position[0] < connector.width / 2 ? left : right).push({ record, pin });
  }
  left.sort((a, b) => a.pin.y - b.pin.y || a.pin.x - b.pin.x);
  right.sort((a, b) => a.pin.y - b.pin.y || a.pin.x - b.pin.x);
  left.forEach(({ record, pin }, index) => drawTag(svg, record, pin, "left", index, 103));
  right.forEach(({ record, pin }, index) => drawTag(svg, record, pin, "right", index, 317));
  container.append(svg);

  const note = document.createElement("small");
  note.textContent = api.t(key("note"));
  container.append(note);
}

export default {
  id: ID,
  name: "Automotive connector pinout",
  version: "0.1.0",
  author: "0xDevDav community",
  description: "Shows a rear-view connector diagram with cavity labels and wire-color tails",

  activate(api) {
    api.i18n.add("en", {
      [key("title")]: "Connector pinout",
      [key("select")]: "Select a connector node to show its pinout.",
      [key("noTable")]: "The selected connector has no cavity table.",
      [key("unsupported")]: "This prototype supports DTM04-8P and DTM06-8P. Set the housing or connector name to one of these.",
      [key("noPins")]: "No cavity rows were found in this table.",
      [key("rear")]: "rear view",
      [key("note")]: "Prototype drawing; verify cavity orientation and wiring against the connector datasheet.",
    });
    api.i18n.add("it", {
      [key("title")]: "Piedinatura connettore",
      [key("select")]: "Seleziona un nodo connettore per mostrare la piedinatura.",
      [key("noTable")]: "Il connettore selezionato non ha una tabella cavità.",
      [key("unsupported")]: "Questo prototipo supporta DTM04-8P e DTM06-8P. Imposta il nome dell'alloggiamento o del connettore su uno di questi.",
      [key("noPins")]: "Non sono state trovate righe cavità in questa tabella.",
      [key("rear")]: "vista posteriore",
      [key("note")]: "Disegno prototipo; verifica orientamento delle cavità e cablaggio sulla scheda tecnica del connettore.",
    });

    api.ui.sidebarSection((container, selection, app) => render(container, selection, app, api));
  },
};
