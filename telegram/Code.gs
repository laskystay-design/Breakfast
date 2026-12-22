/**
 * La Sky Stay – breakfast orders -> Telegram, with kitchen confirmation.
 * Runs free on Google Apps Script. Paste this whole file into a new Apps Script project.
 *
 * Edit the 4 lines marked EDIT before you deploy. Full steps are in START-HERE.html.
 */

// ===== SETTINGS =====
const HOTEL_NAME = "La Sky Stay";                  // EDIT: shown in the kitchen's Telegram messages
const BOT_TOKEN = "PASTE_BOT_TOKEN_HERE";             // EDIT: token from @BotFather (keep this file private)
const KITCHEN_PIN = "1234";                            // EDIT: a PIN only the kitchen knows (used once, see START-HERE.html)
const TIMEZONE = "Indian/Maldives";                    // EDIT: your time zone, e.g. "Asia/Colombo", "Asia/Dubai", "Europe/London"
const WEBAPP_URL = "";                                 // leave empty (only fill in if setupWebhook asks you to)
const MAX_ORDERS_PER_10_MIN = 40;                      // spam limit for the whole hotel

// ===== WEB APP ENTRY POINTS =====
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.action === "status") {
    const id = String(p.id || "").toUpperCase();
    if (!/^[A-Z0-9]{6}$/.test(id)) return json_({ status: "unknown" });
    const raw = CacheService.getScriptCache().get("o:" + id);
    return json_({ status: raw ? JSON.parse(raw).status : "unknown" });
  }
  return json_({ ok: true, service: "breakfast-orders" });
}

function doPost(e) {
  let body = {};
  try { body = JSON.parse(e.postData.contents); } catch (err) {}
  const p = (e && e.parameter) || {};
  if (p.tg) {                                          // call from Telegram
    if (p.tg !== secret_()) return json_({ error: "unauthorized" });
    return handleTelegram_(body);
  }
  if (body.action === "order") return newOrder_(body); // call from the guest page
  return json_({ error: "bad request" });
}

// ===== GUEST ORDER =====
function newOrder_(body) {
  const message = clean_(body.message, 1800);
  const room = clean_(body.room, 40);
  if (!message || !room) return json_({ error: "missing order" });
  const chat = PropertiesService.getScriptProperties().getProperty("CHAT_ID");
  if (!chat) return json_({ error: "kitchen chat not set up yet" });

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const cache = CacheService.getScriptCache();
    const key = "rl:" + Math.floor(Date.now() / 600000);
    const n = parseInt(cache.get(key) || "0", 10);
    if (n >= MAX_ORDERS_PER_10_MIN) return json_({ error: "too many orders, please call reception" });
    cache.put(key, String(n + 1), 700);

    const id = newId_();
    const sent = tg_("sendMessage", {
      chat_id: chat,
      text: "🆕 " + HOTEL_NAME + " – Order #" + id + "\n\n" + message,
      reply_markup: { inline_keyboard: [[
        { text: "✅ Confirm order", callback_data: "c:" + id },
        { text: "❌ Can't serve", callback_data: "x:" + id },
      ]] },
    });
    if (!sent || !sent.ok) return json_({ error: "could not reach the kitchen" });
    cache.put("o:" + id, JSON.stringify({ status: "pending", room: room }), 21600);
    return json_({ id: id });
  } finally {
    lock.releaseLock();
  }
}

