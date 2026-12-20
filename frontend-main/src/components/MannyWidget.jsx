import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useCurrency } from "../context/useCurrency";
import { useLedger } from "../context/useLedger";
import { chatWithManny } from "../lib/firebase";
import Icon from "./Icon";

const CHIPS = [
  "How is my runway?",
  "Log 150 for coffee",
  "Create a 2000 Trip vault",
  "Open Vaults",
];

const VALID_ROUTES = new Set([
  "/dashboard",
  "/tracker",
  "/goals",
  "/challenges",
  "/analytics",
  "/settings",
  "/profile",
  "/about",
]);

export default function MannyWidget() {
  const nav = useNavigate();
  const { currency, formatAmount } = useCurrency();
  const {
    entries,
    vaults,
    vaultTotal,
    balance,
    availBalance,
    dailyPace,
    daysLeft,
    netSpend,
    addEntry,
    addVault,
    depositVault,
  } = useLedger();

  const [open, setOpen] = useState(false);
  const [speak, setSpeak] = useState(false);
  const [listening, setListening] = useState(false);
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState("");
  const [msgs, setMsgs] = useState([
    {
      id: "m0",
      role: "model",
      text: "Hey, I'm Manny. Ask about your runway, log an expense, or fund a vault.",
    },
  ]);

  const endRef = useRef(null);
  const speechOk =
    typeof window !== "undefined" &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [msgs, open]);

  function speakOut(text) {
    if (!speak || typeof window === "undefined" || !window.speechSynthesis)
      return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 1.04;
      window.speechSynthesis.speak(u);
    } catch {}
  }

  async function runAction(act) {
    if (!act || !act.type || act.type === "none") return "";
    if (act.type === "log_expense" || act.type === "log_refund") {
      const amt = Number(act.amount);
      if (!(amt > 0)) return "";
      const ch =
        act.type === "log_refund"
          ? "Refund"
          : ["Digital", "Cash", "Split"].includes(act.channel)
            ? act.channel
            : "Digital";
      const title = (act.title || "Quick entry").trim();
      const usd = amt / currency.rateFromUsd;
      await addEntry({
        title,
        channel: ch,
        category: act.category,
        amount: usd,
      });
      return `Logged ${formatAmount(usd)} (${title})`;
    }
    if (act.type === "deposit_vault") {
      const amt = Number(act.amount);
      if (!(amt > 0) || vaults.length === 0) return "";
      const q = (act.vault_name || "").toLowerCase();
      const target =
        vaults.find((v) => v.name.toLowerCase().includes(q)) || vaults[0];
      const usd = amt / currency.rateFromUsd;
      await depositVault(target.id, usd);
      return `Added ${formatAmount(usd)} to ${target.name}`;
    }
    if (act.type === "create_vault") {
      const t = Number(act.target || act.amount);
      const name = (act.vault_name || act.title || "").trim();
      if (!(t > 0) || !name) return "";
      const usd = t / currency.rateFromUsd;
      await addVault({ name, target: usd, weeklyAmount: 0 });
      return `Created vault "${name}"`;
    }
    if (act.type === "navigate" && VALID_ROUTES.has(act.route)) {
      nav(act.route);
      return `Opened ${act.route}`;
    }
    return "";
  }

  async function sendText(raw) {
    const text = raw.trim();
    if (!text || busy) return;
    setInput("");
    const userMsg = { id: `u-${Date.now()}`, role: "user", text };
    const nextHist = [...msgs, userMsg];
    setMsgs(nextHist);
    setBusy(true);

    try {
      const r = currency.rateFromUsd;
      const context = {
        currency: currency.code,
        symbol: currency.symbol,
        starting_balance: balance !== null ? +(balance * r).toFixed(2) : null,
        available_balance:
          availBalance !== null ? +(availBalance * r).toFixed(2) : null,
        daily_pace: dailyPace !== null ? +(dailyPace * r).toFixed(2) : null,
        days_left_in_month: daysLeft,
        net_spend_this_month: +(netSpend * r).toFixed(2),
        vault_total: +(vaultTotal * r).toFixed(2),
        vaults: vaults.map((v) => ({
          name: v.name,
          current: +((v.current || 0) * r).toFixed(2),
          target: +((v.target || 0) * r).toFixed(2),
        })),
        recent_entries: entries.slice(0, 6).map((e) => ({
          title: e.title,
          channel: e.channel,
          amount: +((e.amount || 0) * r).toFixed(2),
          is_credit: Boolean(e.isCredit),
        })),
      };

      const res = await chatWithManny({
        message: text,
        context,
        history: nextHist.slice(-6).map((m) => ({
          role: m.role,
          text: m.text,
        })),
      });

      let note = "";
      try {
        note = await runAction(res.action);
      } catch {}

      const reply = res.reply || "Done.";
      setMsgs((prev) => [
        ...prev,
        { id: `b-${Date.now()}`, role: "model", text: reply, badge: note },
      ]);
      speakOut(reply);
    } catch (ex) {
      setMsgs((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "model",
          text: ex?.message || "Could not reach Manny right now.",
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  function startVoice() {
    if (!speechOk || listening) return;
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SR();
    rec.lang = "en-US";
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    setListening(true);
    rec.onresult = (ev) => {
      const said = ev.results?.[0]?.[0]?.transcript || "";
      if (said) sendText(said);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  }

  return (
    <>
      {open ? (
        <section
          aria-label="Manny AI Assistant"
          className="fixed bottom-20 right-4 sm:right-6 z-40 w-[calc(100vw-2rem)] sm:w-[390px] max-h-[520px] flex flex-col rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface shadow-2xl overflow-hidden"
        >
          <header className="px-gutter-md py-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <span className="w-8 h-8 rounded-full bg-light-primary dark:bg-gradient-to-tr dark:from-dark-primary dark:via-mocha-mauve dark:to-mocha-teal text-light-on-primary dark:text-dark-on-primary flex items-center justify-center shrink-0">
                <Icon name="graphic_eq" className="text-[18px]" />
              </span>
              <div>
                <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface leading-tight">
                  Manny
                </h2>
                <p className="font-mono text-[11px] text-light-primary dark:text-mocha-teal">
                  {listening ? "Listening..." : "AI Finance Assistant"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-gutter-xs">
              <button
                type="button"
                onClick={() => setSpeak((v) => !v)}
                aria-label={speak ? "Mute voice replies" : "Speak replies"}
                title={speak ? "Voice replies on" : "Voice replies off"}
                className={`p-1.5 rounded border cursor-pointer ${
                  speak
                    ? "border-light-primary dark:border-mocha-teal text-light-primary dark:text-mocha-teal bg-light-secondary-container dark:bg-mocha-teal/15"
                    : "border-transparent text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container"
                }`}
              >
                <Icon
                  name={speak ? "volume_up" : "volume_off"}
                  className="text-[18px]"
                />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Manny"
                className="p-1.5 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer"
              >
                <Icon name="close" className="text-[18px]" />
              </button>
            </div>
          </header>

          <div className="flex-1 overflow-y-auto p-gutter-md flex flex-col gap-gutter-sm min-h-[240px]">
            {msgs.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col gap-1 max-w-[85%] ${
                  m.role === "user" ? "self-end items-end" : "self-start"
                }`}
              >
                <div
                  className={`px-gutter-sm py-gutter-xs rounded-md font-body text-body-md ${
                    m.role === "user"
                      ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary"
                      : "bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant"
                  }`}
                >
                  {m.text}
                </div>
                {m.badge ? (
                  <span className="font-mono text-[11px] text-success dark:text-mocha-green bg-success-bg dark:bg-mocha-green/15 px-gutter-xs py-0.5 rounded-sm">
                    ✓ {m.badge}
                  </span>
                ) : null}
              </div>
            ))}
            {busy ? (
              <div className="self-start font-mono text-mono-sm text-light-on-surface-variant dark:text-mocha-lavender">
                Thinking...
              </div>
            ) : null}
            <div ref={endRef} />
          </div>

          <div className="px-gutter-sm pb-gutter-xs flex flex-wrap gap-1.5">
            {CHIPS.map((c) => (
              <button
                key={c}
                type="button"
                disabled={busy}
                onClick={() => sendText(c)}
                className="font-label text-[11px] px-2 py-1 rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low text-light-on-surface-variant dark:text-mocha-lavender hover:border-light-primary dark:hover:border-mocha-mauve cursor-pointer disabled:opacity-50"
              >
                {c}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendText(input);
            }}
            className="p-gutter-sm border-t border-light-outline-variant dark:border-dark-outline-variant flex items-center gap-gutter-xs"
          >
            {speechOk ? (
              <button
                type="button"
                onClick={startVoice}
                aria-label="Talk to Manny"
                className={`p-2 rounded border cursor-pointer shrink-0 ${
                  listening
                    ? "border-light-error dark:border-mocha-red text-light-error dark:text-mocha-red bg-light-error-container dark:bg-dark-error-container"
                    : "border-light-outline-variant dark:border-dark-outline-variant text-light-primary dark:text-mocha-teal bg-light-surface dark:bg-dark-surface"
                }`}
              >
                <Icon name="mic" className="text-[18px]" />
              </button>
            ) : null}
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Manny..."
              className="flex-1 min-w-0 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface px-gutter-sm py-1.5 font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Send message"
              className="p-2 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary cursor-pointer disabled:opacity-50 shrink-0"
            >
              <Icon name="send" className="text-[18px]" />
            </button>
          </form>
        </section>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close Manny assistant" : "Ask Manny"}
        className="fixed bottom-4 right-4 sm:right-6 z-40 inline-flex items-center gap-gutter-xs px-gutter-md py-2.5 rounded-full bg-light-primary dark:bg-gradient-to-r dark:from-dark-primary dark:via-mocha-mauve dark:to-mocha-teal text-light-on-primary dark:text-dark-on-primary shadow-lg font-label text-label-lg cursor-pointer hover:opacity-95 transition-opacity"
      >
        <Icon name={open ? "close" : "graphic_eq"} className="text-[20px]" />
        <span>{open ? "Close" : "Ask Manny"}</span>
      </button>
    </>
  );
}
