import Head from "next/head";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  Moon,
  Sun,
  Play,
  Plus,
  X,
  FileText,
  Sparkles,
  ListChecks,
  Workflow,
  Mail,
  ArrowUp,
  Trash2,
  Check,
  ChevronRight,
} from "lucide-react";
import { actions } from "../engine.mjs";
const notes =
  "The design team met on Monday. The team approved the new checkout design for launch. Maya will share the final design with engineering on Friday. Lunch was at noon.";
const blank = {
  name: "Untitled workflow",
  steps: ["Summarize"],
  input: "",
  prompt: "Rewrite this in plain English.",
};
const templates = [
  [FileText, "Meeting notes", notes, ["Summarize", "Bullet list"]],
  [
    Mail,
    "Contact list",
    "Sam <sam@example.org>\nAri <ari@example.org>\nsam@example.org",
    ["Extract emails", "Remove duplicates", "Sort lines"],
  ],
  [
    ListChecks,
    "Task cleanup",
    "Send proposal\nBook venue\nSend proposal",
    ["Remove duplicates", "Sort lines", "Bullet list"],
  ],
];
export default function Home() {
  const [data, set] = useState({}),
    [page, go] = useState("home"),
    [dark, theme] = useState(false),
    [busy, wait] = useState(false),
    [err, error] = useState(""),
    [flow, F] = useState(blank),
    [output, out] = useState(""),
    [sample, S] = useState(notes);
  const { user, flows = [], runs = [] } = data;
  function open(p) {
    go(p);
    error("");
    out("");
    window.scrollTo(0, 0);
  }
  function edit(f) {
    F(f);
    open("edit");
  }
  function update(change) {
    F({ ...flow, ...change });
    out("");
  }
  async function api(op, extra = {}) {
    wait(true);
    error("");
    try {
      const r = await fetch("/api/flow", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-flow": "1" },
        body: JSON.stringify({
          op,
          flow: ["save", "run", "delete"].includes(op) ? flow : undefined,
          ...extra,
        }),
      });
      const d = await r.json();
      if (!r.ok) throw Error(d.error);
      if (op !== "demo") set(d);
      if (op === "logout") F(blank);
      if (["login", "signup"].includes(op) && sessionStorage.template) {
        edit(JSON.parse(sessionStorage.template));
        sessionStorage.removeItem("template");
        return;
      }
      if (d.result) out(d.result);
      else if (op !== "load" || d.user) open(d.user ? "dashboard" : "home");
    } catch (e) {
      error(e.message);
    } finally {
      wait(false);
    }
  }
  useEffect(() => {
    theme(localStorage.theme === "dark");
    api("load");
  }, []);
  const auth = ["login", "signup"].includes(page);
  return (
    <main className={dark ? "dark" : ""}>
      <Head>
        <title>FlowPilot — Workflow automation</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <header>
        <button className="logo" onClick={() => open("home")}>
          <svg width="36" height="36" viewBox="0 0 40 40" fill="#ff6036">
            <path d="M1 12L39 2 24 39 17 23 32 8 13 20Z" />
          </svg>
          FlowPilot
        </button>
        {!user && (
          <nav>
            <a href="#demo" onClick={() => go("home")}>
              How it works
            </a>
            <a href="#templates" onClick={() => go("home")}>
              Templates
            </a>
          </nav>
        )}
        <div className="row">
          <button
            aria-label="Toggle theme"
            onClick={() => {
              theme(!dark);
              localStorage.theme = dark ? "light" : "dark";
            }}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
          {user ? (
            <>
              <button onClick={() => api("logout")}>Log out</button>
              <button className="solid" onClick={() => open("dashboard")}>
                Dashboard
              </button>
            </>
          ) : (
            <>
              <button onClick={() => open("login")}>Log in</button>
              <button className="solid" onClick={() => open("signup")}>
                Get started <ArrowRight />
              </button>
            </>
          )}
        </div>
      </header>
      {err && (
        <p className="error" role="alert">
          {err}
        </p>
      )}
      {auth && (
        <form
          className="box auth"
          onSubmit={(e) => {
            e.preventDefault();
            api(page, Object.fromEntries(new FormData(e.currentTarget)));
          }}
        >
          <h2>{page === "login" ? "Welcome back" : "Create your account"}</h2>
          <label>
            Email
            <input required name="email" type="email" />
          </label>
          <label>
            Password
            <input
              required
              name="password"
              type="password"
              minLength="8"
              placeholder="At least 8 characters"
            />
          </label>
          <button disabled={busy} className="primary">
            {page === "login" ? "Log in" : "Sign up"} <ArrowRight />
          </button>
          <button
            type="button"
            onClick={() => open(page === "login" ? "signup" : "login")}
          >
            {page === "login"
              ? "Create an account"
              : "Already registered? Log in"}
          </button>
        </form>
      )}
      {page === "home" && (
        <>
          <section className="hero">
            <span className="pill">
              <Sparkles /> AI-powered workflow automation
            </span>
            <h1>
              Put busywork on
              <br />
              <em>autopilot.</em>
            </h1>
            <p>
              Turn repetitive tasks into automated workflows.
              <br />
              Connect steps, add AI, and run in seconds.
            </p>
            <div className="row center">
              <button
                className="primary"
                onClick={() => (user ? edit(blank) : open("signup"))}
              >
                Start building <ArrowRight />
              </button>
              <button
                className="outline"
                onClick={() => {
                  document
                    .getElementById("demo")
                    .scrollIntoView({ behavior: "smooth" });
                  api("demo", { input: sample });
                }}
                disabled={busy}
              >
                <Play /> Run demo
              </button>
            </div>
          </section>
          <section className="canvas box" id="demo">
            <div className="bar">
              <b>
                <Workflow /> Meeting notes to summary
              </b>
              <small>
                <i /> Live demo
              </small>
            </div>
            <div className="graph">
              {[
                [FileText, "Text input", "Meeting notes"],
                [Sparkles, "Summarize", "Key sentences"],
                [ListChecks, "Bullet list", "Formatted output"],
              ].map(([Icon, name, sub], i) => (
                <div className="node box" key={name}>
                  <span className={"icon c" + i}>
                    <Icon />
                  </span>
                  <div>
                    <b>{name}</b>
                    <small>{sub}</small>
                  </div>
                  {output && <Check className="check" />}
                  {i < 2 && (
                    <span className="wire">
                      <ChevronRight />
                    </span>
                  )}
                </div>
              ))}
            </div>
            <div className="split">
              <label>
                Input
                <textarea
                  value={sample}
                  maxLength={10000}
                  onChange={(e) => {
                    S(e.target.value);
                    out("");
                  }}
                />
              </label>
              <div>
                <b>Output</b>
                <pre>{output || "Run the demo to see your summary."}</pre>
              </div>
            </div>
            <button
              className="solid"
              disabled={busy}
              onClick={() => api("demo", { input: sample })}
            >
              <Play /> Run workflow
            </button>
          </section>
        </>
      )}
      {page === "dashboard" && (
        <section>
          <div className="bar">
            <h2>My workflows</h2>
            <button className="primary" onClick={() => edit(blank)}>
              <Plus /> New workflow
            </button>
          </div>
          <p>{user}</p>
          {!flows.length && (
            <p>Choose a template below or create your first workflow.</p>
          )}
          {flows.map((f) => (
            <div key={f.id} className="bar box">
              <button onClick={() => edit(f)}>
                <Workflow />
                {f.name} <ChevronRight />
              </button>
              <button
                aria-label="Delete"
                onClick={() =>
                  confirm("Delete this workflow?") && api("delete", { flow: f })
                }
              >
                <Trash2 />
              </button>
            </div>
          ))}
        </section>
      )}
      {["home", "dashboard"].includes(page) && (
        <section id="templates">
          <h2>Templates</h2>
          <div className="grid">
            {templates.map(([Icon, name, input, steps], i) => (
              <button
                className="box template"
                key={name}
                onClick={() => {
                  const f = { ...blank, name, input, steps };
                  if (user) edit(f);
                  else {
                    sessionStorage.template = JSON.stringify(f);
                    open("signup");
                  }
                }}
              >
                <span className={"icon c" + i}>
                  <Icon />
                </span>
                <b>{name}</b>
                <small>{steps.join(" → ")}</small>
                <ArrowRight />
              </button>
            ))}
          </div>
        </section>
      )}
      {page === "dashboard" && (
        <section>
          <h2>Run history</h2>
          {!runs.length && <p>Completed runs will appear here.</p>}
          {runs.map((r, i) => (
            <details key={i} className="box">
              <summary>
                {r.name} · {new Date(r.time).toLocaleString()}
              </summary>
              <pre>{r.result}</pre>
            </details>
          ))}
        </section>
      )}
      {page === "edit" && (
        <section>
          <div className="bar">
            <h2>Workflow builder</h2>
            <button onClick={() => open("dashboard")}>
              <X /> Close
            </button>
          </div>
          <div className="box">
            <label>
              Workflow name
              <input
                value={flow.name}
                maxLength={80}
                onChange={(e) => update({ name: e.target.value })}
              />
            </label>
            <label>
              Text input
              <textarea
                maxLength={10000}
                value={flow.input}
                onChange={(e) => update({ input: e.target.value })}
              />
            </label>
            {flow.steps.map((s, i) => (
              <div key={i} className="row step">
                {i + 1}
                <select
                  aria-label={"Step " + (i + 1)}
                  value={s}
                  onChange={(e) =>
                    update({
                      steps: flow.steps.map((v, j) =>
                        j === i ? e.target.value : v,
                      ),
                    })
                  }
                >
                  {actions.map((a) => (
                    <option key={a}>{a}</option>
                  ))}
                </select>
                <button
                  aria-label="Move up"
                  disabled={!i}
                  onClick={() => {
                    const steps = [...flow.steps];
                    steps.splice(i - 1, 0, ...steps.splice(i, 1));
                    update({ steps });
                  }}
                >
                  <ArrowUp />
                </button>
                <button
                  aria-label="Remove"
                  disabled={flow.steps.length === 1}
                  onClick={() =>
                    update({ steps: flow.steps.filter((_, j) => i !== j) })
                  }
                >
                  <X />
                </button>
              </div>
            ))}
            <button
              disabled={flow.steps.length >= 10}
              onClick={() => update({ steps: [...flow.steps, "Bullet list"] })}
            >
              <Plus /> Add step
            </button>
            {flow.steps.includes("Ask OpenAI") && (
              <label>
                Instructions for OpenAI ·{" "}
                {data.ai
                  ? "Step input will be sent to OpenAI"
                  : "Server API key required"}
                <input
                  maxLength={1000}
                  value={flow.prompt}
                  onChange={(e) => update({ prompt: e.target.value })}
                />
              </label>
            )}
            <div className="row">
              <button
                disabled={busy}
                className="primary"
                onClick={() => api("run")}
              >
                <Play /> {busy ? "Working…" : "Run"}
              </button>
              <button
                className="outline"
                disabled={busy}
                onClick={() => api("save")}
              >
                Save workflow
              </button>
            </div>
            {output && <pre>{output}</pre>}
          </div>
        </section>
      )}
    </main>
  );
}
