import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const USER = "AnsAryanRaj";
const OUT = path.resolve("assets");
const TOKEN = process.env.GITHUB_TOKEN;

const C = {
  bg: "#f7f4f0",
  panel: "#fffdfa",
  red: "#c43b4b",
  red2: "#e4a0a5",
  ink: "#30262a",
  muted: "#786d6c",
  green: "#397b58",
  border: "#e9ddd6",
  empty: "#eadfd9"
};

const projects = [
  {
    name: "NER LANDSLIDE MONITORING",
    desc: "AI-powered GIS landslide risk and early warning",
    tech: "React  •  FastAPI  •  ML  •  Sentinel-1",
    url: "https://github.com/AnsAryanRaj/NER-Landslide-Monitoring-",
    demo: "https://ner-landslide-monitoring-web.vercel.app/"
  },
  {
    name: "UPTIMEWATCH",
    desc: "Website uptime monitoring and DevOps platform",
    tech: "React  •  FastAPI  •  Docker  •  Prometheus",
    url: "https://github.com/AnsAryanRaj/UptimeWatch",
    demo: "https://uptimewatch-web.vercel.app/"
  },
  {
    name: "SPRINGREVIVE",
    desc: "GIS-based spring recharge planning",
    tech: "GIS  •  Terrain analysis  •  Hydrology",
    url: "https://github.com/AnsAryanRaj?tab=repositories"
  },
  {
    name: "DSA & DEVELOPMENT",
    desc: "Programming practice and learning projects",
    tech: "C++  •  JavaScript  •  Git",
    url: "https://github.com/AnsAryanRaj?tab=repositories"
  }
];

const esc = value => String(value).replace(/[<>&'"]/g, c =>
  ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]
);

const css = `
.pixel { opacity:.04; animation: build 11s infinite; }
@keyframes build { 0%,5%{opacity:.04} 34%,68%{opacity:1} 90%,100%{opacity:.04} }
.line { opacity:.08; animation: appear 10s infinite; transform-box:fill-box; transform-origin:center; }
@keyframes appear { 0%,8%{opacity:.08;transform:translateY(7px)} 30%,76%{opacity:1;transform:translateY(0)} 94%,100%{opacity:.08} }
.pulse { animation:pulse 1.8s ease-in-out infinite alternate; }
@keyframes pulse { from{opacity:.35} to{opacity:1} }
`;

function root(w, h, content, title = "Aryan Raj - Pixel Profile") {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<title>${esc(title)}</title><style>${css}</style>
<rect width="100%" height="100%" rx="18" fill="${C.bg}"/>
${content}</svg>`;
}
function px(x, y, color, delay = 0, size = 5.5) {
  return `<rect class="pixel" x="${x}" y="${y}" width="${size}" height="${size}" fill="${color}" style="animation-delay:${delay}s"/>`;
}
function txt(x, y, value, size = 18, color = C.ink, extra = "") {
  const fontFamily = extra.includes("font-family=")
    ? ""
    : 'font-family="Arial,sans-serif"';

  return `<text x="${x}" y="${y}" fill="${color}" ${fontFamily} font-size="${size}" ${extra}>${esc(value)}</text>`;
}

async function api(url) {
  const headers = { Accept: "application/vnd.github+json" };
  if (TOKEN) headers.Authorization = `Bearer ${TOKEN}`;
  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error(`GitHub API ${response.status}: ${url}`);
  return response.json();
}

async function getProfileData() {
  try {
    const [user, repos] = await Promise.all([
      api(`https://api.github.com/users/${USER}`),
      api(`https://api.github.com/users/${USER}/repos?per_page=100&type=owner`)
    ]);
    const languageBytes = {};
    let stars = 0;
    for (const repo of repos) {
      if (!repo.fork) stars += repo.stargazers_count || 0;
    }
    // GitHub language byte counts are more representative than counting repo primary languages.
    const languageResults = await Promise.all(
      repos.filter(r => !r.fork && r.languages_url).map(async repo => {
        try { return await api(repo.languages_url); } catch { return {}; }
      })
    );
    for (const item of languageResults) {
      for (const [name, bytes] of Object.entries(item)) {
        languageBytes[name] = (languageBytes[name] || 0) + bytes;
      }
    }
    const entries = Object.entries(languageBytes).sort((a,b) => b[1] - a[1]);
    const total = entries.reduce((sum, [, bytes]) => sum + bytes, 0);

    // Show the six most-used languages and combine the remaining bytes as Other.
    const top = entries.slice(0, 6);
    const topBytes = top.reduce((sum, [, bytes]) => sum + bytes, 0);
    if (total > 0 && total > topBytes) top.push(["Other", total - topBytes]);

    // Largest-remainder allocation ensures displayed percentages total exactly 100.
    const raw = total > 0
      ? top.map(([name, bytes]) => ({ name, exact: bytes / total * 100 }))
      : [];
    let assigned = 0;
    const shares = raw.map(x => {
      const base = Math.floor(x.exact);
      assigned += base;
      return { name: x.name, count: base, remainder: x.exact - base };
    });
    for (const x of [...shares].sort((a,b) => b.remainder - a.remainder).slice(0, 100 - assigned)) x.count++;
    return {
      repos: user.public_repos || 0,
      followers: user.followers || 0,
      following: user.following || 0,
      stars,
      languages: shares.filter(x => x.count > 0)
    };
  } catch (error) {
    console.warn("Could not retrieve live GitHub stats:", error.message);
    return { repos: 0, followers: 0, following: 0, stars: 0, languages: [], unavailable: true };
  }
}

