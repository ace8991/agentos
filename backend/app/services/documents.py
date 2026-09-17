"""
Document reader — turns a local file into plain text for the model.

Supports PDF, DOCX, XLSX, CSV, JSON, Markdown and plain text. Optional
dependencies (pypdf, python-docx, openpyxl) are imported lazily: when one is
missing the tool returns a clear message instead of crashing the agent loop.
"""
from __future__ import annotations

import csv
import io
import json
import logging
import os
from pathlib import Path

logger = logging.getLogger(__name__)

TEXT_SUFFIXES = {
    ".txt", ".md", ".markdown", ".rst", ".log", ".py", ".js", ".ts", ".tsx",
    ".jsx", ".json", ".yaml", ".yml", ".toml", ".ini", ".html", ".css", ".sql",
}


def _read_pdf(path: Path) -> str:
    try:
        from pypdf import PdfReader
    except ImportError:
        return "ERROR: PDF support requires the 'pypdf' package (pip install pypdf)."
    reader = PdfReader(str(path))
    pages = []
    for i, page in enumerate(reader.pages[:50], 1):
        pages.append(f"--- page {i} ---\n{page.extract_text() or ''}")
    return "\n\n".join(pages)


def _read_docx(path: Path) -> str:
    try:
        import docx  # python-docx
    except ImportError:
        return "ERROR: DOCX support requires the 'python-docx' package (pip install python-docx)."
    document = docx.Document(str(path))
    parts = [p.text for p in document.paragraphs if p.text.strip()]
    for table in document.tables:
        for row in table.rows:
            parts.append(" | ".join(cell.text.strip() for cell in row.cells))
    return "\n".join(parts)


def _read_xlsx(path: Path) -> str:
    try:
        import openpyxl
    except ImportError:
        return "ERROR: XLSX support requires the 'openpyxl' package (pip install openpyxl)."
    workbook = openpyxl.load_workbook(str(path), data_only=True, read_only=True)
    parts = []
    for sheet in workbook.worksheets:
        parts.append(f"--- sheet: {sheet.title} ---")
        for row in sheet.iter_rows(max_rows=500, values_only=True):
            parts.append(" | ".join("" if c is None else str(c) for c in row))
    return "\n".join(parts)


def _read_csv(path: Path) -> str:
    raw = path.read_text(encoding="utf-8", errors="replace")
    reader = csv.reader(io.StringIO(raw))
    return "\n".join(" | ".join(row) for _, row in zip(range(500), reader))


def read_document(path: str, max_chars: int = 20_000) -> dict:
    """Extract text from a document. Returns the tool-result dict shape."""
    try:
        target = Path(os.path.expanduser(path)).resolve()
        if not target.exists() or not target.is_file():
            return {"success": False, "path": str(target), "content": "",
                    "description": f"File not found: {target}"}

        suffix = target.suffix.lower()
        if suffix == ".pdf":
            text = _read_pdf(target)
        elif suffix in (".docx", ".docm"):
            text = _read_docx(target)
        elif suffix in (".xlsx", ".xlsm"):
            text = _read_xlsx(target)
        elif suffix == ".csv":
            text = _read_csv(target)
        elif suffix == ".json":
            text = json.dumps(json.loads(target.read_text(encoding="utf-8", errors="replace")), indent=2)
        elif suffix in TEXT_SUFFIXES or suffix == "":
            text = target.read_text(encoding="utf-8", errors="replace")
        else:
            return {"success": False, "path": str(target), "content": "",
                    "description": f"Unsupported file type: {suffix or 'unknown'}"}

        if text.startswith("ERROR:"):
            return {"success": False, "path": str(target), "content": "", "description": text}

        full_length = len(text)
        truncated = text[:max_chars] + ("\n…[truncated]" if full_length > max_chars else "")
        return {
            "success": True,
            "path": str(target),
            "content": truncated,
            "full_length": full_length,
            "description": f"Read {target.name} ({full_length} chars)",
        }
    except Exception as exc:  # noqa: BLE001 — tool boundary
        logger.error("read_document(%s): %s", path, exc)
        return {"success": False, "path": path, "content": "", "description": str(exc)}
