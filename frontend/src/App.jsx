import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import ReactMarkdown from 'react-markdown';
import { Send, Bot, Sparkles, Mic, Square } from 'lucide-react';

const API_URL = 'http://localhost:3001/api/chat';

const MODELS = [
  "amazon.nova-2-multimodal-embeddings-v1:0",
  "amazon.nova-2-sonic-v1:0",
  "amazon.nova-reel-v1:1",
  "amazon.titan-embed-image-v1",
  "amazon.titan-embed-text-v2:0:8k",
  "black-forest-labs/FLUX.1-schnell",
  "anthropic.claude-haiku-4-5-20251001-v1:0",
  "anthropic.claude-opus-4-7",
  "anthropic.claude-sonnet-4-6",
  "deepseek.r1-v1:0",
  "deepseek.v3.2",
  "global.twelvelabs.pegasus-1-2-v1:0",
  "mistral.voxtral-small-24b-2507",
  "openai.gpt-oss-120b-1:0",
  "openai.gpt-oss-20b-1:0",
  "openai.gpt-oss-safeguard-120b",
  "openai.gpt-oss-safeguard-20b",
  "qwen.qwen3-vl-235b-a22b",
  "stability.stable-fast-upscale-v1:0",
  "stability.stable-image-inpaint-v1:0",
  "stability.stable-image-remove-background-v1:0",
  "stability.stable-outpaint-v1:0",
  "us.amazon.nova-2-lite-v1:0",
  "us.cohere.embed-v4:0",
  "us.meta.llama3-3-70b-instruct-v1:0",
  "us.twelvelabs.marengo-embed-3-0-v1:0"
];

const imageModels = MODELS.filter(m => m.includes('image') || m.includes('canvas') || m.includes('upscale') || m.includes('outpaint') || m.includes('qwen3-vl') || m.includes('remove-background') || m.includes('nova-reel') || m.includes('FLUX'));
const audioModels = MODELS.filter(m => m.includes('sonic'));
const textModels = MODELS.filter(m => !imageModels.includes(m) && !audioModels.includes(m));

