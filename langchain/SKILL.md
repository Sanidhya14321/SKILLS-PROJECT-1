---
name: langchain
description: >
  Builds production-grade LangChain pipelines, chains, RAG systems, document loaders,
  vector stores, retrievers, output parsers, and memory modules for any LLM-powered feature.
  Trigger this skill whenever the user says "build a chain", "use LangChain", "set up RAG",
  "load and embed documents", "build a retriever", "parse LLM output", "add conversation memory",
  "build a Q&A system over documents", "summarize documents with LangChain", "use LCEL",
  "LangChain Expression Language", or any request to build structured LLM pipelines.
  Feeds into langgraph (for stateful multi-step agents), ml-integrator (for AI services),
  and mcp-creator (for tool exposure). Always use this skill for LangChain-specific patterns.
---

# LangChain Skill

Generates complete, production-ready **LangChain pipelines** using LCEL (LangChain Expression Language).
Covers chains, RAG, document processing, memory, output parsing, and tool-augmented LLMs.

---

## Step 1: Identify the Pipeline Pattern

| Pattern | Use Case | Core Components |
|---|---|---|
| **Simple Chain** | Prompt → LLM → Output | `PromptTemplate | llm | OutputParser` |
| **RAG Pipeline** | Q&A over documents | `Retriever | PromptTemplate | llm` |
| **Conversational RAG** | Chat with memory over docs | RAG + `ConversationBufferMemory` |
| **Document Processing** | Load, split, embed, store | `DocumentLoader | TextSplitter | Embeddings | VectorStore` |
| **Structured Output** | Extract JSON from text | `llm.with_structured_output(schema)` |
| **Tool-Augmented LLM** | LLM that calls functions | `llm.bind_tools(tools)` |
| **Map-Reduce** | Summarize large documents | `map_chain | reduce_chain` |
| **Router Chain** | Route to specialized chains | `RunnableRouter` |

---

## Step 2: Project Structure

```
ai/
  chains/
    __init__.py
    rag_chain.py          # Retrieval-Augmented Generation
    summary_chain.py      # Map-reduce summarization
    extraction_chain.py   # Structured data extraction
    router_chain.py       # Multi-chain routing
  loaders/
    __init__.py
    pdf_loader.py
    web_loader.py
    db_loader.py
  retrievers/
    __init__.py
    hybrid_retriever.py   # Semantic + keyword search
  memory/
    __init__.py
    conversation_memory.py
  parsers/
    __init__.py
    json_parser.py
    pydantic_parser.py
  config.py               # LLM, embeddings, vector store setup
  utils.py                # Callbacks, tracing, helpers
```

---

## Step 3: Core Configuration

```python
# ai/config.py
from langchain_anthropic import ChatAnthropic
from langchain_openai import OpenAIEmbeddings, ChatOpenAI
from langchain_postgres import PGVector
from langchain.globals import set_llm_cache
from langchain_community.cache import RedisCache
from app.core.config import settings
import redis

# Primary LLM — Claude (preferred)
def get_llm(temperature: float = 0.0, streaming: bool = False):
    return ChatAnthropic(
        model="claude-sonnet-4-20250514",
        temperature=temperature,
        streaming=streaming,
        anthropic_api_key=settings.ANTHROPIC_API_KEY,
        max_tokens=4096,
    )

# Fast/cheap LLM for simple tasks
def get_fast_llm():
    return ChatAnthropic(
        model="claude-haiku-4-5",
        temperature=0.0,
        anthropic_api_key=settings.ANTHROPIC_API_KEY,
    )

# Embeddings
def get_embeddings():
    return OpenAIEmbeddings(
        model="text-embedding-3-small",
        openai_api_key=settings.OPENAI_API_KEY,
    )

# Vector Store (pgvector — reuses existing Postgres)
def get_vector_store(collection: str = "documents"):
    return PGVector(
        embeddings=get_embeddings(),
        collection_name=collection,
        connection=settings.DATABASE_URL,
        use_jsonb=True,
    )

# Cache LLM responses in Redis
redis_client = redis.Redis.from_url(settings.REDIS_URL)
set_llm_cache(RedisCache(redis_client, ttl=3600))
```

