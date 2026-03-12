---
name: langgraph
description: >
  Builds stateful, multi-step, multi-agent AI workflows using LangGraph's graph-based execution engine.
  Trigger this skill when the user says "build an agent", "multi-step AI workflow", "agent with tools",
  "ReAct agent", "plan and execute", "human-in-the-loop AI", "agentic pipeline", "agent with memory",
  "conditional AI workflow", "agent that loops until done", "build a supervisor agent",
  "multi-agent system", "agent orchestration with LangGraph", "stateful AI", or any request
  for AI that needs to reason, decide, use tools, loop, branch, or involve multiple agents.
  Consumes langchain (for chains/tools), feeds into agent-manager (for orchestration),
  and mcp-creator (for tool exposure). Always use this skill for agent graph construction.
---

# LangGraph Skill

Generates production-grade **stateful agent graphs** using LangGraph.
For simple chains, use `langchain` skill. For agents that loop, branch, use tools, or involve
multiple specialized sub-agents, use this skill.

---

## Step 1: Identify the Graph Pattern

| Pattern | When to use | Key features |
|---|---|---|
| **ReAct Agent** | Single agent with tools, iterative reasoning | Tool calling loop, scratchpad |
| **Plan-and-Execute** | Break complex task into steps first | Planner → Executor separation |
| **Supervisor** | Route tasks to specialized sub-agents | Central router, multiple workers |
| **Parallel Agents** | Independent subtasks run simultaneously | `Send()` API for fan-out |
| **Human-in-the-Loop** | Pause for human approval/input | `interrupt_before` checkpoints |
| **Reflection Agent** | Generate → critique → revise loop | Self-improvement cycle |
| **RAG Agent** | Decide when/how to retrieve adaptively | Conditional retrieval routing |

---

## Step 2: Project Structure

```
agents/
  __init__.py
  graphs/
    __init__.py
    react_agent.py          # Single ReAct agent
    supervisor.py           # Supervisor → sub-agent routing
    rag_agent.py            # Adaptive RAG with routing
    plan_execute.py         # Plan-and-execute workflow
  nodes/
    __init__.py
    tool_executor.py        # Tool execution node
    planner.py              # Planning node
    reviewer.py             # Quality review node
    human_feedback.py       # Human-in-the-loop node
  state/
    __init__.py
    agent_state.py          # TypedDict state definitions
  tools/
    __init__.py
    search_tools.py         # Semantic search tools
    crm_tools.py            # CRM CRUD tools
    web_tools.py            # Web browsing tools
  checkpointers/
    postgres_checkpointer.py # Persistent state in Postgres
  config.py
```

---

## Step 3: State Definition (Always First)

State is the foundation — define it before any nodes or edges.

```python
# agents/state/agent_state.py
from typing import Annotated, TypedDict, Sequence
from langchain_core.messages import BaseMessage, HumanMessage, AIMessage
from langgraph.graph.message import add_messages

class AgentState(TypedDict):
    """Core state passed between all graph nodes."""
    messages: Annotated[list[BaseMessage], add_messages]  # Full message history
    task: str                        # Original user task
    plan: list[str]                  # Steps planned (plan-execute pattern)
    current_step: int                # Which step we're on
    tool_results: list[dict]         # Accumulated tool outputs
    final_answer: str | None         # Set when complete
    error: str | None                # Set on unrecoverable error
    human_feedback: str | None       # Set after HITL pause
    iteration_count: int             # Guard against infinite loops
    metadata: dict                   # Arbitrary pass-through context

# Per-sub-agent state for supervisor pattern
class WorkerState(TypedDict):
    messages: Annotated[list[BaseMessage], add_messages]
    worker_name: str
    subtask: str
    result: str | None
```

---

## Step 4: ReAct Agent (Single Agent with Tools)

