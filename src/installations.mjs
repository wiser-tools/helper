import { fileURLToPath } from 'node:url';

export const helperDir = fileURLToPath(new URL('../', import.meta.url));
export const installations = new Map([
  ["beat-coverage",{"expert":"assignment-editor","category":"media-relations"}],
  ["book-publisher",{"expert":"publisher","category":"production-studio"}],
  ["browser-control",{"expert":"research-expert","category":"core"}],
  ["browser-runtime",{"expert":"documentor","category":"core","library":"lib","page":"---\nname: browser-runtime\ndescription: Shared runtime imported by documentor/render and other tools, with no command of its own.\nruns: local\nlibrary: lib\nasks:\n  - shared runtime that tools import\n  - headless browser runtime for rendering\n  - which library do the local tools share\n  - tool runtime modules\n---\n# Browser runtime\n\nThis library holds the browser runtime, the archive, consent, destination, one-file and user-config modules, and the helpers under `build/`. From their scripts, tools import modules using this path:\n\n```text\n../../lib/<module>\n```\n\n"}],
  ["chatterbox",{"expert":"producer","category":"production-studio"}],
  ["content-harvester",{"expert":"research-expert","category":"core"}],
  ["copy-check",{"expert":"ghost-writer","category":"core"}],
  ["court-filing",{"expert":"litigation-counsel","category":"legal"}],
  ["data",{"expert":"problem-solver","category":"core"}],
  ["deck-export",{"expert":"documentor","category":"core"}],
  ["form",{"expert":"wiser-expert","category":"core"}],
  ["icon-set",{"expert":"illustrator","category":"core"}],
  ["image",{"expert":"illustrator","category":"core"}],
  ["jurisdictions",{"expert":"litigation-counsel","category":"legal"}],
  ["keynote-render",{"expert":"documentor","category":"core"}],
  ["knowledge-memory",{"expert":"memory-expert","category":"knowledge-sets","python":{"range":">=3.11,<3.14","min":11,"below":14}}],
  ["narration-takes",{"expert":"producer","category":"production-studio"}],
  ["pages-functions",{"expert":"site-publisher","category":"devops"}],
  ["render",{"expert":"documentor","category":"core"}],
  ["scene-composer",{"expert":"producer","category":"production-studio"}],
  ["scene-render",{"expert":"site-publisher","category":"devops"}],
  ["screen-capture",{"expert":"producer","category":"production-studio"}],
  ["seo-data",{"expert":"webmaster","category":"marketing"}],
  ["seo-page-analyzer",{"expert":"webmaster","category":"marketing"}],
  ["site-crawl",{"expert":"webmaster","category":"marketing"}],
  ["sitemap",{"expert":"webmaster","category":"marketing"}],
  ["speech-preparation",{"expert":"illustrator","category":"core"}],
  ["subagent-runner",{"expert":"wiser-builder","category":"builder"}],
  ["tag-audit",{"expert":"webmaster","category":"marketing"}],
  ["tax-engine",{"expert":"tax-counselor","category":"finance"}],
  ["timeline",{"expert":"producer","category":"production-studio","python":{"range":">=3.11,<3.14","min":11,"below":14}}],
  ["transcribe-audio",{"expert":"ghost-writer","category":"core"}],
  ["video-edit",{"expert":"illustrator","category":"core"}],
  ["video-render",{"expert":"illustrator","category":"core"}],
  ["word-document",{"expert":"documentor","category":"core"}]
]);

// The helper serves every tool it installs. The plan gates experts and their skills on the service, not here.
export function isInstalled(name) {
  return installations.has(name);
}
