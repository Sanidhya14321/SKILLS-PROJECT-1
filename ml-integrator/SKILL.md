---
name: ml-integrator
description: >
  Integrates machine learning capabilities into web applications — including LLM-powered features,
  embeddings, vector search, classification, recommendation engines, and ML model serving.
  Trigger this skill when the user says "add AI to the app", "integrate an LLM", "add smart search",
  "build a recommendation system", "use embeddings", "add a chatbot", "classify content",
  "predict user behavior", "add semantic search", "integrate OpenAI/Anthropic/Hugging Face",
  or any request involving AI/ML features inside a product. Works with backend-crm for data
  pipelines, mcp-creator for AI tool exposure, and app-integration for wiring into the frontend.
---

# ML Integrator Skill

Adds production-grade AI/ML capabilities to web applications.
Focuses on **practical, shipping-ready** integrations — not research experiments.

---

## Step 1: Identify ML Use Case

Classify the request into one of these patterns:

| Pattern | Examples | Primary Tools |
|---|---|---|
| **LLM Chat / Copilot** | Chatbot, AI assistant, code helper | Anthropic API, OpenAI API |
| **Semantic Search** | "Find similar items", smart search | Embeddings + pgvector/Pinecone |
| **Content Generation** | Auto-write, summarization, translation | LLM API with structured prompts |
| **Classification** | Sentiment, spam, intent, category | Fine-tuned model or zero-shot LLM |
| **Recommendation** | "You might like", related items | Collaborative filtering or embeddings |
| **Extraction** | Parse receipts, extract entities, OCR | LLM with structured output / vision |
| **Prediction** | Churn, conversion likelihood, demand | sklearn / XGBoost via API |
| **Image/Audio** | Object detection, transcription, generation | Replicate, Hugging Face Inference |

---

## Step 2: Model Selection

Default recommendations (choose based on cost, latency, accuracy tradeoffs):

```
LLM Chat/Generation:   claude-sonnet-4-20250514 (preferred) | gpt-4o-mini
Fast/cheap LLM:        claude-haiku-4-5 | gpt-4o-mini
Embeddings:            text-embedding-3-small (OpenAI) | voyage-3-lite (Anthropic)
Image generation:      SDXL via Replicate | DALL-E 3
Image analysis:        claude-sonnet vision | gpt-4o vision
Audio transcription:   Whisper v3 (OpenAI)
Code generation:       claude-sonnet | GitHub Copilot API
Vector DB:             pgvector (if already on Postgres) | Pinecone | Weaviate
```

---

## Step 3: Integration Patterns

### 3a. LLM Chat Feature

```python
# backend/app/services/ai_service.py
import anthropic
from app.core.config import settings

client = anthropic.Anthropic(api_key=settings.ANTHROPIC_API_KEY)

async def chat_completion(
    messages: list[dict],
    system_prompt: str,
    max_tokens: int = 1024,
    stream: bool = True,
) -> str:
    """Call LLM with full conversation history."""
    response = client.messages.create(
        model="claude-sonnet-4-20250514",
        max_tokens=max_tokens,
        system=system_prompt,
        messages=messages,
        stream=stream,
    )
    # Handle streaming SSE response → forward to frontend
    return response
```

Frontend SSE consumption:
```typescript
const response = await fetch('/api/v1/ai/chat', {
  method: 'POST',
  body: JSON.stringify({ messages, context }),
  headers: { 'Content-Type': 'application/json' },
});
const reader = response.body!.getReader();
// Stream tokens into UI with ReadableStream
```

### 3b. Semantic Search with Embeddings

```python
# backend/app/services/search_service.py
from openai import OpenAI

client = OpenAI()

async def embed_text(text: str) -> list[float]:
    response = client.embeddings.create(
        input=text,
        model="text-embedding-3-small"
    )
    return response.data[0].embedding

# PostgreSQL with pgvector
async def semantic_search(query: str, limit: int = 10):
    query_embedding = await embed_text(query)
    results = await db.execute("""
        SELECT id, title, content,
               1 - (embedding <=> $1::vector) AS similarity
        FROM documents
        ORDER BY embedding <=> $1::vector
        LIMIT $2
    """, [query_embedding, limit])
    return results
```