---

## Step 4: Document Processing Pipeline

```python
# ai/loaders/document_pipeline.py
from langchain_community.document_loaders import (
    PyPDFLoader, WebBaseLoader, UnstructuredMarkdownLoader
)
from langchain.text_splitter import RecursiveCharacterTextSplitter
from langchain_core.documents import Document
from ai.config import get_vector_store, get_embeddings

# Universal document ingestion pipeline
async def ingest_documents(
    source: str,              # file path, URL, or raw text
    source_type: str,         # "pdf" | "web" | "text" | "markdown"
    collection: str = "documents",
    metadata: dict = None,
) -> int:
    """Load, split, embed, and store documents. Returns chunk count."""

    # 1. Load
    loaders = {
        "pdf": lambda: PyPDFLoader(source),
        "web": lambda: WebBaseLoader(source),
        "markdown": lambda: UnstructuredMarkdownLoader(source),
        "text": lambda: None,  # handled below
    }

    if source_type == "text":
        docs = [Document(page_content=source, metadata=metadata or {})]
    else:
        loader = loaders[source_type]()
        docs = loader.load()

    # 2. Split
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=200,
        separators=["\n\n", "\n", ". ", " ", ""],
        add_start_index=True,
    )
    chunks = splitter.split_documents(docs)

    # Add metadata to all chunks
    for chunk in chunks:
        chunk.metadata.update(metadata or {})
        chunk.metadata["source_type"] = source_type

    # 3. Embed + Store
    vector_store = get_vector_store(collection)
    await vector_store.aadd_documents(chunks)

    return len(chunks)
```

---

## Step 5: RAG Chain (LCEL)

```python
# ai/chains/rag_chain.py
from langchain_core.runnables import RunnablePassthrough, RunnableParallel
from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder
from langchain.memory import ConversationBufferWindowMemory
from ai.config import get_llm, get_vector_store

RAG_SYSTEM_PROMPT = """You are a helpful assistant with access to a knowledge base.
Answer the user's question based ONLY on the retrieved context below.
If the answer is not in the context, say "I don't have information about that."
Be concise, accurate, and cite the source document when possible.

Context:
{context}"""

def build_rag_chain(collection: str = "documents", k: int = 5):
    """Build a RAG chain using LCEL — composable and streamable."""

    vector_store = get_vector_store(collection)
    retriever = vector_store.as_retriever(
        search_type="mmr",                  # Max Marginal Relevance — diverse results
        search_kwargs={"k": k, "fetch_k": 20}
    )

    prompt = ChatPromptTemplate.from_messages([
        ("system", RAG_SYSTEM_PROMPT),
        MessagesPlaceholder("chat_history"),
        ("human", "{question}"),
    ])

    llm = get_llm(streaming=True)

    def format_docs(docs):
        return "\n\n---\n\n".join(
            f"[Source: {doc.metadata.get('source', 'unknown')}]\n{doc.page_content}"
            for doc in docs
        )

    # LCEL chain: retrieve → format → prompt → llm → parse
    rag_chain = (
        RunnableParallel({
            "context": retriever | format_docs,
            "question": RunnablePassthrough(),
            "chat_history": RunnablePassthrough(),
        })
        | prompt
        | llm
        | StrOutputParser()
    )

    return rag_chain

# With conversation memory
def build_conversational_rag_chain(collection: str = "documents"):
    memory = ConversationBufferWindowMemory(
        k=5,
        return_messages=True,
        output_key="answer",
        input_key="question",
    )
    chain = build_rag_chain(collection)

    async def chat(question: str, session_id: str) -> str:
        history = memory.load_memory_variables({})["chat_history"]
        response = ""
        async for chunk in chain.astream({
            "question": question,
            "chat_history": history,
        }):
            response += chunk
            yield chunk  # stream to client
        memory.save_context({"question": question}, {"answer": response})

    return chat
```

---

## Step 6: Structured Output Extraction

