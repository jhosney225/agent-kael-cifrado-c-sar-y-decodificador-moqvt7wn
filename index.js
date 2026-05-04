
```javascript
#!/usr/bin/env node

const Anthropic = require("@anthropic-ai/sdk").default;
const readline = require("readline");

const client = new Anthropic();

// Caesar cipher functions
function caesarEncrypt(text, shift) {
  return text
    .split("")
    .map((char) => {
      if (/[a-z]/.test(char)) {
        return String.fromCharCode(
          ((char.charCodeAt(0) - 97 + shift) % 26) + 97
        );
      } else if (/[A-Z]/.test(char)) {
        return String.fromCharCode(
          ((char.charCodeAt(0) - 65 + shift) % 26) + 65
        );
      }
      return char;
    })
    .join("");
}

function caesarDecrypt(text, shift) {
  return caesarEncrypt(text, -shift);
}

function bruteForceDecrypt(text) {
  const results = [];
  for (let i = 0; i < 26; i++) {
    results.push({
      shift: i,
      decrypted: caesarDecrypt(text, i),
    });
  }
  return results;
}

// Tool definitions for Claude
const tools = [
  {
    name: "encrypt_caesar",
    description:
      "Encrypts text using Caesar cipher with specified shift value",
    input_schema: {
      type: "object",
      properties: {
        text: {
          type: "string",
          description: "The text to encrypt",
        },
        shift: {
          type: "number",
          description: "The shift value (1-25)",
        },
      },
      required: ["text", "shift"],
    },
  },
  {
    name: "decrypt_caesar",
    description: "Decrypts Caesar cipher encrypted text with known shift value",
    input_schema: {
      type: "object",
      properties: {
        text: {
          type: "string",
          description: "The encrypted text to decrypt",
        },
        shift: {
          type: "number",
          description: "The shift value used for encryption",
        },
      },
      required: ["text", "shift"],
    },
  },
  {
    name: "brute_force_decrypt",
    description:
      "Attempts to decrypt Caesar cipher text by trying all possible shifts (0-25)",
    input_schema: {
      type: "object",
      properties: {
        text: {
          type: "string",
          description: "The encrypted text to crack",
        },
      },
      required: ["text"],
    },
  },
  {
    name: "analyze_result",
    description: "Analyzes decryption results to identify likely correct answer",
    input_schema: {
      type: "object",
      properties: {
        results: {
          type: "array",
          description: "Array of decryption attempts with shifts and texts",
        },
      },
      required: ["results"],
    },
  },
];

// Process tool calls
function processToolCall(toolName, toolInput) {
  switch (toolName) {
    case "encrypt_caesar": {
      const encrypted = caesarEncrypt(toolInput.text, toolInput.shift);
      return `Encrypted text with shift ${toolInput.shift}: "${encrypted}"`;
    }
    case "decrypt_caesar": {
      const decrypted = caesarDecrypt(toolInput.text, toolInput.shift);
      return `Decrypted text with shift ${toolInput.shift}: "${decrypted}"`;
    }
    case "brute_force_decrypt": {
      const results = bruteForceDecrypt(toolInput.text);
      return JSON.stringify(
        results.map((r) => ({
          shift: r.shift,
          text: r.decrypted,
        })),
        null,
        2
      );
    }
    case "analyze_result": {
      const commonWords = [
        "the",
        "and",
        "for",
        "are",
        "but",
        "not",
        "you",
        "all",
        "can",
        "her",
        "was",
        "one",
        "our",
        "out",
        "day",
        "get",
        "has",
        "him",
        "his",
        "how",
        "man",
        "new",
        "now",
        "old",
        "see",
        "way",
      ];
      let scores = [];
      for (const result of toolInput.results) {
        let score = 0;
        const textLower = result.text.toLowerCase();
        for (const word of commonWords) {
          const regex = new RegExp(`\\b${word}\\b`, "g");
          score += (textLower.match(regex) || []).length;
        }
        scores.push({
          shift: result.shift,
          text: result.text,
          score: score,
        });
      }
      scores.sort((a, b) => b.score - a.score);
      return JSON.stringify(
        {
          analysis: "Top 5 likely decryptions based on common English words",
          topResults: scores.slice(0, 5),
        },
        null,
        2
      );
    }
    default:
      return "Unknown tool";
  }
}

// Main conversation function
async function runCaesarCipherDemo() {
  console.log("🔐 Caesar Cipher Encryption/Decryption Demo with Claude AI");
  console.log("========================================================\n");

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  const ask = (question) => {
    return new Promise((resolve) => {
      rl.question(question, resolve);
    });
  };

  const messages = [];

  while (true) {
    const userInput = await ask(
      '\n💬 Ask me about