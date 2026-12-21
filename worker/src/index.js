import createNetWorthEngine from "./wasm/networth_wasm_worker.js";
import wasmMod from "./wasm/networth_wasm_worker.wasm";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

const FALLBACK = {
  intent: "unknown",
  amount_paise: null,
  merchant_hint: "",
  suggested_category: "Uncategorized",
  confidence: 0,
  needs_user_confirm: true,
};

function getEngine() {
  if (!globalThis.location) {
    globalThis.location = { href: "https://worker.local/" };
  }
  return createNetWorthEngine({
    instantiateWasm(imports, done) {
      const inst = new WebAssembly.Instance(wasmMod, imports);
      done(inst, wasmMod);
      return inst.exports;
    },
  });
}

function jsonRes(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...CORS },
  });
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);

    const aiKey =
      typeof env.AI_API_KEY === "string" ? env.AI_API_KEY.trim() : "";
    const aiUrl =
      typeof env.AI_API_URL === "string" ? env.AI_API_URL.trim() : "";
    const tsKey =
      typeof env.TURNSTILE_SECRET_KEY === "string"
        ? env.TURNSTILE_SECRET_KEY.trim()
        : "";

    if (req.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS });
    }

    if (req.method === "GET" && url.pathname === "/health") {
      let wasmOk = false;
      try {
        await getEngine();
        wasmOk = true;
      } catch {
        wasmOk = false;
      }
      return jsonRes({
        status: "ok",
        wasm_loaded: wasmOk,
        ai_configured: Boolean(aiKey && aiUrl),
        turnstile_configured: Boolean(tsKey),
      });
    }

    if (
      req.method === "POST" &&
      url.pathname === "/api/auth/verify-turnstile"
    ) {
      if (!tsKey) {
        return jsonRes(
          { success: false, error: "turnstile_not_configured" },
          503,
        );
      }

      let body = {};
      try {
        body = await req.json();
      } catch {
        return jsonRes({ success: false, error: "bad_json" }, 400);
      }

      const tok = typeof body.token === "string" ? body.token.trim() : "";
      if (!tok || tok.length > 4096) {
        return jsonRes({ success: false, error: "missing_token" }, 400);
      }

      const form = new URLSearchParams();
      form.set("secret", tsKey);
      form.set("response", tok);
      const ip = req.headers.get("CF-Connecting-IP");
      if (ip) form.set("remoteip", ip);

      const up = await fetch(
        "https://challenges.cloudflare.com/turnstile/v0/siteverify",
        { method: "POST", body: form },
      );
      const res = await up.json().catch(() => ({}));
      if (up.ok && res.success) {
        return jsonRes({ success: true }, 200);
      }
      return jsonRes({ success: false, error: "verification_failed" }, 403);
    }

    if (req.method === "POST" && url.pathname === "/api/networth/sanitize") {
      const eng = await getEngine();
      let raw = await req.text();
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed.text === "string") raw = parsed.text;
      } catch {}
      const san = eng.sanitizeNote(raw);
      return jsonRes({
        clean_text: san.clean_text,
        tokens_dropped: san.tokens_dropped,
        unsafe_remaining: san.unsafe_remaining,
      });
    }

    if (req.method === "POST" && url.pathname === "/api/networth/ai-propose") {
      if (!aiKey || !aiUrl) {
        return jsonRes(FALLBACK, 200);
      }

      const eng = await getEngine();
      const raw = (await req.text()).trim();
      const san = eng.sanitizeNote(raw);
      if (san.unsafe_remaining > 0 || !san.clean_text) {
        return jsonRes(FALLBACK, 400);
      }

      const prompt =
        "Extract a single budget proposal JSON object with exact keys: " +
        "intent (log_expense|log_refund|tag_subscription|flag_split|" +
        "unknown), amount_paise (integer or null), merchant_hint " +
        "(short string), suggested_category (string), confidence " +
        "(0..1), needs_user_confirm (bool). No extra keys or markdown. " +
        `Input: ${san.clean_text}`;

      const up = await fetch(aiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": aiKey,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: "application/json" },
        }),
      });
      if (!up.ok) return jsonRes(FALLBACK, 502);

      const data = await up.json().catch(() => null);
      const txt = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      const chk = eng.validateAiProposal(txt, 0.6, 10000000);
      if (!chk.accepted) return jsonRes(FALLBACK, 422);

      return new Response(txt, {
        status: 200,
        headers: { "Content-Type": "application/json", ...CORS },
      });
    }

    if (req.method === "POST" && url.pathname === "/api/networth/chat") {
      if (!aiKey || !aiUrl) {
        return jsonRes(
          {
            reply:
              "Manny is offline right now (AI key not configured on the Worker).",
            action: { type: "none" },
          },
          200,
        );
      }

      let body = {};
      try {
        body = await req.json();
      } catch {
        return jsonRes({ error: "bad_json" }, 400);
      }

      const rawMsg =
        typeof body.message === "string" ? body.message.trim() : "";
      if (!rawMsg) return jsonRes({ error: "missing_message" }, 400);

      const eng = await getEngine();
      const san = eng.sanitizeNote(rawMsg);
      const cleanMsg = san.clean_text || rawMsg;
      const ctx =
        body.context && typeof body.context === "object" ? body.context : {};
      const hist = Array.isArray(body.history) ? body.history.slice(-6) : [];

      const sys =
        "You are Manny, a calm, concise personal finance assistant built into NetWorth (similar to Alexa in a shopping app). " +
        "Answer questions using ONLY the user's JSON context below, and optionally trigger one UI action when the user asks to log an expense/refund, fund/create a vault, or open a page. " +
        "Return ONLY a single JSON object with exact keys: " +
        "reply (string, max 2-3 short sentences, friendly and clear), " +
        "action (object with type: 'none' | 'log_expense' | 'log_refund' | 'deposit_vault' | 'create_vault' | 'navigate', " +
        "optional title string, optional category 'Food'|'Leisure'|'Study'|'Transit'|'Essentials', optional channel 'Digital'|'Cash'|'Split'|'Refund', optional amount number in user's display currency, optional vault_name string, optional target number in user's display currency, optional route '/dashboard'|'/tracker'|'/goals'|'/challenges'|'/analytics'|'/settings'|'/profile'|'/about'). " +
        "Never invent transactions or balances not in context. If user asks to log or deposit without an amount, ask for the amount with action.type='none'.";

      const contents = hist
        .filter(
          (h) =>
            h &&
            (h.role === "user" || h.role === "model") &&
            typeof h.text === "string",
        )
        .map((h) => ({ role: h.role, parts: [{ text: h.text }] }));
      contents.push({
        role: "user",
        parts: [
          {
            text: `${sys}\n\nUser context: ${JSON.stringify(ctx)}\nUser message: ${cleanMsg}`,
          },
        ],
      });

      const up = await fetch(aiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": aiKey,
        },
        body: JSON.stringify({
          contents,
          generationConfig: { responseMimeType: "application/json" },
        }),
      });
      if (!up.ok) {
        return jsonRes(
          {
            reply:
              "I couldn't reach the AI service just now. Try again in a moment.",
            action: { type: "none" },
          },
          502,
        );
      }

      const data = await up.json().catch(() => null);
      const txt = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      let parsed = null;
      try {
        parsed = JSON.parse(txt);
      } catch {
        return jsonRes(
          {
            reply: txt || "Got it, though I had trouble formatting that reply.",
            action: { type: "none" },
          },
          200,
        );
      }

      const reply =
        typeof parsed?.reply === "string" && parsed.reply.trim()
          ? parsed.reply.trim()
          : "Done.";
      const act =
        parsed?.action && typeof parsed.action === "object"
          ? parsed.action
          : { type: "none" };
      return jsonRes({ reply, action: act }, 200);
    }

    return jsonRes({ error: "not_found" }, 404);
  },
};
