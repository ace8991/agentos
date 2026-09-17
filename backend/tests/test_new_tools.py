"""Tests for the new agent tools: runtime filtering, code runner, documents."""
from app.services.code_runner import run_code
from app.services.documents import read_document
from app.services.tool_definitions import (
    LOCAL_ONLY_TOOLS,
    TOOLS_ANTHROPIC,
    tools_for_runtime,
    tools_for_runtime_openai,
)


def _names(tools):
    return {t["name"] for t in tools}


def test_new_tools_declared():
    names = _names(TOOLS_ANTHROPIC)
    for tool in ("fetch_url", "read_document", "run_code"):
        assert tool in names


def test_local_tools_filtered_when_not_local():
    remote = _names(tools_for_runtime(False))
    assert not (remote & LOCAL_ONLY_TOOLS)
    assert "fetch_url" in remote
    local = _names(tools_for_runtime(True))
    assert LOCAL_ONLY_TOOLS <= local


def test_disabled_tools_are_dropped():
    assert "web_search" not in _names(tools_for_runtime(True, {"web_search"}))


def test_openai_format_matches_filter():
    tools = tools_for_runtime_openai(False)
    assert tools and all(t["type"] == "function" for t in tools)
    assert {t["function"]["name"] for t in tools} == _names(tools_for_runtime(False))


def test_run_code_python_stdout():
    result = run_code("python", "print(2 + 3)")
    assert result["success"] is True
    assert "5" in result["stdout"]


def test_run_code_rejects_unknown_language():
    assert run_code("ruby", "puts 1")["success"] is False


def test_read_document_text_file(tmp_path):
    target = tmp_path / "note.md"
    target.write_text("# Hello\nworld", encoding="utf-8")
    result = read_document(str(target))
    assert result["success"] is True
    assert "world" in result["content"]


def test_read_document_missing_file(tmp_path):
    assert read_document(str(tmp_path / "nope.txt"))["success"] is False
