# AI provider setup

Career Copilot uses an OpenAI-compatible Responses API wrapper on the server.
Local Ollama is the default, so no paid API key is required.

## Local configuration

Install Ollama, pull the model, and configure:

```powershell
ollama pull qwen3:8b
```

```env
AI_PROVIDER=ollama
OLLAMA_BASE_URL=http://127.0.0.1:11434/v1
OLLAMA_MODEL=qwen3:8b
```

To use OpenAI instead:

```env
AI_PROVIDER=openai
OPENAI_API_KEY=your_key_here
OPENAI_MODEL=gpt-5.6
```

Never prefix `OPENAI_API_KEY` with `VITE_`; that would expose it to the browser.

## Run

```bash
npm install
npm run dev
```

## Checks

```bash
npx tsc --noEmit
npm run build
```

The AI integration uses Structured Outputs for job-offer analysis, resume
composition, and cover-letter composition. Other AI modules use the same
server-only Responses API wrapper.
