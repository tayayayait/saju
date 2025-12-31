import { UserProfile, MatchProfile, SajuResult } from "../types";

// In a real app, strict schemas are better, but for flexibility in this demo 
// and to ensure valid TS within the single file constraints, we'll use a robust system instruction.
const SYSTEM_INSTRUCTION = `
You are a professional Saju (Korean Fortune Telling) master. 
Your goal is to provide warm, readable, and structured fortune telling results.
Follow these rules strictly:
1. "One primary action": Focus on clear advice.
2. "Reading-first": Break down long text into bullet points.
3. Language: Korean (ko-KR).
4. Tone: Polite, empathetic, yet objective.
5. Structure your response as a valid JSON object matching the requested schema.
6. Use actual Korean characters (do not use \\uXXXX escapes).
7. If the prompt provides a current year, reflect it exactly in any "yearly/올해" references.
`;

const OPENAI_API_URL = "https://api.openai.com/v1/responses";
const MODEL = "gpt-4o-mini";

const SECTION_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["title", "conclusion", "reasons", "tips", "warning"],
  properties: {
    title: { type: "string" },
    conclusion: { type: "string", description: "One line conclusion, max 42 chars." },
    reasons: { type: "array", items: { type: "string" } },
    tips: { type: "array", items: { type: "string" } },
    warning: { type: "string" }
  }
};

const RESPONSE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["summary", "sections", "fiveElements", "pillars"],
  properties: {
    summary: { type: "string", description: "A 3-line summary of the overall fortune." },
    sections: {
      type: "object",
      additionalProperties: false,
      required: ["personality", "careerWealth", "relationship", "health", "yearly", "advice"],
      properties: {
        personality: SECTION_SCHEMA,
        careerWealth: SECTION_SCHEMA,
        relationship: SECTION_SCHEMA,
        health: SECTION_SCHEMA,
        yearly: SECTION_SCHEMA,
        advice: SECTION_SCHEMA
      }
    },
    fiveElements: {
      type: "object",
      additionalProperties: false,
      required: ["wood", "fire", "earth", "metal", "water"],
      properties: {
        wood: { type: "integer", description: "Score out of 100" },
        fire: { type: "integer", description: "Score out of 100" },
        earth: { type: "integer", description: "Score out of 100" },
        metal: { type: "integer", description: "Score out of 100" },
        water: { type: "integer", description: "Score out of 100" }
      }
    },
    pillars: {
      type: "object",
      additionalProperties: false,
      required: ["year", "month", "day", "hour"],
      properties: {
        year: {
          type: "object",
          additionalProperties: false,
          required: ["stem", "branch"],
          properties: {
            stem: { type: "string" },
            branch: { type: "string" }
          }
        },
        month: {
          type: "object",
          additionalProperties: false,
          required: ["stem", "branch"],
          properties: {
            stem: { type: "string" },
            branch: { type: "string" }
          }
        },
        day: {
          type: "object",
          additionalProperties: false,
          required: ["stem", "branch"],
          properties: {
            stem: { type: "string" },
            branch: { type: "string" }
          }
        },
        hour: {
          type: "object",
          additionalProperties: false,
          required: ["stem", "branch"],
          properties: {
            stem: { type: "string" },
            branch: { type: "string" }
          }
        }
      }
    }
  }
};

const normalizeUnicodeEscapes = (value: any): any => {
  if (typeof value === "string") {
    return value
      .replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) =>
        String.fromCharCode(parseInt(hex, 16))
      )
      .replace(/\\n/g, "\n")
      .replace(/\\r/g, "\r")
      .replace(/\\t/g, "\t");
  }
  if (Array.isArray(value)) {
    return value.map(normalizeUnicodeEscapes);
  }
  if (value && typeof value === "object") {
    const output: Record<string, any> = {};
    for (const [key, entry] of Object.entries(value)) {
      output[key] = normalizeUnicodeEscapes(entry);
    }
    return output;
  }
  return value;
};

