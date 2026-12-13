export const actions = [
  "Summarize",
  "Extract emails",
  "Remove duplicates",
  "Sort lines",
  "Bullet list",
  "Uppercase",
  "Ask OpenAI",
];
function summarize(text) {
  const sentences = text.split(/(?<=[.!?])\s+|\n+/);
  const words = (s) => s.toLowerCase().match(/[\p{L}]{4,}/gu) || [];
  const counts = new Map();
  for (const w of words(text)) counts.set(w, (counts.get(w) || 0) + 1);
  return sentences
    .map((s, i) => ({
      s,
      i,
      score:
        words(s).reduce((a, w) => a + counts.get(w), 0) /
        Math.sqrt(words(s).length || 1),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .sort((a, b) => a.i - b.i)
    .map((x) => x.s)
    .join("\n");
}
export async function execute(flow) {
  let text = flow.input.trim();
  for (const step of flow.steps) {
    const lines = text
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    switch (step) {
      case "Summarize":
        text = summarize(text);
        break;
      case "Extract emails":
        text = (text.match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi) || []).join("\n");
        break;
      case "Remove duplicates":
        text = [...new Set(lines)].join("\n");
        break;
      case "Sort lines":
        text = lines.sort().join("\n");
        break;
      case "Bullet list":
        text = lines.map((s) => "• " + s).join("\n");
        break;
      case "Uppercase":
        text = text.toUpperCase();
        break;
      case "Ask OpenAI": {
        if (!process.env.OPENAI_API_KEY)
          throw Error("Set OPENAI_API_KEY on the server to use this step.");
        const res = await fetch("https://api.openai.com/v1/responses", {
          method: "POST",
          headers: {
            Authorization: "Bearer " + process.env.OPENAI_API_KEY,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            model: "gpt-4.1-mini",
            input: text,
            instructions: flow.prompt,
            store: false,
            max_output_tokens: 1500,
          }),
          signal: AbortSignal.timeout(30000),
        });
        if (!res.ok) throw Error("OpenAI request failed (" + res.status + ")");
        text = (await res.json()).output
          .flatMap((o) => o.content || [])
          .map((c) => c.text)
          .join("");
        break;
      }
      default:
        throw Error("Invalid action");
    }
    if (!text) throw Error("No results from " + step);
    if (text.length > 50000) throw Error("Output too large");
  }
  return text;
}
