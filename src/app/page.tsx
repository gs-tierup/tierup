"use client";

import { useEffect, useMemo, useState } from "react";

type Tab = "reviews" | "oneOnOne" | "goals";
type Tone = "safe" | "balanced" | "direct";
type LengthMode = "short" | "medium" | "detailed";

type HistoryItem = {
  id: string;
  tab: Tab;
  tone: Tone;
  lengthMode: LengthMode;
  concise: boolean;
  styleNotes: string;
  content: string;
  createdAt: string;
};

const HISTORY_KEY = "tierup-history-v2";

export default function Home() {
  const [activeTab, setActiveTab] = useState<Tab>("reviews");
  const [tone, setTone] = useState<Tone>("balanced");
  const [lengthMode, setLengthMode] = useState<LengthMode>("medium");
  const [concise, setConcise] = useState(false);
  const [styleNotes, setStyleNotes] = useState("");
  const [output, setOutput] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const [reviewForm, setReviewForm] = useState({
    workedOn: "",
    wins: "",
    challenges: "",
    extraContext: "",
  });

  const [oneOnOneForm, setOneOnOneForm] = useState({
    topics: "",
    wins: "",
    blockers: "",
    concerns: "",
  });

  const [goalsForm, setGoalsForm] = useState({
    currentRole: "",
    desiredDirection: "",
    skillsToImprove: "",
    timeframe: "",
  });

  const [history, setHistory] = useState<HistoryItem[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem(HISTORY_KEY);
    if (saved) {
      try {
        setHistory(JSON.parse(saved));
      } catch (error) {
        console.error("Failed to load history:", error);
      }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  }, [history]);

  const formatOutput = (text: string) => {
    if (!text) return "";

    let cleaned = text.trim();

    cleaned = cleaned.replace(/\*\*/g, "");
    cleaned = cleaned.replace(/\n{3,}/g, "\n\n");

    const headings = [
      "Summary:",
      "Key Contributions:",
      "Strengths:",
      "Growth Areas:",
      "1-on-1 Agenda:",
      "Wins to Highlight:",
      "Blockers to Discuss:",
      "Questions for Manager:",
      "Professional Wording for Concerns:",
      "Short-Term Goals:",
      "Long-Term Goals:",
      "Action Steps:",
      "Professional Development Summary:",
    ];

    headings.forEach((heading) => {
      const escaped = heading.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(`\\s*${escaped}`, "gi");
      cleaned = cleaned.replace(regex, `\n\n${heading}`);
    });

    cleaned = cleaned.trim();

    const summaryIndex = cleaned.search(/Summary:/i);
    if (summaryIndex > 0) {
      const summaryBlock = cleaned.slice(summaryIndex).trim();
      const beforeSummary = cleaned.slice(0, summaryIndex).trim();
      cleaned = `${summaryBlock}\n\n${beforeSummary}`.trim();
    }

    return cleaned;
  };

  const outputAsHtml = useMemo(() => {
    if (!output) return "Your generated content will appear here.";

    return formatOutput(output)
      .replace(/\n/g, "<br/>")
      .replace(
        /(Summary:|Key Contributions:|Strengths:|Growth Areas:|1-on-1 Agenda:|Wins to Highlight:|Blockers to Discuss:|Questions for Manager:|Professional Wording for Concerns:|Short-Term Goals:|Long-Term Goals:|Action Steps:|Professional Development Summary:)/g,
        "<strong>$1</strong>"
      );
  }, [output]);

  const outputWordCount = useMemo(() => {
    return output.trim() ? output.trim().split(/\s+/).length : 0;
  }, [output]);

  const getLengthInstruction = () => {
    if (concise || lengthMode === "short") {
      return "Keep the response concise and easy to skim. Use shorter paragraphs and tighter bullet points.";
    }

    if (lengthMode === "detailed") {
      return "Provide a fuller response with a bit more detail, while still keeping it professional and readable.";
    }

    return "Keep the response balanced: clear, practical, and reasonably detailed without being too long.";
  };

  const getStyleInstruction = () => {
    if (!styleNotes.trim()) return "";
    return `Additional writing style preference from the user: ${styleNotes.trim()}`;
  };

  const buildPrompt = () => {
    const sharedTone = `
Adjust the tone based on this setting: ${tone}

Tone definitions:
- safe: very neutral, avoids strong statements, very manager-friendly
- balanced: professional but natural, confident without sounding aggressive
- direct: confident, assertive, clearly highlights impact and contributions

${getLengthInstruction()}
${getStyleInstruction()}
    `.trim();

    if (activeTab === "reviews") {
      return `
You are helping a help desk technician write a performance review that sounds natural, realistic, and human — not overly formal or robotic.

${sharedTone}

Write it in a way that the technician could confidently submit to their manager.

Avoid:
- overly generic phrases
- corporate buzzwords
- sounding like AI
- putting any text before the Summary section

Return the response in this EXACT format and START with Summary:

Summary:
(Write a natural, realistic paragraph summarizing their work)

Key Contributions:
- Bullet point (specific and practical)
- Bullet point
- Bullet point

Strengths:
- Bullet point
- Bullet point

Growth Areas:
- Bullet point
- Bullet point

Make the tone:
- professional but natural
- clear and concise
- similar to how a real technician would write, just improved

Worked on:
${reviewForm.workedOn}

Wins:
${reviewForm.wins}

Challenges:
${reviewForm.challenges}

Extra context:
${reviewForm.extraContext}
      `.trim();
    }

    if (activeTab === "oneOnOne") {
      return `
You are helping a help desk technician prepare for a 1-on-1 with their manager.

${sharedTone}

The output should sound like something the technician could realistically use in a real 1-on-1.

Avoid:
- robotic wording
- generic AI phrases
- vague career advice
- putting any text before the first section heading

Return the response in this EXACT format and START with 1-on-1 Agenda:

1-on-1 Agenda:
- Bullet point
- Bullet point

Wins to Highlight:
- Bullet point
- Bullet point

Blockers to Discuss:
- Bullet point
- Bullet point

Questions for Manager:
- Bullet point
- Bullet point

Professional Wording for Concerns:
(Write a short professional paragraph)

Keep the tone clear, constructive, and manager-ready.

Topics:
${oneOnOneForm.topics}

Wins:
${oneOnOneForm.wins}

Blockers:
${oneOnOneForm.blockers}

Concerns:
${oneOnOneForm.concerns}
      `.trim();
    }

    return `
You are helping a help desk technician create realistic career goals.

${sharedTone}

Avoid generic fluff. The goals should feel practical, realistic, and actually useful.
Do not put any text before the first section heading.

Return the response in this EXACT format and START with Short-Term Goals:

Short-Term Goals:
- Bullet point
- Bullet point
- Bullet point

Long-Term Goals:
- Bullet point
- Bullet point
- Bullet point

Action Steps:
- Bullet point
- Bullet point
- Bullet point

Professional Development Summary:
(Write a short paragraph)

Keep goals practical and relevant to IT/help desk growth.

Current role:
${goalsForm.currentRole}

Desired direction:
${goalsForm.desiredDirection}

Skills to improve:
${goalsForm.skillsToImprove}

Timeframe:
${goalsForm.timeframe}
    `.trim();
  };

  const saveToHistory = (content: string) => {
    const newItem: HistoryItem = {
      id: crypto.randomUUID(),
      tab: activeTab,
      tone,
      lengthMode,
      concise,
      styleNotes,
      content,
      createdAt: new Date().toLocaleString(),
    };

    setHistory((prev) => [newItem, ...prev].slice(0, 12));
  };

  const handleGenerate = async () => {
    try {
      const prompt = buildPrompt();

      setIsLoading(true);
      setOutput("Generating...");

      const res = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ prompt }),
      });

      const data = await res.json();

      if (!res.ok) {
        setOutput(data.error || "Something went wrong.");
        return;
      }

      const finalOutput = data.output || "No output returned.";
      setOutput(finalOutput);
      saveToHistory(finalOutput);
    } catch (error) {
      console.error(error);
      setOutput("Failed to connect to AI.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyOutput = async () => {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
    } catch (error) {
      console.error("Copy failed:", error);
    }
  };

  const handleDownloadTxt = () => {
    if (!output) return;

    const blob = new Blob([output], { type: "text/plain" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `tierup-${activeTab}-output.txt`;
    a.click();

    URL.revokeObjectURL(url);
  };

  const handleDownloadDoc = () => {
    if (!output) return;

    const html = `
      <html>
        <head>
          <meta charset="utf-8" />
          <title>TierUp Export</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              color: #111827;
              padding: 24px;
            }
            h1 {
              font-size: 22px;
              margin-bottom: 8px;
            }
            p.meta {
              color: #4b5563;
              margin-bottom: 24px;
            }
            strong {
              display: inline-block;
              margin-top: 12px;
            }
          </style>
        </head>
        <body>
          <h1>TierUp Export</h1>
          <p class="meta">Type: ${activeTab} | Tone: ${tone} | Generated: ${new Date().toLocaleString()}</p>
          <div>${outputAsHtml}</div>
        </body>
      </html>
    `;

    const blob = new Blob(["\ufeff", html], { type: "application/msword" });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `tierup-${activeTab}-output.doc`;
    a.click();

    URL.revokeObjectURL(url);
  };

  const handlePrintOutput = () => {
    if (!output) return;

    const printWindow = window.open("", "_blank", "width=900,height=700");
    if (!printWindow) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>TierUp Print</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              color: #111827;
              padding: 32px;
            }
            h1 {
              font-size: 24px;
              margin-bottom: 6px;
            }
            .meta {
              color: #4b5563;
              margin-bottom: 24px;
            }
            strong {
              display: inline-block;
              margin-top: 12px;
            }
          </style>
        </head>
        <body>
          <h1>TierUp Output</h1>
          <div class="meta">Type: ${activeTab} | Tone: ${tone} | Generated: ${new Date().toLocaleString()}</div>
          <div>${outputAsHtml}</div>
        </body>
      </html>
    `);

    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  };

  const handleClearForm = () => {
    if (activeTab === "reviews") {
      setReviewForm({
        workedOn: "",
        wins: "",
        challenges: "",
        extraContext: "",
      });
    } else if (activeTab === "oneOnOne") {
      setOneOnOneForm({
        topics: "",
        wins: "",
        blockers: "",
        concerns: "",
      });
    } else {
      setGoalsForm({
        currentRole: "",
        desiredDirection: "",
        skillsToImprove: "",
        timeframe: "",
      });
    }

    setOutput("");
  };

  const handleLoadHistory = (item: HistoryItem) => {
    setActiveTab(item.tab);
    setTone(item.tone);
    setLengthMode(item.lengthMode);
    setConcise(item.concise);
    setStyleNotes(item.styleNotes);
    setOutput(item.content);
  };

  const handleClearHistory = () => {
    setHistory([]);
    localStorage.removeItem(HISTORY_KEY);
  };

  const inputStyle =
    "w-full rounded-xl border bg-gray-100 text-gray-900 p-3 placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-black";

  const renderForm = () => {
    if (activeTab === "reviews") {
      return (
        <div className="space-y-4">
          <textarea
            className={inputStyle}
            rows={4}
            placeholder="What did you work on?"
            value={reviewForm.workedOn}
            onChange={(e) =>
              setReviewForm({ ...reviewForm, workedOn: e.target.value })
            }
          />
          <textarea
            className={inputStyle}
            rows={3}
            placeholder="What were your wins?"
            value={reviewForm.wins}
            onChange={(e) =>
              setReviewForm({ ...reviewForm, wins: e.target.value })
            }
          />
          <textarea
            className={inputStyle}
            rows={3}
            placeholder="What challenges did you face?"
            value={reviewForm.challenges}
            onChange={(e) =>
              setReviewForm({ ...reviewForm, challenges: e.target.value })
            }
          />
          <textarea
            className={inputStyle}
            rows={3}
            placeholder="Any extra context?"
            value={reviewForm.extraContext}
            onChange={(e) =>
              setReviewForm({ ...reviewForm, extraContext: e.target.value })
            }
          />
        </div>
      );
    }

    if (activeTab === "oneOnOne") {
      return (
        <div className="space-y-4">
          <textarea
            className={inputStyle}
            rows={3}
            placeholder="Topics to discuss"
            value={oneOnOneForm.topics}
            onChange={(e) =>
              setOneOnOneForm({ ...oneOnOneForm, topics: e.target.value })
            }
          />
          <textarea
            className={inputStyle}
            rows={3}
            placeholder="Wins"
            value={oneOnOneForm.wins}
            onChange={(e) =>
              setOneOnOneForm({ ...oneOnOneForm, wins: e.target.value })
            }
          />
          <textarea
            className={inputStyle}
            rows={3}
            placeholder="Blockers"
            value={oneOnOneForm.blockers}
            onChange={(e) =>
              setOneOnOneForm({ ...oneOnOneForm, blockers: e.target.value })
            }
          />
          <textarea
            className={inputStyle}
            rows={3}
            placeholder="Concerns"
            value={oneOnOneForm.concerns}
            onChange={(e) =>
              setOneOnOneForm({ ...oneOnOneForm, concerns: e.target.value })
            }
          />
        </div>
      );
    }

    return (
      <div className="space-y-4">
        <input
          className={inputStyle}
          placeholder="Current role"
          value={goalsForm.currentRole}
          onChange={(e) =>
            setGoalsForm({ ...goalsForm, currentRole: e.target.value })
          }
        />
        <input
          className={inputStyle}
          placeholder="Desired direction"
          value={goalsForm.desiredDirection}
          onChange={(e) =>
            setGoalsForm({ ...goalsForm, desiredDirection: e.target.value })
          }
        />
        <textarea
          className={inputStyle}
          rows={3}
          placeholder="Skills to improve"
          value={goalsForm.skillsToImprove}
          onChange={(e) =>
            setGoalsForm({ ...goalsForm, skillsToImprove: e.target.value })
          }
        />
        <input
          className={inputStyle}
          placeholder="Timeframe"
          value={goalsForm.timeframe}
          onChange={(e) =>
            setGoalsForm({ ...goalsForm, timeframe: e.target.value })
          }
        />
      </div>
    );
  };

  return (
    <main className="min-h-screen bg-gray-200 p-6">
      <div className="mx-auto max-w-7xl">
        <h1 className="mb-2 text-3xl font-bold text-gray-900">TierUp</h1>
        <p className="mb-6 text-gray-700">
          Track your work. Say it better. Grow your career.
        </p>

        <div className="mb-6 flex flex-wrap gap-3">
          {["reviews", "oneOnOne", "goals"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab as Tab)}
              className={`rounded-full px-4 py-2 transition ${
                activeTab === tab
                  ? "bg-black text-white"
                  : "border bg-white text-black hover:bg-gray-50"
              }`}
            >
              {tab === "reviews"
                ? "Reviews"
                : tab === "oneOnOne"
                ? "1-on-1"
                : "Goals"}
            </button>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_1fr_320px]">
          <section className="rounded-2xl bg-white p-5 shadow">
            <div className="mb-4 grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-800">
                  Tone
                </label>
                <select
                  value={tone}
                  onChange={(e) => setTone(e.target.value as Tone)}
                  className="w-full rounded-xl border bg-gray-100 p-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-black"
                >
                  <option value="safe">Safe / Corporate</option>
                  <option value="balanced">Balanced (Recommended)</option>
                  <option value="direct">Direct / Confident</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-800">
                  Length
                </label>
                <select
                  value={lengthMode}
                  onChange={(e) => setLengthMode(e.target.value as LengthMode)}
                  className="w-full rounded-xl border bg-gray-100 p-2 text-gray-900 focus:outline-none focus:ring-2 focus:ring-black"
                >
                  <option value="short">Short</option>
                  <option value="medium">Medium</option>
                  <option value="detailed">Detailed</option>
                </select>
              </div>
            </div>

            <label className="mb-3 flex items-center gap-2 text-sm text-gray-800">
              <input
                type="checkbox"
                checked={concise}
                onChange={() => setConcise(!concise)}
              />
              Make output more concise
            </label>

            <div className="mb-4">
              <label className="mb-1 block text-sm font-medium text-gray-800">
                Make it sound more like me
              </label>
              <textarea
                className={inputStyle}
                rows={2}
                placeholder="Example: keep it straightforward, not too corporate, and make it sound natural."
                value={styleNotes}
                onChange={(e) => setStyleNotes(e.target.value)}
              />
            </div>

            <h2 className="mb-4 text-xl font-semibold text-gray-900">Input</h2>
            {renderForm()}

            <div className="mt-5 flex flex-wrap gap-2">
              <button
                onClick={handleGenerate}
                disabled={isLoading}
                className="rounded-xl bg-black px-4 py-3 text-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading
                  ? "Generating..."
                  : activeTab === "reviews"
                  ? "Generate Review"
                  : activeTab === "oneOnOne"
                  ? "Generate 1-on-1 Prep"
                  : "Generate Goals"}
              </button>

              <button
                onClick={handleClearForm}
                className="rounded-xl border px-4 py-3 text-sm text-gray-800 hover:bg-gray-50"
              >
                Clear Form
              </button>
            </div>
          </section>

          <section className="rounded-2xl bg-white p-5 shadow">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-xl font-semibold text-gray-900">Output</h2>
              <span className="text-sm text-gray-500">
                {outputWordCount} words
              </span>
            </div>

            <div
              className="min-h-[350px] whitespace-pre-wrap rounded-xl border bg-gray-100 p-4 text-sm leading-relaxed text-gray-800"
              dangerouslySetInnerHTML={{
                __html: output
                  ? formatOutput(output)
                      .replace(/\n/g, "<br/>")
                      .replace(
                        /(Summary:|Key Contributions:|Strengths:|Growth Areas:|1-on-1 Agenda:|Wins to Highlight:|Blockers to Discuss:|Questions for Manager:|Professional Wording for Concerns:|Short-Term Goals:|Long-Term Goals:|Action Steps:|Professional Development Summary:)/g,
                        "<strong>$1</strong>"
                      )
                  : "Your generated content will appear here.",
              }}
            />

            <div className="mt-3 flex flex-wrap gap-2">
              <button
                onClick={handleCopyOutput}
                className="rounded-xl border px-4 py-2 text-sm text-gray-800 hover:bg-gray-50"
              >
                Copy Output
              </button>

              <button
                onClick={handleDownloadTxt}
                className="rounded-xl border px-4 py-2 text-sm text-gray-800 hover:bg-gray-50"
              >
                Download TXT
              </button>

              <button
                onClick={handleDownloadDoc}
                className="rounded-xl border px-4 py-2 text-sm text-gray-800 hover:bg-gray-50"
              >
                Export DOC
              </button>

              <button
                onClick={handlePrintOutput}
                className="rounded-xl border px-4 py-2 text-sm text-gray-800 hover:bg-gray-50"
              >
                Print / PDF
              </button>
            </div>
          </section>

          <aside className="rounded-2xl bg-white p-5 shadow">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-gray-900">History</h2>
              <button
                onClick={handleClearHistory}
                className="text-sm text-gray-600 hover:text-black"
              >
                Clear
              </button>
            </div>

            <div className="space-y-3">
              {history.length === 0 ? (
                <p className="text-sm text-gray-500">
                  Your recent generated outputs will appear here.
                </p>
              ) : (
                history.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => handleLoadHistory(item)}
                    className="w-full rounded-xl border bg-gray-50 p-3 text-left hover:bg-gray-100"
                  >
                    <div className="mb-1 text-xs uppercase tracking-wide text-gray-500">
                      {item.tab === "reviews"
                        ? "Reviews"
                        : item.tab === "oneOnOne"
                        ? "1-on-1"
                        : "Goals"}{" "}
                      • {item.tone} • {item.lengthMode}
                      {item.concise ? " • concise" : ""}
                    </div>
                    <div className="mb-1 line-clamp-3 text-sm text-gray-800">
                      {item.content}
                    </div>
                    <div className="text-xs text-gray-500">{item.createdAt}</div>
                  </button>
                ))
              )}
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}