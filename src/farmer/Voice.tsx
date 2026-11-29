import Mascot from "../components/Mascot";
import { audioBlocked, unlockAllAudio } from "../lib/audioUnlock";
import { FormEvent, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useConvex } from "convex/react";
import { useTranslation } from "react-i18next";
import { ConversationProvider, useConversation } from "@elevenlabs/react";
import { Banner, Button, Input, Loader, Meter } from "@cloudflare/kumo";
import { Microphone, Stop, X, ArrowRight, PaperPlaneRight, SpeakerHigh } from "@phosphor-icons/react";
import { api } from "../../convex/_generated/api";
import { findVillage } from "../../convex/lib/villages";
import { matchCrop } from "../../convex/lib/crops";
import { useSession, useToken } from "../lib/session";
import { rupee } from "../lib/format";
import { Eyebrow } from "../components/ui";
import LangSwitch from "../components/LangSwitch";

const AGENT_ID = import.meta.env.VITE_ELEVENLABS_AGENT_ID as string | undefined;
type Line = { who: "you" | "agent" | "tool"; text: string };

/** M7 · Voice Conversation */

// Mobile browsers (Brave/Chrome on Android, iOS Safari) hold audio back until a tap.
type Lang = "mr" | "hi" | "en";
const IS_MOBILE = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
const unlockAudio = unlockAllAudio;
const playAgentAudio = unlockAllAudio;

export default function Voice() {
  return (
    <ConversationProvider>
      <VoiceInner />
    </ConversationProvider>
  );
}