async function getPortraitPixels() {
  const response = await fetch(`https://github.com/${USER}.png?size=256`);
  if (!response.ok) throw new Error("Could not download GitHub profile photo");
  const image = Buffer.from(await response.arrayBuffer());
  const { data, info } = await sharp(image).resize(40, 40, { fit: "cover", position: "centre" })
    .removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const palette = ["#59474a", "#927477", "#c58b82", "#e5b8a5", "#f5dfd0"];
  const squares = [];
  for (let y = 0; y < 40; y++) for (let x = 0; x < 40; x++) {
    const i = (y * info.width + x) * info.channels;
    const brightness = (data[i] * .299 + data[i+1] * .587 + data[i+2] * .114) / 255;
    const shade = Math.min(4, Math.floor(brightness * 5));
    squares.push(px(50 + x * 7, 50 + y * 7, palette[shade], ((x + y * 40) % 80) * .025, 5.5));
  }
  return squares.join("");
}

// 5x7 bitmap alphabet: the name is constructed entirely from square pixels.
const FONT = {
  A:["01110","10001","10001","11111","10001","10001","10001"],
  R:["11110","10001","10001","11110","10100","10010","10001"],
  Y:["10001","10001","01010","00100","00100","00100","00100"],
  N:["10001","11001","10101","10011","10001","10001","10001"],
  J:["00111","00010","00010","00010","10010","10010","01100"]
};
function pixelWord(word, x, y, unit, color) {
  let out = "";
  let cursor = x;
  for (const ch of word) {
    if (ch === " ") { cursor += unit * 4; continue; }
    const glyph = FONT[ch];
    for (let row = 0; row < glyph.length; row++) {
      for (let col = 0; col < glyph[row].length; col++) {
        if (glyph[row][col] === "1") out += px(cursor + col * unit, y + row * unit, color, (row * 5 + col) * .025, unit - 2);
      }
    }
    cursor += unit * 6;
  }
  return out;
}

function makeHeader(portrait) {
  const content = `
  <rect x="24" y="24" width="1152" height="392" rx="14" fill="${C.panel}" stroke="${C.border}"/>
  ${txt(58,52,"GITHUB PROFILE  /  001",13,C.muted,'letter-spacing="3"')}
  <rect x="50" y="75" width="294" height="294" rx="8" fill="#f0e5df" stroke="${C.red2}"/>
  ${portrait}
  ${txt(390,130,"HELLO, I'M",18,C.muted,'letter-spacing="5"')}
  ${pixelWord("ARYAN",390,160,12,C.red)}
  ${pixelWord("RAJ",390,255,12,C.ink)}
  ${txt(392,355,"ASPIRING SOFTWARE DEVELOPER",17,C.green,'letter-spacing="2"')}
  ${txt(392,382,"FULL-STACK  /  BACKEND  /  DEVOPS",13,C.muted,'letter-spacing="2"')}
  <rect class="pulse" x="1100" y="45" width="12" height="12" fill="${C.green}"/>`;
  return root(1200,440,content,"Animated 40 by 40 pixel portrait and pixel name");
}

