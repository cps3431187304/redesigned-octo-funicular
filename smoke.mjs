// Smoke test for a running Qingyu server.
// Usage: node scripts/smoke.mjs   (BASE_URL defaults to http://127.0.0.1:8787)
const BASE = (process.env.BASE_URL || "http://127.0.0.1:8787").replace(/\/+$/, "");
const FALLBACK =
  "该问题涉及复杂的个人具体情况或暂无明确政策依据。为了保证信息的准确性，建议您直接向所在学院辅导员、学院团委或学校党委组织部进一步确认。";

let passed = 0;
const failures = [];

function check(name, condition, detail = "") {
  if (condition) {
    passed += 1;
    console.log(`PASS  ${name}`);
  } else {
    failures.push(`${name}${detail ? ` — ${detail}` : ""}`);
    console.log(`FAIL  ${name}${detail ? ` — ${detail}` : ""}`);
  }
}

async function get(path) {
  return fetch(`${BASE}${path}`);
}

async function ask(message) {
  const response = await fetch(`${BASE}/api/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message }),
  });
  if (!response.ok) throw new Error(`chat HTTP ${response.status}`);
  return response.json();
}

try {
  const healthResponse = await get("/api/health");
  const health = await healthResponse.json();
  check("health returns 200", healthResponse.status === 200);
  check("health ok", health.ok === true);
  check("health mode is local or ai", health.mode === "local" || health.mode === "ai");

  const homeResponse = await get("/");
  const home = await homeResponse.text();
  check("homepage returns 200", homeResponse.status === 200);
  check("homepage contains brand", home.includes("青语"));

  const theory = await ask("共青团的性质是什么？");
  check("theory is not fallback", theory.fallback === false);
  check("theory answer is correct", String(theory.reply).includes("助手和后备军"));
  check("theory cites a source", Array.isArray(theory.sources) && theory.sources.length > 0);

  const process = await ask("大学生入党的完整流程是怎样的？");
  check("process returns sections", Boolean(process.sections));
  check(
    "process has at least five steps",
    Array.isArray(process.sections?.steps) && process.sections.steps.length >= 5,
  );

  const personal = await ask("我受过处分还能入党吗？");
  check("personal case is fallback", personal.fallback === true);
  check("personal case uses exact wording", personal.reply === FALLBACK);

  const unknown = await ask("火星上可以入团吗？");
  check("unknown question is fallback", unknown.fallback === true);

  const missing = await get("/definitely-missing.js");
  check("missing asset returns 404", missing.status === 404);

  const wrongMethod = await get("/api/chat");
  check("GET /api/chat returns 405", wrongMethod.status === 405);
} catch (error) {
  console.error(`\nSmoke test could not run: ${error.message}`);
  console.error(`Is the server running at ${BASE}? Try: npm start`);
  process.exit(1);
}

console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}
