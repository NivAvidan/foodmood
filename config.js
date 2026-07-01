/* =========================================================
   ⚠️  SECURITY WARNING
   ---------------------------------------------------------
   This key is visible to ANYONE who opens the page in a
   browser. Use it ONLY for a local workshop demo.

   • Do NOT deploy this file publicly with a real key.
   • REVOKE the key you shared and create a fresh one at
     https://platform.openai.com/api-keys
   • For production: move the API call to a small backend /
     serverless proxy and keep the key on the server.
   ========================================================= */

const CONFIG = {
    OPENAI_API_KEY: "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",
    MODEL: "gpt-4o-mini",

    // Unsplash — dummy key, replace later
    UNSPLASH_ACCESS_KEY: "vNPCVjSLnyapKL-aQ6eOsjQdsAWQtikB6Br0VcIPbls",

    // Make.com webhook — receives "liked" dishes
    MAKE_WEBHOOK_URL: "https://hook.eu2.make.com/jt3r9dj1g5riqpu6vrs93sk3jbb762ka",

    // Make.com webhook — chat bot (sends message, returns the bot reply)
    CHAT_WEBHOOK_URL: "https://hook.eu2.make.com/yqwwfx4z1dudigvx9abne89k7igcumyp"
};
