// Gera os slides da apresentação (apresentacao.pptx) a partir de dados.json.
// Uso: python3 dados.py && node make_slides.js   (requer o pacote pptxgenjs)
const fs = require("fs");
const path = require("path");
const pptxgen = require("pptxgenjs");

const DIR = __dirname;
const dados = JSON.parse(fs.readFileSync(path.join(DIR, "dados.json"), "utf8"));
const OUT = path.join(DIR, "apresentacao.pptx");
const APPLY_THEME = process.env.APPLY_THEME; // scripts/apply_theme.js do skill pptx (opcional)

const THEME = {
  name: "JIFC",
  headFontFace: "Cambria",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "1F2328", lt1: "FFFFFF", dk2: "1E3A2B", lt2: "F1F4F2",
    accent1: "2A78D6", accent2: "EB6834", accent3: "3F7F55", accent4: "9AA69E",
    accent5: "5B6168", accent6: "DCE3DE", hlink: "2A78D6", folHlink: "6250D6",
  },
};
const HEX = THEME.colors;

const pres = new pptxgen();
pres.layout = "LAYOUT_16x9"; // 10 x 5.625 in
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = "Simulated Annealing para o JIFC";
pres.author = "Antônio Sarti e Giovanni Paredes";
const C = pres.SchemeColor;

// ---------------------------------------------------------------- texto rico
// **negrito**, _{subscrito}, ^{sobrescrito} e _x (subscrito de um caractere).
function runs(s, base = {}) {
  const out = [];
  const re = /(\*\*[^*]+\*\*|_\{[^}]+\}|\^\{[^}]+\}|_[A-Za-z0-9])/g;
  let last = 0, m;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push({ text: s.slice(last, m.index), options: { ...base } });
    const t = m[0];
    if (t.startsWith("**")) out.push({ text: t.slice(2, -2), options: { ...base, bold: true } });
    else if (t.startsWith("_{")) out.push({ text: t.slice(2, -1), options: { ...base, subscript: true } });
    else if (t.startsWith("^{")) out.push({ text: t.slice(2, -1), options: { ...base, superscript: true } });
    else out.push({ text: t.slice(1), options: { ...base, subscript: true } });
    last = re.lastIndex;
  }
  if (last < s.length) out.push({ text: s.slice(last), options: { ...base } });
  return out;
}

// Vários parágrafos (com ou sem marcador) em um só bloco de texto.
function paragraphs(list, base = {}) {
  const { bullet, ...rest } = base;  // marcador só no 1º trecho, senão cada trecho vira parágrafo
  const out = [];
  list.forEach((p, i) => {
    const r = runs(p, rest);
    if (bullet) r[0].options.bullet = bullet;
    if (i < list.length - 1) r[r.length - 1].options.breakLine = true;
    out.push(...r);
  });
  return out;
}

const nbsp = " ";
const fmtInt = (x) => Math.round(x).toString().replace(/\B(?=(\d{3})+(?!\d))/g, nbsp);
const fmtDec = (x, d) => x.toFixed(d).replace(".", ",").replace("-", "−");

// ---------------------------------------------------------------- layouts
pres.defineSlideMaster({
  title: "CAPA",
  background: { color: HEX.dk2 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.7, y: 1.35, w: 8.6, h: 1.7,
        fontFace: THEME.headFontFace, fontSize: 34, bold: true, color: C.background1, valign: "bottom", align: "left", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: 0.7, y: 3.3, w: 8.6, h: 1.3,
        fontSize: 16, color: C.accent6, valign: "top", align: "left", margin: 0 }, text: "" } },
  ],
});

pres.defineSlideMaster({
  title: "CONTEUDO",
  background: { color: HEX.lt1 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.5, y: 0.3, w: 9.0, h: 1.1,
        fontFace: THEME.headFontFace, fontSize: 28, bold: true, color: C.text1, valign: "top", align: "left", margin: 0 }, text: "" } },
  ],
  slideNumber: { x: 9.05, y: 5.2, w: 0.5, h: 0.3, fontSize: 10, color: HEX.accent5, align: "right" },
});