```python
# ai/chains/extraction_chain.py
from pydantic import BaseModel, Field
from langchain_core.prompts import ChatPromptTemplate
from ai.config import get_llm

class ContactInfo(BaseModel):
    """Structured contact extracted from text."""
    name: str = Field(description="Full name of the person")
    email: str | None = Field(description="Email address", default=None)
    phone: str | None = Field(description="Phone number", default=None)
    company: str | None = Field(description="Company name", default=None)

def build_extraction_chain(schema: type[BaseModel]):
    """Extract structured data from any text using LLM."""
    llm = get_llm()
    structured_llm = llm.with_structured_output(schema)

    prompt = ChatPromptTemplate.from_messages([
        ("system", "Extract the requested information from the text. Be precise."),
        ("human", "Text to extract from:\n\n{text}"),
    ])

    return prompt | structured_llm

# Usage:
# chain = build_extraction_chain(ContactInfo)
# result: ContactInfo = await chain.ainvoke({"text": raw_text})
```

---

## Step 7: Map-Reduce Summarization

```python
# ai/chains/summary_chain.py
from langchain.chains.combine_documents import create_stuff_documents_chain
from langchain.chains import MapReduceDocumentsChain, ReduceDocumentsChain
from langchain_text_splitters import CharacterTextSplitter
from langchain_core.prompts import ChatPromptTemplate
from ai.config import get_llm, get_fast_llm

def build_summary_chain():
    fast_llm = get_fast_llm()    # cheap model for map step
    smart_llm = get_llm()        # smart model for reduce step

    # Map: summarize each chunk
    map_prompt = ChatPromptTemplate.from_template(
        "Summarize the following text concisely:\n\n{context}"
    )
    map_chain = map_prompt | fast_llm

    # Reduce: combine summaries
    reduce_prompt = ChatPromptTemplate.from_template(
        "Combine these summaries into one coherent final summary:\n\n{context}"
    )
    reduce_chain = reduce_prompt | smart_llm

    return MapReduceDocumentsChain(
        llm_chain=map_chain,
        reduce_documents_chain=ReduceDocumentsChain(
            combine_documents_chain=create_stuff_documents_chain(smart_llm, reduce_prompt),
            collapse_documents_chain=create_stuff_documents_chain(smart_llm, reduce_prompt),
            token_max=4000,
        ),
        document_variable_name="context",
        return_intermediate_steps=False,
    )
```

---

## Step 8: LangSmith Tracing (Observability)

```python
# ai/config.py — add to config setup
import os
os.environ["LANGCHAIN_TRACING_V2"] = "true"
os.environ["LANGCHAIN_PROJECT"] = settings.APP_NAME
os.environ["LANGCHAIN_API_KEY"] = settings.LANGSMITH_API_KEY

# Every chain call is now auto-traced in LangSmith dashboard
# Access at: https://smith.langchain.com
```

---

## Step 9: FastAPI Integration

```python
# routes/ai.py — expose chains via streaming API
from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from ai.chains.rag_chain import build_rag_chain

router = APIRouter(prefix="/api/v1/ai")
rag = build_rag_chain()

@router.post("/chat")
async def chat(body: ChatRequest, current_user=Depends(get_current_user)):
    async def stream():
        async for chunk in rag.astream({
            "question": body.message,
            "chat_history": body.history,
        }):
            yield f"data: {chunk}\n\n"
        yield "data: [DONE]\n\n"

    return StreamingResponse(stream(), media_type="text/event-stream")

@router.post("/ingest")
async def ingest(body: IngestRequest, bg: BackgroundTasks, _=Depends(require_admin)):
    bg.add_task(ingest_documents, body.source, body.source_type, body.collection)
    return {"status": "ingestion_started"}
```

---

## Handoff

```
## LangChain Handoff
- **Patterns implemented**: [RAG / Extraction / Summarization / Routing / ...]
- **LLM**: Claude Sonnet (primary) + Haiku (map/cheap tasks)
- **Embeddings**: text-embedding-3-small → pgvector
- **Vector store**: PGVector (collection: [name])
- **Memory**: ConversationBufferWindowMemory (k=5)
- **Tracing**: LangSmith ✅ (project: [name])
- **Caching**: Redis response cache (TTL 1hr)
- **Next steps**:
  - langgraph → wrap chains in stateful agent workflows
  - agent-manager → register chains as callable agent tools
  - app-integration → wire streaming endpoints to frontend SSE
```
