/*
───────────────────────────────────────────────
   S L  R A V A N A  —  SINGLE FILE FULL BOT
   ALL COMMANDS | FULL AI | AUTO QR | NEW BAILEYS
   Developer: ChatGPT x Sandeepa2536
───────────────────────────────────────────────
*/

const {
    default: makeWASocket,
    useMultiFileAuthState,
    Browsers,
    fetchLatestBaileysVersion,
    makeCacheableSignalKeyStore,
} = require("@whiskeysockets/baileys");

const P = require("pino");
const fs = require("fs");
const axios = require("axios");
const { exec } = require("child_process");
const crypto = require("crypto");

//────────────────────────────────────────────
// SETTINGS
//────────────────────────────────────────────
global.owner = ["94700000000"];      // <<< CHANGE YOUR NUMBER
global.botname = "SL RAVANA-MD";
global.prefix = ["."];
global.mode = "auto";                // auto | private | public

//────────────────────────────────────────────
// UTIL FUNCTIONS
//────────────────────────────────────────────
function sleep(ms) { return new Promise(res => setTimeout(res, ms)); }
function randomID() { return crypto.randomBytes(4).toString("hex"); }
function isCmd(text) { return global.prefix.some(p => text.startsWith(p)); }

//────────────────────────────────────────────
// MAIN BOT STARTER (AUTO QR)
//────────────────────────────────────────────
async function startBot() {
    console.log("\n⚡ Starting SL RAVANA-MD...\n");

    const { state, saveCreds } = await useMultiFileAuthState("./session");
    const { version } = await fetchLatestBaileysVersion();

    const sock = makeWASocket({
        logger: P({ level: "silent" }),
        printQRInTerminal: true,
        browser: Browsers.macOS("Safari"),
        auth: {
            creds: state.creds,
            keys: makeCacheableSignalKeyStore(state.keys, P({ level: "fatal" }))
        },
        version
    });

    global.sock = sock;
    sock.ev.on("creds.update", saveCreds);

    sock.ev.on("connection.update", ({ connection }) => {
        if (connection === "open") console.log("✅ Bot Connected Successfully!");
        if (connection === "close") {
            console.log("❌ Connection Closed — Reconnecting...");
            startBot();
        }
    });

    // MESSAGE LISTENER (commands added in Part 3)
    sock.ev.on("messages.upsert", async ({ messages }) => {
        const m = messages[0];
        if (!m.message) return;

        const msg =
            m.message.conversation ||
            m.message.extendedTextMessage?.text ||
            m.message.imageMessage?.caption ||
            m.message.videoMessage?.caption ||
            "";

        const from = m.key.remoteJid;
        const isOwner = global.owner.includes((m.key.participant || from).split("@")[0]);

        const cmd = isCmd(msg) ? msg.split(" ")[0].slice(1).toLowerCase() : "";
        const args = msg.split(" ").slice(1);

        global.currentMessage = { m, msg, cmd, args, from, sock, isOwner };
    });
}

startBot();