pres.defineSlideMaster({
  title: "FECHO",
  background: { color: HEX.dk2 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.5, y: 0.3, w: 9.0, h: 0.8,
        fontFace: THEME.headFontFace, fontSize: 28, bold: true, color: C.background1, valign: "top", align: "left", margin: 0 }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: 0.5, y: 1.4, w: 9.0, h: 3.6,
        fontSize: 18, color: C.background1, valign: "top", margin: 0 }, text: "" } },
  ],
  slideNumber: { x: 9.05, y: 5.2, w: 0.5, h: 0.3, fontSize: 10, color: HEX.accent4, align: "right" },
});

// ---------------------------------------------------------------- 1. capa
pres.addSection({ title: "Abertura" });
let s = pres.addSlide({ masterName: "CAPA", sectionTitle: "Abertura" });
s.addText("Simulated Annealing para o Jardim Imperial das Flores Caprichosas", { placeholder: "title" });
s.addText(paragraphs([
  "Antônio Carlos Gonçalves Sarti · Giovanni Rosell Paredes dos Santos",
  "INF05010 Otimização Combinatória · UFRGS · 16 de dezembro de 2026",
]), { placeholder: "body" });
s.addNotes(
  "Bom dia. Nosso trabalho é o Jardim Imperial das Flores Caprichosas, o JIFC, resolvido com " +
  "um modelo de programação inteira no HiGHS e com Simulated Annealing.");

// ---------------------------------------------------------------- 2. problema
pres.addSection({ title: "Problema e modelo" });
s = pres.addSlide({ masterName: "CONTEUDO", sectionTitle: "Problema e modelo" });
s.addText("Cultivar setores conexos ao Palácio sem estourar o aqueduto", { placeholder: "title" });

// Ilustração: grafo pequeno com a solução destacada.
const nodes = {
  P: [1.15, 2.45], A: [2.3, 1.85], B: [2.35, 3.15], Cn: [3.5, 2.45], E: [3.55, 3.75],
  D: [1.05, 3.85], F: [2.3, 4.45], G: [4.25, 1.75],
};
const cultivated = new Set(["P", "A", "B", "Cn", "E"]);
const edges = [["P", "A"], ["P", "B"], ["P", "D"], ["A", "Cn"], ["B", "Cn"], ["B", "F"], ["Cn", "E"],
  ["Cn", "G"], ["D", "F"], ["E", "F"], ["A", "G"]];
const R = 0.24;
edges.forEach(([u, v], k) => {
  const [x1, y1] = nodes[u], [x2, y2] = nodes[v];
  const inC = cultivated.has(u) && cultivated.has(v);
  s.addShape(pres.shapes.LINE, {
    x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1) || 0.001, h: Math.abs(y2 - y1) || 0.001,
    flipV: (x2 - x1) * (y2 - y1) < 0,
    line: { color: inC ? HEX.accent3 : HEX.accent4, width: inC ? 2.5 : 1 },
    objectName: `s2_aresta_${k}`,
  });
});
Object.entries(nodes).forEach(([k, [x, y]]) => {
  const isP = k === "P", inC = cultivated.has(k);
  s.addShape(pres.shapes.OVAL, {
    x: x - R, y: y - R, w: 2 * R, h: 2 * R,
    fill: { color: isP ? HEX.dk2 : inC ? HEX.accent3 : HEX.lt1 },
    line: { color: inC ? (isP ? HEX.dk2 : HEX.accent3) : HEX.accent4, width: 1.25 },
    objectName: `s2_setor_${k}`,
  });
  if (isP) s.addText("P", { x: x - R, y: y - R, w: 2 * R, h: 2 * R, align: "center", valign: "middle",
    fontSize: 14, bold: true, color: C.background1, margin: 0, isTextBox: true, objectName: "s2_palacio_rotulo" });
});
// Legenda da ilustração.
[["Palácio", HEX.dk2, HEX.dk2], ["cultivado", HEX.accent3, HEX.accent3], ["não cultivado", HEX.lt1, HEX.accent4]]
  .forEach(([label, fill, line], k) => {
    const x = 0.6 + k * 1.3;
    s.addShape(pres.shapes.OVAL, { x, y: 4.98, w: 0.18, h: 0.18, fill: { color: fill }, line: { color: line, width: 1 },
      objectName: `s2_leg_marca_${k}` });
    s.addText(label, { x: x + 0.24, y: 4.9, w: 1.05, h: 0.34, fontSize: 12, color: HEX.accent5, margin: 0,
      valign: "middle", isTextBox: true, objectName: `s2_leg_texto_${k}` });
  });

