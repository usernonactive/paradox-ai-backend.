
import express from "express";

const app = express();

app.use(express.json({ limit: "10kb" }));

const requests = new Map();

app.get("/", (req, res) => {
  res.send("Paradox AI Backend is online!");
});

app.post("/ask", async (req, res) => {
  try {
    const ip = req.ip;
    const now = Date.now();
    const last = requests.get(ip) || 0;

    if (now - last < 3000) {
      return res.status(429).json({
        error: "Tunggu 3 detik sebelum bertanya lagi."
      });
    }

    requests.set(ip, now);

    const question = String(req.body.question || "").trim();

    if (!question || question.length > 500) {
      return res.status(400).json({
        error: "Pertanyaan kosong atau terlalu panjang."
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return res.status(500).json({
        error: "GEMINI_API_KEY belum dipasang."
      });
    }

    const response = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text:
                "Jawab pertanyaan berikut dengan singkat, akurat, dan jelas. " +
                "Jika tidak yakin, katakan tidak yakin.\n\n" +
                question
            }]
          }]
        })
      }
    );

    const data = await response.json();

    if (!response.ok) {
      console.error("Gemini error:", data);
      return res.status(502).json({
        error: "Gemini gagal memberikan jawaban."
      });
    }

    const answer = data.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("")
      .trim();

    res.json({
      answer: answer || "Gemini belum memberikan jawaban."
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "Kesalahan pada backend."
    });
  }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
  console.log("Paradox AI Backend berjalan di port " + PORT);
});
