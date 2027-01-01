# CloudSiege — UML and architecture

Design reference for the tasks in [ROADMAP.md](../ROADMAP.md). Diagrams use Mermaid and render on GitHub.

## 1. System overview

The React SPA talks to FastAPI over `/api`. FastAPI hands a `MatchConfig` to a background runner, which drives the match engine. The engine, world, tools and agents are plain Python objects — no real cloud, no paid APIs. Only the optional LLM agents call out, to a local Ollama server. All output lands in `runs/<match_id>/`.

```mermaid
flowchart TB
    subgraph UI["frontend/ — React + TypeScript SPA (Vite)"]
        pages["pages/<br/>Setup · Replay · Report · History"]
        comps["components/<br/>ResourceCard · LogTable · StepControls<br/>StatTile · AttackPath · WinBanner · NavBar"]
        apits["lib/api.ts<br/>fetch wrappers + sample mode"]
        pages --> comps
        pages --> apits
    end

    subgraph API["api/ — FastAPI"]
        routes["main.py<br/>maps · matches · report · stats"]
        runner["runner.py<br/>background thread + status"]
        routes --> runner
    end

    subgraph SIM["Python simulation — no network, no real cloud"]
        engine["engine/<br/>match.py · log.py · scoring.py · report.py"]
        world["world/<br/>map_hotel.json · state.py · rules.py"]
        red["red/<br/>tools.py · scripted.py · llm_agent.py"]
        blue["blue/<br/>tools.py · scripted.py · llm_agent.py"]
        llm["llm/<br/>client.py · prompts.py"]
        core["core/<br/>models.py · interfaces.py"]
        engine --> world
        engine --> red
        engine --> blue
        red --> world
        blue --> world
        world --> core
        red -.-> llm
        blue -.-> llm
    end

    disk[("runs/<match_id>/<br/>match.json · report.json · llm_trace.jsonl")]
    samples[/"samples/<br/>sample_match.json · sample_report.json"/]
    ollama["Ollama<br/>localhost:11434"]

    apits -->|"HTTP /api (Vite proxy :8000)"| routes
    runner --> engine
    engine --> disk
    routes --> disk
    samples -.->|"VITE_USE_SAMPLE=true"| apits
    llm -->|"HTTP"| ollama
```

## 2. Domain model — `core/models.py`

The JSON contract shared by the engine, the API and `frontend/src/types.ts`. `?` marks an optional field.

```mermaid
classDiagram
    direction LR

    class Side {
        <<enumeration>>
        red
        blue
    }
    class Result {
        <<enumeration>>
        success
        fail
        blocked
    }
    class NodeStatus {
        <<enumeration>>
        seen
        hit
        patched
    }
    class BluePolicy {
        <<enumeration>>
        passive
        reactive
        prepared
    }
    class AgentKind {
        <<enumeration>>
        scripted
        ollama
    }
    class Action {
        +int turn
        +Side who
        +str action
        +str? target
        +Result result
        +datetime time
        +str? node
        +NodeStatus? status
        +str note
    }
    class ToolCall {
        +str tool
        +str? target
        +str reason
    }
    class ToolResult {
        +Result result
        +str note
        +str? node
        +NodeStatus? status
        +list~Action~ logs
    }
    class MatchConfig {
        +str map
        +int turn_limit
        +AgentKind red_agent
        +AgentKind blue_agent
        +BluePolicy blue_policy
        +int seed
    }
    class MatchLog {
        +str match_id
        +str map
        +MatchConfig config
        +list~Action~ steps
        +Side? winner
        +str? ended_reason
        +datetime created_at
    }
    class AttackPathStep {
        +int step
        +str tool
        +str target
        +str? operator
        +str? pattern
        +str note
    }
    class FixItem {
        +str resource
        +str tool
        +str pattern
        +str fix
    }
    class Report {
        +str match_id
        +str map
        +Side winner
        +str? ended_reason
        +int total_steps
        +int? first_detection_step
        +int fixes_in_time
        +list~AttackPathStep~ attack_path
        +list~FixItem~ fix_list
        +datetime created_at
    }

    MatchLog *-- MatchConfig : config
    MatchLog o-- Action : steps
    MatchLog ..> Side : winner
    Report o-- AttackPathStep : attack_path
    Report o-- FixItem : fix_list
    Report ..> Side : winner
    Action ..> Side
    Action ..> Result
    Action ..> NodeStatus
    ToolResult ..> Result
    ToolResult o-- Action : logs
    MatchConfig ..> AgentKind
    MatchConfig ..> BluePolicy
```

## 3. World and map — `world/`

`map_hotel.json` is parsed into a `MapDefinition` (validated references between resources). Each match gets a fresh `WorldState` copied from it: the mutable cloud plus what Red has discovered and stolen so far. Blue's `read_logs` walks `history` from `log_cursor`.