s.addText(paragraphs([
  "**Solução:** conjunto C de setores que contém o Palácio p e induz subgrafo conexo",
  "**Água:** até dois setores florescem ao mesmo tempo, então W(C) = Σ a_i + (dois maiores f_i) ≤ H",
  "**Objetivo:** maximizar o esplendor Σ e_i",
  "**Instâncias:** 12, com 500 a 2000 setores",
], { fontSize: 16, color: C.text1, bullet: true, paraSpaceAfter: 8 }),
{ x: 4.85, y: 1.6, w: 4.65, h: 3.4, valign: "top", margin: 0, isTextBox: true, objectName: "s2_definicao" });
s.addNotes(
  "O jardim é um grafo de setores. Escolhemos um conjunto de setores para cultivar: ele precisa conter o " +
  "Palácio e ser conexo, isto é, dá para andar do Palácio a qualquer setor cultivado passando só por " +
  "setores cultivados. Cada setor dá esplendor e gasta água; se florescer, gasta água extra, e no máximo " +
  "dois florescem juntos. Então a água no pior caso é a soma normal mais os dois maiores extras, e ela " +
  "não pode passar da capacidade H. Queremos o máximo de esplendor. São 12 instâncias, de 500 a 2000 setores.");

// ---------------------------------------------------------------- 3. modelo
s = pres.addSlide({ masterName: "CONTEUDO", sectionTitle: "Problema e modelo" });
s.addText("O modelo usa fluxo para a conectividade e uma linearização para a água", { placeholder: "title" });
const modelo = [
  ["max  Σ e_i x_i", "esplendor dos setores cultivados (x_i = 1)"],
  ["x_p = 1", "o Palácio é sempre cultivado"],
  ["Σ a_i x_i + 2t + Σ s_i ≤ H,   s_i ≥ f_i x_i − t", "água no pior caso: 2t + Σ s_i = dois maiores f_i"],
  ["Σ_{j} y_{ji} − Σ_{j} y_{ij} = x_i,   i ≠ p", "cada setor cultivado recebe 1 unidade de fluxo"],
  ["y_{ij} ≤ (n − 1) x_i,   y_{ij} ≤ (n − 1) x_j", "o fluxo só passa entre setores cultivados"],
  ["x_i ∈ {0, 1},   y, t, s ≥ 0", ""],
];
modelo.forEach(([f, e], k) => {
  const y = 1.55 + k * 0.5;
  s.addText(runs(f, { fontFace: THEME.headFontFace, fontSize: 16, color: C.text1 }),
    { x: 0.5, y, w: 4.5, h: 0.45, valign: "middle", margin: 0, isTextBox: true, objectName: `s3_formula_${k}` });
  if (e) s.addText(runs(e, { fontSize: 14, color: C.accent5 }),
    { x: 5.1, y, w: 4.4, h: 0.45, valign: "middle", margin: 0, isTextBox: true, objectName: `s3_explica_${k}` });
});
s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.5, y: 4.6, w: 9.0, h: 0.55, rectRadius: 0.06,
  fill: { color: HEX.lt2 }, line: { type: "none" }, objectName: "s3_nota_fundo" });