function makeAbout() {
  const lines = [
    "Computer Science student passionate about software.",
    "Building full-stack applications and backend systems.",
    "Learning C++, Data Structures and Algorithms.",
    "Exploring AI, GIS and satellite-based monitoring.",
    "Interested in DevOps, cloud and practical engineering."
  ];
  let content = `${txt(42,55,"01  /  ABOUT ME",20,C.red,'font-family="monospace" letter-spacing="3"')}
  ${txt(42,88,"A little about what I build and learn.",14,C.muted)}
  <path d="M55 120 V330" stroke="${C.red2}" stroke-width="3" stroke-dasharray="5 7"/>`;
  lines.forEach((line,i) => {
    const y = 145 + i * 43;
    content += `<g class="line" style="animation-delay:${i*.7}s"><rect x="47" y="${y-14}" width="16" height="16" fill="${C.red}"/>
    ${txt(82,y,line,17,C.ink)}${txt(1080,y,`0${i+1}`,13,C.muted)}</g>`;
  });
  return root(1200,380,content,"About me");
}

function makeStack() {
  const tools = [
    ["C++","#2877b8"],["PYTHON","#e2bd45"],["JAVASCRIPT","#d6bd37"],["HTML5","#e45b42"],["CSS3","#4778c8"],
    ["REACT","#46b9ce"],["TAILWIND","#36a8a2"],["FASTAPI","#2ca68a"],["POSTGRES","#4778a8"],["SQLITE","#6385a5"],
    ["SUPABASE","#3fba91"],["GIT","#e45b42"],["DOCKER","#2586cf"],["PROMETHEUS","#e66c39"],["VERCEL / RENDER","#55505a"]
  ];
  let content = `${txt(42,55,"02  /  TECH STACK",20,C.red,'font-family="monospace" letter-spacing="3"')}
  ${txt(42,88,"Tools I use to turn ideas into software.",14,C.muted)}`;
  tools.forEach(([name,color],i) => {
    const x = 45 + (i%5)*224, y = 115 + Math.floor(i/5)*88;
    content += `<g class="line" style="animation-delay:${i*.25}s"><rect x="${x}" y="${y}" width="190" height="68" rx="7" fill="${C.panel}" stroke="${C.border}"/>
    <rect x="${x+12}" y="${y+12}" width="44" height="44" fill="${color}"/><rect x="${x+22}" y="${y+22}" width="24" height="24" fill="#fff" opacity=".25"/>
    ${txt(x+66,y+40,name, name.length>12?11:13,C.ink,'font-family="monospace" font-weight="bold"')}</g>`;
  });
  return root(1200,310,content,"Technology stack");
}

function makeStats(stats) {
  const values = [["PUBLIC REPOS",stats.repos],["TOTAL STARS",stats.stars],["FOLLOWERS",stats.followers],["FOLLOWING",stats.following]];
  let content = `${txt(42,55,"03  /  GITHUB STATS",20,C.red,'font-family="monospace" letter-spacing="3"')}
  ${txt(42,88,stats.unavailable ? "GitHub API temporarily unavailable; refresh to retry." : "Live public account data.",14,C.muted)}`;
  values.forEach(([label,value],i) => {
    const x = 55 + i*285, n = Math.min(12,Math.max(1,Number(value)||1));
    content += `${txt(x,145,label,13,C.muted,'letter-spacing="1"')}
    ${txt(x,210,String(value),48,C.ink,'font-family="monospace" font-weight="bold"')}
    ${Array.from({length:n},(_,j)=>px(x+j*15,255,C.red,j*.12,10)).join("")}`;
  });
  return root(1200,330,content,"Live GitHub statistics");
}

