import { DatabaseSync } from "node:sqlite";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { execute, actions } from "../../engine.mjs";
const db = new DatabaseSync(process.env.FLOW_DB || "flow.sqlite");
db.exec(`CREATE TABLE IF NOT EXISTS users(email TEXT PRIMARY KEY,salt TEXT,hash BLOB);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,email TEXT,expires INTEGER);
CREATE TABLE IF NOT EXISTS flows(id INTEGER PRIMARY KEY AUTOINCREMENT,email TEXT,data TEXT);
CREATE TABLE IF NOT EXISTS runs(id INTEGER PRIMARY KEY,email TEXT,name TEXT,time INTEGER,result TEXT);`);
const sql = (q) => db.prepare(q);
const random = () => randomBytes(32).toString("hex");
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const fail = (error, status = 400) => res.status(status).json({ error });
  if (req.method !== "POST" || req.headers["x-flow"] !== "1")
    return fail("Invalid request");
  const { op, email, password, flow, input } = req.body || {};
  const token = req.cookies.fp || "";
  let user = sql("SELECT email FROM sessions WHERE token=? AND expires>?").get(
    token,
    Date.now(),
  )?.email;
  let result;
  if (op === "signup" || op === "login") {
    if (
      typeof email !== "string" ||
      !/^\S+@\S+\.\S+$/.test(email) ||
      email.length > 254 ||
      typeof password !== "string" ||
      password.length < 8 ||
      password.length > 256
    )
      return fail("Enter a valid email and 8–256 character password.");
    const addr = email.toLowerCase();
    const row = sql("SELECT * FROM users WHERE email=?").get(addr);
    const salt = row?.salt || random();
    const hash = await promisify(scrypt)(password, salt, 64);
    if (op === "signup") {
      if (
        !sql("INSERT OR IGNORE INTO users VALUES(?,?,?)").run(addr, salt, hash)
          .changes
      )
        return fail("Account already exists.");
    } else if (!row || !timingSafeEqual(row.hash, hash))
      return fail("Invalid email or password.");
    user = addr;
    const key = random();
    sql("INSERT INTO sessions VALUES(?,?,?)").run(
      key,
      user,
      Date.now() + 604800000,
    );
    res.setHeader(
      "Set-Cookie",
      "fp=" +
        key +
        "; HttpOnly; SameSite=Lax; Path=/; Max-Age=604800" +
        (req.headers["x-forwarded-proto"] === "https" ? "; Secure" : ""),
    );
  }
  if (op === "logout") {
    sql("DELETE FROM sessions WHERE token=?").run(token);
    user = null;
  }
  if (op === "demo") {
    if (typeof input !== "string" || input.length > 10000 || !input.trim())
      return fail("Enter some text.");
    return res.json({
      result: await execute({ input, steps: ["Summarize", "Bullet list"] }),
    });
  }
  if (!user)
    return ["load", "logout"].includes(op)
      ? res.json({ user: null })
      : fail("Please sign in again.", 401);
  if (op === "delete")
    sql("DELETE FROM flows WHERE email=? AND id=?").run(user, flow.id);
  if (op === "save" || op === "run") {
    if (
      !flow ||
      typeof flow.name !== "string" ||
      !flow.name.trim() ||
      flow.name.length > 80 ||
      typeof flow.input !== "string" ||
      flow.input.length > 10000 ||
      !Array.isArray(flow.steps) ||
      !flow.steps.length ||
      flow.steps.length > 10 ||
      !flow.steps.every((s) => actions.includes(s)) ||
      typeof flow.prompt !== "string" ||
      flow.prompt.length > 1000
    )
      return fail("Check workflow fields.");
    if (op === "save") {
      const data = JSON.stringify(flow);
      if (!flow.id)
        sql("INSERT INTO flows(email,data) VALUES(?,?)").run(user, data);
      else if (
        !sql("UPDATE flows SET data=? WHERE email=? AND id=?").run(
          data,
          user,
          flow.id,
        ).changes
      )
        return fail("Workflow unavailable.");
    } else {
      if (!flow.input.trim()) return fail("Enter input text.");
      try {
        result = await execute(flow);
      } catch (e) {
        return fail(e.message);
      }
      sql("INSERT INTO runs(email,name,time,result) VALUES(?,?,?,?)").run(
        user,
        flow.name,
        Date.now(),
        result,
      );
    }
  }
  res.json({
    user,
    result,
    flows: sql("SELECT * FROM flows WHERE email=? ORDER BY id DESC")
      .all(user)
      .map((r) => ({ ...JSON.parse(r.data), id: r.id })),
    runs: sql(
      "SELECT name,time,result FROM runs WHERE email=? ORDER BY id DESC LIMIT 30",
    ).all(user),
    ai: !!process.env.OPENAI_API_KEY,
  });
}