```mermaid
classDiagram
    class ResourceType {
        <<enumeration>>
        bucket
        account
        role
        secret
        database
    }
    class Hole {
        +str resource
        +str tool
        +str pattern
        +str fix
    }
    class ResourceState {
        +str id
        +ResourceType type
        +bool logged
        +bool public
        +list~str~ leaked_keys
        +bool mfa
        +str? role
        +list~str~ permissions
        +list~str~ least_privilege
        +bool restricted
        +list~str~ readable_by
        +str? requires
    }
    class MapDefinition {
        +str id
        +str title
        +str description
        +list~ResourceState~ resources
        +list~Hole~ holes
        +check_references()
    }
    class WorldState {
        +str map_id
        +dict~ResourceState~ resources
        +list~Hole~ holes
        +list~str~ discovered
        +list~str~ keys
        +list~str~ sessions
        +list~str~ secrets
        +list~str~ breached
        +list~Action~ history
        +int log_cursor
        +resource(id) ResourceState
        +of_type(type) list~ResourceState~
    }

    MapDefinition "1" o-- "*" ResourceState : resources
    MapDefinition "1" o-- "*" Hole : holes
    WorldState "1" o-- "*" ResourceState : resources
    WorldState "1" o-- "*" Hole : holes
    WorldState ..> Action : history
    ResourceState ..> ResourceType
    MapDefinition ..> ResourceType
```

## 4. Engine, agents, LLM and API — runtime classes

`MatchEngine` owns one match. Each side is an `Agent` that turns what it can see into a `ToolCall`. Scripted bots are rule-based; LLM agents build a prompt through `llm/prompts.py`, call an `LLMClient`, validate the JSON reply with pydantic and append both sides of every exchange to the trace file. `MatchRunner` runs one engine per background thread and tracks its status.

```mermaid
classDiagram
    class Agent {
        <<interface>>
        +str name
        +choose(view) ToolCall
    }
    class LLMClient {
        <<interface>>
        +complete(system, prompt) str
    }
    class ScriptedRed
    class ScriptedBlue {
        +BluePolicy policy
    }
    class RedLLMAgent
    class BlueLLMAgent
    class OllamaClient {
        +str model
        +str host
        +float temperature
        +int max_tokens
        +complete(system, prompt) str
    }
    class TraceWriter {
        +Path path
        +write(turn, side, kind, prompt, reply)
    }
    class MatchEngine {
        +str match_id
        +MatchConfig config
        +WorldState state
        +Agent red
        +Agent blue
        +MatchLog log
        +run() MatchLog
        +write_report() Report
    }
    class MatchRunner {
        +start(config) str
        +status(match_id) str
    }
    class Api {
        +get_maps() list
        +create_match(config) str
        +get_matches() list
        +get_status(match_id) str
        +get_match(match_id) MatchLog
        +get_report(match_id) Report
        +get_stats() dict
    }

    Agent <|.. ScriptedRed
    Agent <|.. ScriptedBlue
    Agent <|.. RedLLMAgent
    Agent <|.. BlueLLMAgent
    RedLLMAgent --> LLMClient
    BlueLLMAgent --> LLMClient
    LLMClient <|.. OllamaClient
    RedLLMAgent --> TraceWriter
    BlueLLMAgent --> TraceWriter
    MatchEngine o-- Agent : red, blue
    MatchEngine o-- WorldState
    MatchEngine ..> Report : scoring.py
    MatchRunner --> MatchEngine : runs in a thread
    Api --> MatchRunner
    Api ..> MatchLog
    Api ..> Report
```

## 5. Sequence — start a match, poll it, open it

```mermaid
sequenceDiagram
    autonumber
    actor U as User
    participant UI as SetupPage
    participant API as FastAPI
    participant R as MatchRunner
    participant E as MatchEngine

    U->>UI: pick map, agents, policy, press Start
    UI->>API: POST /api/matches
    API->>R: start(MatchConfig)
    R->>E: run() in a background thread
    R-->>API: match_id
    API-->>UI: 201 match_id

    loop every 1 second
        UI->>API: GET /api/matches/id/status
        API-->>UI: running
    end

    E-->>R: MatchLog and report.json
    R->>R: status = done
    UI->>API: GET /api/matches/id/status
    API-->>UI: done
    UI->>UI: navigate to /replay/id

    UI->>API: GET /api/matches/id
    API-->>UI: MatchLog
    UI->>API: GET /api/matches/id/report
    API-->>UI: Report
```

## 6. Sequence — the engine loop in the background thread