s.addText(runs("Escrita por cenário, a restrição de água teria 1 + n + n(n − 1)/2 linhas (2 milhões com n = 2000). " +
  "Resolvido com o HiGHS 1.15, 1 thread, 30 min por instância.", { fontSize: 13, color: C.text1 }),
{ x: 0.65, y: 4.6, w: 8.7, h: 0.55, valign: "middle", margin: 0, isTextBox: true, objectName: "s3_nota" });
s.addNotes(
  "O modelo tem x_i binária para cultivar cada setor. A água: na formulação original há uma restrição para " +
  "cada par de setores que pode florescer, o que dá milhões de linhas. Trocamos por uma forma equivalente: " +
  "com t igual ao segundo maior f, 2t mais a soma dos s_i é exatamente a soma dos dois maiores f " +
  "(linearização de Ogryczak e Tamir). A conectividade é por fluxo: o Palácio manda uma unidade de fluxo " +
  "para cada setor cultivado, e o fluxo só pode passar por setores cultivados; então todos ficam ligados ao " +
  "Palácio. Rodamos no HiGHS, com 30 minutos por instância.");

// ---------------------------------------------------------------- 4. SA
pres.addSection({ title: "Simulated Annealing" });
s = pres.addSlide({ masterName: "CONTEUDO", sectionTitle: "Simulated Annealing" });
s.addText("O SA parte da solução gulosa e só visita soluções viáveis", { placeholder: "title" });
const passos = [
  ["Solução gulosa", "Inclui, enquanto couber, o vizinho com maior e_i / ΔW"],
  ["Sorteio do movimento", "Add 10%, Remove 20%, Swap 70%; até 100 tentativas"],
  ["Teste de viabilidade", "Água em O(1) com os três maiores f_i; conexão por BFS a partir do Palácio"],
  ["Metropolis", "Melhora: aceita. Piora Δ: aceita com probabilidade e^{Δ/T}"],
];
const cw = 2.0, gap = 0.33, cy = 1.55, ch = 2.35;
passos.forEach(([h, b], k) => {
  const x = 0.5 + k * (cw + gap);
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: cy, w: cw, h: ch, rectRadius: 0.08,
    fill: { color: HEX.lt2 }, line: { type: "none" }, objectName: `s4_cartao_${k}` });
  s.addShape(pres.shapes.OVAL, { x: x + 0.15, y: cy + 0.15, w: 0.42, h: 0.42, fill: { color: HEX.accent1 },
    line: { type: "none" }, objectName: `s4_num_fundo_${k}` });
  s.addText(String(k + 1), { x: x + 0.15, y: cy + 0.15, w: 0.42, h: 0.42, align: "center", valign: "middle",
    fontSize: 16, bold: true, color: C.background1, margin: 0, isTextBox: true, objectName: `s4_num_${k}` });
  s.addText(h, { x: x + 0.15, y: cy + 0.67, w: cw - 0.3, h: 0.55, fontSize: 16, bold: true, color: C.text1,
    valign: "top", margin: 0, isTextBox: true, objectName: `s4_cab_${k}` });
  s.addText(runs(b, { fontSize: 14, color: C.text1 }), { x: x + 0.15, y: cy + 1.22, w: cw - 0.3, h: 1.05,
    valign: "top", margin: 0, isTextBox: true, objectName: `s4_txt_${k}` });
  if (k < passos.length - 1) s.addShape(pres.shapes.LINE, { x: x + cw + 0.05, y: cy + ch / 2, w: gap - 0.1, h: 0,
    line: { color: HEX.accent5, width: 1.5, endArrowType: "triangle" }, objectName: `s4_seta_${k}` });
});
s.addText(paragraphs([
  "**Resfriamento:** T ← 0,95 T, com L = 50n iterações por nível; para em T_{min} ou após 100 níveis.",
  "**Temperaturas:** uma caminhada aleatória mede a piora típica d; uma piora d é aceita com probabilidade " +
  "0,5 em T_0 e 10^{−20} em T_{min}, o que dá 82 níveis.",
], { fontSize: 14, color: C.text1, paraSpaceAfter: 4 }),
{ x: 0.5, y: 4.1, w: 9.0, h: 1.05, valign: "top", margin: 0, isTextBox: true, objectName: "s4_parametros" });
s.addNotes(
  "O SA começa de uma solução gulosa: a partir do Palácio, inclui o vizinho com melhor razão esplendor por " +
  "água, enquanto couber. A cada iteração sorteamos um operador: incluir, remover ou trocar um setor, e " +
  "sorteamos um candidato dele, com até 100 tentativas. Testamos a água em tempo constante, porque " +
  "guardamos os três maiores consumos extras, e a conexão com uma busca em largura a partir do Palácio. " +
  "Melhoras são sempre aceitas; pioras com probabilidade e elevado a delta sobre T. A temperatura cai 5% " +
  "por nível, e as temperaturas inicial e final são calibradas a partir da piora típica da instância.");

