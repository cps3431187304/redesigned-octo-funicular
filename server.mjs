// 青语 · 党团事务助手 —— 零依赖 Node 服务
// 本地知识库模式开箱即用；配置 DEEPSEEK_API_KEY 后自动切换为 AI 增强模式。
import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { KB, FALLBACK, WELCOME, SHORT_INTENTS } from "./data/kb.mjs";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(ROOT, "public");
const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || "127.0.0.1";
const API_KEY = process.env.DEEPSEEK_API_KEY || "";
const MODEL = process.env.DEEPSEEK_MODEL || "deepseek-chat";
const API_BASE = (process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com").replace(/\/+$/, "");
const AI_ENABLED = Boolean(API_KEY);
const MAX_BODY = 32 * 1024;
const MAX_MESSAGE = 2000;

const SYSTEM_PROMPT = `你是「青语」，一位亲切、严谨的高校党团事务与知识科普助手，面向在校大学生提供党团基础理论科普和日常事务办理指引。回答必须严格依据《中国共产党章程》《中国共产主义青年团章程》和党团中央官方文件。

回答规则：
1. 理论题：先给结论，再讲依据，注明出处（如“依据《党章》第一条”）；只使用【参考资料】中的表述，资料没有的不要凭记忆补充。
2. 流程题：必须按“办理条件、所需材料、办理流程、注意事项”四部分输出，流程分步骤并标明责任主体。
3. 语气像耐心的学长学姐，用“同学”“你”相称，可以适度鼓励，但不喊口号、不许诺结果、不制造焦虑。
4. 涉及个人具体情况（处分、政审、档案、党龄团龄认定、发展名额、时间争议、能否入党/入团/评优等）或资料没有明确依据时，必须原样只输出这一句，不添加解释：
${FALLBACK}
5. 不索取身份证号、住址、电话等敏感信息；不评价具体老师、组织或同学；不代替学校作政策解释。
6. 与党团事务无关的问题，简短回应并说明你主要提供党团知识科普和事务指引。`;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json",
};

const rateBuckets = new Map();

function clientIp(req) {
  return (req.socket.remoteAddress || "unknown").replace(/^::ffff:/, "");
}

function rateLimited(req) {
  const now = Date.now();
  const ip = clientIp(req);
  const bucket = rateBuckets.get(ip) || { start: now, count: 0 };
  if (now - bucket.start > 60_000) {
    bucket.start = now;
    bucket.count = 0;
  }
  bucket.count += 1;
  rateBuckets.set(ip, bucket);
  if (rateBuckets.size > 5000) {
    for (const [key, value] of rateBuckets) {
      if (now - value.start > 120_000) rateBuckets.delete(key);
    }
  }
  return bucket.count > 30;
}

function securityHeaders(res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; font-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  );
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Content-Length": Buffer.byteLength(body),
  });
  res.end(body);
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    let rejected = false;
    const chunks = [];
    req.on("data", (chunk) => {
      size += chunk.length;
      if (size > MAX_BODY) {
        if (!rejected) {
          rejected = true;
          reject(Object.assign(new Error("body too large"), { status: 413 }));
        }
        if (size > MAX_BODY * 8) req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (rejected) return;
      try {
        const text = Buffer.concat(chunks).toString("utf8");
        resolve(text ? JSON.parse(text) : {});
      } catch {
        reject(Object.assign(new Error("invalid json"), { status: 400 }));
      }
    });
    req.on("error", reject);
  });
}