Database setup:
```sql
CREATE EXTENSION IF NOT EXISTS vector;
ALTER TABLE documents ADD COLUMN embedding vector(1536);
CREATE INDEX ON documents USING ivfflat (embedding vector_cosine_ops)
  WITH (lists = 100);
```

### 3c. Structured Output / Extraction

```python
import anthropic
import json

async def extract_structured(text: str, schema: dict) -> dict:
    """Extract structured data from unstructured text."""
    response = client.messages.create(
        model="claude-sonnet-4-20250514",
        max_tokens=1024,
        messages=[{
            "role": "user",
            "content": f"""Extract the following information from the text below.
Return ONLY valid JSON matching this schema: {json.dumps(schema)}

Text: {text}"""
        }]
    )
    return json.loads(response.content[0].text)
```

### 3d. RAG (Retrieval-Augmented Generation)

```python
async def rag_answer(question: str, user_id: str) -> str:
    # 1. Retrieve relevant context via semantic search
    contexts = await semantic_search(question, limit=5)
    context_text = "\n---\n".join([c.content for c in contexts])

    # 2. Generate answer grounded in context
    response = client.messages.create(
        model="claude-sonnet-4-20250514",
        max_tokens=1024,
        system=f"""You are a helpful assistant. Answer questions based ONLY on the provided context.
If the answer isn't in the context, say so.

Context:
{context_text}""",
        messages=[{"role": "user", "content": question}]
    )
    return response.content[0].text
```

---

## Step 4: Frontend AI Components

### Chat UI Component
```tsx
// components/AIChatPanel.tsx
const AIChatPanel = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [streaming, setStreaming] = useState(false);

  const sendMessage = async (content: string) => {
    setMessages(prev => [...prev, { role: 'user', content }]);
    setStreaming(true);
    // Stream response from /api/v1/ai/chat SSE endpoint
    // Append tokens to last assistant message
    setStreaming(false);
  };

  return (
    <div className="chat-panel">
      <MessageList messages={messages} streaming={streaming} />
      <ChatInput onSend={sendMessage} disabled={streaming} />
    </div>
  );
};
```

### Smart Search Component
```tsx
const SmartSearch = ({ onResults }) => {
  const [query, setQuery] = useState('');
  const { data } = useQuery(['search', query], () =>
    api.post('/api/v1/search/semantic', { query, limit: 10 }),
    { enabled: query.length > 2 }
  );
  // Debounce + render results
};
```

---

## Step 5: ML Infrastructure

### Background Embedding Jobs
```python
# workers/embedding_worker.py
# Run with Celery or ARQ
async def embed_new_documents(document_ids: list[str]):
    """Called when new content is created — embeds asynchronously."""
    for doc_id in document_ids:
        doc = await db.get_document(doc_id)
        embedding = await embed_text(doc.content)
        await db.update_document_embedding(doc_id, embedding)
```

### Model Caching & Cost Controls
- Cache LLM responses for identical inputs (Redis, TTL = 1 hour).
- Set per-user daily token budgets (track in `ai_usage` table).
- Implement request queuing under high load.
- Log all LLM calls with cost estimate to `ai_audit_log`.

---

## Step 6: Output Checklist

- [ ] `services/ai_service.py` — LLM client wrapper with retry + error handling
- [ ] `services/search_service.py` — Embedding + vector search
- [ ] `routes/ai.py` — Streaming and non-streaming endpoints
- [ ] `workers/embedding_worker.py` — Background embedding job
- [ ] `migrations/` — pgvector extension + embedding columns
- [ ] `components/AIChatPanel.tsx` — Frontend chat UI
- [ ] `components/SmartSearch.tsx` — Frontend semantic search UI
- [ ] `.env.example` — All AI API keys documented

---

## Handoff

```
## ML Integration Handoff
- **Use cases implemented**: [list]
- **Models used**: [list with providers]
- **Vector DB**: [pgvector / Pinecone / Weaviate]
- **Streaming**: [✅ / ❌]
- **Background jobs**: [✅ / ❌]
- **Cost controls**: Token budget per user, response caching
- **Next steps**:
  - app-integration → wire AI endpoints into frontend
  - mcp-creator → expose AI features as MCP tools
  - unit-integration-tester → test AI service with mocked LLM
```