// ---------------------------------------------------------------- 5. calibração
s = pres.addSlide({ masterName: "CONTEUDO", sectionTitle: "Simulated Annealing" });
s.addText("Calibrar a temperatura final e os operadores rendeu 3,4 pontos sobre a proposta", { placeholder: "title" });
const stats = [
  ["10^{−20}", "p_{min}, antes 10^{−3}: esfriar até quase não aceitar pioras reduziu o desvio médio em 2,0 a 2,3 pontos"],
  ["36% → 9%", "iterações sem movimento ao trocar 40/30/30 por 10/20/70 (Add/Remove/Swap): com a água saturada, quase nenhum Add cabe"],
  ["12 de 12", "instâncias em que a configuração calibrada supera a da proposta"],
];
const sw = 2.8, sg = 0.3;
stats.forEach(([big, label], k) => {
  const x = 0.5 + k * (sw + sg);
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 1.6, w: sw, h: 3.0, rectRadius: 0.08,
    fill: { color: HEX.lt2 }, line: { type: "none" }, objectName: `s5_cartao_${k}` });
  s.addText(runs(big, { fontFace: THEME.headFontFace, fontSize: 30, bold: true, color: C.accent1 }),
    { x: x + 0.2, y: 1.75, w: sw - 0.4, h: 0.85, valign: "middle", margin: 0, isTextBox: true, objectName: `s5_numero_${k}` });
  s.addText(runs(label, { fontSize: 14, color: C.text1 }),
    { x: x + 0.2, y: 2.7, w: sw - 0.4, h: 1.8, valign: "top", margin: 0, isTextBox: true, objectName: `s5_rotulo_${k}` });
});
s.addText(runs("Calibração um fator por vez em jifc01, jifc05 e jifc09 (sementes 101 a 108); α = 0,95 e L = 50n mantidos da proposta.",
  { fontSize: 11, color: C.accent5 }),
{ x: 0.5, y: 4.75, w: 8.4, h: 0.35, valign: "middle", margin: 0, isTextBox: true, objectName: "s5_rodape" });
s.addNotes(
  "Calibramos um parâmetro por vez em três instâncias de 500 setores. O mais importante foi a temperatura " +
  "final: com 10 à menos 3, como na proposta, o algoritmo parava ainda quente; com 10 à menos 20, o desvio " +
  "caiu uns 2 pontos. Os operadores: as boas soluções enchem o aqueduto, então quase nenhuma inclusão cabe; " +
  "com 40% de Add, um terço das iterações não fazia nada. Com mais trocas, isso caiu para 9%. No fim, a " +
  "configuração calibrada ganhou da proposta em todas as 12 instâncias, 3,4 pontos em média.");

