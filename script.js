/* =========================================================
   Food Mood — OpenAI integration
   Flow: user clicks a mood  ->  ask OpenAI for 3 dishes
         ->  render 3 cards in the results section.
   ========================================================= */

// ----- DOM references -----
const moodCards    = document.querySelectorAll(".mood-card");
const surpriseBtn  = document.querySelector(".surprise-btn");
const resultsEl    = document.getElementById("results");
const resultsTitle = document.getElementById("resultsTitle");
const loaderEl     = document.getElementById("loader");
const errorBox     = document.getElementById("errorBox");
const dishesGrid   = document.getElementById("dishesGrid");

// ----- State -----
let currentMood   = "";   // the mood the current dishes were generated for
let currentDishes = [];   // the 3 dishes currently on screen

// ----- Wire up the buttons -----
moodCards.forEach(card => {
    card.addEventListener("click", () => {
        const mood  = card.dataset.mood;
        const emoji = card.dataset.emoji;
        getDishes(mood, emoji);
    });
});

surpriseBtn.addEventListener("click", () => {
    const cards  = Array.from(moodCards);
    const random = cards[Math.floor(Math.random() * cards.length)];
    getDishes(random.dataset.mood, random.dataset.emoji);
});

// ----- Main handler -----
async function getDishes(mood, emoji) {
    currentMood = mood;
    // reset + show the results section
    resultsEl.hidden = false;
    errorBox.hidden  = true;
    dishesGrid.innerHTML = "";
    resultsTitle.innerHTML = `${emoji} כשאתה <span class="mood-highlight">${mood}</span> — הנה 3 מנות בשבילך`;
    loaderEl.hidden = false;
    resultsEl.scrollIntoView({ behavior: "smooth", block: "start" });

    try {
        const dishes = await fetchDishesFromOpenAI(mood);
        renderDishes(dishes);
    } catch (err) {
        console.error(err);
        showError(err.message);
    } finally {
        loaderEl.hidden = true;
    }
}

