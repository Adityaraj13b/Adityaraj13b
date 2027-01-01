
import fs from "node:fs/promises";
import sharp from "sharp";
import subsetFont from "subset-font";

import {
  siPython,
  siReact,
  siTypescript,
  siJavascript,
  siFastapi,
  siMysql,
  siPandas,
  siNumpy,
  siScikitlearn,
  siVite,
  siGsap
} from "simple-icons";

// ---------------- CONFIG ----------------

const config = JSON.parse(
  await fs.readFile("profile/config.json", "utf8")
);

const out = "profile/cards";
await fs.mkdir(out, { recursive: true });

let data;

try {
  data = JSON.parse(
    await fs.readFile("profile/data/github.json", "utf8")
  );
} catch {
  data = {
    sample: true,
    totalContributions: 1248,
    commits: 1248,
    prs: 18,
    issues: 7,
    stars: 42,
    repos: 14,
    currentStreak: 5,
    longestStreak: 21,
    languages: config.languageFallback,
    days: []
  };
}

if (!data.languages?.length) {
  data.languages = config.languageFallback;
}

const C = {
  light: {
    bg: "#FBF3EC",
    border: "#EAD3CC",
    text: "#1E0B0C",
    muted: "#7A5E5A",
    sq: [
      "#F1E2DD",
      "#F7C6BF",
      "#F08A80",
      "#E1141A",
      "#9A0B10"
    ]
  },

  dark: {
    bg: "#140A0B",
    border: "#2E1A1C",
    text: "#FBF3EC",
    muted: "#A98F8B",
    sq: [
      "#24100F",
      "#5A0D12",
      "#9A1218",
      "#E1141A",
      "#FF5A5E"
    ]
  }
};

// ---------------- HELPERS ----------------

