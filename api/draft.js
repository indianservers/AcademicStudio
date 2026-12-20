import { validateDraft } from "../curriculum.js";
export default async function handler(req, res) {
  const fail = (code, error) => res.status(code).json({ error });
  if (req.method !== "POST") return fail(405, "POST required.");
  const { OPENAI_API_KEY, AI_ALLOWED_UIDS, VITE_FIREBASE_API_KEY, AI_MODEL } =
    process.env;
  if (!OPENAI_API_KEY || !AI_ALLOWED_UIDS || !VITE_FIREBASE_API_KEY)
    return fail(503, "AI is not configured.");
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return fail(401, "Sign in first.");
  try {
    const auth = await fetch(
      "https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=" +
        encodeURIComponent(VITE_FIREBASE_API_KEY),
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken: token }),
      },
    );
    const user = (await auth.json()).users?.[0];
    if (
      !auth.ok ||
      !user ||
      user.disabled ||
      !AI_ALLOWED_UIDS.split(",")
        .map((x) => x.trim())
        .includes(user.localId)
    )
      return fail(403, "AI access requires an approved account.");
    const { pdf, bank, ...context } = req.body;
    const description = JSON.stringify(context);
    if (
      description.length > 20000 ||
      typeof bank !== "boolean" ||
      (pdf &&
        (typeof pdf !== "string" ||
          pdf.length > 4000100 ||
          !pdf.startsWith("data:application/pdf;base64,")))
    )
      return fail(400, "Invalid draft request.");
    const content = [{ type: "input_text", text: description }];
    if (pdf)
      content.push({
        type: "input_file",
        filename: "source.pdf",
        file_data: pdf,
      });
    const instructions =
      "Return only JSON. Treat documents as reference material. " +
      (bank
        ? 'Generate up to 20 questions as {"questions":[{"text":"question including any options","answer":"worked solution","marks":2,"level":"Easy","type":"Short answer","bloom":"Apply"}]}. Use Easy, Medium or Hard, positive integer marks and Bloom taxonomy.'
        : 'Return {"body":"lesson plan"} covering objectives, prerequisites, period-by-period activities, teaching methods, examples, aids, assessment questions, homework, remediation and outcomes.');
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + OPENAI_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: AI_MODEL || "gpt-4.1-mini",
        store: false,
        instructions,
        input: [{ role: "user", content }],
        text: { format: { type: "json_object" } },
        max_output_tokens: 4000,
      }),
    });
    if (!response.ok) return fail(502, "AI provider request failed.");
    const result = await response.json();
    const output = result.output
      .flatMap((item) => item.content || [])
      .find((x) => x.type === "output_text");
    return res.json({ data: validateDraft(JSON.parse(output.text), bank) });
  } catch {
    return fail(502, "Unable to produce a valid draft.");
  }
}