const extractOutputText = (payload: any) => {
  if (typeof payload?.output_text === "string") return payload.output_text;
  const output = Array.isArray(payload?.output) ? payload.output : [];
  const parts: string[] = [];
  for (const item of output) {
    const content = Array.isArray(item?.content) ? item.content : [];
    for (const part of content) {
      if (part?.type === "output_text" && typeof part.text === "string") {
        parts.push(part.text);
      }
    }
  }
  return parts.join("");
};

const callOpenAI = async (prompt: string) => {
  const apiKey = process.env.CHATGPT_API_KEY;
  if (!apiKey) throw new Error("CHATGPT_API_KEY is missing. Set it in .env.local.");

  const response = await fetch(OPENAI_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: MODEL,
      instructions: SYSTEM_INSTRUCTION,
      input: prompt,
      text: {
        format: {
          type: "json_schema",
          name: "saju_result",
          strict: true,
          schema: RESPONSE_SCHEMA
        }
      }
    })
  });

  const payload = await response.json();
  if (!response.ok) {
    throw new Error(`ApiError: ${JSON.stringify(payload)}`);
  }

  const text = extractOutputText(payload);
  if (!text) throw new Error("No response from OpenAI");
  return normalizeUnicodeEscapes(JSON.parse(text));
};

export const generateSajuResult = async (profile: UserProfile): Promise<SajuResult> => {
  const currentYear = new Date().getFullYear();
  const prompt = `
    Analyze the Saju for:
    Name: ${profile.name || "User"}
    Gender: ${profile.gender}
    Date: ${profile.birthDate}
    Time: ${profile.birthTime}
    Calendar: ${profile.calendarType}
    City: ${profile.birthCity}
    Job: ${profile.job || "Not specified"}

    Current year: ${currentYear}.
    When you refer to "올해/연운/연간 운세", use ${currentYear}년 and do not mention other calendar years unless explicitly requested.

    Provide a detailed analysis including Five Elements balance, personality, career, wealth, relationship, health, and yearly horoscope.
    Also include the Four Pillars (year/month/day/hour) with heavenly stems and earthly branches.
  `;

  const data = await callOpenAI(prompt);

  return {
    id: Date.now().toString(),
    userName: profile.name || "사용자",
    type: 'saju',
    createdAt: new Date().toISOString(),
    isBirthTimeUnknown: profile.birthTime === 'unknown',
    ...data
  };
};

export const generateMatchResult = async (profile: MatchProfile): Promise<SajuResult> => {
  const currentYear = new Date().getFullYear();
  const prompt = `
    Analyze the Compatibility (Gung-hap) for relation type: ${profile.relationType}.
    
    Person A:
    Name: ${profile.personA.name}
    Gender: ${profile.personA.gender}
    Date: ${profile.personA.birthDate}
    Time: ${profile.personA.birthTime}
    
    Person B:
    Name: ${profile.personB.name}
    Gender: ${profile.personB.gender}
    Date: ${profile.personB.birthDate}
    Time: ${profile.personB.birthTime}

    Current year: ${currentYear}.
    When you refer to "올해/연운/연간 운세", use ${currentYear}년 and do not mention other calendar years unless explicitly requested.

    Focus the 'sections' on compatibility aspects (e.g., personality match, conflict resolution, etc.).
    Also include the Four Pillars (year/month/day/hour) with heavenly stems and earthly branches for each person, summarized into a single combined set in the 'pillars' field.
  `;

  const data = await callOpenAI(prompt);

  return {
    id: Date.now().toString(),
    userName: `${profile.personA.name} & ${profile.personB.name}`,
    type: 'match',
    createdAt: new Date().toISOString(),
    isBirthTimeUnknown: profile.personA.birthTime === 'unknown' || profile.personB.birthTime === 'unknown',
    ...data
  };
};