function VoiceInner() {
  const { t, i18n } = useTranslation();
  const nav = useNavigate();
  const { me } = useSession();
  const convex = useConvex();
  const token = useToken();

  // The farmer's listed produce, read live from Convex, in words the agent can use.
  async function myProduce() {
    const [items, crops] = await Promise.all([convex.query(api.produce.mine, { token }), convex.query(api.prices.crops, {})]);
    const name = (k: string) => crops.find((c) => c.key === k)?.name ?? k;
    return items.map((p) => ({ crop: name(p.crop), qty: p.qty, grade: p.grade, readyDate: p.readyDate }));
  }
  async function getMyProduce() {
    const items = await myProduce();
    return JSON.stringify(items.length ? { produce: items, unit: "quintal" } : { produce: [], note: "Farmer has not listed any produce yet." });
  }
  // Connection warm-up: fetch the WebRTC token and the farmer's produce before the tap,
  // so tapping the mic only has to join the call.
  const warm = useRef<{ token?: string; at: number; produce?: string }>({ at: 0 });
  const autoStarted = useRef(false);
  const produceText = (items: Awaited<ReturnType<typeof myProduce>>) =>
    items.length ? items.map((p) => `${p.crop} ${p.qty} quintal (grade ${p.grade}, ready ${p.readyDate})`).join("; ") : "none listed";
  async function prefetchToken() {
    if (IS_MOBILE) return; // phones connect over WebSocket; no WebRTC token needed
    if (!AGENT_ID) return;
    try {
      const r = await fetch(`https://api.elevenlabs.io/v1/convai/conversation/token?agent_id=${AGENT_ID}&source=react_sdk`);
      const d = await r.json();
      if (typeof d.token === "string") warm.current = { ...warm.current, token: d.token, at: Date.now() };
    } catch {
      /* the SDK fetches its own token if this fails */
    }
  }
  useEffect(() => {
    const tokenReady = prefetchToken();
    myProduce().then((items) => (warm.current.produce = produceText(items))).catch(() => {});
    // Tapped the mic on Home: start the call right away (one tap, not two).
    if (new URLSearchParams(location.search).get("start") === "1" && !autoStarted.current) {
      autoStarted.current = true;
      history.replaceState(null, "", "/voice");
      tokenReady.finally(() => toggleMic());
    }
    // Tokens are short-lived; keep a fresh one ready while the screen is open.
    const id = setInterval(prefetchToken, 4 * 60 * 1000);
    return () => clearInterval(id);
  }, []);

  const [lines, setLines] = useState<Line[]>([]);
  const [mapLink, setMapLink] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [asking, setAsking] = useState(false);
  const [typed, setTyped] = useState("");
  const pendingText = useRef<string | null>(null);
  const conv = useConversation();
  const live = conv.status === "connected" || conv.status === "connecting";

  // Called by the ElevenLabs agent: { crop, qty, village? }
  async function getBestMandi(p: { crop?: string; qty?: number | string; village?: string }) {
    setLines((l) => [...l, { who: "tool", text: t("checking") }]);
    const found = matchCrop(String(p.crop ?? ""), await convex.query(api.prices.crops, {}));
    if (!found) return `No mandi price today for "${p.crop}". Ask the farmer for another crop.`;
    const crop = found.key;
    const qty = Number(p.qty) || 10;
    const v = p.village ? findVillage(p.village) : me ? { name: me.village, lat: me.lat, lng: me.lng } : findVillage("");
    const r = await convex.query(api.mandis.rank, { crop, qty, lat: v.lat, lng: v.lng });
    const best = r.top[0];
    if (!best) return "No price available today for this crop.";
    setMapLink(`/sell?crop=${crop}&qty=${qty}`);
    const extra = r.nearestTotal !== null ? best.total - r.nearestTotal : 0;
    // Plain integers (no "₹63,060" formatting) so the LLM reads amounts exactly.
    return JSON.stringify({
      crop: found.name, qty, village: v.name,
      best: { mandi: best.name, km: best.km, pricePerQuintalRupees: best.modalPrice, costsPerQuintalRupees: best.costsPerQtl, moneyInHandRupees: best.total },
      others: r.top.slice(1, 3).map((m) => ({ mandi: m.name, km: m.km, moneyInHandRupees: m.total })),
      extraVsNearestRupees: extra,
      nearestMandi: r.nearestName,
      summary: `Best: ${best.name}, about ${best.km} km. Money in hand for ${qty} quintal: exactly ${best.total} rupees.` +
        (extra > 0 ? ` That is ${extra} rupees more than ${r.nearestName}.` : ""),
      source: `Agmarknet ${best.date}`,
      note: "Prices may change. Not guaranteed. Read rupee amounts exactly as given.",
    });
  }

  // While a call is live, watch for audio the browser is holding back and offer a tap to play it.
  const [muted, setMuted] = useState(false);
  useEffect(() => {
    if (!live) return setMuted(false);
    const id = setInterval(() => setMuted(audioBlocked()), 500);
    return () => clearInterval(id);
  }, [live]);

  useEffect(() => {
    const kick = () => playAgentAudio();
    document.addEventListener("pointerdown", kick);
    return () => document.removeEventListener("pointerdown", kick);
  }, []);

  const lang = (["mr", "hi", "en"].includes(i18n.language?.slice(0, 2)) ? i18n.language.slice(0, 2) : "mr") as Lang;

  async function start(textOnly: boolean, transport: "webrtc" | "websocket" = IS_MOBILE ? "websocket" : "webrtc") {
    const produce = warm.current.produce ?? produceText(await myProduce().catch(() => []));
    // A pre-fetched token skips one round trip; it is single-use, so take it and refill.
    const fresh = warm.current.token && Date.now() - warm.current.at < 5 * 60 * 1000 ? warm.current.token : undefined;
    warm.current.token = undefined;
    const useWebrtc = !textOnly && transport === "webrtc";
    let connected = false;
    setErr("");
    setLines([]);
    setMapLink(null);
    conv.startSession({
      ...(useWebrtc && fresh ? { conversationToken: fresh } : { agentId: AGENT_ID! }),
      connectionType: useWebrtc ? "webrtc" : "websocket",
      textOnly,
      dynamicVariables: { farmer_name: me?.name.split(" ")[0] ?? "", village: me?.village ?? "", produce },
      // Start in the language picked in the app; the agent still switches if the farmer speaks another.
      overrides: {
        agent: { language: lang },
        ...(textOnly ? { conversation: { textOnly: true } } : {}),
      },
      clientTools: { get_best_mandi: getBestMandi, get_my_produce: getMyProduce },
      onConnect: () => {
        connected = true;
        // The agent's audio track arrives just after connect; make sure it plays.
        [0, 300, 1000, 2500].forEach((ms) => setTimeout(playAgentAudio, ms));
        prefetchToken();
        // A typed message queued before connecting is sent once the socket is up.
        if (pendingText.current) {
          const q = pendingText.current;
          setLines((l) => [...l, { who: "you", text: q }]);
          conv.sendUserMessage(q);
          pendingText.current = null;
        }
      },
      onMessage: (m: { message?: string; source?: string; role?: string }) => {
        const text = m.message?.replace(/\[[a-z ]+\]\s*/gi, "").trim();
        const who = m.source === "user" || m.role === "user" ? "you" : "agent";
        // Typed lines are already shown locally; skip the server echo.
        if (text) setLines((l) => (who === "you" && l.at(-1)?.who === "you" && l.at(-1)?.text === text ? l : [...l, { who, text }]));
      },
      onError: (message: string) => {
        // WebRTC can be blocked on strict Wi-Fi; retry once over WebSocket before showing an error.
        if (useWebrtc && !connected) return;
        setErr(String(message));
      },
      onDisconnect: (d: { reason: string; message?: string; closeReason?: string }) => {
        if (d.reason !== "error") return;
        if (useWebrtc && !connected) return void start(textOnly, "websocket");
        setErr(d.message || d.closeReason || "Disconnected");
      },
    } as any);
  }

  async function toggleMic(typedFirst = false) {
    unlockAudio();
    setErr("");
    if (live && !typedFirst) return conv.endSession();
    if (!AGENT_ID) return setErr("VITE_ELEVENLABS_AGENT_ID missing in .env.local");
    if (!navigator.mediaDevices?.getUserMedia) return setErr(t("micBlocked"));
    try {
      const perm = await navigator.permissions?.query({ name: "microphone" as PermissionName }).catch(() => null);
      if (perm?.state === "granted") return void start(false);
      setAsking(true);
      // Mic permission prompt; time out so a blocked prompt doesn't look like a hang.
      const stream = await Promise.race([
        navigator.mediaDevices.getUserMedia({ audio: true }),
        new Promise<never>((_, rej) => setTimeout(() => rej(new Error(t("micBlocked"))), 10000)),
      ]);
      stream.getTracks().forEach((tr) => tr.stop());
      start(false);
    } catch (e) {
      // Typed question without mic access: still answer, as text.
      if (typedFirst) return start(true);
      const name = (e as { name?: string })?.name;
      setErr(name === "NotAllowedError" || name === "NotFoundError" ? t("micBlocked") : e instanceof Error ? e.message : String(e));
    } finally {
      setAsking(false);
    }
  }

  function send(e: FormEvent) {
    e.preventDefault();
    const input = (e.currentTarget as HTMLFormElement).elements.namedItem("q") as HTMLInputElement | null;
    const text = (input?.value ?? typed).trim();
    if (!text || !AGENT_ID) return;
    setTyped("");
    if (conv.status === "connected") {
      setLines((l) => [...l, { who: "you", text }]);
      conv.sendUserMessage(text);
    } else {
      // Typed questions open a voice session too, so the agent speaks the answer aloud.
      pendingText.current = text;
      toggleMic(true);
    }
  }

  const status = asking
    ? t("allowMic")
    : conv.status === "connecting"
      ? t("connecting")
      : !live
        ? t("tapToTalk")
        : conv.isSpeaking
          ? t("agentSpeaking")
          : t("listening");

  // Live mic level so the farmer can see they're being heard.
  const [level, setLevel] = useState(0);
  useEffect(() => {
    if (conv.status !== "connected") return setLevel(0);
    let raf = 0;
    const tick = () => {
      setLevel(Math.min(100, Math.round(conv.getInputVolume() * 250)));
      raf = requestAnimationFrame(tick);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }, [conv.status]);

  return (
    <div className="mx-auto flex h-full max-w-md flex-col bg-kumo-canvas px-5 pb-6 pt-6">
      <header className="mb-4 flex items-center justify-between">
        <Button variant="ghost" shape="square" aria-label="Close" icon={<X size={22} />} onClick={() => { if (live) conv.endSession(); nav("/"); }} />
        <p className="font-bold text-kumo-default">{t("assistant")}</p>
        <LangSwitch />
      </header>

      <div className="mb-2 flex shrink-0 justify-center">
        <Mascot size={72} mood={conv.isSpeaking ? "talk" : lines.at(-1)?.who === "tool" ? "think" : live ? "happy" : "wave"} />
      </div>
      <ul className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto" aria-live="polite">
        {lines.length === 0 && <li className="self-start rounded-lg bg-kumo-recessed px-4 py-3 text-kumo-default">{t("voiceHint")}</li>}
        {lines.map((l, i) =>
          l.who === "tool" ? (
            <li key={i}><Eyebrow>{l.text}</Eyebrow></li>
          ) : (
            <li key={i} className={`chat-bubble max-w-[85%] rounded-2xl border-2 border-b-4 px-4 py-3 font-bold ${l.who === "you" ? "chat-you self-end" : "chat-agent self-start"}`}>
              {l.text}
            </li>
          ),
        )}
        {mapLink && (
          <li><Button variant="outline" onClick={() => nav(mapLink)}>{t("viewOnMap")} <ArrowRight /></Button></li>
        )}
      </ul>

      {muted && (
        <Button variant="primary" size="lg" icon={<SpeakerHigh weight="fill" />} className="mb-3 w-full justify-center"
          onClick={() => { unlockAllAudio(); setTimeout(() => setMuted(audioBlocked()), 300); }}>
          {t("tapToHear")}
        </Button>
      )}
      {err && <Banner variant="error" title={err} className="mb-3" />}

      <div className="flex flex-col items-center gap-2 pt-4">
        {(conv.status === "connecting" || asking) && <Loader />}
        {conv.status === "connected" && (
          <div className="w-48">
            <Meter label={conv.isSpeaking ? t("agentSpeaking") : t("yourVoice")} value={conv.isSpeaking ? 0 : level} showValue={false} />
          </div>
        )}
        <Button variant={live ? "destructive" : "primary"} shape="circle" aria-pressed={live} aria-label={live ? t("endCall") : status}
          className="!size-24" onClick={() => toggleMic()}
          icon={live ? <Stop size={40} weight="fill" /> : <Microphone size={44} weight="fill" />} />
        <p className="text-xs font-semibold uppercase tracking-wider text-kumo-subtle">{live ? `${status} · ${t("tapToEnd")}` : status}</p>
      </div>

      <form onSubmit={send} className="mt-4 flex items-center gap-2">
        <Input name="q" aria-label={t("typeInstead")} placeholder={t("typeInstead")} value={typed} onChange={(e) => setTyped(e.target.value)} className="w-full min-w-0 flex-1" />
        <Button type="submit" variant="secondary" shape="square" aria-label="Send" icon={<PaperPlaneRight />} />
      </form>
    </div>
  );
}
