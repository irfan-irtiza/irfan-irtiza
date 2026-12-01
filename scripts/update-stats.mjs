import fs from "node:fs";
import path from "node:path";

const USERNAME = process.env.GITHUB_USER || "irfan-irtiza";
const TOKEN = process.env.GITHUB_TOKEN || "";

const LANG_COLORS = {
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  HTML: "#e34c26",
  CSS: "#563d7c",
  Java: "#b07219",
  PHP: "#4F5D95",
  Python: "#3572A5",
  Shell: "#89e051",
  PowerShell: "#012456",
};

function esc(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatNum(n) {
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`;
  return String(n);
}

async function ghRest(endpoint) {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "irfan-profile-stats",
  };
  if (TOKEN) headers.Authorization = `Bearer ${TOKEN}`;
  const res = await fetch(`https://api.github.com${endpoint}`, { headers });
  if (!res.ok) {
    throw new Error(`REST ${endpoint} -> HTTP ${res.status}: ${await res.text()}`);
  }
  return res.json();
}

async function ghGraphql(query) {
  const headers = {
    Accept: "application/vnd.github+json",
    "Content-Type": "application/json",
    "User-Agent": "irfan-profile-stats",
  };
  if (TOKEN) headers.Authorization = `Bearer ${TOKEN}`;
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers,
    body: JSON.stringify({ query }),
  });
  if (!res.ok) {
    throw new Error(`GraphQL -> HTTP ${res.status}: ${await res.text()}`);
  }
  const json = await res.json();
  if (json.errors) {
    throw new Error(`GraphQL errors: ${JSON.stringify(json.errors)}`);
  }
  return json.data;
}

function computeRank({ stars, commits, repos, prs }) {
  const score = stars * 8 + commits * 1.2 + repos * 5 + prs * 4;
  if (score >= 400) return { grade: "A++", pct: 0.92 };
  if (score >= 220) return { grade: "A+", pct: 0.85 };
  if (score >= 120) return { grade: "A", pct: 0.78 };
  if (score >= 60) return { grade: "B+", pct: 0.70 };
  return { grade: "B", pct: 0.62 };
}

function renderStatsSvg({ stars, commits, repos, prs, contributedTo }) {
  const { grade, pct } = computeRank({ stars, commits, repos, prs });
  const radius = 38;
  const circumference = +(2 * Math.PI * radius).toFixed(2);
  const dashOffset = +(circumference * (1 - pct)).toFixed(2);

  const rows = [
    {
      label: "Total Stars:",
      value: formatNum(stars),
      icon: `<path d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.75.75 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Z"/>`,
    },
    {
      label: "Total Commits:",
      value: formatNum(commits),
      icon: `<path d="M11.93 8.5a4.002 4.002 0 0 1-7.86 0H.75a.75.75 0 0 1 0-1.5h3.32a4.002 4.002 0 0 1 7.86 0h3.32a.75.75 0 0 1 0 1.5Zm-1.43-.75a2.5 2.5 0 1 0-5 0 2.5 2.5 0 0 0 5 0Z"/>`,
    },
    {
      label: "Public Repos:",
      value: formatNum(repos),
      icon: `<path d="M2 2.5A2.5 2.5 0 0 1 4.5 0h8.75a.75.75 0 0 1 .75.75v12.5a.75.75 0 0 1-.75.75h-2.5a.75.75 0 0 1 0-1.5h1.75v-2h-8a1 1 0 0 0-.714 1.7.75.75 0 1 1-1.072 1.05A2.495 2.495 0 0 1 2 11.5Zm10.5-1h-8a1 1 0 0 0-1 1v6.708A2.486 2.486 0 0 1 4.5 9h8Z"/>`,
    },
    {
      label: "Total PRs:",
      value: formatNum(prs),
      icon: `<path d="M1.5 3.25a2.25 2.25 0 1 1 3 2.122v5.256a2.251 2.251 0 1 1-1.5 0V5.372A2.25 2.25 0 0 1 1.5 3.25Zm5.677-.177L9.573.677A.25.25 0 0 1 10 .854V2.5h1A2.5 2.5 0 0 1 13.5 5v5.628a2.251 2.251 0 1 1-1.5 0V5a1 1 0 0 0-1-1h-1v1.646a.25.25 0 0 1-.427.177L7.177 3.427a.25.25 0 0 1 0-.354ZM3.75 2.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm0 9.5a.75.75 0 1 0 0 1.5.75.75 0 0 0 0-1.5Zm8.25.75a.75.75 0 1 0 1.5 0 .75.75 0 0 0-1.5 0Z"/>`,
    },
    {
      label: "Contributed to:",
      value: formatNum(contributedTo),
      icon: `<path d="M0 1.75A.75.75 0 0 1 .75 1h4.253c1.227 0 2.317.59 3 1.501A3.743 3.743 0 0 1 11.006 1h4.245a.75.75 0 0 1 .75.75v10.5a.75.75 0 0 1-.75.75h-4.507a2.25 2.25 0 0 0-1.591.659l-.622.621a.75.75 0 0 1-1.06 0l-.622-.621A2.25 2.25 0 0 0 5.258 13H.75a.75.75 0 0 1-.75-.75Zm7.251 10.324.004-5.073-.002-2.253A2.25 2.25 0 0 0 5.003 2.5H1.5v9h3.757a3.75 3.75 0 0 1 1.994.574ZM8.755 4.75l-.004 7.322a3.752 3.752 0 0 1 1.992-.572H14.5v-9h-3.495a2.25 2.25 0 0 0-2.25 2.25Z"/>`,
    },
  ];

  const rowsMarkup = rows
    .map((r, i) => {
      const y = 62 + i * 25;
      return `<g transform="translate(24, ${y})">
    <svg x="0" y="-12" width="16" height="16" viewBox="0 0 16 16" fill="#3fb950">${r.icon}</svg>
    <text x="26" y="0" class="stat-label">${esc(r.label)}</text>
    <text x="172" y="0" class="stat-value">${esc(r.value)}</text>
  </g>`;
    })
    .join("\n  ");

  return `<svg width="450" height="195" viewBox="0 0 450 195" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="My GitHub Stats">
  <style>
    .title { font: 700 17px -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; fill: #f0f6fc; }
    .stat-label { font: 600 13.5px -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; fill: #c9d1d9; }
    .stat-value { font: 700 13.5px -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; fill: #f0f6fc; }
    .rank-text { font: 800 22px -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; fill: #f0f6fc; }
  </style>
  <rect x="0.5" y="0.5" width="449" height="194" rx="10" fill="#11161d" stroke="#21262d"/>
  <text x="24" y="34" class="title">My GitHub Stats</text>
  ${rowsMarkup}
  <g transform="translate(362, 104)">
    <circle cx="0" cy="0" r="${radius}" stroke="#21262d" stroke-width="6.5" fill="none"/>
    <circle cx="0" cy="0" r="${radius}" stroke="#e6edf3" stroke-width="6.5" stroke-linecap="round" fill="none"
      stroke-dasharray="${circumference}" stroke-dashoffset="${dashOffset}" transform="rotate(-90)"/>
    <text x="0" y="8" text-anchor="middle" class="rank-text">${esc(grade)}</text>
  </g>
</svg>
`;
}