```mermaid
sequenceDiagram
    autonumber
    participant R as MatchRunner
    participant E as MatchEngine
    participant A as Agent
    participant S as tools + WorldState
    participant D as runs/match_id/

    R->>E: run()
    loop 3 prep turns
        E->>A: Blue choose(view)
        A-->>E: ToolCall
        E->>S: apply Blue tool
        S-->>E: ToolResult
        E->>D: write match.json
    end
    loop turn 1 to turn_limit
        E->>A: Red choose(view)
        A-->>E: ToolCall
        E->>S: apply Red tool
        S-->>E: ToolResult
        E->>D: write match.json
        E->>A: Blue choose(view)
        A-->>E: ToolCall
        E->>S: apply Blue tool
        S-->>E: ToolResult
        E->>D: write match.json
        Note right of E: breach, path closed or caps reached ends the loop
    end
    E->>D: write report.json
    E-->>R: MatchLog
```

## 7. Sequence — one LLM decision with validation and retry

```mermaid
sequenceDiagram
    autonumber
    participant E as MatchEngine
    participant A as LLMAgent
    participant P as llm/prompts.py
    participant C as OllamaClient
    participant O as Ollama :11434
    participant T as llm_trace.jsonl

    E->>A: choose(view)
    A->>P: build prompt
    P-->>A: system + user prompt
    A->>C: complete(system, prompt)
    C->>O: chat(model, temp 0.2, short reply)
    O-->>C: raw reply
    C-->>A: raw reply
    A->>T: append prompt + reply
    alt valid JSON, ToolCall schema
        A-->>E: ToolCall(tool, target, reason)
    else invalid reply
        A->>C: retry once with the error
        C->>O: chat(...)
        O-->>C: raw reply
        A->>T: append retry prompt + reply
        alt retry valid
            A-->>E: ToolCall(tool, target, reason)
        else still invalid
            A-->>E: ToolCall(pass, invalid output)
        end
    end
```

## 8. State — match lifecycle and win conditions

```mermaid
stateDiagram-v2
    direction TB
    [*] --> BluePrep
    BluePrep : Blue only - 3 prep turns, Red cannot act
    BluePrep --> RedTurn : prep done
    RedTurn : Red acts - choose, apply tool, log Action, write match.json
    BlueTurn : Blue acts - choose, apply tool, log Action, write match.json
    RedTurn --> RedWon : guest-db breached
    RedTurn --> BlueTurn : no breach and path still open
    BlueTurn --> BlueWon : path closed - booking-role restricted, or MFA on with no Red session
    BlueTurn --> BlueWon : turn cap or total step cap reached
    BlueTurn --> RedTurn : both still open
    RedWon --> [*]
    BlueWon --> [*]
    note right of BlueWon
        On any finish the engine writes report.json:
        first_detection_step, fixes_in_time,
        attack_path, fix_list
    end note
```

## 9. Frontend map — routes, pages, components, lib

```mermaid
flowchart LR
    subgraph routes["Routes (react-router)"]
        rhistory["/history (default)"]
        rsetup["/setup"]
        rreplay["/replay/:id"]
        rreport["/report/:id"]
    end

    subgraph pages["pages/"]
        HistoryPage
        SetupPage
        ReplayPage
        ReportPage
    end

    subgraph components["components/"]
        NavBar
        ResourceCard
        LogTable
        StepControls
        WinBanner
        StatTile
        AttackPath
    end

    subgraph lib["lib/"]
        api["api.ts<br/>getMaps · createMatch · getStatus<br/>getMatch · getReport · getHistory · getStats"]
        replaylib["replay.ts<br/>deriveNodeStatus(steps, upTo)"]
        types["types.ts<br/>mirrors core/models.py"]
    end

    samples[/"samples/sample_match.json<br/>samples/sample_report.json"/]

    rhistory --> HistoryPage
    rsetup --> SetupPage
    rreplay --> ReplayPage
    rreport --> ReportPage

    HistoryPage --> NavBar
    SetupPage --> NavBar
    ReplayPage --> NavBar
    ReportPage --> NavBar

    ReplayPage --> ResourceCard
    ReplayPage --> LogTable
    ReplayPage --> StepControls
    ReplayPage --> WinBanner
    ReplayPage --> replaylib
    ReportPage --> WinBanner
    ReportPage --> StatTile
    ReportPage --> AttackPath

    HistoryPage --> api
    SetupPage --> api
    ReplayPage --> api
    ReportPage --> api
    api --> types
    api -.->|"VITE_USE_SAMPLE=true"| samples
```

Card status on the Replay page is derived by replaying `steps[0..upTo]`:

| Last event on a resource | Card status |
| --- | --- |
| nothing yet | normal |
| `scan` hit it (seen) | scanned |
| `find_secrets`, `use_credentials` or `exploit_misconfig` hit it (hit) | compromised |
| `restrict_permissions` or `enable_mfa` hit it (patched) | fixed |