function makeLanguages(stats) {
  const colors = [
    "#e5bd42",
    "#397fba",
    "#50a78c",
    "#9c6bb5",
    "#d46c56",
    "#36a8a2",
    "#8a7652"
  ];

  const langs = stats.languages.length
    ? stats.languages.slice(0, 7)
    : [{ name: "No language data", count: 100 }];

  let content = `
    ${txt(42,55,"04  /  LANGUAGE DISTRIBUTION",20,C.red,'font-family="monospace" letter-spacing="3"')}
    ${txt(42,88,"Based on GitHub language byte counts across public, non-fork repositories.",14,C.muted)}
    ${txt(55,128,"100-PIXEL LANGUAGE MATRIX",13,C.muted,'letter-spacing="1"')}
    ${txt(390,128,"LANGUAGE BREAKDOWN",13,C.muted,'letter-spacing="1"')}
  `;

  // 10 x 10 matrix. Each square represents one percentage point.
  let cursor = 0;
  for (let k = 0; k < langs.length; k++) {
    for (let j = 0; j < langs[k].count && cursor < 100; j++, cursor++) {
      const x = 55 + (cursor % 10) * 25;
      const y = 150 + Math.floor(cursor / 10) * 25;
      content += px(x, y, colors[k % colors.length], cursor * 0.012, 17);
    }
  }

  while (cursor < 100) {
    const x = 55 + (cursor % 10) * 25;
    const y = 150 + Math.floor(cursor / 10) * 25;
    content += px(x, y, C.empty, cursor * 0.012, 17);
    cursor++;
  }

  // Readable labels and proportional bars, with enough vertical spacing.
  langs.forEach((lang, i) => {
    const y = 157 + i * 39;
    const color = colors[i % colors.length];
    const barWidth = Math.max(0, lang.count / 100 * 650);

    content += `
      ${txt(390,y,lang.name,16,C.ink,'font-family="monospace" font-weight="bold"')}
      ${txt(1035,y,`${lang.count}%`,16,color,'font-family="monospace" font-weight="bold"')}
      <rect x="390" y="${y + 9}" width="650" height="8" rx="3" fill="${C.empty}"/>
      <rect x="390" y="${y + 9}" width="${barWidth}" height="8" rx="3" fill="${color}"/>
    `;
  });

  return root(1200, 465, content, "GitHub language distribution and 100 pixel matrix");
}
function makeProjects() {
  let content = `
    ${txt(42,55,"05  /  SELECTED PROJECTS",20,C.red,'font-family="monospace" letter-spacing="3"')}
    ${txt(42,88,"A selection of software, monitoring and GIS work.",14,C.muted)}
  `;

  projects.forEach((p, i) => {
    const x = 45 + (i % 2) * 560;
    const y = 115 + Math.floor(i / 2) * 135;

    content += `
      <g class="line" style="animation-delay:${i * 0.5}s">
        <rect x="${x}" y="${y}" width="520" height="112"
          rx="8" fill="${C.panel}" stroke="${C.border}"/>
        <rect x="${x+18}" y="${y+20}" width="12" height="72" fill="${C.red}"/>
        ${txt(x+52,y+39,p.name,16,C.ink,'font-family="monospace" font-weight="bold"')}
        ${txt(x+52,y+64,p.desc,13,C.muted)}
        ${txt(x+52,y+88,p.tech,11,C.green)}
        ${txt(x+470,y+65,"↗",22,C.red)}
      </g>
    `;
  });

  return root(1200, 400, content, "Selected software and GIS projects");
}
function makeFooter() {
  let content = `
    ${txt(42,55,"06  /  CONNECTIONS",20,C.red,'font-family="monospace" letter-spacing="3"')}
    ${txt(42,105,"LET'S BUILD SOMETHING.",34,C.ink,'font-family="monospace" font-weight="bold"')}
    ${txt(42,150,"GITHUB  /  LINKEDIN  /  EMAIL",15,C.green,'letter-spacing="3"')}
    ${txt(42,230,"BUILDING. LEARNING. IMPROVING. ONE COMMIT AT A TIME.",14,C.muted,'letter-spacing="1"')}
  `;

  for (let i = 0; i < 50; i++) {
    content += px(42 + i * 21, 270, i < 35 ? C.red : C.empty, i * 0.06, 13);
  }

  return root(1200, 310, content, "Connect with Aryan Raj");
}
async function write(name,svg) {
  await fs.writeFile(path.join(OUT,name),svg,"utf8");
  console.log(`Generated assets/${name}`);
}
async function main() {
  await fs.mkdir(OUT,{recursive:true});
  console.log("Fetching GitHub profile data...");
  const stats=await getProfileData();
  console.log("Creating 40 x 40 pixel portrait...");
  const portrait=await getPortraitPixels();
  await Promise.all([
    write("header.svg",makeHeader(portrait)),
    write("about.svg",makeAbout()),
    write("stack.svg",makeStack()),
    write("stats.svg",makeStats(stats)),
    write("languages.svg",makeLanguages(stats)),
    write("projects.svg",makeProjects()),
    write("footer.svg",makeFooter())
  ]);
  console.log("\nPixel profile assets generated successfully!");
}
main().catch(error=>{console.error("Generator failed:",error);process.exitCode=1;});
