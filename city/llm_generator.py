"""通过大语言模型分析用户描述并生成场景布局"""

from __future__ import annotations

import json
import os
import re
import urllib.error
import urllib.request
from typing import List, Tuple

from city.ai_generator import (
    Placement,
    _free_grid_positions,
    _mode_from_keys,
    _score_buildings,
    _style_label,
    generate_from_text,
)
from city.buildings import BUILDING_TYPES, STYLE_MODES

MIN_BUILDINGS = 7
MAX_BUILDINGS = 10


def is_llm_available() -> bool:
    return bool(os.environ.get("OPENAI_API_KEY") or os.environ.get("LLM_API_KEY"))


def _api_config() -> tuple[str, str, str] | None:
    api_key = os.environ.get("OPENAI_API_KEY") or os.environ.get("LLM_API_KEY")
    if not api_key:
        return None
    base_url = (
        os.environ.get("OPENAI_BASE_URL")
        or os.environ.get("LLM_BASE_URL")
        or "https://api.openai.com/v1"
    ).rstrip("/")
    model = os.environ.get("OPENAI_MODEL") or os.environ.get("LLM_MODEL") or "gpt-4o-mini"
    return api_key, base_url, model


def _building_catalog() -> str:
    lines: list[str] = []
    for key, bt in BUILDING_TYPES.items():
        lines.append(f"- {key}: {bt.name}（分类 {bt.category}）")
    return "\n".join(lines)


def _system_prompt() -> str:
    return f"""你是「AI未来科技规划师」的场景分析助手。根据用户的自然语言描述，从建筑库中挑选最合适的建筑组合。

可选建筑（key 必须完全一致）：
{_building_catalog()}

请只输出一个 JSON 对象，不要输出其它文字，格式如下：
{{
  "style": "场景风格名称，如：梦幻校园、科技城市、宇宙太空、生态森林、混搭未来场景",
  "mode": "city 或 campus（校园类场景用 campus，其余用 city）",
  "buildings": ["建筑key1", "建筑key2", ...]
}}

规则：
1. buildings 数组长度 7～10，key 必须来自上方列表，不要编造
2. 紧扣用户描述的主题、氛围与提到的设施
3. 用户提到校园/学校/学习时用 mode=campus，并多选 campus 分类建筑
4. 用户描述可混搭多个主题时，选 7～10 个最贴切的建筑，style 可写「混搭未来场景」
"""


def _extract_json(text: str) -> dict | None:
    text = text.strip()
    if not text:
        return None
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        pass
    match = re.search(r"\{[\s\S]*\}", text)
    if not match:
        return None
    try:
        return json.loads(match.group())
    except json.JSONDecodeError:
        return None


def _call_chat_api(system: str, user: str) -> str | None:
    cfg = _api_config()
    if not cfg:
        return None
    api_key, base_url, model = cfg
    url = f"{base_url}/chat/completions"
    body: dict = {
        "model": model,
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
        "temperature": 0.6,
    }
    if "openai.com" in base_url or os.environ.get("LLM_JSON_MODE", "1") == "1":
        body["response_format"] = {"type": "json_object"}

    data = json.dumps(body, ensure_ascii=False).encode("utf-8")
    req = urllib.request.Request(
        url,
        data=data,
        headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {api_key}",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=45) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
    except (urllib.error.URLError, urllib.error.HTTPError, TimeoutError, json.JSONDecodeError):
        return None

    try:
        return payload["choices"][0]["message"]["content"]
    except (KeyError, IndexError, TypeError):
        return None


def _normalize_buildings(keys: list) -> List[str]:
    seen: set[str] = set()
    result: List[str] = []
    for item in keys:
        if not isinstance(item, str):
            continue
        key = item.strip()
        if key in BUILDING_TYPES and key not in seen:
            seen.add(key)
            result.append(key)
    return result


def _supplement_buildings(selected: List[str], text: str) -> List[str]:
    if len(selected) >= MIN_BUILDINGS:
        return selected[:MAX_BUILDINGS]
    scores = _score_buildings(text)
    ranked = sorted(
        BUILDING_TYPES.keys(),
        key=lambda k: (-scores[k], k not in selected),
    )
    result = list(selected)
    for key in ranked:
        if key not in result:
            result.append(key)
        if len(result) >= MIN_BUILDINGS:
            break
    return result[:MAX_BUILDINGS]


def _resolve_mode(mode: str | None, keys: List[str], style: str) -> str:
    if mode == "campus":
        return "campus"
    if mode == "city":
        campus_count = sum(1 for k in keys if BUILDING_TYPES[k].category == "campus")
        if campus_count >= max(2, len(keys) // 2):
            return "campus"
        return "city"
    return _mode_from_keys(keys, style)


def analyze_with_llm(text: str) -> dict | None:
    """调用 LLM 分析文本，返回解析后的 dict 或 None"""
    content = _call_chat_api(_system_prompt(), f"用户描述：{text}")
    if not content:
        return None
    parsed = _extract_json(content)
    if not parsed or not isinstance(parsed.get("buildings"), list):
        return None
    buildings = _normalize_buildings(parsed["buildings"])
    if not buildings:
        return None
    buildings = _supplement_buildings(buildings, text)
    style = str(parsed.get("style") or "").strip() or _style_label(text, buildings)
    mode = _resolve_mode(parsed.get("mode"), buildings, style)
    return {"style": style, "mode": mode, "buildings": buildings}


def generate_from_llm(text: str) -> Tuple[str, List[Placement], str] | None:
    """LLM 分析并生成布局；失败返回 None"""
    analysis = analyze_with_llm(text)
    if not analysis:
        return None
    keys: List[str] = analysis["buildings"]
    style: str = analysis["style"]
    mode: str = analysis["mode"]
    if style in STYLE_MODES:
        mode = STYLE_MODES[style]
    positions = _free_grid_positions(len(keys))
    placements = [(k, gx, gy) for k, (gx, gy) in zip(keys, positions)]
    return style, placements, mode


def generate_with_llm_fallback(
    text: str,
    *,
    use_full_pool: bool = True,
    force_style: str | None = None,
    use_llm: bool = False,
) -> Tuple[str, List[Placement], str, str]:
    """生成场景；优先 LLM（仅 AI 自由生成时），失败则规则引擎。返回 (style, placements, mode, source)"""
    if use_llm and use_full_pool and not force_style:
        llm_result = generate_from_llm(text)
        if llm_result:
            style, placements, mode = llm_result
            return style, placements, mode, "llm"

    style, placements, mode = generate_from_text(
        text, use_full_pool=use_full_pool, force_style=force_style,
    )
    return style, placements, mode, "rules"