```python
# agents/graphs/react_agent.py
from langgraph.graph import StateGraph, END
from langgraph.prebuilt import ToolNode, tools_condition
from langchain_anthropic import ChatAnthropic
from agents.state.agent_state import AgentState
from agents.tools import get_all_tools
from ai.config import get_llm
import json

MAX_ITERATIONS = 15  # Hard cap against infinite loops

def build_react_agent(tools: list = None, system_prompt: str = None):
    tools = tools or get_all_tools()
    llm = get_llm().bind_tools(tools)

    system = system_prompt or """You are a helpful AI assistant with access to tools.
Use tools to gather information and complete tasks. Think step by step.
When you have enough information, provide a clear final answer."""

    # ── Nodes ──────────────────────────────────────────────────────────────
    def call_model(state: AgentState) -> AgentState:
        """LLM decides: respond directly OR call a tool."""
        if state["iteration_count"] >= MAX_ITERATIONS:
            return {**state, "final_answer": "Max iterations reached. Partial result: " + 
                    (state["messages"][-1].content if state["messages"] else "No result")}

        messages = [{"role": "system", "content": system}] + state["messages"]
        response = llm.invoke(messages)

        return {
            **state,
            "messages": [response],
            "iteration_count": state["iteration_count"] + 1,
        }

    def check_iteration_limit(state: AgentState) -> str:
        """Route: done | tool_calls | max_iterations."""
        if state.get("final_answer"):
            return "done"
        last_msg = state["messages"][-1]
        if hasattr(last_msg, "tool_calls") and last_msg.tool_calls:
            return "tools"
        return "done"

    tool_node = ToolNode(tools)

    # ── Graph ───────────────────────────────────────────────────────────────
    graph = StateGraph(AgentState)
    graph.add_node("agent", call_model)
    graph.add_node("tools", tool_node)

    graph.set_entry_point("agent")
    graph.add_conditional_edges("agent", check_iteration_limit, {
        "tools": "tools",
        "done": END,
    })
    graph.add_edge("tools", "agent")  # After tool call → back to agent

    return graph.compile()
```

---

## Step 5: Supervisor Agent (Multi-Agent Routing)

```python
# agents/graphs/supervisor.py
from langgraph.graph import StateGraph, END
from langchain_core.messages import HumanMessage
from agents.state.agent_state import AgentState
from ai.config import get_llm
import json

WORKERS = ["researcher", "writer", "analyst", "coder"]

SUPERVISOR_PROMPT = f"""You are a supervisor coordinating specialized workers: {WORKERS}.
Given the conversation and task, decide which worker should act next, or output FINISH if complete.
Workers: researcher (web/DB search), writer (content creation), analyst (data analysis), coder (code generation).
Respond with JSON: {{"next": "<worker_name or FINISH>", "subtask": "<specific instruction>"}}"""

def build_supervisor_graph(worker_agents: dict):
    llm = get_llm()

    def supervisor_node(state: AgentState) -> AgentState:
        """Central router — decides which worker acts next."""
        messages = state["messages"]
        response = llm.invoke([
            {"role": "system", "content": SUPERVISOR_PROMPT},
            *messages,
        ])
        try:
            decision = json.loads(response.content)
        except json.JSONDecodeError:
            decision = {"next": "FINISH", "subtask": ""}

        return {**state, "messages": [response], "_next_worker": decision["next"],
                "_subtask": decision.get("subtask", "")}

    def route_to_worker(state: AgentState) -> str:
        return state.get("_next_worker", "FINISH")

    graph = StateGraph(AgentState)
    graph.add_node("supervisor", supervisor_node)

    for name, agent in worker_agents.items():
        def make_worker_node(ag):
            def worker_node(state: AgentState) -> AgentState:
                result = ag.invoke({"messages": state["messages"], "task": state.get("_subtask", "")})
                return {**state, "messages": result["messages"]}
            return worker_node
        graph.add_node(name, make_worker_node(agent))
        graph.add_edge(name, "supervisor")  # Always report back to supervisor

    graph.set_entry_point("supervisor")
    graph.add_conditional_edges("supervisor", route_to_worker,
                                {**{w: w for w in worker_agents}, "FINISH": END})

    return graph.compile()
```

---

## Step 6: Human-in-the-Loop

```python
# agents/graphs/hitl_agent.py
from langgraph.graph import StateGraph, END
from langgraph.checkpoint.postgres.aio import AsyncPostgresSaver

async def build_hitl_agent(db_url: str):
    """Agent that pauses for human review before taking irreversible actions."""

    checkpointer = AsyncPostgresSaver.from_conn_string(db_url)
    await checkpointer.setup()  # Creates checkpoint tables

    graph = StateGraph(AgentState)
    graph.add_node("analyze", analyze_node)
    graph.add_node("await_human", human_feedback_node)  # Pause point
    graph.add_node("execute", execute_node)

    graph.set_entry_point("analyze")
    graph.add_edge("analyze", "await_human")
    graph.add_edge("await_human", "execute")
    graph.add_edge("execute", END)

    return graph.compile(
        checkpointer=checkpointer,
        interrupt_before=["execute"],  # Pause BEFORE executing irreversible action
    )

# Usage — resume after human approves
async def resume_agent(thread_id: str, human_input: str, agent):
    config = {"configurable": {"thread_id": thread_id}}
    # Update state with human feedback
    await agent.aupdate_state(config, {"human_feedback": human_input})
    # Resume from where it paused
    async for event in agent.astream(None, config):
        yield event
```

