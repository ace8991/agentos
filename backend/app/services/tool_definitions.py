"""
Tool definitions in Anthropic format + OpenAI-compatible format.
These are the tools the model can call during the agentic loop.
"""
from __future__ import annotations

# ── Anthropic format ──────────────────────────────────────────────────────────

TOOLS_ANTHROPIC: list[dict] = [
    {
        "name": "bash_tool",
        "description": (
            "Execute a shell command on the local Windows PC via PowerShell or CMD. "
            "Use for: running scripts, git operations, npm/pip installs, file system ops, "
            "getting system info, listing large files, checking processes."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "command":    {"type": "string",  "description": "The PowerShell or CMD command to run"},
                "shell":      {"type": "string",  "description": "Shell to use: powershell (default) or cmd"},
                "timeout_ms": {"type": "integer", "description": "Timeout in ms (default 30000, max 120000)"},
                "cwd":        {"type": "string",  "description": "Working directory (optional)"},
            },
            "required": ["command"],
        },
    },
    {
        "name": "str_replace_editor",
        "description": (
            "View, create, or edit files. "
            "command=view: read file contents. "
            "command=str_replace: replace old_str with new_str in the file. "
            "command=create: create or overwrite a file with file_text. "
            "Always view a file before str_replace to confirm the exact string to replace."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "command":   {"type": "string", "enum": ["view", "str_replace", "create"], "description": "Action to perform"},
                "path":      {"type": "string", "description": "Full Windows path to the file"},
                "old_str":   {"type": "string", "description": "Exact string to replace (required for str_replace)"},
                "new_str":   {"type": "string", "description": "Replacement string (required for str_replace)"},
                "file_text": {"type": "string", "description": "Full file content (required for create)"},
            },
            "required": ["command", "path"],
        },
    },
    {
        "name": "list_directory",
        "description": "List files and folders in a directory. Use before reading files to confirm they exist.",
        "input_schema": {
            "type": "object",
            "properties": {
                "path":  {"type": "string",  "description": "Directory path to list"},
                "depth": {"type": "integer", "description": "Recursion depth (default 1, max 3)"},
            },
            "required": ["path"],
        },
    },
    {
        "name": "web_search",
        "description": "Search the web for current information. Use for: latest docs, prices, news, any info not in training data.",
        "input_schema": {
            "type": "object",
            "properties": {
                "query":       {"type": "string",  "description": "Search query"},
                "max_results": {"type": "integer", "description": "Number of results (default 5)"},
            },
            "required": ["query"],
        },
    },
    {
        "name": "system_info",
        "description": "Get real system information: CPU usage, RAM, disk space, OS version, running processes.",
        "input_schema": {
            "type": "object",
            "properties": {},
        },
    },
    {
        "name": "fetch_url",
        "description": (
            "Open a specific web page and extract its readable text. "
            "Use when you already know the URL (docs page, article, API reference) "
            "instead of searching."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "url": {"type": "string", "description": "Absolute URL to read"},
                "max_chars": {"type": "integer", "description": "Truncate the extracted text (default 8000)"},
            },
            "required": ["url"],
        },
    },
    {
        "name": "read_document",
        "description": (
            "Read a local document and return its text content: PDF, DOCX, XLSX/CSV, "
            "Markdown, JSON or plain text. Use for files the user attached or files on disk."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "path": {"type": "string", "description": "Full path to the document"},
                "max_chars": {"type": "integer", "description": "Truncate the extracted text (default 20000)"},
            },
            "required": ["path"],
        },
    },
    {
        "name": "run_code",
        "description": (
            "Run a short Python or JavaScript snippet and return stdout/stderr. "
            "Use for calculations, data transformation, quick verification. "
            "The snippet runs in a temporary file and is deleted afterwards."
        ),
        "input_schema": {
            "type": "object",
            "properties": {
                "language": {"type": "string", "enum": ["python", "javascript"], "description": "Runtime to use"},
                "code": {"type": "string", "description": "Source code to execute"},
                "timeout_ms": {"type": "integer", "description": "Timeout in ms (default 30000, max 120000)"},
            },
            "required": ["language", "code"],
        },
    },
]

# ── Tools that need the local machine (server running on the user's PC) ───────
# The frontend mirrors this in src/lib/agent-tools.ts to show availability.

LOCAL_ONLY_TOOLS = {
    "bash_tool",
    "str_replace_editor",
    "list_directory",
    "system_info",
    "run_code",
    "read_document",
}

# ── Tools whose effects are irreversible — require explicit confirmation ──────

DESTRUCTIVE_TOOLS = {
    "bash_tool",
    "str_replace_editor",
}


def tools_for_runtime(is_local: bool, disabled: set[str] | None = None) -> list[dict]:
    """Anthropic-format tool list filtered for the current runtime.

    Local-only tools are dropped when the server is not running on the user's
    machine, so the model never calls a tool that cannot work.
    """
    disabled = disabled or set()
    return [
        t for t in TOOLS_ANTHROPIC
        if t["name"] not in disabled and (is_local or t["name"] not in LOCAL_ONLY_TOOLS)
    ]


def tools_for_runtime_openai(is_local: bool, disabled: set[str] | None = None) -> list[dict]:
    """OpenAI-format equivalent of tools_for_runtime."""
    return [
        {
            "type": "function",
            "function": {
                "name": t["name"],
                "description": t["description"],
                "parameters": t["input_schema"],
            },
        }
        for t in tools_for_runtime(is_local, disabled)
    ]

# ── OpenAI / compatible format (Qwen, DeepSeek, Mistral, Groq) ───────────────

TOOLS_OPENAI: list[dict] = [
    {
        "type": "function",
        "function": {
            "name": t["name"],
            "description": t["description"],
            "parameters": t["input_schema"],
        },
    }
    for t in TOOLS_ANTHROPIC
]

# ── Providers that support tool calling ──────────────────────────────────────

TOOL_CAPABLE_PROVIDERS = {
    "anthropic",
    "openai",
    "deepseek",
    "google",
    "mistral",
    "qwen",
    "groq",
}
