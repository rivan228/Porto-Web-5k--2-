import config from "@/lib/config";

const GITHUB_USERNAME = config.contact.github.username;

// Short revalidation window: long enough to avoid hammering the GitHub API
// on every request, short enough that "repo terbaru" answers from the AI
// assistant stay accurate within about a minute of a real push.
const REVALIDATE_SECONDS = 60;

export async function getProjects() {
  try {
    const res = await fetch(
      `https://api.github.com/users/${GITHUB_USERNAME}/repos?sort=pushed&direction=desc&per_page=100`,
      {
        next: { revalidate: REVALIDATE_SECONDS },
      },
    );

    if (!res.ok) return [];

    const repos = await res.json();
    const validRepos = repos.filter(
      (repo) =>
        repo.name !== GITHUB_USERNAME &&
        !repo.name.toLowerCase().includes("pemboy") &&
        // Repo storage tourlgh bot (cdn1-cdn5) bukan project portofolio;
        // namanya jangan diubah di GitHub, cukup disembunyikan di sini.
        !/^cdn\d+$/i.test(repo.name) &&
        // Repo arsip (Yoiki, Baileys-Wa) tidak ditampilkan.
        !repo.archived
    );

    const projects = validRepos.map((repo) => {
      let language = repo.language || "Unknown";
      const topics = (repo.topics || []).map((t) => t.toLowerCase());
      const name = repo.name.toLowerCase();

      if (language === "JavaScript" || language === "TypeScript") {
        const desc = (repo.description || "").toLowerCase();
        
        const isNext =
          topics.includes("nextjs") ||
          topics.includes("next") ||
          name.includes("nextjs") ||
          desc.includes("nextjs") ||
          desc.includes("next.js") ||
          desc.includes("next js");

        const isReact =
          topics.includes("react") ||
          name.includes("react") ||
          desc.includes("react");

        const isNode =
          topics.includes("nodejs") ||
          topics.includes("node") ||
          topics.includes("bot") ||
          topics.includes("whatsapp-bot") ||
          topics.includes("baileys") ||
          topics.includes("discord-bot") ||
          topics.includes("scraper") ||
          topics.includes("cli") ||
          topics.includes("downloader") ||
          name.includes("bot") ||
          name.includes("scraper") ||
          name.includes("cli") ||
          name.includes("downloader") ||
          name.includes("server") ||
          name.includes("api") ||
          name.includes("whatsapp") ||
          name.includes("baileys") ||
          desc.includes("bot") ||
          desc.includes("whatsapp") ||
          desc.includes("baileys") ||
          desc.includes("scraper") ||
          desc.includes("cli") ||
          desc.includes("downloader") ||
          desc.includes("api");

        const isFrontend =
          isNext ||
          isReact ||
          topics.includes("vue") ||
          topics.includes("frontend") ||
          name.includes("portfolio") ||
          name.includes("website") ||
          name.includes("ui");

        if (isNext) {
          language = "Next.js";
        } else if (isReact) {
          language = "React";
        } else if (isNode && !isFrontend) {
          language = "Node.js";
        }
      } else if (language === "PHP") {
        const desc = (repo.description || "").toLowerCase();
        const isLaravel =
          topics.includes("laravel") ||
          name.includes("laravel") ||
          desc.includes("laravel");

        if (isLaravel) {
          language = "Laravel";
        }
      }

      return {
        id: repo.id.toString(),
        title: repo.name,
        description: repo.description,
        language,
        tags: [language, ...(repo.topics || [])].filter(Boolean).slice(0, 4),
        github: repo.html_url,
        stars: repo.stargazers_count || 0,
        forks: repo.forks_count || 0,
        featured: repo.stargazers_count > 0,
        topics: repo.topics || [],
        pushedAt: repo.pushed_at,
        updatedAt: repo.updated_at,
        createdAt: repo.created_at,
        isArchived: !!repo.archived,
        isFork: !!repo.fork,
      };
    });

    // Default order: most recently pushed-to first. This is the order the
    // AI assistant reads when answering "repo/project terbaru apa" style
    // questions, so it must reflect real GitHub activity, not popularity.
    return projects
      .map((repo) => {
        let fallbackDesc = "CLI Tool / Automation script";
        const topics = (repo.topics || []).map((t) => t.toLowerCase());
        const name = repo.title.toLowerCase();

        if (
          topics.includes("bot") ||
          topics.includes("whatsapp-bot") ||
          topics.includes("baileys") ||
          topics.includes("discord-bot") ||
          name.includes("bot") ||
          name.includes("whatsapp") ||
          name.includes("baileys")
        ) {
          fallbackDesc = "WhatsApp Bot / Bot Application";
        } else if (
          repo.language === "JavaScript" ||
          repo.language === "TypeScript" ||
          topics.includes("nextjs") ||
          topics.includes("react")
        ) {
          fallbackDesc = "Web Application / Automation tool";
        }

        return {
          ...repo,
          description: repo.description || fallbackDesc,
        };
      })
      .sort((a, b) => new Date(b.pushedAt) - new Date(a.pushedAt));
  } catch (err) {
    console.error("Github projects fetch error:", err);
    return [];
  }
}

// Same data as getProjects(), but ranked by popularity (stars first). Use
// this specifically for UI sections that want to showcase highlights;
// use getProjects() (recency order) as the source of truth for "what's
// new/latest" answers.
export async function getFeaturedProjects() {
  const projects = await getProjects();
  return [...projects].sort((a, b) => b.stars - a.stars);
}

