import express from "express";
import cors from "cors";
import "dotenv/config";
import { planejadorPrompt } from "./planejador.js";

const app = express();

const PORT = 3000;
const API_KEY = process.env.OPENROUTER_API_KEY;
const MODEL = "openai/gpt-oss-120b:free";

if (!API_KEY) {
    console.error("Configure OPENROUTER_API_KEY no .env");
    process.exit(1);
}

app.use(cors());
app.use(express.json());
app.use(express.static("public"));

app.get("/api/status", (req, res) => {
    res.json({
        status: "online",
        modelo: MODEL
    });
});

app.post("/api/planejamento", async (req, res) => {

    try {

        console.log("Recebeu requisição");

        const { cliente, mes, campanhas } = req.body;

        if (!cliente) {
            return res.status(400).json({
                erro: "Cliente não informado."
            });
        }

        const mensagem = `
EMPRESA:
${cliente.empresa}

SEGMENTO:
${cliente.segmento}

DESCRIÇÃO:
${cliente.descricao}

CIDADE:
${cliente.cidade}

PÚBLICO:
${cliente.publico}

MÊS:
${mes}

CAMPANHAS:
${campanhas || "Nenhuma"}
`;

        console.log("Enviando para OpenRouter...");

        const response = await fetch(
            "https://openrouter.ai/api/v1/chat/completions",
            {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${API_KEY}`,
                    "Content-Type": "application/json",
                    "HTTP-Referer": "http://localhost:3000",
                    "X-OpenRouter-Title": "Planejador Social Media"
                },
                body: JSON.stringify({
                    model: MODEL,
                    messages: [
                        {
                            role: "system",
                            content: planejadorPrompt
                        },
                        {
                            role: "user",
                            content: mensagem
                        }
                    ],
                    temperature: 0.7
                })
            }
        );

        if (!response.ok) {

            const erro = await response.text();

            console.log(erro);

            return res.status(500).json({
                erro
            });

        }

        console.log("Resposta recebida");

        const data = await response.json();

        let resposta = data.choices[0].message.content.trim();

        console.log(resposta);

        resposta = resposta
            .replace(/```json/g, "")
            .replace(/```/g, "")
            .trim();

        const json = JSON.parse(resposta);

        res.json(json);

    } catch (err) {

        console.error(err);

        res.status(500).json({
            erro: err.message
        });

    }

});

app.listen(PORT, () => {

    console.log(`Servidor rodando em http://localhost:${PORT}`);

});