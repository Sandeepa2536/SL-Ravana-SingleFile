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


   /*───────────────────────────────────────────────
   DOWNLOADER & MEDIA SENDER ENGINE
───────────────────────────────────────────────*/

// yt-dlp audio download
async function downloadMP3(query) {
    return new Promise((resolve, reject) => {
        const out = `/sdcard/RAVANA-${randomID()}.mp3`;
        const cmd = `yt-dlp -x --audio-format mp3 -o "${out}" "ytsearch1:${query}"`;

        exec(cmd, (err) => {
            if (err) return reject("Download Error: " + err);
            resolve(out);
        });
    });
}

// yt-dlp video download
async function downloadMP4(query) {
    return new Promise((resolve, reject) => {
        const out = `/sdcard/RAVANA-${randomID()}.mp4`;
        const cmd = `yt-dlp -f mp4 -o "${out}" "ytsearch1:${query}"`;

        exec(cmd, (err) => {
            if (err) return reject("Download Error: " + err);
            resolve(out);
        });
    });
}

// send audio
async function sendAudio(sock, jid, file) {
    await sock.sendMessage(jid, {
        audio: { url: file },
        mimetype: "audio/mpeg",
        ptt: false
    });
}

// send video
async function sendVideo(sock, jid, file, caption = "") {
    await sock.sendMessage(jid, {
        video: { url: file },
        caption
    });
}

// send text
async function sendText(sock, jid, text) {
    await sock.sendMessage(jid, { text });
}

// AI text generator (OpenAI API compatible)
async function aiResponse(prompt) {
    try {
        const res = await axios.post(
            "https://api.pepedrive.cloud/v1/chat/completions",
            {
                model: "gpt-4o-mini",
                messages: [{ role: "user", content: prompt }]
            }
        );
        return res.data.choices[0].message.content;
    } catch (e) {
        return "AI Error: " + e.message;
    }
}



/*───────────────────────────────────────────────
   COMMAND HANDLER ENGINE
───────────────────────────────────────────────*/

const commands = {};   // command storage

// Register command
function cmd(name, desc, ownerOnly, run) {
    commands[name] = { name, desc, ownerOnly, run };
}

// Auto router
async function handleMessage() {
    const data = global.currentMessage;
    if (!data) return;

    const { m, msg, cmd: command, args, from, sock, isOwner } = data;

    if (!command) return;
    if (!commands[command]) return sendText(sock, from, "❌ Unknown Command!");

    // OWNER ONLY check
    if (commands[command].ownerOnly && !isOwner)
        return sendText(sock, from, "❌ Owner Command Only!");

    try {
        await commands[command].run({ m, msg, args, from, sock, isOwner });
    } catch (e) {
        sendText(sock, from, "⚠️ Error: " + e.message);
    }
}

// Trigger router
setInterval(handleMessage, 200);


    /*───────────────────────────────────────────────
   BASIC COMMANDS
───────────────────────────────────────────────*/

// .alive
cmd(
    "alive",
    "Check bot status",
    false,
    async ({ sock, from }) => {
        const txt = `
🤖 *SL RAVANA-MD is Alive!*

👑 Owner: ${global.owner[0]}
🚀 Mode: ${global.mode}
📌 Prefix: ${global.prefix[0]}

🔥 Fully Powered by AI & yt-dlp
        `;
        await sendText(sock, from, txt);
    }
);

// .owner
cmd(
    "owner",
    "Show owner number",
    false,
    async ({ sock, from }) => {
        await sendText(sock, from, `👑 Owner: wa.me/${global.owner[0]}`);
    }
);

// .menu
cmd(
    "menu",
    "Show all commands",
    false,
    async ({ sock, from }) => {
        let text = `
📜 *SL RAVANA-MD - Full Menu*

🔹 alive
🔹 owner
🔹 menu
🔹 mode (public/private/auto)
🔹 song <name>
🔹 video <name>
🔹 ai <text>

More commands loading…
        `;
        await sendText(sock, from, text);
    }
);

// .mode
cmd(
    "mode",
    "Change bot mode",
    true,
    async ({ args, sock, from }) => {
        const mode = args[0];
        if (!["public", "private", "auto"].includes(mode))
            return sendText(sock, from, "❌ Use: .mode public / private / auto");

        global.mode = mode;
        await sendText(sock, from, `✅ Mode changed to *${mode.toUpperCase()}*`);
    }
);