// ----- OpenAI API call -----
async function fetchDishesFromOpenAI(mood) {
    if (!CONFIG.OPENAI_API_KEY || CONFIG.OPENAI_API_KEY.includes("REPLACE")) {
        throw new Error("לא הוגדר מפתח API. ערוך את הקובץ config.js והכנס מפתח תקין.");
    }

    const systemPrompt =
        "אתה שף אישי שממליץ על מנות לפי מצב הרוח. " +
        "כתוב את כל הטקסט בעברית בלבד — כולל שמות המנות, המצרכים וכל שלב במתכון. " +
        "אסור להשתמש באנגלית באף שדה (למעט אימוג'ים ושדה imageQuery שהוא באנגלית). " +
        "החזר פורמט JSON תקין בלבד, ללא טקסט נוסף.";

    const userPrompt = `
מצב הרוח שלי: "${mood}".
הצע לי בדיוק 3 מנות שמתאימות למצב הרוח הזה.
החזר אובייקט JSON יחיד במבנה הבא בדיוק:
{
  "dishes": [
    {
      "name": "שם המנה",
      "emoji": "אימוג'י אחד שמתאים למנה",
      "imageQuery": "2-3 words in English describing the dish for an image search, e.g. 'pesto pasta'",
      "prepTime": "זמן הכנה, למשל '25 דקות'",
      "difficulty": "רמת קושי: קל / בינוני / מאתגר",
      "whyItFits": "משפט קצר שמסביר למה המנה מתאימה למצב הרוח '${mood}'",
      "ingredients": ["מצרך 1", "מצרך 2", "מצרך 3"],
      "recipe": ["שלב 1", "שלב 2", "שלב 3"]
    }
  ]
}
חשוב מאוד:
- כל הטקסט חייב להיות בעברית בלבד — כולל כל שלב במתכון (recipe). אין להשתמש באנגלית בכלל.
- רשימת המצרכים מפורטת, וה-recipe הוא מתכון מלא צעד-אחר-צעד בעברית.
- כל שלב במתכון מנוסח בלשון ציווי בעברית (למשל: "בשלו את הפסטה...", "ערבבו...").`;

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${CONFIG.OPENAI_API_KEY}`
        },
        body: JSON.stringify({
            model: CONFIG.MODEL,
            messages: [
                { role: "system", content: systemPrompt },
                { role: "user",   content: userPrompt }
            ],
            temperature: 0.8,
            response_format: { type: "json_object" }
        })
    });

    if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        const msg = errData.error?.message || `שגיאת רשת (${response.status})`;
        throw new Error(msg);
    }

    const data    = await response.json();
    const content = data.choices?.[0]?.message?.content || "{}";
    const parsed  = JSON.parse(content);

    if (!Array.isArray(parsed.dishes) || parsed.dishes.length === 0) {
        throw new Error("לא התקבלו מנות מה-API. נסה שוב.");
    }
    return parsed.dishes.slice(0, 3);
}

// ----- Render 3 dish cards -----
function renderDishes(dishes) {
    currentDishes = dishes;
    dishesGrid.innerHTML = dishes.map((dish, i) => `
        <article class="dish-card">
            <div class="dish-photo" data-photo="${i}">
                <span class="photo-fallback">${dish.emoji || "🍽️"}</span>
            </div>

            <div class="dish-head">
                <span class="dish-emoji">${dish.emoji || "🍽️"}</span>
                <h3 class="dish-name">${dish.name || "מנה"}</h3>
            </div>

            <div class="dish-meta">
                <span class="meta-pill">⏱️ ${dish.prepTime || "-"}</span>
                <span class="meta-pill">🔥 ${dish.difficulty || "-"}</span>
            </div>

            <p class="dish-why"><strong>למה זה מתאים לך:</strong> ${dish.whyItFits || ""}</p>

            <div class="dish-block">
                <h4>🛒 מצרכים</h4>
                <ul>${(dish.ingredients || []).map(i => `<li>${i}</li>`).join("")}</ul>
            </div>

            <div class="dish-block">
                <h4>👨‍🍳 מתכון</h4>
                <ol>${(dish.recipe || []).map(s => `<li>${s}</li>`).join("")}</ol>
            </div>

            <button class="like-btn" data-like="${i}">
                <span class="like-icon">🤍</span>
                <span class="like-text">אהבתי את המנה</span>
            </button>
        </article>
    `).join("");

    // Fill each card's photo from Unsplash (non-blocking, one per dish)
    dishes.forEach((dish, i) => {
        const slot = dishesGrid.querySelector(`.dish-photo[data-photo="${i}"]`);
        loadDishImage(dish.imageQuery || dish.name, slot);
    });
}

// ----- "Liked a dish" -> send to Make webhook -----
dishesGrid.addEventListener("click", (e) => {
    const btn = e.target.closest(".like-btn");
    if (!btn || btn.classList.contains("liked")) return;

    const dish = currentDishes[Number(btn.dataset.like)];
    if (!dish) return;

    sendLikeToMake(dish, btn);
});

async function sendLikeToMake(dish, btn) {
    // optimistic UI
    btn.classList.add("liked");
    btn.querySelector(".like-icon").textContent = "❤️";
    btn.querySelector(".like-text").textContent = "שולח...";

    const payload = {
        dishName:        dish.name,
        dishDescription: dish.whyItFits,
        dateTime:        new Date().toLocaleString("he-IL"),
        mood:            currentMood
    };

    try {
        await fetch(CONFIG.MAKE_WEBHOOK_URL, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        btn.querySelector(".like-text").textContent = "אהבת! נשלח ✓";
    } catch (err) {
        console.warn("Webhook failed:", err);
        // reset so the user can retry
        btn.classList.remove("liked");
        btn.querySelector(".like-icon").textContent = "🤍";
        btn.querySelector(".like-text").textContent = "נסה שוב";
    }
}

// ----- Unsplash: one relevant image per dish -----
async function loadDishImage(query, slot) {
    if (!slot) return;
    slot.classList.add("loading");

    try {
        const url = "https://api.unsplash.com/search/photos"
            + `?query=${encodeURIComponent(query + " food dish")}`
            + "&per_page=1&orientation=landscape&content_filter=high";

        const res = await fetch(url, {
            headers: { Authorization: `Client-ID ${CONFIG.UNSPLASH_ACCESS_KEY}` }
        });
        if (!res.ok) throw new Error("unsplash " + res.status);

        const data  = await res.json();
        const photo = data.results?.[0];
        if (!photo) throw new Error("no results");

        // preload so we swap in only once the image is ready
        const img = new Image();
        img.src = photo.urls.small;
        img.alt = photo.alt_description || query;
        img.className = "dish-img";
        img.onload = () => {
            slot.innerHTML = "";
            slot.appendChild(img);
            slot.insertAdjacentHTML("beforeend",
                `<a class="photo-credit" target="_blank" rel="noopener"
                    href="${photo.user.links.html}?utm_source=food_mood&utm_medium=referral">
                    📷 ${photo.user.name}
                </a>`);
            slot.classList.remove("loading");
            slot.classList.add("loaded");
        };
        img.onerror = () => slot.classList.remove("loading");
    } catch (err) {
        console.warn("Image load failed:", err);
        slot.classList.remove("loading"); // keeps the emoji fallback
    }
}

// ----- Error UI -----
function showError(message) {
    errorBox.hidden = false;
    errorBox.textContent = "אופס! " + message;
}

/* =========================================================
   Chat Bot
   Flow: user sends a message -> POST to Make webhook
         -> render the webhook's response back in the chat.
   ========================================================= */

// ----- DOM references -----
const chatWidget   = document.querySelector(".chat-widget");
const chatToggle   = document.getElementById("chatToggle");
const chatClose    = document.getElementById("chatClose");
const chatWindow   = document.getElementById("chatWindow");
const chatMessages = document.getElementById("chatMessages");
const chatForm     = document.getElementById("chatForm");
const chatInput    = document.getElementById("chatInput");
const chatSend     = document.getElementById("chatSend");

// ----- Open / close the chat window -----
function toggleChat(open) {
    const willOpen = open ?? chatWindow.hidden;
    chatWindow.hidden = !willOpen;
    chatWidget.classList.toggle("open", willOpen);
    if (willOpen) setTimeout(() => chatInput.focus(), 100);
}

chatToggle.addEventListener("click", () => toggleChat());
chatClose.addEventListener("click", () => toggleChat(false));

// ----- Add a message bubble to the log -----
function addChatMessage(text, sender) {
    const msg = document.createElement("div");
    msg.className = `chat-msg ${sender}`;
    const bubble = document.createElement("div");
    bubble.className = "chat-bubble";
    bubble.textContent = text;            // textContent = safe against HTML injection
    msg.appendChild(bubble);
    chatMessages.appendChild(msg);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    return msg;
}

// ----- Animated "typing…" indicator -----
function showTyping() {
    const msg = document.createElement("div");
    msg.className = "chat-msg bot chat-typing";
    msg.innerHTML = `<div class="chat-bubble"><span></span><span></span><span></span></div>`;
    chatMessages.appendChild(msg);
    chatMessages.scrollTop = chatMessages.scrollHeight;
    return msg;
}

// ----- Send handler -----
chatForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const text = chatInput.value.trim();
    if (!text) return;

    // show the user's message + reset input
    addChatMessage(text, "user");
    chatInput.value = "";
    chatInput.disabled = true;
    chatSend.disabled  = true;

    const typing = showTyping();

    try {
        const reply = await sendChatToWebhook(text);
        typing.remove();
        addChatMessage(reply, "bot");
    } catch (err) {
        console.warn("Chat webhook failed:", err);
        typing.remove();
        addChatMessage("אופס, משהו השתבש בשליחה. נסה שוב בעוד רגע 🙏", "bot");
    } finally {
        chatInput.disabled = false;
        chatSend.disabled  = false;
        chatInput.focus();
    }
});

// ----- POST message to Make webhook, return the reply text -----
async function sendChatToWebhook(message) {
    const res = await fetch(CONFIG.CHAT_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            message,
            dateTime: new Date().toLocaleString("he-IL")
        })
    });

    if (!res.ok) throw new Error("webhook " + res.status);

    // The webhook may return plain text or JSON — handle both gracefully.
    const raw = (await res.text()).trim();
    if (!raw) return "קיבלתי! 👍";

    try {
        const data = JSON.parse(raw);
        // pick the first sensible reply field, else stringify the object
        return data.reply || data.message || data.text || data.answer
            || (typeof data === "string" ? data : JSON.stringify(data));
    } catch {
        return raw; // it was plain text
    }
}
