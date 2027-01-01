import fs from "node:fs/promises";
import path from "node:path";

const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log("GITHUB_TOKEN not set; keeping sample data for local preview.");
  process.exit(0);
}
const config = JSON.parse(await fs.readFile("profile/config.json", "utf8"));
const query = `query($login:String!) {
  user(login:$login) {
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks { contributionDays { contributionCount date weekday } }
      }
    }
    repositories(first:100, privacy:PUBLIC, ownerAffiliations:OWNER, orderBy:{field:UPDATED_AT,direction:DESC}) {
      nodes { stargazerCount primaryLanguage { name } languages(first:10, orderBy:{field:SIZE,direction:DESC}) { edges { size node { name } } } }
    }
    pullRequests(states:MERGED) { totalCount }
    issues { totalCount }
    followers { totalCount }
    repositoriesContributedTo(first:100, contributionTypes:[COMMIT]) { totalCount }
  }
}`;
const res = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  body: JSON.stringify({ query, variables: { login: config.username } })
});
if (!res.ok) throw new Error(`GitHub API failed: ${res.status} ${await res.text()}`);
const json = await res.json();
if (json.errors) throw new Error(JSON.stringify(json.errors));
const u = json.data.user;
const repos = u.repositories.nodes;
const langMap = new Map();
for (const repo of repos) for (const edge of repo.languages.edges) {
  langMap.set(edge.node.name, (langMap.get(edge.node.name) || 0) + edge.size);
}
const totalLang = [...langMap.values()].reduce((a,b)=>a+b,0) || 1;
const languages = [...langMap].map(([name,size])=>({name,percent:Math.round(size/totalLang*100)})).sort((a,b)=>b.percent-a.percent);
const days = u.contributionsCollection.contributionCalendar.weeks.flatMap(w=>w.contributionDays);
const data = {
  fetchedAt: new Date().toISOString(),
  sample: false,
  totalContributions: u.contributionsCollection.contributionCalendar.totalContributions,
  days,
  currentStreak: streak(days.slice().reverse()),
  longestStreak: longest(days),
  prs: u.pullRequests.totalCount,
  issues: u.issues.totalCount,
  stars: repos.reduce((n,r)=>n+r.stargazerCount,0),
  repos: repos.length,
  followers: u.followers.totalCount,
  commits: u.contributionsCollection.contributionCalendar.totalContributions,
  languages
};
function streak(arr) {
  let n=0;
  for (const d of arr) { if (d.contributionCount>0) n++; else if(n) break; }
  return n;
}
function longest(arr) {
  let best=0, cur=0;
  for(const d of arr){cur=d.contributionCount>0?cur+1:0;best=Math.max(best,cur);}
  return best;
}
await fs.mkdir("profile/data",{recursive:true});
await fs.writeFile("profile/data/github.json",JSON.stringify(data,null,2));
console.log("Fetched public GitHub profile data.");
