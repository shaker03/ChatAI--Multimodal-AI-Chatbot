const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const multer = require('multer');
const axios = require('axios');
const { HfInference } = require("@huggingface/inference");

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const upload = multer({ storage: multer.memoryStorage() });

app.use(cors());
app.use(express.json());

app.post('/api/chat', async (req, res) => {
    try {
        const { messages, system_prompt, model_id } = req.body;

        // Configuration from environment variables
        const baseUrl = process.env.API_BASE_URL || 'https://api.example.com/api/v1'; 
        const apiKey = process.env.SBG_API_KEY;
        const defaultModelId = process.env.MODEL_ID || 'openai.gpt-oss-120b-1:0';
        const finalModelId = model_id || defaultModelId;

        if (!apiKey) {
            return res.status(500).json({ error: "API key is not configured on the server." });
        }

        // Backend Enhancements: Sliding Window & System Prompt
        const recentMessages = messages ? messages.slice(-6) : [];
        const optimizedSystemPrompt = system_prompt || "You are a direct, concise assistant. Answer questions directly without conversational filler. Use bullet points when possible and limit explanations to essential facts.";

        const payload = {
            model_id: finalModelId,
            messages: recentMessages,
            system_prompt: optimizedSystemPrompt,
            max_tokens: 2000
        };

        const response = await axios.post(
            `${baseUrl}/student/chat`,
            payload,
            {
                headers: {
                    'Authorization': `Bearer ${apiKey}`,
                    'Content-Type': 'application/json'
                },
                timeout: 60000
            }
        );

        res.json(response.data);
    } catch (error) {
        console.error("Error calling LLM API:", error.response ? error.response.data : error.message);
        res.status(500).json({ 
            error: "Failed to fetch response from the AI", 
            details: error.response ? error.response.data : error.message 
        });
    }
});

app.post('/api/generate-image', async (req, res) => {
    try {
        const { prompt } = req.body;
        const hfApiKey = process.env.HF_API_KEY;

        if (!hfApiKey || hfApiKey === 'your_huggingface_key_here') {
             return res.status(500).json({ error: "Hugging Face API key is not configured in .env." });
        }

        const hf = new HfInference(hfApiKey);
        const blob = await hf.textToImage({
            model: 'black-forest-labs/FLUX.1-schnell',
            inputs: prompt,
            parameters: {
                negative_prompt: "blurry, low quality"
            }
        });

        const arrayBuffer = await blob.arrayBuffer();
        const base64Image = Buffer.from(arrayBuffer).toString('base64');
        const imageUrl = `data:image/jpeg;base64,${base64Image}`;

        res.json({ image_url: imageUrl });
    } catch (error) {
        console.error("Image Gen Error:", error.message);
        res.status(500).json({ error: "Failed to generate image", details: error.message });
    }
});

app.post('/api/generate-audio', async (req, res) => {
    try {
        const { prompt, model_id } = req.body;
        const baseUrl = process.env.API_BASE_URL || 'http://apiaccess.iti.net.eg/api/v1'; 
        const apiKey = process.env.SBG_API_KEY;

        if (!apiKey) return res.status(500).json({ error: "API key is not configured." });

        const payload = {
            model_id: model_id,
            prompt: prompt,
            duration_seconds: 5,
            provider_payload: {
                text: prompt,
                voice: "neutral"
            }
        };

        const response = await axios.post(`${baseUrl}/student/audio`, payload, {
            headers: { 'Authorization': `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
            timeout: 60000
        });

        res.json(response.data);
    } catch (error) {
        console.error("Audio Gen Error:", error.response ? error.response.data : error.message);
        res.status(500).json({ error: "Failed to generate audio", details: error.response?.data || error.message });
    }
});

app.post('/api/transcribe', upload.single('audio'), async (req, res) => {
    try {
        const hfApiKey = process.env.HF_API_KEY;

        if (!hfApiKey || hfApiKey === 'your_huggingface_key_here') {
             return res.status(500).json({ error: "Hugging Face API key is not configured in .env." });
        }
        if (!req.file) {
             return res.status(400).json({ error: "No audio file provided." });
        }

        const hf = new HfInference(hfApiKey);
        const audioBlob = new Blob([req.file.buffer], { type: req.file.mimetype || 'audio/webm' });
        
        const result = await hf.automaticSpeechRecognition({
            model: req.body.model_id || 'openai/whisper-large-v3',
            data: audioBlob
        });

        res.json({ text: result.text });
    } catch (error) {
        console.error("Transcribe Error:", error.message);
        res.status(500).json({ error: "Failed to transcribe audio", details: error.message });
    }
});

app.listen(PORT, () => {
    console.log(`Backend proxy server is running on http://localhost:${PORT}`);
});