function App() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [appMode, setAppMode] = useState('text');
  const [selectedModel, setSelectedModel] = useState(textModels.find(m => m.includes('120b')) || textModels[0] || MODELS[0]);
  const [isRecording, setIsRecording] = useState(false);
  const messagesEndRef = useRef(null);
  const recognitionRef = useRef(null);

  const startRecording = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Your browser does not support Speech Recognition. Try Chrome or Edge.");
      return;
    }
    
    if (!recognitionRef.current) {
      const recognition = new SpeechRecognition();
      recognition.continuous = true;
      recognition.interimResults = true;
      
      recognition.onstart = () => setIsRecording(true);
      
      recognition.onresult = (event) => {
        const transcript = Array.from(event.results)
          .map(result => result[0])
          .map(result => result.transcript)
          .join('');
        setInput(transcript);
      };
      
      recognition.onerror = (event) => {
        console.error("Speech recognition error", event.error);
        setIsRecording(false);
      };
      
      recognition.onend = () => setIsRecording(false);
      
      recognitionRef.current = recognition;
    }
    
    try {
      recognitionRef.current.start();
    } catch (e) {
      console.error("Could not start speech recognition:", e);
    }
  };

  const stopRecording = () => {
    if (recognitionRef.current && isRecording) {
      recognitionRef.current.stop();
      setIsRecording(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleModeChange = (mode) => {
      setAppMode(mode);
      if (mode === 'image') setSelectedModel("black-forest-labs/FLUX.1-schnell");
      else if (mode === 'audio') setSelectedModel(audioModels[0] || "amazon.nova-2-sonic-v1:0");
      else setSelectedModel(textModels.find(m => m.includes('120b')) || textModels[0]);
  };

  const handleSend = async (e) => {
    if (e) e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userMsg = input.trim();
    setInput('');
    
    const newMessages = [...messages, { role: 'user', content: userMsg }];
    setMessages(newMessages);
    setIsLoading(true);

    try {
      let response;
      if (appMode === 'image') {
        response = await axios.post('http://localhost:3001/api/generate-image', {
          prompt: userMsg,
          model_id: selectedModel
        });
      } else if (appMode === 'audio') {
        response = await axios.post('http://localhost:3001/api/generate-audio', {
          prompt: userMsg,
          model_id: selectedModel
        });
      } else {
        const apiMessages = newMessages.map(msg => ({
          role: msg.role === 'assistant' ? 'assistant' : 'user',
          content: msg.content
        }));
        response = await axios.post(API_URL, {
          messages: apiMessages,
          model_id: selectedModel
        });
      }

      const data = response.data;
      let replyContent = "Received an empty response.";
      let mediaType = null;
      let mediaData = null; 

      if (appMode === 'image') {
          mediaType = 'image';
          mediaData = data.image_url || data.image || data.url || data.base64 || (data.images && data.images[0]) || data.output_text;
          if (typeof mediaData === 'string' && !mediaData.startsWith('http') && !mediaData.startsWith('data:')) {
             if (mediaData.length > 1000) {
                 mediaData = `data:image/png;base64,${mediaData}`;
             } else {
                 replyContent = mediaData;
                 mediaType = null;
             }
          } else if (typeof mediaData !== 'string') {
             replyContent = JSON.stringify(data, null, 2);
             mediaType = null;
          }
      } else if (appMode === 'audio') {
          mediaType = 'audio';
          mediaData = data.audio_url || data.audio || data.url || data.audio_base64 || data.output_text;
          if (typeof mediaData === 'string' && !mediaData.startsWith('http') && !mediaData.startsWith('data:')) {
             if (mediaData.length > 1000) {
                 mediaData = `data:audio/mp3;base64,${mediaData}`;
             } else {
                 replyContent = mediaData;
                 mediaType = null;
             }
          } else if (typeof mediaData !== 'string') {
             replyContent = JSON.stringify(data, null, 2);
             mediaType = null;
          }
      } else {
          // Standard Text Handling
          if (data.choices && data.choices.length > 0 && data.choices[0].message) {
             replyContent = data.choices[0].message.content;
          } else if (data.output_text) {
             replyContent = data.output_text.replace(/\\n/g, '\n').replace(/<br\s*\/?>/gi, '\n\n');
          } else if (data.message) {
             replyContent = data.message;
          } else if (typeof data === 'string') {
             replyContent = data;
          } else {
             replyContent = JSON.stringify(data, null, 2);
          }
      }

      setMessages(prev => [...prev, { role: 'assistant', content: replyContent, mediaType, mediaData }]);
    } catch (error) {
      console.error("Chat error:", error);
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: `**Error:** Failed to connect to the server. Make sure the Node.js backend is running and configured correctly. \n\nDetails: ${error.message}` 
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="app-container">
      <header className="header">
        <h1>
          <Sparkles className="icon-gradient" size={24} style={{color: '#a78bfa'}} /> 
          ChatAI
        </h1>
        <div className="mode-tabs">
          <button className={`mode-tab ${appMode === 'text' ? 'active' : ''}`} onClick={() => handleModeChange('text')}>Text</button>
          <button className={`mode-tab ${appMode === 'image' ? 'active' : ''}`} onClick={() => handleModeChange('image')}>Image</button>
          <button className={`mode-tab ${appMode === 'audio' ? 'active' : ''}`} onClick={() => handleModeChange('audio')}>Audio</button>
        </div>
        <div className="model-selector">
          <select 
            value={selectedModel} 
            onChange={(e) => setSelectedModel(e.target.value)}
            className="model-dropdown"
          >
            {(appMode === 'image' ? imageModels : appMode === 'audio' ? audioModels : textModels).map(model => (
              <option key={model} value={model}>{model}</option>
            ))}
          </select>
        </div>
      </header>

      <main className="chat-container">
        {messages.length === 0 ? (
          <div className="empty-state">
            <Bot size={64} className="empty-state-icon" />
            <h2>How can I help you today?</h2>
            <p>Send a message to start the conversation.</p>
          </div>
        ) : (
          messages.map((msg, index) => (
            <div key={index} className={`message-wrapper ${msg.role}`}>
              <div className={`message ${msg.role}`}>
                {msg.mediaType === 'image' && msg.mediaData && msg.mediaData.startsWith('data:') ? (
                  <img src={msg.mediaData} alt="Generated" style={{maxWidth: '100%', borderRadius: '8px'}} />
                ) : msg.mediaType === 'image' && msg.mediaData && msg.mediaData.startsWith('http') ? (
                  <img src={msg.mediaData} alt="Generated" style={{maxWidth: '100%', borderRadius: '8px'}} />
                ) : msg.mediaType === 'audio' && msg.mediaData && (msg.mediaData.startsWith('data:') || msg.mediaData.startsWith('http')) ? (
                  <audio controls src={msg.mediaData} style={{width: '100%'}} />
                ) : (
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                )}
              </div>
            </div>
          ))
        )}
        
        {isLoading && (
          <div className="message-wrapper assistant">
            <div className="typing-indicator">
              <div className="dot"></div>
              <div className="dot"></div>
              <div className="dot"></div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </main>

      <div className="input-container">
        <div className="input-wrapper">
          <input
            type="text"
            className="chat-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
               if (e.key === 'Enter') handleSend(e);
            }}
            placeholder={appMode === 'image' ? "Describe the image to generate..." : appMode === 'audio' ? "Type text to synthesize..." : "Message ChatAI..."}
            disabled={isLoading}
          />
          <button 
            type="button" 
            className={`mic-btn ${isRecording ? 'recording' : ''}`} 
            onClick={isRecording ? stopRecording : startRecording}
            title="Dictate with Microphone"
            disabled={isLoading && !isRecording}
          >
            {isRecording ? <Square size={18} /> : <Mic size={18} />}
          </button>
          <button 
            type="button" 
            className="send-btn" 
            onClick={(e) => handleSend(e)}
            disabled={!input.trim() || isLoading}
            title="Send"
          >
            <Send size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default App;
