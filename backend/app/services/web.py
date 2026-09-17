import logging
from typing import Optional
from app.services.runtime_config import get_runtime_value

logger = logging.getLogger(__name__)


def _client():
    from tavily import TavilyClient
    key = get_runtime_value("TAVILY_API_KEY")
    if not key:
        raise ValueError("TAVILY_API_KEY not set")
    return TavilyClient(api_key=key)


def web_search(query: str, max_results: int = 5) -> dict:
    try:
        r = _client().search(query=query, max_results=max_results, include_answer=True)
        results = [
            {"title": x.get("title",""), "url": x.get("url",""),
             "snippet": x.get("content","")[:400], "score": round(x.get("score",0),3)}
            for x in r.get("results", [])
        ]
        return {"success": True, "answer": r.get("answer",""), "results": results,
                "description": f"Found {len(results)} results for: {query}"}
    except Exception as e:
        logger.error(f"web_search: {e}")
        return {"success": False, "results": [], "description": str(e)}


def web_extract(url: str) -> dict:
    try:
        r = _client().extract(urls=[url])
        pages = r.get("results", [])
        if not pages:
            return {"success": False, "url": url, "content": "", "description": f"No content from {url}"}
        content = pages[0].get("raw_content", "")
        truncated = content[:5000] + ("..." if len(content) > 5000 else "")
        return {"success": True, "url": url, "content": truncated,
                "full_length": len(content), "description": f"Extracted {len(content)} chars"}
    except Exception as e:
        logger.error(f"web_extract: {e}")
        return {"success": False, "url": url, "content": "", "description": str(e)}


def web_qna(question: str) -> dict:
    try:
        answer = _client().qna_search(query=question)
        return {"success": True, "question": question, "answer": answer,
                "description": f"Answer: {str(answer)[:200]}"}
    except Exception as e:
        logger.error(f"web_qna: {e}")
        return {"success": False, "answer": "", "description": str(e)}


def web_crawl(url: str, instructions: Optional[str] = None) -> dict:
    try:
        kw = {"instructions": instructions} if instructions else {}
        r = _client().crawl(url, **kw)
        pages = r.get("results", [])
        summary = [{"url": p.get("url",""), "snippet": p.get("raw_content","")[:300]}
                   for p in pages[:6]]
        return {"success": True, "base_url": url, "pages_found": len(pages),
                "pages": summary, "description": f"Crawled {len(pages)} pages from {url}"}
    except Exception as e:
        logger.error(f"web_crawl: {e}")
        return {"success": False, "pages": [], "description": str(e)}


# ── Direct URL reading (no Tavily key required) ───────────────────────────────

_TAG_RE = None


def _strip_html(html: str) -> str:
    """Very small HTML → text conversion (no extra dependency)."""
    import re
    html = re.sub(r"(?is)<(script|style|noscript)[^>]*>.*?</\1>", " ", html)
    html = re.sub(r"(?is)<br\s*/?>|</p>|</div>|</li>|</h[1-6]>", "\n", html)
    text = re.sub(r"(?s)<[^>]+>", " ", html)
    import html as html_mod
    text = html_mod.unescape(text)
    text = re.sub(r"[ \t\x0b\f\r]+", " ", text)
    return re.sub(r"\n\s*\n\s*\n+", "\n\n", text).strip()


def fetch_url(url: str, max_chars: int = 8000) -> dict:
    """Fetch a page and return its readable text. Works without any API key."""
    import httpx
    if not url.lower().startswith(("http://", "https://")):
        return {"success": False, "url": url, "content": "",
                "description": "URL must start with http:// or https://"}
    try:
        with httpx.Client(follow_redirects=True, timeout=20.0) as client:
            resp = client.get(url, headers={"User-Agent": "AgentOS/1.0 (+agent tool)"})
            resp.raise_for_status()
            content_type = resp.headers.get("content-type", "")
            body = resp.text
        text = _strip_html(body) if "html" in content_type else body
        full_length = len(text)
        truncated = text[:max_chars] + ("\n…[truncated]" if full_length > max_chars else "")
        return {"success": True, "url": str(url), "content": truncated,
                "content_type": content_type, "full_length": full_length,
                "description": f"Fetched {url} ({full_length} chars)"}
    except Exception as e:
        logger.error(f"fetch_url({url}): {e}")
        return {"success": False, "url": url, "content": "", "description": str(e)}