export async function getGithubStats() {
  try {
    const [userRes, reposRes] = await Promise.all([
      fetch(`https://api.github.com/users/${GITHUB_USERNAME}`, {
        next: { revalidate: REVALIDATE_SECONDS },
      }),
      fetch(
        `https://api.github.com/users/${GITHUB_USERNAME}/repos?per_page=100`,
        {
          next: { revalidate: REVALIDATE_SECONDS },
        },
      ),
    ]);

    if (!userRes.ok || !reposRes.ok) return null;

    const user = await userRes.json();
    const repos = await reposRes.json();

    const stars = repos.reduce((acc, repo) => acc + repo.stargazers_count, 0);
    const forks = repos.reduce((acc, repo) => acc + repo.forks_count, 0);

    return {
      username: user.login,
      public_repos: user.public_repos,
      total_stars: stars,
      total_forks: forks,
      avatar: user.avatar_url,
    };
  } catch (err) {
    console.error("Github stats fetch error:", err);
    return null;
  }
}

export async function getRepoReadme(repoName) {
  try {
    const res = await fetch(
      `https://raw.githubusercontent.com/${GITHUB_USERNAME}/${repoName}/main/README.md`,
      { next: { revalidate: 3600 } },
    );

    if (res.ok) return await res.text();

    const masterRes = await fetch(
      `https://raw.githubusercontent.com/${GITHUB_USERNAME}/${repoName}/master/README.md`,
      { next: { revalidate: 3600 } },
    );

    if (masterRes.ok) return await masterRes.text();

    return null;
  } catch (err) {
    console.error("README fetch error:", err);
    return null;
  }
}

export async function getRepoFile(repoName, fileName) {
  try {
    const res = await fetch(
      `https://raw.githubusercontent.com/${GITHUB_USERNAME}/${repoName}/main/${fileName}`,
      { next: { revalidate: 3600 } },
    );
    if (res.ok) return await res.text();

    const masterRes = await fetch(
      `https://raw.githubusercontent.com/${GITHUB_USERNAME}/${repoName}/master/${fileName}`,
      { next: { revalidate: 3600 } },
    );
    if (masterRes.ok) return await masterRes.text();

    return null;
  } catch (err) {
    return null;
  }
}
export async function getLatestCommits(repoName, count = 5) {
  try {
    const res = await fetch(
      `https://api.github.com/repos/${GITHUB_USERNAME}/${repoName}/commits?per_page=${count}`,
      { next: { revalidate: 3600 } },
    );
    if (!res.ok) return null;
    const commits = await res.json();
    return commits.map((c) => ({
      message: c.commit.message,
      date: c.commit.author.date,
      url: c.html_url,
    }));
  } catch (err) {
    console.error("Commits fetch error:", err);
    return null;
  }
}

function formatRelativeTime(isoDate) {
  if (!isoDate) return "waktu tidak diketahui";
  const then = new Date(isoDate).getTime();
  const now = Date.now();
  const diffMs = now - then;
  const minute = 60 * 1000;
  const hour = 60 * minute;
  const day = 24 * hour;

  if (diffMs < 0) return "baru saja";
  if (diffMs < minute) return "baru saja";
  if (diffMs < hour) return `${Math.floor(diffMs / minute)} menit lalu`;
  if (diffMs < day) return `${Math.floor(diffMs / hour)} jam lalu`;
  const days = Math.floor(diffMs / day);
  if (days < 30) return `${days} hari lalu`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months} bulan lalu`;
  return `${Math.floor(months / 12)} tahun lalu`;
}

// Builds a compact, unambiguous, recency-ordered summary of GitHub activity
// for the AI system prompt. Ordering here is the single source of truth the
// model should trust when asked "apa repo terbaru" / "lagi ngerjain apa" —
// it is derived straight from GitHub's own `pushed` sort, not re-sorted by
// stars or any other signal.
export async function getRecentActivitySummary(count = 8) {
  const projects = await getProjects(); // already sorted by pushedAt desc
  const recent = projects.slice(0, count);

  if (!recent.length) {
    return "Belum ada data aktivitas GitHub yang bisa diambil saat ini.";
  }

  return recent
    .map((p, i) => {
      const rel = formatRelativeTime(p.pushedAt);
      const archived = p.isArchived ? " [archived]" : "";
      const fork = p.isFork ? " [fork]" : "";
      return `${i + 1}. "${p.title}"${archived}${fork} — terakhir di-push ${rel} — ${p.language} — ${p.description || "tanpa deskripsi"}`;
    })
    .join("\n");
}

export async function getGlobalLatestCommits(count = 3) {
  try {
    const res = await fetch(
      `https://api.github.com/users/${GITHUB_USERNAME}/repos?sort=pushed&per_page=3`,
      { next: { revalidate: 3600 } },
    );
    if (!res.ok) return null;
    const repos = await res.json();
    
    let commits = [];
    for (const repo of repos) {
      if (commits.length >= count) break;
      const cRes = await fetch(
        `https://api.github.com/repos/${GITHUB_USERNAME}/${repo.name}/commits?per_page=1`,
        { next: { revalidate: 3600 } },
      );
      if (cRes.ok) {
        const repoCommits = await cRes.json();
        if (repoCommits.length > 0) {
          commits.push({
            repo: repo.name,
            message: repoCommits[0].commit.message,
            date: repoCommits[0].commit.author.date,
            url: repoCommits[0].html_url,
          });
        }
      }
    }
    return commits;
  } catch (err) {
    console.error("Global commits fetch error:", err);
    return null;
  }
}
