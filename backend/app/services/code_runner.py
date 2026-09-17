"""
Code runner — executes a short Python or JavaScript snippet and returns output.

The snippet is written to a temporary file, run with a timeout, and the file is
removed afterwards. This is a local-only tool: it requires the server to run on
the user's machine.
"""
from __future__ import annotations

import logging
import os
import subprocess
import sys
import tempfile

logger = logging.getLogger(__name__)

MAX_TIMEOUT_MS = 120_000
MAX_OUTPUT_CHARS = 20_000


def run_code(language: str, code: str, timeout_ms: int = 30_000) -> dict:
    """Run a snippet and return the tool-result dict shape."""
    lang = (language or "").strip().lower()
    if lang in ("py", "python", "python3"):
        suffix, cmd_head = ".py", [sys.executable]
    elif lang in ("js", "javascript", "node"):
        suffix, cmd_head = ".js", ["node"]
    else:
        return {"success": False, "stdout": "", "stderr": "", "exit_code": None,
                "description": f"Unsupported language: {language}"}

    timeout_s = max(1.0, min(int(timeout_ms or 30_000), MAX_TIMEOUT_MS) / 1000)
    path = None
    try:
        with tempfile.NamedTemporaryFile("w", suffix=suffix, delete=False, encoding="utf-8") as handle:
            handle.write(code)
            path = handle.name

        proc = subprocess.run(  # noqa: S603 — deliberate local execution tool
            [*cmd_head, path],
            capture_output=True,
            text=True,
            timeout=timeout_s,
            encoding="utf-8",
            errors="replace",
        )
        stdout = (proc.stdout or "")[:MAX_OUTPUT_CHARS]
        stderr = (proc.stderr or "")[:MAX_OUTPUT_CHARS]
        return {
            "success": proc.returncode == 0,
            "stdout": stdout,
            "stderr": stderr,
            "exit_code": proc.returncode,
            "description": f"{lang} snippet finished with exit code {proc.returncode}",
        }
    except FileNotFoundError:
        return {"success": False, "stdout": "", "stderr": "", "exit_code": None,
                "description": f"Runtime not installed for {lang}."}
    except subprocess.TimeoutExpired:
        return {"success": False, "stdout": "", "stderr": "", "exit_code": None,
                "description": f"Timed out after {timeout_s:.0f}s"}
    except Exception as exc:  # noqa: BLE001 — tool boundary
        logger.error("run_code(%s): %s", lang, exc)
        return {"success": False, "stdout": "", "stderr": "", "exit_code": None,
                "description": str(exc)}
    finally:
        if path:
            try:
                os.unlink(path)
            except OSError:
                pass