const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const rect = (x, y, w, h, fill, rx = 3, extra = "") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}"
  rx="${rx}" fill="${fill}" ${extra}/>`;


const text = (
  x,
  y,
  s,
  size = 16,
  fill = "currentColor",
  weight = 400,
  extra = ""
) =>
  `<text x="${x}" y="${y}"
  font-family="JetBrains Mono,monospace"
  font-size="${size}"
  fill="${fill}"
  font-weight="${weight}"
  ${extra}>${esc(s)}</text>`;

// ---------------- FONT ----------------

async function fontBase64(chars) {
  try {
    const fontPath = new URL(
      "../node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-400-normal.woff2",
      import.meta.url
    );

    const font = await fs.readFile(fontPath);

    const subset = await subsetFont(font, chars, {
      targetFormat: "woff2"
    });

    return Buffer.from(subset).toString("base64");

  } catch (error) {
    console.warn("Font embedding skipped:", error.message);
    return "";
  }
}

// ---------------- SVG SHELL ----------------

const shell = async (theme, w, h, body) => {
  const font = await fontBase64(
    "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .,:;!?()[]{}+-_/<>#%&@"
  );

  return `<svg xmlns="http://www.w3.org/2000/svg"
    width="${w}" height="${h}"
    viewBox="0 0 ${w} ${h}">

    <style>
      @font-face {
        font-family: JetBrains Mono;
        src: url(data:font/woff2;base64,${font}) format('woff2');
      }

      .sq {
        animation: pop 11s steps(1,end) infinite;
        transform-box: fill-box;
        transform-origin: center;
      }

      @keyframes pop {
        0%,8% {
          opacity: 0;
          transform: scale(.25);
        }

        16%,82% {
          opacity: 1;
          transform: scale(1);
        }

        92%,100% {
          opacity: 0;
          transform: scale(.25);
        }
      }

      @media(prefers-reduced-motion:reduce) {
        .sq {
          animation: none;
          opacity: 1;
          transform: none;
        }
      }
    </style>

    <rect width="${w}" height="${h}"
      rx="18"
      fill="${C[theme].bg}"
      stroke="${C[theme].border}"/>

    ${body}

  </svg>`;
};

// ---------------- SAVE SVG ----------------

async function save(name, theme, w, h, body) {
  const svg = await shell(theme, w, h, body);

  await fs.writeFile(
    `${out}/${name}-${theme}.svg`,
    svg
  );
}

// ---------------- PORTRAIT ----------------

const portrait = await sharp("profile/avatar.webp")
  .resize(40, 40, {
    fit: "cover",
    position: "attention"
  })
  .removeAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });


function pixelFace(theme) {
  const { data: pix, info } = portrait;
  const colors = C[theme].sq;

  let result = "";

  for (let y = 0; y < 40; y++) {
    for (let x = 0; x < 40; x++) {

      const i = (y * info.width + x) * info.channels;

      const lum =
        pix[i] * 0.299 +
        pix[i + 1] * 0.587 +
        pix[i + 2] * 0.114;

      const level = Math.max(
        0,
        Math.min(4, Math.floor((255 - lum) / 52))
      );

      result += rect(
        30 + x * 7,
        60 + y * 7,
        5.7,
        5.7,
        colors[level],
        1.3,
        `class="sq"
        style="animation-delay:${((x + y * 40) % 80) * 0.012}s"`
      );
    }
  }

  return result;
}

// ---------------- ICONS ----------------

const logos = {
  Python: siPython,
  React: siReact,
  TypeScript: siTypescript,
  JavaScript: siJavascript,
  FastAPI: siFastapi,
  MySQL: siMysql,
  Pandas: siPandas,
  NumPy: siNumpy,
  "scikit-learn": siScikitlearn,
  Vite: siVite,
  GSAP: siGsap
};

function logoSvg(logo, x, y, fill) {
  if (!logo) return "";

  return `
    <svg x="${x}" y="${y}"
      width="36" height="36"
      viewBox="0 0 24 24">
      <path d="${logo.path}" fill="${fill}"/>
    </svg>
  `;
}

// ---------------- RENDER THEMES ----------------

for (const theme of ["light", "dark"]) {

  const c = C[theme];

  // HEADER

  let head = pixelFace(theme);

  head += text(
    370, 175,
    config.name,
    94,
    c.text,
    800,
    'letter-spacing="5"'
  );

  head += text(
    375, 225,
    config.role,
    18,
    c.text,
    500
  );

  head += text(
    375, 260,
    `● ${config.location}`,
    15,
    c.muted
  );

  head += text(
    30, 30,
    "PROFILE / README.MD",
    12,
    c.muted,
    600
  );

  await save("01-header", theme, 1280, 420, head);

  // ABOUT / GIT LOG

  let about = text(
    28, 42,
    "● about  git log --graph",
    16,
    c.text,
    700
  );

  config.about.forEach((a, i) => {

    const y = 94 + i * 55;

    about += rect(
      36, y - 13,
      9, 9,
      c.sq[3],
      2,
      `class="sq" style="animation-delay:${i * 0.22}s"`
    );

    about += text(
      60, y,
      `* ${hash(a.message)} ${i === 0 ? "(HEAD -> main) " : ""}${a.message}`,
      14,
      c.text
    );

    about += text(
      1190, y,
      a.date,
      12,
      c.muted,
      400,
      'text-anchor="end"'
    );

    if (i < config.about.length - 1) {
      about += `
        <path d="M40 ${y + 2} V${y + 43}"
        stroke="${c.sq[2]}"
        stroke-width="3"
        stroke-dasharray="4 4"/>
      `;
    }

  });

  await save("02-about", theme, 1280, 300, about);

  // STACK

  let stack = text(
    28, 38,
    "● stack / tools",
    15,
    c.text,
    700
  );

  config.stack.forEach((name, i) => {

    const x = 25 + (i % 8) * 151;
    const y = 60 + Math.floor(i / 8) * 112;

    const logo = logos[name];

    stack += rect(
      x, y,
      132, 92,
      c.bg,
      9,
      `stroke="${c.border}"`
    );

    stack += rect(
      x + 48, y + 13,
      36, 36,
      c.sq[2],
      8,
      `class="sq" style="animation-delay:${i * 0.12}s"`
    );

    if (logo) {
      stack += logoSvg(
        logo,
        x + 48,
        y + 13,
        c.bg
      );
    } else {
      stack += text(
        x + 66,
        y + 38,
        name.slice(0, 2).toUpperCase(),
        13,
        c.bg,
        700,
        'text-anchor="middle"'
      );
    }

    stack += text(
      x + 66,
      y + 72,
      name,
      12,
      c.text,
      500,
      'text-anchor="middle"'
    );

  });

  await save("03-stack", theme, 1280, 290, stack);

  // STATISTICS

  const stats = [
    ["COMMITS", data.commits],
    ["PULL REQUESTS", data.prs],
    ["ISSUES", data.issues],
    ["STARS", data.stars],
    ["REPOS", data.repos]
  ];

  let statBody = text(
    25, 40,
    `● stats ${data.sample ? "/ SAMPLE DATA" : ""}`,
    14,
    c.text,
    700
  );

  stats.forEach(([label, val], i) => {

    const x = 28 + i * 119;

    const height =
      35 + Math.log10(Number(val) + 1) * 48;

    statBody += text(
      x + 40,
      90,
      String(val),
      20,
      c.text,
      700,
      'text-anchor="middle"'
    );

    statBody += rect(
      x + 15,
      110,
      50,
      Math.max(12, height),
      c.sq[2],
      4
    );

    statBody += text(
      x + 40,
      245,
      label,
      9,
      c.muted,
      500,
      'text-anchor="middle"'
    );

  });

  await save("04-stats", theme, 630, 275, statBody);

  // LANGUAGE GRID

  let lang = text(
    25, 38,
    `● languages ${data.sample ? "/ SAMPLE DATA" : ""}`,
    14,
    c.text,
    700
  );

  const palette = [
    c.sq[4],
    c.sq[3],
    c.sq[2],
    c.sq[1],
    c.sq[0]
  ];

  const languageCells = [];

  for (const language of data.languages) {
    const count = Math.max(
      0,
      Math.round(Number(language.percent) || 0)
    );

    for (let j = 0; j < count; j++) {
      languageCells.push(language.name);
    }
  }

  while (languageCells.length < 100) {
    languageCells.push("Other");
  }

  const languageNames = data.languages.map(
    l => l.name
  );

  for (let i = 0; i < 100; i++) {

    const x = 25 + (i % 10) * 26;
    const y = 58 + Math.floor(i / 10) * 18;

    const name = languageCells[i];
    const index = languageNames.indexOf(name);

    const color = palette[
      Math.max(0, Math.min(4, index))
    ];

    lang += rect(
      x, y,
      19, 12,
      color,
      2,
      `class="sq" style="animation-delay:${i * 0.006}s"`
    );

  }

  data.languages.slice(0, 5).forEach((l, i) => {

    lang += rect(
      25 + i * 112,
      250,
      8, 8,
      palette[i],
      2
    );

    lang += text(
      38 + i * 112,
      258,
      `${l.name} ${l.percent}%`,
      9,
      c.muted
    );

  });

  await save("05-languages", theme, 630, 280, lang);

  // CONTRIBUTION STREAK

  let streak = text(
    25, 40,
    `● streak ${data.sample ? "/ SAMPLE DATA" : ""}`,
    14,
    c.text,
    700
  );

  const days = data.days?.length
    ? data.days
    : Array.from(
        { length: 364 },
        (_, i) => ({
          contributionCount: i % 7 === 0 ? 0 : (i * 7) % 8,
          date: ""
        })
      );

  days.slice(-364).forEach((d, i) => {

    const x = 25 + (i % 52) * 21;
    const y = 65 + Math.floor(i / 52) * 21;

    const level = d.contributionCount
      ? Math.min(4, Math.ceil(d.contributionCount / 3))
      : 0;

    streak += rect(
      x, y,
      15, 15,
      c.sq[level],
      3,
      `class="sq" style="animation-delay:${(i % 70) * 0.01}s"`
    );

  });

  streak += text(
    1160, 100,
    `TOTAL ${data.totalContributions}`,
    14,
    c.text,
    600
  );

  streak += text(
    1160, 145,
    `CURRENT ${data.currentStreak}d`,
    14,
    c.text
  );

  streak += text(
    1160, 190,
    `LONGEST ${data.longestStreak}d`,
    14,
    c.text
  );

  await save("06-streak", theme, 1280, 270, streak);

  // PROJECT HEADING

  const projectHeading = text(
    25, 35,
    "● selected projects",
    14,
    c.text,
    700
  );

  await save(
    "07-project-heading",
    theme,
    630,
    60,
    projectHeading
  );

  // PROJECT CARDS

  for (let i = 0; i < config.projects.length; i++) {

    const p = config.projects[i];

    const body =
      text(24, 42, p.name, 18, c.text, 700) +
      text(24, 78, p.description.slice(0, 70), 11, c.muted) +
      text(
        24, 113,
        `● ${p.language}   ${p.tags.join(" · ")}`,
        10,
        c.sq[3]
      );

    await save(
      `08-project-${i + 1}`,
      theme,
      630,
      140,
      body
    );

  }

  // SOCIAL LINKS

  for (let i = 0; i < config.links.length; i++) {

    const link = config.links[i];

    const body =
      rect(
        8, 8,
        284, 59,
        c.bg,
        10,
        `stroke="${c.border}"`
      ) +
      text(
        150, 45,
        `${link.icon.toUpperCase()} / ${link.label}`,
        15,
        c.text,
        700,
        'text-anchor="middle"'
      );

    await save(
      `09-link-${i + 1}`,
      theme,
      300,
      75,
      body
    );

  }

  // FOOTER

  const footer =
    text(
      25, 42,
      "$ git push origin main",
      15,
      c.text,
      600
    ) +
    Array.from(
      { length: 35 },
      (_, i) =>
        rect(
          25 + i * 25,
          58,
          17,
          12,
          c.sq[i % 5],
          2
        )
    ).join("") +
    text(
      25, 96,
      "Everything up-to-date",
      13,
      c.muted
    );

  await save("10-footer", theme, 1280, 115, footer);

}

// ---------------- HASH ----------------

function hash(s) {
  let h = 0;

  for (const ch of s) {
    h = (h * 31 + ch.charCodeAt(0)) | 0;
  }

  return Math.abs(h)
    .toString(16)
    .padStart(7, "0")
    .slice(0, 7);
}

// ---------------- README ----------------

let readme = `<!-- Generated by profile/render.mjs. Edit profile/config.json to customize. -->
# ${config.displayName}