---

## Step 7: Persistent State with Postgres Checkpointer

```python
# agents/checkpointers/postgres_checkpointer.py
from langgraph.checkpoint.postgres.aio import AsyncPostgresSaver
from app.core.config import settings

async def get_checkpointer():
    """Persistent checkpointer — survives server restarts."""
    saver = AsyncPostgresSaver.from_conn_string(settings.DATABASE_URL)
    await saver.setup()
    return saver

# All agent graphs should use this for production:
# graph.compile(checkpointer=await get_checkpointer())

# Thread = one conversation / task session
# config = {"configurable": {"thread_id": session_id}}
```

---

## Step 8: FastAPI Streaming Endpoint

```python
# routes/agents.py
from fastapi import APIRouter
from fastapi.responses import StreamingResponse
from agents.graphs.react_agent import build_react_agent
import json

router = APIRouter(prefix="/api/v1/agents")
agent = build_react_agent()

@router.post("/run")
async def run_agent(body: AgentRunRequest, current_user=Depends(get_current_user)):
    config = {"configurable": {"thread_id": body.session_id or str(uuid4())}}

    async def event_stream():
        async for event in agent.astream_events(
            {"messages": [HumanMessage(content=body.task)], "task": body.task,
             "iteration_count": 0, "tool_results": [], "final_answer": None,
             "error": None, "human_feedback": None, "metadata": body.metadata or {}},
            config=config,
            version="v2",
        ):
            kind = event["event"]
            if kind == "on_chat_model_stream":
                chunk = event["data"]["chunk"].content
                if chunk:
                    yield f"data: {json.dumps({'type': 'token', 'content': chunk})}\n\n"
            elif kind == "on_tool_start":
                yield f"data: {json.dumps({'type': 'tool_start', 'tool': event['name']})}\n\n"
            elif kind == "on_tool_end":
                yield f"data: {json.dumps({'type': 'tool_end', 'tool': event['name']})}\n\n"
        yield "data: [DONE]\n\n"

    return StreamingResponse(event_stream(), media_type="text/event-stream")

@router.post("/resume/{thread_id}")
async def resume_agent_endpoint(thread_id: str, body: ResumeRequest):
    """Resume a HITL-paused agent after human provides feedback."""
    # ... resume logic
```

---

## Step 9: Tool Definitions

```python
# agents/tools/crm_tools.py
from langchain_core.tools import tool
from pydantic import BaseModel, Field

class SearchCRMInput(BaseModel):
    query: str = Field(description="Search query for CRM contacts, deals, or leads")
    entity_type: str = Field(description="Type: 'contacts' | 'deals' | 'leads'")
    limit: int = Field(default=5, description="Max results to return")

@tool("search_crm", args_schema=SearchCRMInput)
async def search_crm(query: str, entity_type: str, limit: int = 5) -> str:
    """Search CRM records by semantic similarity. Use for finding contacts, deals, or leads."""
    results = await crm_service.semantic_search(query, entity_type, limit)
    return json.dumps(results, indent=2)

@tool
async def create_crm_contact(name: str, email: str, company: str = None) -> str:
    """Create a new contact in the CRM. Use when user wants to add someone."""
    contact = await crm_service.create_contact({"name": name, "email": email, "company": company})
    return f"Contact created: {contact['id']}"
```

---

## Handoff

```
## LangGraph Handoff
- **Graph patterns**: [ReAct / Supervisor / HITL / Plan-Execute / Reflection]
- **Nodes**: [list all node names and purpose]
- **Tools bound**: [list tools the agent can call]
- **Checkpointer**: AsyncPostgresSaver (thread persistence ✅)
- **HITL**: [✅ with interrupt_before=[...] / ❌]
- **Max iterations**: 15 (loop guard)
- **Streaming**: SSE via astream_events() ✅
- **Next steps**:
  - agent-manager → register this graph + manage thread lifecycle
  - app-integration → connect frontend to /api/v1/agents/run SSE endpoint
  - unit-integration-tester → test graph nodes in isolation + full graph integration
```