/*───────────────────────────────────────────────
   MEDIA DOWNLOADER COMMANDS
───────────────────────────────────────────────*/

// .song
cmd(
    "song",
    "Download MP3 from YouTube",
    false,
    async ({ args, sock, from }) => {
        const query = args.join(" ");
        if (!query) return sendText(sock, from, "🎵 Use: .song Despacito");

        await sendText(sock, from, "⏳ Downloading song…");

        try {
            const file = await downloadMP3(query);
            await sendAudio(sock, from, file);
        } catch (e) {
            await sendText(sock, from, "⚠️ Song Download Error: " + e);
        }
    }
);

// .video
cmd(
    "video",
    "Download MP4 from YouTube",
    false,
    async ({ args, sock, from }) => {
        const query = args.join(" ");
        if (!query) return sendText(sock, from, "🎬 Use: .video Believer");

        await sendText(sock, from, "⏳ Downloading video…");

        try {
            const file = await downloadMP4(query);
            await sendVideo(sock, from, file, "🎬 Here is your video!");
        } catch (e) {
            await sendText(sock, from, "⚠️ Video Download Error: " + e);
        }
    }
);



/*───────────────────────────────────────────────
   AI CHAT COMMAND
───────────────────────────────────────────────*/

const axios = require("axios");

// AI Chat
cmd(
    "ai",
    "Chat with AI (Google Gemini)",
    false,
    async ({ args, sock, from }) => {
        const text = args.join(" ");
        if (!text)
            return sendText(sock, from, "🤖 Use: .ai What is JavaScript?");

        await sendText(sock, from, "🤖 Thinking...");

        try {
            const result = await axios.post(
                "https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=YOUR_API_KEY",
                {
                    contents: [{ parts: [{ text }] }],
                }
            );

            const reply =
                result.data.candidates?.[0]?.content?.parts?.[0]?.text ||
                "⚠️ AI Error";

            await sendText(sock, from, reply);
        } catch (e) {
            await sendText(sock, from, "⚠️ AI Request Failed\n" + e);
        }
    }
);



/*───────────────────────────────────────────────
   STICKER MAKER (.s / .sticker)
───────────────────────────────────────────────*/

cmd(
    ["s", "sticker"],
    "Convert image/video to sticker",
    false,
    async ({ sock, from, quoted }) => {
        const mime = quoted?.mtype || "";

        if (!mime.includes("image") && !mime.includes("video"))
            return sendText(sock, from, "📸 Reply an image or video\nUse: .s");

        const media = await quoted.download();
        const stickerPath = "./st.webp";

        await writeFile(stickerPath, media);

        const out = "./st_out.webp";

        await execPromise(
            `ffmpeg -i ${stickerPath} -vf scale=512:512:force_original_aspect_ratio=decrease,fps=20 -loop 0 -preset ultrafast -threads 2 ${out}`
        );

        await sock.sendMessage(from, { sticker: readFile(out) });
    }
);




/*───────────────────────────────────────────────
   CIRCLE STICKER
───────────────────────────────────────────────*/

cmd(
    "circle",
    "Make circle sticker",
    false,
    async ({ sock, from, quoted }) => {
        if (!quoted?.mtype?.includes("image"))
            return sendText(sock, from, "⭕ Reply image\nUse: .circle");

        const img = await quoted.download();
        await writeFile("c.png", img);

        await execPromise(
            `ffmpeg -i c.png -vf "format=rgba,geq='if((X-W/2)^2+(Y-H/2)^2<=min(W,H)^2/4,255,0)':a='if((X-W/2)^2+(Y-H/2)^2<=min(W,H)^2/4,255,0)'" circle.png`
        );

        await sock.sendMessage(from, { sticker: readFile("circle.png") });
    }
);




/*───────────────────────────────────────────────
   CROP STICKER
───────────────────────────────────────────────*/

cmd(
    "crop",
    "Crop to sticker size",
    false,
    async ({ sock, from, quoted }) => {
        if (!quoted?.mtype?.includes("image"))
            return sendText(sock, from, "✂️ Reply image\nUse: .crop");

        const img = await quoted.download();
        await writeFile("crp.png", img);

        await execPromise(
            `ffmpeg -i crp.png -vf crop='min(iw,ih):min(iw,ih)' crp_out.webp`
        );

        await sock.sendMessage(from, { sticker: readFile("crp_out.webp") });
    }
);