`;

function pic(name, alt, width = 100) {

  readme += `
<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="./profile/cards/${name}-dark.svg">

  <img alt="${alt}"
    src="./profile/cards/${name}-light.svg"
    width="${width}%">
</picture>

`;

}

pic("01-header", `${config.displayName} pixel-art profile header`);
pic("02-about", "About me shown as a git log");
pic("03-stack", "Technology stack tiles");

// STATS AND LANGUAGES

readme += `<table>
<tr>
<td width="50%">
`;

pic("04-stats", "GitHub statistics");

readme += `</td>
<td width="50%">
`;

pic("05-languages", "Programming language distribution");

readme += `</td>
</tr>
</table>

`;

pic("06-streak", "GitHub contribution calendar and streak");

pic("07-project-heading", "Selected projects");

// PROJECTS IN PAIRS

for (let i = 0; i < config.projects.length; i += 2) {

  readme += `<table>
<tr>
`;

  for (let j = i; j < Math.min(i + 2, config.projects.length); j++) {

    const p = config.projects[j];

    readme += `
<td width="50%">
<a href="${p.url}">
<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="./profile/cards/08-project-${j + 1}-dark.svg">

  <img alt="${esc(p.name)} project card"
    src="./profile/cards/08-project-${j + 1}-light.svg"
    width="100%">