// ---------------------------------------------------------------- 6. resultados
pres.addSection({ title: "Resultados" });
s = pres.addSlide({ masterName: "CONTEUDO", sectionTitle: "Resultados" });
s.addText("O SA supera o BKV em 9 das 12 instâncias; o HiGHS só acompanha com n = 500", { placeholder: "title" });
const labels = dados.map((d) => d.inst.replace("jifc", ""));
s.addChart([
  { type: pres.charts.BAR, data: [
      { name: "SA (média de 10 replicações)", labels, values: dados.map((d) => +d.sa_pct.toFixed(2)) },
      { name: "HiGHS (30 min)", labels, values: dados.map((d) => +d.highs_pct.toFixed(2)) }],
    options: { barDir: "col", barGapWidthPct: 70, barOverlapPct: -10, chartColors: [HEX.accent1, HEX.accent2] } },
  { type: pres.charts.LINE, data: [{ name: "BKV", labels, values: labels.map(() => 100) }],
    options: { chartColors: [HEX.dk1], lineSize: 1.5, lineDash: "dash", lineDataSymbol: "none" } },
], {
  x: 0.4, y: 1.45, w: 6.0, h: 3.75, objectName: "s6_grafico",
  valAxisMinVal: 0, valAxisMaxVal: 120, valAxisMajorUnit: 20,
  showLegend: true, legendPos: "t", legendFontSize: 12, legendFontFace: "+mn-lt", legendColor: HEX.dk1,
  catAxisLabelFontSize: 11, valAxisLabelFontSize: 11, catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt",
  catAxisLabelColor: HEX.accent5, valAxisLabelColor: HEX.accent5,
  valGridLine: { color: "E3E6E8", size: 0.75 }, catGridLine: { style: "none" },
  catAxisLineColor: "C9CED2", valAxisLineShow: false,
  showValAxisTitle: true, valAxisTitle: "% do BKV", valAxisTitleFontSize: 11, valAxisTitleColor: HEX.accent5,
  valAxisTitleFontFace: "+mn-lt",
  showCatAxisTitle: true, catAxisTitle: "instância jifc", catAxisTitleFontSize: 11, catAxisTitleColor: HEX.accent5,
  catAxisTitleFontFace: "+mn-lt",
});
const maxT = Math.max(...dados.map((d) => d.t_sa));
const tMin500 = Math.min(...dados.filter((d) => d.n === 500).map((d) => d.t_sa));
s.addText(paragraphs([
  "**Até +12,8%** sobre o BKV (jifc04)",
  "**0,13% a 4,7%** abaixo do limite superior do HiGHS",
  "**HiGHS:** ótimo em jifc01; com n\u00A0≥\u00A01000, menos de 1% do BKV",
  `**Tempo médio do SA:** ${fmtDec(tMin500, 0)} s (n\u00A0=\u00A0500) a ${fmtDec(maxT / 60, 0)}\u00A0min (n\u00A0=\u00A02000)`,
], { fontSize: 15, color: C.text1, bullet: true, paraSpaceAfter: 10 }),
{ x: 6.65, y: 1.6, w: 2.85, h: 3.5, valign: "top", margin: 0, isTextBox: true, objectName: "s6_comentario" });
s.addNotes(
  "As barras azuis são a média do SA em 10 sementes, as laranjas o HiGHS, em porcentagem do melhor valor " +
  "conhecido, a linha tracejada. O SA fica acima do BKV em 9 instâncias, até 12,8% em jifc04, e nas outras " +
  "três fica a menos de meio por cento. O HiGHS provou o ótimo de jifc01 e foi bem nas de 500 setores, mas " +
  "de 1000 setores para cima não achou quase nada em 30 minutos, porque a relaxação do modelo de fluxo é " +
  "fraca. Usando os limites superiores do solver, a melhor solução do SA está no máximo 4,7% abaixo do ótimo.");

// ---------------------------------------------------------------- 7. conclusão
pres.addSection({ title: "Fechamento" });
s = pres.addSlide({ masterName: "FECHO", sectionTitle: "Fechamento" });
s.addText("Conclusão", { placeholder: "title" });
s.addText(paragraphs([
  "O SA resolveu as 12 instâncias com desvio padrão de no máximo 0,31% entre sementes",
  "O modelo prova o ótimo com 500 setores, mas a relaxação de fluxo é fraca a partir de 1000",
  "A temperatura final foi o parâmetro decisivo da calibração",
  "Próximos passos: cortes de conectividade no modelo; reaquecimento ou busca local no fim do SA",
], { bullet: true, paraSpaceAfter: 14 }), { placeholder: "body" });
s.addNotes(
  "Resumindo: o SA dá soluções boas e estáveis em todas as instâncias. O modelo exato só ajuda nas " +
  "menores. Para melhorar, do lado exato, cortes de conectividade fortaleceriam o modelo; do lado do SA, " +
  "como a melhor solução aparece no fim, vale reaquecer ou fazer uma busca local final.");

