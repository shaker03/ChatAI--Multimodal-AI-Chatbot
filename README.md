# ChatAI: Multimodal AI Chatbot

A full-stack Chatbot application built with Node.js and React (Vite) that supports **Text generation**, **Image generation (via Hugging Face FLUX)**, and **Audio synthesis & voice dictation**.

## Features

- **Text Chat:** Chat with various large language models (LLMs).
- **Image Generation:** Powered by Hugging Face `FLUX.1-schnell`.
- **Audio Generation:** Text-to-Speech synthesis for your prompts.
- **Voice Dictation:** Built-in microphone support using the native browser Web Speech API.
- **Multimodal UI:** Seamlessly switch between Text, Image, and Audio modes.

## Tech Stack

- **Frontend:** React, Vite, Lucide-React (Icons), React-Markdown
- **Backend:** Node.js, Express, Axios, @huggingface/inference

## Getting Started

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd chatbot
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create a `.env` file in the `backend` folder based on `.env.example`:
```env
PORT=3001
API_BASE_URL=http://apiaccess.iti.net.eg/api/v1
SBG_API_KEY=your_actual_api_key_here
MODEL_ID=openai.gpt-oss-120b-1:0
HF_API_KEY=your_huggingface_key_here
```

Start the backend server:
```bash
node server.js
```

### 3. Frontend Setup

```bash
cd ../frontend
npm install
```

Start the frontend development server:
```bash
npm run dev
```

### 4. Usage
Open `http://localhost:5173` in your browser. Use the tabs at the top to switch between **Text**, **Image**, and **Audio** modes. You can also use the **Microphone** icon to dictate your prompts using your voice!

## License
MIT