/*───────────────────────────────────────────────
    NEON LOGO
───────────────────────────────────────────────*/

cmd(
  "neon",
  "Make neon logo",
  false,
  async ({ sock, from, args }) => {
    const text = args.join(" ");
    if (!text) return sendText(sock, from, "💡 Use: .neon YourText");

    const url = `https://api.popcat.xyz/neon?text=${encodeURIComponent(text)}`;

    await sock.sendMessage(from, { image: { url }, caption: "✨ Neon Logo" });
  }
);




/*───────────────────────────────────────────────
    GLITCH LOGO
───────────────────────────────────────────────*/

cmd(
  "glitch",
  "Make glitch logo",
  false,
  async ({ sock, from, args }) => {
    const tx = args.join(" ").split("|");
    if (tx.length < 2) return sendText(sock, from, "⚡ Use: .glitch text1|text2");

    const url = `https://api.popcat.xyz/glitch?text=${tx[0]}&text2=${tx[1]}`;

    await sock.sendMessage(from, { image: { url }, caption: "⚡ Glitch Logo" });
  }
);




/*───────────────────────────────────────────────
    FIRE LOGO
───────────────────────────────────────────────*/

cmd(
  "fire",
  "Make fire logo",
  false,
  async ({ sock, from, args }) => {
    const text = args.join(" ");
    if (!text) return sendText(sock, from, "🔥 Use: .fire YourText");

    const url = `https://api.popcat.xyz/fire?text=${encodeURIComponent(text)}`;

    await sock.sendMessage(from, { image: { url }, caption: "🔥 Fire Logo" });
  }
);




/*───────────────────────────────────────────────
    BLACK & WHITE LOGO
───────────────────────────────────────────────*/

cmd(
  "black",
  "Black & white logo",
  false,
  async ({ sock, from, args }) => {
    const text = args.join(" ");
    if (!text) return sendText(sock, from, "⚫ Use: .black YourText");

    const url = `https://api.popcat.xyz/b&w?text=${encodeURIComponent(text)}`;

    await sock.sendMessage(from, { image: { url }, caption: "⚫ B&W Logo" });
  }
);




/*───────────────────────────────────────────────
    3D LOGO
───────────────────────────────────────────────*/

cmd(
  "3d",
  "Make 3D style logo",
  false,
  async ({ sock, from, args }) => {
    const text = args.join(" ");
    if (!text) return sendText(sock, from, "🧊 Use: .3d YourText");

    const url = `https://api.popcat.xyz/3d?text=${encodeURIComponent(text)}`;

    await sock.sendMessage(from, { image: { url }, caption: "🧊 3D Logo" });
  }
);




/*───────────────────────────────────────────────
    LUXURY LOGO
───────────────────────────────────────────────*/

cmd(
  "luxury",
  "Make luxury gold logo",
  false,
  async ({ sock, from, args }) => {
    const text = args.join(" ");
    if (!text) return sendText(sock, from, "💎 Use: .luxury YourText");

    const url = `https://api.popcat.xyz/gold?text=${encodeURIComponent(text)}`;

    await sock.sendMessage(from, { image: { url }, caption: "💎 Luxury Logo" });
  }
);




/*───────────────────────────────────────────────
   AI PHOTO EDITING PACK
───────────────────────────────────────────────*/

const axios = require("axios");
const FormData = require("form-data");
const fs = require("fs");

/*───────────────────────────────────────────────
  9.1 — PHOTO → ANIME
───────────────────────────────────────────────*/

cmd(
  "anime",
  "Convert photo to anime",
  false,
  async ({ sock, from, reply, isMedia, quoted }) => {
    const msg = quoted || isMedia;
    if (!msg)
      return reply("📸 Send a photo with: .anime");

    const media = await downloadMedia(msg);

    await reply("🎨 Converting to Anime...");

    try {
      const res = await axios.post(
        "https://api.itsbioahmed.repl.co/anime",
        { image: media.toString("base64") }
      );

      const url = res.data.url;
      await sock.sendMessage(from, { image: { url }, caption: "✨ Anime Style" });
    } catch (e) {
      reply("❌ Error converting to anime");
    }
  }
);

/*───────────────────────────────────────────────
  9.2 — PHOTO → CARTOON
───────────────────────────────────────────────*/

