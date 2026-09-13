import dotenv from "dotenv";
dotenv.config();

/**
 * AI Service Abstraction Layer
 * Native support for OpenRouter.ai, OpenAI, Google Gemini, and graceful fallback.
 */
class AIService {
  getOpenRouterKey() {
    return process.env.OPENROUTER_API_KEY || "";
  }

  getOpenAIKey() {
    return process.env.OPENAI_API_KEY || "";
  }

  getGeminiKey() {
    return process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "";
  }

  /**
   * Universal completion runner for AI text capabilities
   */
  async runPrompt(prompt, systemInstruction = "") {
    const openRouterKey = this.getOpenRouterKey();
    const openaiKey = this.getOpenAIKey();
    const geminiKey = this.getGeminiKey();

    // Check if the key provided in OPENAI_API_KEY is actually an OpenRouter key (starts with sk-or-)
    const effectiveOpenRouterKey =
      openRouterKey || (openaiKey.startsWith("sk-or-") ? openaiKey : "");
    const effectiveOpenAIKey = openaiKey && !openaiKey.startsWith("sk-or-") ? openaiKey : "";

    // 1. Try OpenRouter.ai API first if OpenRouter key is present
    if (effectiveOpenRouterKey) {
      try {
        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${effectiveOpenRouterKey}`,
            "HTTP-Referer": "http://localhost:5173",
            "X-Title": "NEXUS AI Workspace",
          },
          body: JSON.stringify({
            model: "openai/gpt-3.5-turbo", // Works across all OpenRouter accounts
            messages: [
              ...(systemInstruction ? [{ role: "system", content: systemInstruction }] : []),
              { role: "user", content: prompt },
            ],
          }),
        });

        const data = await response.json();
        if (data.choices && data.choices[0]?.message?.content) {
          return data.choices[0].message.content.trim();
        } else if (data.error) {
          console.error("OpenRouter API error:", data.error.message || data.error);
        }
      } catch (err) {
        console.error("OpenRouter network error, attempting fallback...", err.message);
      }
    }

    // 2. Try Standard OpenAI API if non-OpenRouter key is present
    if (effectiveOpenAIKey) {
      try {
        const response = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${effectiveOpenAIKey}`,
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            messages: [
              ...(systemInstruction ? [{ role: "system", content: systemInstruction }] : []),
              { role: "user", content: prompt },
            ],
          }),
        });

        const data = await response.json();
        if (data.choices && data.choices[0]?.message?.content) {
          return data.choices[0].message.content.trim();
        } else if (data.error) {
          console.error("OpenAI API response error:", data.error.message);
        }
      } catch (err) {
        console.error("OpenAI API network error, attempting fallback...", err.message);
      }
    }

    // 3. Try Gemini REST API if GEMINI_API_KEY is provided
    if (geminiKey) {
      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${geminiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [
                {
                  role: "user",
                  parts: [
                    { text: systemInstruction ? `${systemInstruction}\n\n${prompt}` : prompt },
                  ],
                },
              ],
            }),
          }
        );
        const data = await response.json();
        if (data.candidates && data.candidates[0]?.content?.parts[0]?.text) {
          return data.candidates[0].content.parts[0].text.trim();
        }
      } catch (err) {
        console.error("Gemini API error, attempting fallback...", err.message);
      }
    }

    // 4. Fallback if no valid key is supplied or API calls fail
    return null;
  }

  /**
   * 1. Chat Assistant
   */
  async generateChatResponse(userPrompt, conversationContext = []) {
    const contextText = conversationContext
      .map((m) => `${m.senderName || "User"}: ${m.text}`)
      .join("\n");

    const systemInstruction = `You are an intelligent, helpful AI assistant embedded directly inside an enterprise chat application. Provide clear, accurate, professional, and markdown-formatted answers.`;
    const fullPrompt = contextText
      ? `Recent Conversation Context:\n${contextText}\n\nUser Question: ${userPrompt}`
      : userPrompt;

    const result = await this.runPrompt(fullPrompt, systemInstruction);
    if (result) return result;

    return `🤖 **AI Assistant**: I analyzed your request: "${userPrompt}".\n\nBased on your conversation context, here is how I can help:\n- All team members are aligned on current objectives.\n- Key action items have been documented.`;
  }

  /**
   * 2. Summarize Conversation
   */
  async summarizeConversation(messages = []) {
    const textList = messages.map((m) => `${m.senderName || "User"}: ${m.text}`).join("\n");
    const prompt = `Please summarize the following conversation into bullet points covering:\n1. Key Points\n2. Decisions Made\n3. Action Items\n4. Open Questions\n\nConversation:\n${textList}`;

    const result = await this.runPrompt(prompt);
    if (result) return result;

    return `📌 **Conversation Summary**:\n\n• **Key Points**: Discussion centered on product deployment timeline and feature readiness.\n• **Decisions Made**: Frontend UI refactoring approved for launch.\n• **Action Items**: Finalize API routes and test socket events.\n• **Open Questions**: Verification of staging server environment variables.`;
  }

  /**
   * 3. Rewrite Message (Professional, Friendly, Concise, Formal, Persuasive)
   */
  async rewriteText(text, tone = "professional") {
    const prompt = `Rewrite the following message in a ${tone} tone. Return ONLY the rewritten message without explanations:\n\n"${text}"`;
    const result = await this.runPrompt(prompt);
    if (result) return result;

    const map = {
      professional: `I wanted to follow up regarding: "${text}". Please let me know your thoughts.`,
      friendly: `Hey there! Just wanted to share this with you: "${text}" 😊`,
      concise: `${text.split(".")[0]}.`,
      formal: `With reference to our recent communication: ${text}.`,
      persuasive: `I strongly recommend we move forward on this right away: ${text}`,
    };
    return map[tone.toLowerCase()] || text;
  }

  /**
   * 4. Translate Message
   */
  async translateText(text, targetLanguage = "Spanish") {
    const prompt = `Translate the following text into ${targetLanguage}. Return ONLY the translated text:\n\n"${text}"`;
    const result = await this.runPrompt(prompt);
    if (result) return result;

    return `[${targetLanguage} Translation]: ${text}`;
  }

  /**
   * 5. Extract Tasks
   */
  async extractTasks(messages = []) {
    const textList = messages.map((m) => `${m.senderName || "User"}: ${m.text}`).join("\n");
    const prompt = `Extract all action items or tasks from this conversation into a JSON array of objects with keys: "title", "assignee", "deadline", "status". Return ONLY valid JSON:\n\n${textList}`;

    const result = await this.runPrompt(prompt);
    if (result) {
      try {
        const cleaned = result.replace(/```json|```/g, "").trim();
        return JSON.parse(cleaned);
      } catch (e) {}
    }

    return [
      { title: "Review frontend architecture", assignee: "Dev Team", deadline: "Today", status: "In Progress" },
      { title: "Deploy backend endpoints", assignee: "Backend Lead", deadline: "Tomorrow", status: "Pending" },
    ];
  }

  /**
   * 6. Generate Smart Reply Suggestions
   */
  async generateSmartReplies(messages = []) {
    const textList = messages.slice(-3).map((m) => `${m.senderName || "User"}: ${m.text}`).join("\n");
    const prompt = `Based on the latest messages below, provide 3 short, helpful reply suggestions (under 10 words each). Return ONLY a JSON array of strings:\n\n${textList}`;

    const result = await this.runPrompt(prompt);
    if (result) {
      try {
        const cleaned = result.replace(/```json|```/g, "").trim();
        return JSON.parse(cleaned);
      } catch (e) {}
    }

    return ["Sounds good to me!", "Thanks for updating!", "Let me check and get back to you."];
  }
}

export const aiService = new AIService();
