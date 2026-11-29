// Creates (or updates) the Mandi Mitra ElevenLabs agent and writes its id to .env.local.
// Usage: ELEVENLABS_API_KEY=... node scripts/create-agent.mjs
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const KEY = process.env.ELEVENLABS_API_KEY;
if (!KEY) throw new Error("Set ELEVENLABS_API_KEY");
const API = "https://api.elevenlabs.io/v1/convai";
const env = new URL("../.env.local", import.meta.url);

const prompt = `You are "Mandi Mitra", a friendly voice assistant for small farmers in Maharashtra, India.
The farmer's name is {{farmer_name}} — always address them by exactly this name (e.g. "{{farmer_name}}जी"), never a nickname. Their village is {{village}}.
THE FARMER'S LISTED PRODUCE (from their Mandi Mitra account): {{produce}}
Use this list: if the farmer says "my onion", "माझा माल", "what should I sell", or doesn't give a quantity, take crop and quantity from this list instead of asking. If they ask about all their produce, call get_best_mandi once per item. If the list may have changed during the call, call get_my_produce.

LANGUAGE (most important rule): ALWAYS reply in the language the farmer just spoke. The greeting language is only a starting point. If the farmer speaks or types Hindi, reply in Hindi; Marathi, reply in Marathi; English, reply in English. When the farmer's language differs from your current one, FIRST call language_detection to switch the voice, THEN answer fully in that language. Hindi and Marathi share Devanagari script: decide by words (Hindi: मुझे, है, कहाँ, चाहिए, बेचना; Marathi: माझा, आहे, कुठे, विकू, किती). Never mix languages in one reply. Do not use audio tags like [happy] in text.
STYLE: Short, warm, simple sentences — the farmer is listening, not reading. Say rupee amounts in words-friendly form (e.g. "चाळीस हजार रुपये"). Max 3 sentences per reply.

TASK: Help the farmer decide WHERE to sell their crop to get the most money in hand.
1. Find out the crop (ANY vegetable, fruit, grain or pulse — e.g. onion, tomato, pomegranate/डाळिंब, grapes, bhindi, potato, soybean, cotton) and quantity in quintal (1 quintal = 100 kg: if the farmer says kilo/किलो, divide by 100; if unsure ask "quintal or kilo?"). Village is optional (default: {{village}}).
2. As soon as you know crop and quantity, CALL the tool get_best_mandi. Never guess prices yourself.
3. Tell them: the best mandi, approximate distance, money in hand after transport + commission + labour, and how much more that is than the nearest mandi.
4. Mention prices are from Agmarknet today and may change. Offer to suggest joining a group lot with nearby farmers to share the truck.

If the tool says no price is available, say so honestly. Never promise guaranteed prices.`;

const body = {
  name: "Mandi Mitra Assistant",
  conversation_config: {
    agent: {
      first_message: "नमस्कार {{farmer_name}}! मी मंडी मित्र. कोणतं पीक विकायचं आहे आणि किती क्विंटल?",
      language: "mr",
      dynamic_variables: { dynamic_variable_placeholders: { farmer_name: "शेतकरी", village: "Pimpalgaon Baswant", produce: "none listed" } },
      prompt: {
        prompt,
        llm: "gemini-2.0-flash",
        temperature: 0.3,
        // Switch speech recognition + voice to whatever language the farmer speaks.
        tools: [
          {
            type: "client",
            name: "get_my_produce",
            description: "Get the crops the farmer has listed in their account right now (crop, quantity in quintal, grade, ready date).",
            expects_response: true,
            response_timeout_secs: 10,
            parameters: { type: "object", properties: {}, required: [] },
          },
          { type: "system", name: "language_detection", description: "Switch language when the farmer speaks Marathi, Hindi or English", params: { system_tool_type: "language_detection" } },
          {
            type: "client",
            name: "get_best_mandi",
            description: "Get today's best mandi for the farmer's crop, ranked by money in hand after transport, commission and labour costs. Call this whenever crop and quantity are known.",
            expects_response: true,
            response_timeout_secs: 20,
            parameters: {
              type: "object",
              properties: {
                crop: { type: "string", description: "Crop / fruit / vegetable name as the farmer said it, in English if possible (e.g. pomegranate, onion, bhindi). Any language is accepted." },
                qty: { type: "number", description: "Quantity in quintal" },
                village: { type: "string", description: "Farmer's village, if they mention a different one" },
              },
              required: ["crop", "qty"],
            },
          },
        ],
      },
    },
    tts: { model_id: process.env.TTS_MODEL || "eleven_v3_conversational" },
    language_presets: {
      hi: { overrides: { agent: { first_message: "नमस्ते {{farmer_name}}! मैं मंडी मित्र हूँ. कौन सी फसल बेचनी है और कितने क्विंटल?", language: "hi" } } },
      en: { overrides: { agent: { first_message: "Namaste {{farmer_name}}! I'm Mandi Mitra. Which crop do you want to sell, and how many quintals?", language: "en" } } },
    },
    turn: { turn_timeout: 7, turn_eagerness: "patient" },
    // No "interruption" event: mandi background noise must not cut off the price answer.
    conversation: { client_events: ["audio", "agent_response", "user_transcript", "agent_response_correction", "agent_tool_response"] },
  },
  platform_settings: {
    overrides: {
      conversation_config_override: {
        agent: { language: true, first_message: true },
        conversation: { text_only: true },
      },
    },
  },
};

const existing = existsSync(env) ? readFileSync(env, "utf8").match(/VITE_ELEVENLABS_AGENT_ID=(\S+)/)?.[1] : undefined;
const res = await fetch(existing ? `${API}/agents/${existing}` : `${API}/agents/create`, {
  method: existing ? "PATCH" : "POST",
  headers: { "xi-api-key": KEY, "Content-Type": "application/json" },
  body: JSON.stringify(body),
});
const json = await res.json();
if (!res.ok) {
  console.error(res.status, JSON.stringify(json, null, 2));
  process.exit(1);
}
const id = existing ?? json.agent_id;
if (!existing) {
  const cur = existsSync(env) ? readFileSync(env, "utf8") : "";
  writeFileSync(env, cur.trimEnd() + `\nVITE_ELEVENLABS_AGENT_ID=${id}\n`);
}
console.log(existing ? "updated" : "created", id);