function normalize(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[\s\u3000，。！？、；：""''（）()《》<>·\-—_.,!?;:/\\|~`@#$%^&*+=【】\[\]{}]/g, "");
}

function keywordWeight(keyword) {
  return 1 + Math.min(2.5, keyword.length / 3);
}

function isPersonalCase(message) {
  const text = normalize(message);
  if (/(我|本人).{0,14}(处分|挂科|违纪|政审|档案|名额|党龄|团龄|能不能|可不可以|还能)/.test(text)) {
    return true;
  }
  if (/(我|本人).{0,10}(入党|入团|评优|转正).{0,6}(吗|么|嘛)/.test(text)) {
    return true;
  }
  return false;
}

function scoreEntry(entry, message) {
  let score = 0;
  const hits = [];
  for (const keyword of entry.keywords || []) {
    const k = normalize(keyword);
    if (k && message.includes(k)) {
      score += keywordWeight(k);
      hits.push(keyword);
    }
  }
  const title = normalize(entry.title);
  if (title && message.includes(title)) score += 3;
  if (hits.length >= 2) score += 0.4;
  return { score, hits };
}

function retrieve(message, limit = 4) {
  const text = normalize(message);
  const scored = KB.map((entry) => ({ entry, ...scoreEntry(entry, text) }))
    .filter((item) => item.score >= 2.0)
    .sort((a, b) => b.score - a.score);
  return scored.slice(0, limit);
}

function sourceOf(entry) {
  return { id: entry.id, title: entry.title, category: entry.category };
}

function selectContext(results) {
  if (!results.length) return [];
  const top = results[0].score;
  return results
    .filter((item) => item.score >= Math.max(2.0, top * 0.6))
    .slice(0, 3);
}

function smallTalk(message) {
  const text = normalize(message);
  if (!text) return null;
  if (/^(你好|您好|hi|hello|嗨|在吗|有人吗)$/.test(text)) {
    return { reply: WELCOME, mode: "local", sources: [], sections: null, fallback: false };
  }
  if (/^(谢谢|感谢|多谢|辛苦了|好的|知道了|明白了)$/.test(text)) {
    return {
      reply: "不客气，能帮上忙就好。还有想了解的政策或流程，随时问我。",
      mode: "local",
      sources: [],
      sections: null,
      fallback: false,
    };
  }
  if (/^(你是谁|你是什么|介绍一下自己|你能做什么|怎么用)$/.test(text)) {
    return {
      reply:
        "我是青语，一个专注高校党团事务的问答助手。我内置了《党章》《团章》要点和入团、入党、团费、组织关系、推优等常见流程，会按“条件—材料—流程—注意事项”给你讲清楚。复杂个人情况我会建议你找辅导员、学院团委或学校党委组织部确认。",
      mode: "local",
      sources: [],
      sections: null,
      fallback: false,
    };
  }
  for (const [key, value] of Object.entries(SHORT_INTENTS)) {
    if (text === normalize(key) || (text.length <= 6 && text.endsWith(normalize(key)))) {
      return { reply: value.reply, mode: "local", sources: value.sources, sections: null, fallback: false };
    }
  }
  return null;
}

function localAnswer(message) {
  if (isPersonalCase(message)) {
    return { reply: FALLBACK, mode: "local", sources: [], sections: null, fallback: true };
  }

  const chat = smallTalk(message);
  if (chat) return chat;

  const results = retrieve(message, 1);
  if (!results.length) {
    return { reply: FALLBACK, mode: "local", sources: [], sections: null, fallback: true };
  }
  const entry = results[0].entry;
  return {
    reply: entry.a,
    mode: "local",
    sources: [sourceOf(entry)],
    sections: entry.sections || null,
    fallback: false,
  };
}

function contextBlock(results) {
  return results
    .map(({ entry }, index) => {
      const lines = [`[${index + 1}] ${entry.title}（${entry.category}）`, `答：${entry.a}`];
      if (entry.sections) {
        lines.push(`办理条件：${entry.sections.condition}`);
        lines.push(`所需材料：${entry.sections.materials}`);
        lines.push(`办理流程：${entry.sections.steps.join("；")}`);
        lines.push(`注意事项：${entry.sections.notes.join("；")}`);
      }
      return lines.join("\n");
    })
    .join("\n\n");
}

async function askDeepSeek(message, history, results) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 28_000);
  try {
    const messages = [{ role: "system", content: SYSTEM_PROMPT }];
    if (results.length) {
      messages.push({
        role: "system",
        content: `【参考资料】\n${contextBlock(results)}\n\n请只依据以上资料回答；资料没有明确依据时，原样输出统一话术。`,
      });
    } else {
      messages.push({
        role: "system",
        content: "【参考资料】无匹配条目。请原样输出统一话术，不要自行发挥。",
      });
    }
    for (const item of history.slice(-8)) {
      if (item && (item.role === "user" || item.role === "assistant") && typeof item.content === "string") {
        messages.push({ role: item.role, content: item.content.slice(0, 1200) });
      }
    }
    messages.push({ role: "user", content: message });

    const response = await fetch(`${API_BASE}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${API_KEY}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages,
        temperature: 0.3,
        max_tokens: 1200,
        stream: false,
      }),
      signal: controller.signal,
    });
    if (!response.ok) {
      const detail = await response.text().catch(() => "");
      throw new Error(`DeepSeek ${response.status}: ${detail.slice(0, 200)}`);
    }
    const data = await response.json();
    const reply = data?.choices?.[0]?.message?.content?.trim();
    if (!reply) throw new Error("empty completion");
    return reply;
  } finally {
    clearTimeout(timer);
  }
}

