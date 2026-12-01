// Dev-only mock of the DeepSeek chat completions endpoint, used to verify AI mode.
import http from "node:http";

http
  .createServer((req, res) => {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
    });
    req.on("end", () => {
      const payload = JSON.parse(body || "{}");
      const system = payload.messages?.find((m) => m.role === "system" && m.content.includes("参考资料"));
      const hasContext = Boolean(system && !system.content.includes("无匹配条目"));
      const content = hasContext
        ? "（AI 模拟）根据参考资料，入党一般分五个阶段：申请入党、入党积极分子的确定和培养教育、发展对象的确定和考察、预备党员的接收、预备党员的教育考察和转正。"
        : "（AI 模拟）该问题涉及复杂的个人具体情况或暂无明确政策依据。为了保证信息的准确性，建议您直接向所在学院辅导员、学院团委或学校党委组织部进一步确认。";
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ choices: [{ message: { content } }] }));
    });
  })
  .listen(8899, "127.0.0.1", () => console.log("mock llm on 8899"));