cmd(
  "cartoon",
  "Convert photo to cartoon",
  false,
  async ({ sock, from, reply, isMedia, quoted }) => {
    const msg = quoted || isMedia;
    if (!msg)
      return reply("📸 Send a photo with: .cartoon");

    const media = await downloadMedia(msg);

    await reply("🎨 Making Cartoon...");

    try {
      const res = await axios.post(
        "https://api.itsbioahmed.repl.co/cartoon",
        { image: media.toString("base64") }
      );

      const url = res.data.url;
      await sock.sendMessage(from, { image: { url }, caption: "🎨 Cartoon Style" });
    } catch (e) {
      reply("❌ Cartoon conversion failed");
    }
  }
);

/*───────────────────────────────────────────────
  9.3 — PHOTO → DISNEY / PIXAR
───────────────────────────────────────────────*/

cmd(
  "disney",
  "Convert photo to Disney style",
  false,
  async ({ sock, from, reply, isMedia, quoted }) => {
    const msg = quoted || isMedia;
    if (!msg)
      return reply("📸 Send a photo with: .disney");

    const media = await downloadMedia(msg);

    await reply("✨ Creating Disney look...");

    try {
      const res = await axios.post(
        "https://api.itsbioahmed.repl.co/disney",
        { image: media.toString("base64") }
      );

      const url = res.data.url;
      await sock.sendMessage(from, { image: { url }, caption: "✨ Disney / Pixar Style" });
    } catch (e) {
      reply("❌ Disney conversion failed");
    }
  }
);

/*───────────────────────────────────────────────
  9.4 — REMOVE BACKGROUND
───────────────────────────────────────────────*/

cmd(
  "removebg",
  "Remove photo background",
  false,
  async ({ sock, from, reply, isMedia, quoted }) => {
    const msg = quoted || isMedia;
    if (!msg)
      return reply("📸 Send a photo with: .removebg");

    const media = await downloadMedia(msg);

    await reply("🧹 Removing background...");

    try {
      const res = await axios.post(
        "https://api.popcat.xyz/removebg",
        { image: media.toString("base64") }
      );

      const url = res.data.image;
      await sock.sendMessage(from, { image: { url }, caption: "🧼 Background Removed" });
    } catch (e) {
      reply("❌ Error removing background");
    }
  }
);

/*───────────────────────────────────────────────
  9.5 — COLORIZE BLACK & WHITE
───────────────────────────────────────────────*/

cmd(
  "colorize",
  "Colorize old black-white photo",
  false,
  async ({ sock, from, reply, isMedia, quoted }) => {
    const msg = quoted || isMedia;
    if (!msg)
      return reply("📸 Send a B&W photo with: .colorize");

    const media = await downloadMedia(msg);

    await reply("🎨 Adding colors...");

    try {
      const res = await axios.post(
        "https://api.popcat.xyz/colorize",
        { image: media.toString("base64") }
      );

      const url = res.data.image;
      await sock.sendMessage(from, { image: { url }, caption: "🌈 Colorized" });
    } catch (e) {
      reply("❌ Colorizing failed");
    }
  }
);

/*───────────────────────────────────────────────
  9.6 — TEXT → AI PAINTING
───────────────────────────────────────────────*/