</picture>
</a>
</td>
`;

  }

  readme += `
</tr>
</table>
`;

}

// SOCIAL LINKS

readme += "\n";

config.links.forEach((link, i) => {

  readme += `
<a href="${link.url}">
<picture>
  <source media="(prefers-color-scheme: dark)"
    srcset="./profile/cards/09-link-${i + 1}-dark.svg">

  <img alt="${link.label} link"
    src="./profile/cards/09-link-${i + 1}-light.svg"
    width="23%">
</picture>
</a>
`;

});

readme += "\n";

pic("10-footer", "Terminal footer");

// WRITE README

await fs.writeFile("README.md", readme);

// ---------------- LOCAL PREVIEW ----------------

let previewCards = "";

for (const theme of ["light", "dark"]) {

  previewCards += `
  <h2>${theme.toUpperCase()} THEME</h2>
  <div class="${theme}">
  `;

  const names = [
    "01-header",
    "02-about",
    "03-stack",
    "06-streak",
    "07-project-heading"
  ];

  for (const name of names) {
    previewCards += `
      <img src="profile/cards/${name}-${theme}.svg">
    `;
  }

  previewCards += `<div class="grid">`;

  for (const name of [
    "04-stats",
    "05-languages"
  ]) {
    previewCards += `
      <img src="profile/cards/${name}-${theme}.svg">
    `;
  }

  previewCards += `</div><div class="grid">`;

  for (let i = 1; i <= config.projects.length; i++) {
    previewCards += `
      <img src="profile/cards/08-project-${i}-${theme}.svg">
    `;
  }

  previewCards += `</div><div class="grid">`;

  for (let i = 1; i <= config.links.length; i++) {
    previewCards += `
      <img src="profile/cards/09-link-${i}-${theme}.svg">
    `;
  }

  previewCards += `
    </div>
    <img src="profile/cards/10-footer-${theme}.svg">
  </div>
  `;

}

const preview = `
<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>Aditya - GitHub Profile Preview</title>

<style>
  body {
    font-family: Arial, sans-serif;
    background: #ddd;
    padding: 25px;
  }

  .wrap {
    max-width: 1280px;
    margin: auto;
  }

  .light {
    background: #fff;
    padding: 20px;
  }

  .dark {
    background: #080808;
    padding: 20px;
  }

  img {
    width: 100%;
    display: block;
    margin-bottom: 12px;
  }

  .grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }

  h2 {
    font-family: monospace;
  }
</style>
</head>

<body>
<div class="wrap">
${previewCards}
</div>
</body>
</html>
`;

await fs.writeFile("preview.html", preview);

console.log("Successfully rendered SVG cards and README.md");
console.log("Open http://localhost:4173 to preview your profile.");
