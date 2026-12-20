import { createServer } from "vite";
import { readFileSync } from "node:fs";
import { connect, hash } from "./db.mjs";
const db = connect();
await db.query("SELECT id FROM locations LIMIT 1");
const host = "127.0.0.1:4478";
const fields =
  "a.location_id,a.resource,a.status,a.revision,COALESCE(a.edited,m.body) AS body,m.origin";
const join =
  " current_catalogue cc JOIN snapshots sn ON cc.batch=sn.batch JOIN attachments a ON sn.location_id=a.location_id JOIN materials m ON m.id=a.material_id ";
async function handle(req, res) {
  const send = (data, code = 200) => {
    res.writeHead(code, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(data));
  };
  if (req.headers.host !== host || req.socket.remoteAddress !== "127.0.0.1")
    return send({}, 403);
  if (req.method === "GET" && req.url.split("?")[0] === "/") {
    res.writeHead(200, {
      "Content-Type": "text/html;charset=utf-8",
      "Content-Security-Policy":
        "default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'none'",
    });
    return res.end(readFileSync(new URL("./review.html", import.meta.url)));
  }
  if (
    req.method !== "POST" ||
    req.headers.origin !== "http://" + host ||
    req.headers["content-type"] !== "application/json"
  )
    return send({}, 403);
  let raw = "";
  req.setEncoding("utf8");
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > 1000000) return send({}, 413);
  }
  const {
    scopes,
    query = "",
    status = "",
    offset = 0,
    location_id,
    resource,
    revision,
    body,
  } = JSON.parse(raw);
  if (req.url === "/approved") {
    if (!Array.isArray(scopes) || scopes.length > 500) return send({}, 400);
    const ids = scopes.map(hash);
    const output = new Map(ids.map((id) => [id, {}]));
    if (ids.length)
      for (const r of (
        await db.query(
          "SELECT " +
            fields +
            " FROM " +
            join +
            " WHERE a.status='approved' AND a.location_id IN (?)",
          [ids],
        )
      )[0])
        output.get(r.location_id)[r.resource] = {
          body: r.body,
          version: r.revision,
          local: true,
        };
    return send(ids.map((id) => output.get(id)));
  }
  if (req.url === "/search") {
    if (
      typeof query !== "string" ||
      typeof status !== "string" ||
      !Number.isSafeInteger(offset) ||
      offset < 0
    )
      return send({}, 400);
    const params = [];
    let where = " WHERE 1";
    if (location_id) {
      if (
        typeof location_id !== "string" ||
        !/^[a-f0-9]{64}$/.test(location_id)
      )
        return send({}, 400);
      where += " AND a.location_id=?";
      params.push(location_id);
    }
    if (resource !== undefined && resource !== "") {
      if (typeof resource !== "string" || !/^\d+$/.test(resource))
        return send({}, 400);
      where += " AND a.resource=?";
      params.push(Number(resource));
    }
    if (status) {
      where += " AND a.status=?";
      params.push(status);
    }
    for (const word of query.trim().split(/\s+/).filter(Boolean).slice(0, 10)) {
      where += " AND INSTR(LOWER(l.scope),LOWER(?))>0";
      params.push(word);
    }
    const from =
      " FROM " + join + " JOIN locations l ON l.id=a.location_id " + where;
    const [rows] = await db.query(
      "SELECT " +
        fields +
        ",l.scope,l.kind,l.source_url" +
        from +
        " ORDER BY l.subject,l.chapter,l.topic,a.resource,a.location_id LIMIT 30 OFFSET ?",
      [...params, offset],
    );
    const [[counts]] = await db.query(
      "SELECT COUNT(*) total,SUM(a.status='pending') pending,SUM(a.status='approved') approved" +
        from,
      params,
    );
    return send({ rows, counts });
  }
  if (req.url === "/review") {
    if (
      !["pending", "approved", "correction"].includes(status) ||
      typeof body !== "string" ||
      !body.trim() ||
      body.length > 60000 ||
      !Number.isInteger(resource) ||
      !Number.isInteger(revision) ||
      typeof location_id !== "string"
    )
      return send({}, 400);
    if (
      status === "approved" &&
      [1, 3, 4, 8, 11, 15, 19, 20].includes(resource) &&
      !/\S[\s\S]*\nTeacher guide\n\s*\S/.test(body)
    )
      return send(
        { error: "Keep the answer under a separate Teacher guide heading." },
        400,
      );
    const [result] = await db.execute(
      "UPDATE attachments SET edited=?, status=?, revision=revision+1,reviewed_at=NOW() WHERE location_id=? AND resource=? AND revision=?",
      [body, status, location_id, resource, revision],
    );
    return result.affectedRows
      ? send({ saved: true })
      : send({ error: "The draft changed. Reload before saving." }, 409);
  }
  send({}, 404);
}
const server = await createServer({
  define: { "import.meta.env.LOCAL_STUDIO": "true" },
  server: { host: "127.0.0.1", port: 4478, strictPort: true, cors: false },
  plugins: [
    {
      name: "local-review",
      configureServer(vite) {
        vite.middlewares.use("/mysql-library", (req, res) =>
          handle(req, res).catch((e) => {
            console.error(e.message);
            res.writeHead(500);
            res.end();
          }),
        );
      },
    },
  ],
});
await server.listen();
console.log("http://" + host + "/mysql-library/");