cmd(
  "paint",
  "AI art painting (text → image)",
  false,
  async ({ sock, from, args, reply }) => {
    const text = args.join(" ");
    if (!text)
      return reply("🖼️ Use: .paint Beautiful landscape at night");

    await reply("🎨 Painting your image...");

    try {
      const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(text)}`;
      await sock.sendMessage(from, {
        image: { url },
        caption: "🖼️ AI Art Generated",
      });
    } catch (e) {
      reply("❌ AI painter failed");
    }
  }
);





/*───────────────────────────────────────────────
    YT DOWNLOAD (NO SAVE MODE)
───────────────────────────────────────────────*/

const { exec } = require("child_process");
const fs = require("fs");

function ytNoSave(url, format) {
    return new Promise((resolve, reject) => {
        const tempFile = `/tmp_ravana_${Date.now()}.${format}`;

        const cmd = `yt-dlp -f bestaudio --extract-audio --audio-format ${format} -o "${tempFile}" "${url}"`;

        exec(cmd, (err) => {
            if (err) return reject("Download Failed");

            resolve(tempFile);
        });
    });
}

/* SONG */
cmd("song", "Download song without saving", false,
    async ({ args, sock, from }) => {
        const q = args.join(" ");
        if (!q) return sendText(sock, from, "🟣 Usage: .song Believer");

        await sendText(sock, from, "🎵 Downloading…");

        try {
            // Search YouTube
            const r = await yts(q);
            const video = r.videos[0];
            const url = video.url;

            const file = await ytNoSave(url, "mp3");

            await sendAudio(sock, from, file);

            fs.unlinkSync(file); // DELETE AFTER SEND

        } catch (e) {
            sendText(sock, from, "❌ Error downloading song");
        }
    }
);

/* VIDEO */
cmd("video", "Download video without saving", false,
    async ({ args, sock, from }) => {
        const q = args.join(" ");
        if (!q) return sendText(sock, from, "📹 Usage: .video Faded");

        await sendText(sock, from, "📹 Downloading…");

        try {
            const r = await yts(q);
            const video = r.videos[0].url;

            const tempFile = `/tmp_ravana_${Date.now()}.mp4`;
            const cmd = `yt-dlp -f mp4 -o "${tempFile}" "${video}"`;

            exec(cmd, async () => {
                await sendVideo(sock, from, tempFile);
                fs.unlinkSync(tempFile); // DELETE AFTER SEND
            });

        } catch (e) {
            sendText(sock, from, "❌ Error downloading video");
        }
    }
);




/*───────────────────────────────────────────────
   GROUP MANAGEMENT COMMANDS
───────────────────────────────────────────────*/

async function isAdmin(sock, groupId, user) {
    const metadata = await sock.groupMetadata(groupId);
    const admins = metadata.participants
        .filter(p => p.admin === "admin" || p.admin === "superadmin")
        .map(a => a.id);
    return admins.includes(user);
}

// KICK
cmd("kick", "Remove a user", true,
    async ({ sock, from, isGroup, args, sender }) => {
        if (!isGroup) return sendText(sock, from, "🔒 Group only");

        if (!await isAdmin(sock, from, sender))
            return sendText(sock, from, "❌ Need admin permission");

        const target = args[0]?.replace(/[^0-9]/g, "") + "@s.whatsapp.net";
        if (!target) return sendText(sock, from, "📌 Usage: .kick 9471xxxxxx");

        await sock.groupParticipantsUpdate(from, [target], "remove");
        sendText(sock, from, "🦶 User kicked");
    }
);

// ADD
cmd("add", "Add a user", true,
    async ({ sock, from, args, sender, isGroup }) => {
        if (!isGroup) return;
        if (!await isAdmin(sock, from, sender))
            return sendText(sock, from, "❌ You are not admin");

        const number = args[0]?.replace(/[^0-9]/g, "");
        if (!number) return sendText(sock, from, "📌 Usage: .add 9471xxxxxx");

        const jid = number + "@s.whatsapp.net";

        await sock.groupParticipantsUpdate(from, [jid], "add");
        sendText(sock, from, "✅ User added");
    }
);

// PROMOTE
cmd("promote", "Make admin", true,
    async ({ sock, from, args, sender }) => {
        if (!await isAdmin(sock, from, sender))
            return sendText(sock, from, "❌ You are not admin");

        const number = args[0]?.replace(/[^0-9]/g, "");
        if (!number) return sendText(sock, from, "📌 Usage: .promote 9471xxxxxx");

        const jid = number + "@s.whatsapp.net";

        await sock.groupParticipantsUpdate(from, [jid], "promote");
        sendText(sock, from, "🔺 Promoted to admin");
    }
);

// DEMOTE
cmd("demote", "Remove admin", true,
    async ({ sock, from, args, sender }) => {
        if (!await isAdmin(sock, from, sender))
            return sendText(sock, from, "❌ You are not admin");

        const number = args[0]?.replace(/[^0-9]/g, "");
        if (!number) return sendText(sock, from, "📌 Usage: .demote 9471xxxxxx");

        const jid = number + "@s.whatsapp.net";

        await sock.groupParticipantsUpdate(from, [jid], "demote");
        sendText(sock, from, "🔻 Admin removed");
    }
);

// MUTE GROUP
cmd("mute", "Close group", true,
    async ({ sock, from, sender }) => {
        if (!await isAdmin(sock, from, sender))
            return sendText(sock, from, "❌ Admin only");

        await sock.groupSettingUpdate(from, "announcement");
        sendText(sock, from, "🔕 Group muted (admins only)");
    }
);

// UNMUTE GROUP
cmd("unmute", "Open group", true,
    async ({ sock, from, sender }) => {
        if (!await isAdmin(sock, from, sender))
            return sendText(sock, from, "❌ Admin only");

        await sock.groupSettingUpdate(from, "not_announcement");
        sendText(sock, from, "🔔 Group opened");
    }
);






/*───────────────────────────────
    AUTO WELCOME / GOODBYE
────────────────────────────────*/

sock.ev.on("group-participants.update", async (update) => {
    const { id, participants, action } = update;
    const user = participants[0];

    if (action === "add") {
        sendText(sock, id, `👋 Welcome <@${user.split("@")[0]}>`, {
            mentions: [user]
        });
    }

    if (action === "remove") {
        sendText(sock, id, `👋 Goodbye <@${user.split("@")[0]}>`, {
            mentions: [user]
        });
    }
});




/*───────────────────────────────────────────────
          PART 12 — SYSTEM PACK (FINAL)
───────────────────────────────────────────────*/

const OWNER = "94700000000@s.whatsapp.net"; // << CHANGE THIS

/*───────────────────────────────────────────────
                   OWNER ONLY
───────────────────────────────────────────────*/
function isOwner(jid) {
    return jid === OWNER;
}

/*───────────────────────────────────────────────
                   BOT SHUTDOWN
───────────────────────────────────────────────*/

cmd("shutdown", "Turn off bot", true,
    async ({ sock, from, sender }) => {
        if (!isOwner(sender))
            return sendText(sock, from, "❌ Owner only");

        await sendText(sock, from, "🛑 Bot shutting down…");
        process.exit(0);
    }
);

/*───────────────────────────────────────────────
                   BOT RESTART
───────────────────────────────────────────────*/

cmd("restart", "Restart bot", true,
    async ({ sock, from, sender }) => {
        if (!isOwner(sender))
            return sendText(sock, from, "❌ Owner only");

        await sendText(sock, from, "🔄 Restarting…");

        process.on("exit", () => {
            require("child_process").spawn(
                process.argv.shift(),
                process.argv,
                { cwd: process.cwd(), detached: true, stdio: "inherit" }
            );
        });

        process.exit();
    }
);

/*───────────────────────────────────────────────
                ANTI BAD WORD FILTER
───────────────────────────────────────────────*/

const badWords = ["fuck", "badu", "puta", "idiot", "ponnaya", "kiributh"]; 

sock.ev.on("messages.upsert", async ({ messages }) => {
    const m = messages[0];
    if (!m.message || !m.key.remoteJid.endsWith("@g.us")) return;

    const text = m.message.conversation || 
                 m.message.extendedTextMessage?.text || "";

    // Detect bad word
    if (badWords.some(w => text.toLowerCase().includes(w))) {
        await sendText(sock, m.key.remoteJid,
            `⚠️ <@${m.sender.split("@")[0]}> *Bad word detected!* ❌`,
            { mentions: [m.sender] }
        );
    }
});

/*───────────────────────────────────────────────
                    AUTO REPLY
───────────────────────────────────────────────*/

sock.ev.on("messages.upsert", async ({ messages }) => {
    const m = messages[0];
    if (!m.message) return;

    const text = (
        m.message.conversation ||
        m.message.extendedTextMessage?.text ||
        ""
    ).toLowerCase();

    if (text === "hi" || text === "hello") {
        sendText(sock, m.key.remoteJid, "👋 Hello! How can I help?");
    }

    if (text.includes("owner")) {
        sendText(sock, m.key.remoteJid,
            `👑 *Bot Owner:* wa.me/${OWNER.replace("@s.whatsapp.net", "")}`
        );
    }
});

/*───────────────────────────────────────────────
                     MENU COMMAND
───────────────────────────────────────────────*/

cmd("menu", "Show bot commands", false,
    async ({ sock, from }) => {
        const menu = `
🟣 *RAVANA-MD SYSTEM MENU*

📌 General Commands:
• .alive
• .menu
• .ai <text>
• .song <name>
• .video <name>

🎵 Media Tools:
• .sticker / .s
• .photo
• .logo <text>

👥 Group Management:
• .kick <num>
• .add <num>
• .promote <num>
• .demote <num>
• .mute
• .unmute

⚙️ System:
• .restart
• .shutdown

👑 Owner:
• Owner Only Commands Enabled
        `;

        sendText(sock, from, menu);
    }
);

/*───────────────────────────────────────────────
              PART 12 — SYSTEM PACK END
───────────────────────────────────────────────*/