// ---------------------------------------------------------------- 8. referências
s = pres.addSlide({ masterName: "CONTEUDO", sectionTitle: "Fechamento" });
s.addText("Referências e uso de IA", { placeholder: "title" });
s.addText(paragraphs([
  "Kirkpatrick, Gelatt e Vecchi. Optimization by simulated annealing. Science, 1983.",
  "Johnson, Aragon, McGeoch e Schevon. Optimization by simulated annealing: an experimental evaluation. Operations Research, 1989.",
  "Ogryczak e Tamir. Minimizing the sum of the k largest functions in linear time. Information Processing Letters, 2003.",
  "Huangfu e Hall. Parallelizing the dual revised simplex method. Mathematical Programming Computation, 2018.",
], { fontSize: 13, color: C.text1, paraSpaceAfter: 8 }),
{ x: 0.5, y: 1.4, w: 5.0, h: 3.6, valign: "top", margin: 0, isTextBox: true, objectName: "s8_referencias" });
s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 5.8, y: 1.4, w: 3.7, h: 3.0, rectRadius: 0.08,
  fill: { color: HEX.lt2 }, line: { type: "none" }, objectName: "s8_ia_fundo" });
s.addText(paragraphs([
  "**Uso de IA**",
  "Usamos o assistente Claude (Anthropic) na implementação do código, na execução e análise dos experimentos " +
  "e na redação do relatório e destes slides. A escolha do problema e da meta-heurística foi da dupla, que " +
  "revisou o código, os resultados e o texto.",
], { fontSize: 13, color: C.text1, paraSpaceAfter: 6 }),
{ x: 5.95, y: 1.55, w: 3.4, h: 2.7, valign: "top", margin: 0, isTextBox: true, objectName: "s8_ia" });
s.addNotes("Slide de apoio: referências e a declaração de uso de IA exigida pela disciplina.");

// ---------------------------------------------------------------- 9. apêndice
pres.addSection({ title: "Apêndice" });
s = pres.addSlide({ masterName: "CONTEUDO", sectionTitle: "Apêndice" });
s.addText("Apêndice: resultados por instância", { placeholder: "title" });
const head = ["Inst.", "n", "SA méd.", "BKV", "desv. (%)", "HiGHS", "gap (%)", "t SA (s)"];
const cell = (t, o = {}) => ({ text: t, options: { fontSize: 11, color: HEX.dk1, ...o } });
const rows = [head.map((h, i) => cell(h, { bold: true, align: i ? "right" : "left" }))];
dados.forEach((d) => rows.push([
  cell(d.inst, { bold: true }), cell(String(d.n), { align: "right" }), cell(fmtInt(d.sa_mean), { align: "right" }),
  cell(fmtInt(d.bkv), { align: "right" }), cell(fmtDec(d.dev, 2), { align: "right" }),
  cell(fmtInt(d.highs), { align: "right" }), cell(fmtDec(d.gap, 2), { align: "right" }),
  cell(fmtDec(d.t_sa, 0), { align: "right" }),
]));
s.addTable(rows, {
  x: 0.5, y: 1.1, w: 9.0, colW: [1.2, 0.8, 1.2, 1.2, 1.1, 1.2, 1.1, 1.2], rowH: 0.29,
  border: { type: "solid", pt: 0.5, color: "E0E0E0" }, margin: [0.02, 0.08, 0.02, 0.08], valign: "middle",
  objectName: "s9_tabela",
});
s.addNotes("Slide de apoio para perguntas: a tabela completa do relatório (desvio negativo = acima do BKV).");

// ---------------------------------------------------------------- gravação
(async () => {
  await pres.writeFile({ fileName: OUT });
  if (APPLY_THEME) {
    const { applyTheme } = require(APPLY_THEME);
    await applyTheme(OUT, THEME);
  }
  console.log("gerado " + OUT);
})();