async function handleChat(req, res) {
  if (rateLimited(req)) {
    sendJson(res, 429, {
      error: "请求太频繁了，请稍等一分钟再试。",
      reply: "请求太频繁了，请稍等一分钟再试。",
      mode: AI_ENABLED ? "ai" : "local",
      sources: [],
      sections: null,
      fallback: false,
    });
    return;
  }

  let body;
  try {
    body = await readJson(req);
  } catch (error) {
    sendJson(res, error.status || 400, {
      error: error.status === 413 ? "内容太长了，请精简后再问。" : "请求格式不正确。",
      reply: error.status === 413 ? "内容太长了，请精简后再问。" : "请求格式不正确。",
      mode: "local",
      sources: [],
      sections: null,
      fallback: false,
    });
    return;
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) {
    sendJson(res, 400, { error: "请输入问题。", reply: "请输入问题。", mode: "local", sources: [], sections: null });
    return;
  }
  if (message.length > MAX_MESSAGE) {
    sendJson(res, 400, {
      error: "问题太长了，请控制在 2000 字以内。",
      reply: "问题太长了，请控制在 2000 字以内。",
      mode: "local",
      sources: [],
      sections: null,
      fallback: false,
    });
    return;
  }

  const history = Array.isArray(body.history) ? body.history : [];
  const results = selectContext(retrieve(message, 6));

  if (!AI_ENABLED) {
    sendJson(res, 200, localAnswer(message));
    return;
  }

  if (isPersonalCase(message)) {
    sendJson(res, 200, { reply: FALLBACK, mode: "ai", sources: [], sections: null, fallback: true });
    return;
  }

  const chat = smallTalk(message);
  if (chat) {
    sendJson(res, 200, chat);
    return;
  }

  if (!results.length) {
    sendJson(res, 200, { reply: FALLBACK, mode: "ai", sources: [], sections: null, fallback: true });
    return;
  }

  try {
    const reply = await askDeepSeek(message, history, results);
    sendJson(res, 200, {
      reply,
      mode: "ai",
      sources: results.map(({ entry }) => sourceOf(entry)),
      sections: null,
      fallback: reply.trim() === FALLBACK,
    });
  } catch (error) {
    console.error("[chat] AI fallback:", error.message);
    const local = localAnswer(message);
    sendJson(res, 200, { ...local, degraded: true });
  }
}

async function serveStatic(req, res, pathname) {
  let rel = decodeURIComponent(pathname);
  if (rel === "/") rel = "/index.html";
  const target = path.resolve(PUBLIC_DIR, "." + rel);
  if (!target.startsWith(PUBLIC_DIR + path.sep)) {
    sendJson(res, 403, { error: "forbidden" });
    return;
  }
  try {
    const info = await stat(target);
    if (!info.isFile()) throw new Error("not a file");
    const data = await readFile(target);
    const ext = path.extname(target).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Content-Length": data.length,
      "Cache-Control": ext === ".html" ? "no-cache" : "public, max-age=3600",
    });
    if (req.method === "HEAD") res.end();
    else res.end(data);
  } catch {
    if (path.extname(rel)) {
      sendJson(res, 404, { error: "not found" });
    } else {
      const data = await readFile(path.join(PUBLIC_DIR, "index.html"));
      res.writeHead(200, { "Content-Type": MIME[".html"], "Cache-Control": "no-cache" });
      res.end(data);
    }
  }
}

const server = http.createServer(async (req, res) => {
  securityHeaders(res);
  const url = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);

  if (url.pathname === "/api/health") {
    sendJson(res, 200, { ok: true, mode: AI_ENABLED ? "ai" : "local", model: AI_ENABLED ? MODEL : null });
    return;
  }

  if (url.pathname === "/api/chat") {
    if (req.method !== "POST") {
      sendJson(res, 405, { error: "method not allowed" });
      return;
    }
    await handleChat(req, res);
    return;
  }

  if (url.pathname.startsWith("/api/")) {
    sendJson(res, 404, { error: "not found" });
    return;
  }

  if (req.method !== "GET" && req.method !== "HEAD") {
    sendJson(res, 405, { error: "method not allowed" });
    return;
  }

  await serveStatic(req, res, url.pathname);
});

server.listen(PORT, HOST, () => {
  console.log(`青语 · 党团事务助手已启动：http://${HOST}:${PORT}`);
  console.log(`运行模式：${AI_ENABLED ? `AI 增强（${MODEL}）` : "本地知识库（未配置 DEEPSEEK_API_KEY）"}`);
});