function renderLangsSvg(topLangs) {
  const barWidth = 225;
  const rowsMarkup = topLangs
    .map((item, i) => {
      const y = 58 + i * 32;
      const fillWidth = Math.max(4, +((item.pct / 100) * barWidth).toFixed(2));
      const color = LANG_COLORS[item.name] || "#8b949e";
      return `<g transform="translate(22, ${y})">
    <text x="0" y="0" class="lang-name">${esc(item.name)}</text>
    <rect x="0" y="8" width="${barWidth}" height="7.5" rx="3.75" fill="#e6edf3"/>
    <rect x="0" y="8" width="${fillWidth}" height="7.5" rx="3.75" fill="${color}"/>
    <text x="286" y="15.5" text-anchor="end" class="lang-pct">${item.pct.toFixed(2)}%</text>
  </g>`;
    })
    .join("\n  ");

  return `<svg width="330" height="195" viewBox="0 0 330 195" fill="none" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Most Used Languages">
  <style>
    .title { font: 700 17px -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; fill: #f0f6fc; }
    .lang-name { font: 500 12px -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; fill: #c9d1d9; }
    .lang-pct { font: 500 11.5px -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; fill: #c9d1d9; }
  </style>
  <rect x="0.5" y="0.5" width="329" height="194" rx="10" fill="#11161d" stroke="#21262d"/>
  <text x="22" y="34" class="title">Most Used Languages</text>
  ${rowsMarkup}
</svg>
`;
}

async function main() {
  const repos = await ghRest(`/users/${USERNAME}/repos?per_page=100&type=owner`);
  const ownRepos = repos.filter((r) => !r.fork);
  const stars = ownRepos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);

  const langTotals = {};
  for (const r of ownRepos) {
    const langs = await ghRest(`/repos/${USERNAME}/${encodeURIComponent(r.name)}/languages`);
    for (const [k, v] of Object.entries(langs)) {
      langTotals[k] = (langTotals[k] || 0) + v;
    }
  }

  const grandTotal = Object.values(langTotals).reduce((a, b) => a + b, 0) || 1;
  const topLangs = Object.entries(langTotals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([name, bytes]) => ({
      name,
      pct: (bytes / grandTotal) * 100,
    }));

  const gql = await ghGraphql(`
    query {
      user(login: "${USERNAME}") {
        repositoriesContributedTo(first: 100, contributionTypes: [COMMIT, ISSUE, PULL_REQUEST, REPOSITORY]) {
          totalCount
        }
        pullRequests { totalCount }
        contributionsCollection {
          totalCommitContributions
          restrictedContributionsCount
          totalRepositoryContributions
        }
      }
    }
  `);

  const u = gql.user;
  const commits =
    (u.contributionsCollection?.totalCommitContributions || 0) +
    (u.contributionsCollection?.restrictedContributionsCount || 0);
  const prs = u.pullRequests?.totalCount || 0;
  const contributedTo =
    u.repositoriesContributedTo?.totalCount || ownRepos.length;

  const statsSvg = renderStatsSvg({
    stars,
    commits,
    repos: ownRepos.length,
    prs,
    contributedTo,
  });
  const langsSvg = renderLangsSvg(topLangs);

  const outDir = process.cwd();
  fs.writeFileSync(path.join(outDir, "github-stats.svg"), statsSvg, "utf8");
  fs.writeFileSync(path.join(outDir, "top-langs.svg"), langsSvg, "utf8");
  console.log(
    `Generated SVGs for ${USERNAME}: repos=${ownRepos.length}, stars=${stars}, commits=${commits}, prs=${prs}, contributedTo=${contributedTo}, topLangs=${topLangs
      .map((l) => `${l.name} ${l.pct.toFixed(2)}%`)
      .join(", ")}`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