// ===== TELEGRAM (kitchen taps buttons, or sends commands) =====
function handleTelegram_(update) {
  const msg = update.message;
  if (msg && msg.text) {
    const chatId = msg.chat.id;
    let m = /^\/kitchen(?:@\w+)?\s+(\S+)/i.exec(msg.text);
    if (m) {
      if (m[1] === KITCHEN_PIN) {
        PropertiesService.getScriptProperties().setProperty("CHAT_ID", String(chatId));
        tg_("sendMessage", { chat_id: chatId, text: "✅ This chat will now receive the breakfast orders." });
      } else {
        tg_("sendMessage", { chat_id: chatId, text: "Wrong PIN." });
      }
      return json_({ ok: true });
    }
    if (/^\/(id|start)(?:@\w+)?/i.test(msg.text)) {
      tg_("sendMessage", { chat_id: chatId, text: "Chat ID: " + chatId + "\n\nTo receive orders in this chat, send:\n/kitchen YOUR_PIN" });
      return json_({ ok: true });
    }
    return json_({ ok: true });
  }

  const cq = update.callback_query;
  if (cq && cq.data) {
    const m = /^([cx]):([A-Z0-9]{6})$/.exec(cq.data);
    const chatId = cq.message && cq.message.chat && cq.message.chat.id;
    const kitchen = PropertiesService.getScriptProperties().getProperty("CHAT_ID");
    if (!m) { tg_("answerCallbackQuery", { callback_query_id: cq.id }); return json_({ ok: true }); }
    if (!kitchen || String(chatId) !== String(kitchen)) {
      tg_("answerCallbackQuery", { callback_query_id: cq.id, text: "Not allowed." });
      return json_({ ok: true });
    }
    const action = m[1], id = m[2];
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const cache = CacheService.getScriptCache();
      const raw = cache.get("o:" + id);
      if (!raw) {
        tg_("answerCallbackQuery", { callback_query_id: cq.id, text: "This order has expired.", show_alert: true });
        return json_({ ok: true });
      }
      const order = JSON.parse(raw);
      if (order.status !== "pending") {
        tg_("answerCallbackQuery", { callback_query_id: cq.id, text: "Already " + order.status + "." });
        return json_({ ok: true });
      }
      order.status = action === "c" ? "confirmed" : "declined";
      cache.put("o:" + id, JSON.stringify(order), 21600);
    } finally {
      lock.releaseLock();
    }
    const who = (cq.from && cq.from.first_name) || "Kitchen";
    const time = Utilities.formatDate(new Date(), TIMEZONE, "HH:mm");
    const stamp = action === "c" ? "✅ CONFIRMED by " + who + " at " + time : "❌ NOT SERVED (" + who + ", " + time + ")";
    tg_("editMessageText", {
      chat_id: chatId, message_id: cq.message.message_id,
      text: cq.message.text + "\n\n" + stamp, reply_markup: { inline_keyboard: [] },
    });
    tg_("answerCallbackQuery", {
      callback_query_id: cq.id,
      text: action === "c" ? "Confirmed. The guest has been notified." : "Marked as not served. The guest has been told.",
    });
  }
  return json_({ ok: true });
}

// ===== RUN THESE FROM THE EDITOR (select the function, press Run) =====
function setupWebhook() {
  const base = WEBAPP_URL || ScriptApp.getService().getUrl();
  if (!base || !/\/exec$/.test(base)) {
    throw new Error("Could not find the Web app address. Copy it (it ends in /exec) into WEBAPP_URL at the top, save, and run again.");
  }
  const r = tg_("setWebhook", {
    url: base + "?tg=" + secret_(),
    allowed_updates: ["message", "callback_query"],
  });
  Logger.log(JSON.stringify(r));
  Logger.log(r && r.ok ? "DONE: Telegram is connected." : "Something is wrong. Check BOT_TOKEN and try again.");
}
function checkWebhook() {          // shows if Telegram can reach this script
  const r = UrlFetchApp.fetch("https://api.telegram.org/bot" + BOT_TOKEN + "/getWebhookInfo", { muteHttpExceptions: true });
  Logger.log(r.getContentText());
}
function testBot() {               // sends a test message to the kitchen chat
  const chat = PropertiesService.getScriptProperties().getProperty("CHAT_ID");
  Logger.log(chat ? JSON.stringify(tg_("sendMessage", { chat_id: chat, text: "✅ Test from the breakfast script." })) : "No kitchen chat yet. Send /kitchen YOUR_PIN in your kitchen chat.");
}

// ===== HELPERS =====
function secret_() {             // made automatically the first time, you never need to type it
  const props = PropertiesService.getScriptProperties();
  let v = props.getProperty("WEBHOOK_SECRET");
  if (!v) {
    v = "";
    const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    for (let i = 0; i < 40; i++) v += chars.charAt(Math.floor(Math.random() * chars.length));
    props.setProperty("WEBHOOK_SECRET", v);
  }
  return v;
}
function tg_(method, payload) {
  const res = UrlFetchApp.fetch("https://api.telegram.org/bot" + BOT_TOKEN + "/" + method, {
    method: "post", contentType: "application/json", payload: JSON.stringify(payload), muteHttpExceptions: true,
  });
  try { return JSON.parse(res.getContentText()); } catch (e) { return { ok: false }; }
}
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function clean_(v, max) { return String(v == null ? "" : v).replace(/\*/g, "").trim().slice(0, max); }
function newId_() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 6; i++) s += chars.charAt(Math.floor(Math.random() * chars.length));
  return s;
}
