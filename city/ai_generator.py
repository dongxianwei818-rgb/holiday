"""AI 场景生成模块（规则 + 关键词理解）"""

import random
from typing import List, Tuple

from city.buildings import BUILDING_TYPES, STYLE_MODES

Placement = Tuple[str, int, int]  # key, grid_x, grid_y

PRESET_MIN_BUILDINGS = 7

STYLE_PRESETS = {
    "绿色城市": ["solar", "wind", "park", "park", "hospital", "ai_center", "bus_station"],
    "科技城市": ["ai_center", "data_center", "bus_station", "solar", "wind", "hospital", "park"],
    "未来校园": [
        "smart_classroom", "library", "coding_lab", "playground", "club_center",
        "art_hall", "canteen",
    ],
    "梦幻校园": [
        "smart_classroom", "library", "coding_lab", "club_center",
        "playground", "art_hall", "canteen", "dream_dorm",
    ],
    "宇宙太空": [
        "rocket_pad", "space_station", "mars_base", "satellite",
        "observatory", "moon_port", "rocket_pad",
    ],
    "梦幻科幻": [
        "hologram_tower", "teleport_gate", "crystal_garden", "neon_plaza",
        "dream_lab", "starship_port", "quantum_core",
    ],
    "生态森林": [
        "forest_park", "bamboo_grove", "wildlife_home", "waterfall",
        "river_lake", "flower_meadow", "forest_park",
    ],
    "山海田园": [
        "snow_mountain", "river_lake", "sunny_beach", "waterfall",
        "flower_meadow", "forest_park", "bamboo_grove",
    ],
}

# 每个建筑可匹配的关键词（用于从全库挑选）
BUILDING_HINTS: dict[str, tuple[str, ...]] = {
    "ai_center": ("ai", "人工智能", "智能中心", "机器人", "科技大脑"),
    "solar": ("太阳能", "光伏", "阳光", "绿色能源"),
    "bus_station": ("公交", "无人车", "交通站", "车站"),
    "hospital": ("医院", "医疗", "健康", "救护"),
    "park": ("公园", "生态", "绿化", "树木", "花园", "环保"),
    "wind": ("风", "风力", "风电", "涡轮"),
    "data_center": ("数据", "云计算", "服务器", "存储", "机房"),
    "smart_classroom": ("教室", "课堂", "教学", "智慧教室", "上课"),
    "library": ("图书馆", "阅读", "书本", "自习"),
    "coding_lab": ("编程", "代码", "实验室", "创客", "程序"),
    "club_center": ("社团", "活动", "俱乐部", "聚会"),
    "playground": ("操场", "运动", "体育", "足球", "跑步"),
    "art_hall": ("艺术", "美术", "音乐", "梦工厂", "创作"),
    "canteen": ("食堂", "餐厅", "吃饭", "美食"),
    "dream_dorm": ("宿舍", "住宿", "寝室", "休息"),
    "rocket_pad": ("火箭", "发射", "航天", "升空"),
    "space_station": ("空间站", "轨道", "太空站"),
    "mars_base": ("火星", "红色星球", "外星基地"),
    "satellite": ("卫星", "通讯", "信号", "联络"),
    "observatory": ("天文", "望远镜", "观星", "宇宙观测"),
    "moon_port": ("月球", "登月", "月港"),
    "hologram_tower": ("全息", "投影", "虚拟"),
    "teleport_gate": ("传送", "传送门", "瞬移"),
    "crystal_garden": ("水晶", "宝石", "闪耀花园"),
    "neon_plaza": ("霓虹", "广场", "灯光秀", "夜市"),
    "dream_lab": ("梦境", "幻想", "梦境实验"),
    "starship_port": ("星舰", "舰队", "星际港口"),
    "quantum_core": ("量子", "核心", "粒子", "量子计算"),
    "forest_park": ("森林", "树林", "参天", "氧吧"),
    "flower_meadow": ("花海", "草原", "鲜花", "田野"),
    "river_lake": ("江河", "湖泊", "河流", "湖水", "溪流"),
    "waterfall": ("瀑布", "峡谷", "飞流", "水帘"),
    "bamboo_grove": ("竹林", "幽径", "竹韵", "清幽"),
    "wildlife_home": ("动物", "鹿", "生态", "栖息", "野生动物"),
    "snow_mountain": ("雪山", "峰顶", "雪域", "高山"),
    "sunny_beach": ("沙滩", "海滩", "海滨", "阳光", "海岸"),
}

CATEGORY_HINTS: dict[str, tuple[str, ...]] = {
    "smart": ("智慧城市", "智能城市", "未来城市", "城市", "低碳", "科技城市", "绿色城市"),
    "campus": ("校园", "学校", "大学", "中学", "小学", "暑假", "学习", "实践", "教育"),
    "space": ("太空", "宇宙", "星际", "航天", "银河", "行星"),
    "fantasy": ("科幻", "梦幻", "魔法", "未来感", "赛博", "霓虹科幻"),
    "nature": ("大自然", "自然", "生态", "绿色", "山水", "田园", "户外", "野趣"),
}


def get_mode_for_style(style: str) -> str:
    return STYLE_MODES.get(style, "city")


def _match_style(text: str) -> str | None:
    t = text.strip().lower()
    if not t:
        return None
    if "未来校园" in text:
        return "未来校园"
    if "梦幻校园" in text or any(k in t for k in ("梦幻校园", "梦想校园", "童话校园")):
        return "梦幻校园"
    if any(k in t for k in ("校园", "学校", "暑假", "学习", "实践", "社团", "操场", "宿舍")):
        return "梦幻校园"
    if "山海田园" in text or "山海自然" in text:
        return "山海田园"
    if "生态森林" in text or any(k in text for k in ("大自然", "森林公园", "湿地", "竹林", "动物家园")):
        return "生态森林"
    if any(k in t for k in ("太空", "宇宙", "火星", "月球", "火箭", "卫星", "星际", "航天")):
        return "宇宙太空"
    if any(k in t for k in ("梦幻", "科幻", "魔法", "水晶", "传送", "全息", "霓虹", "量子", "星舰")):
        return "梦幻科幻"
    if any(k in t for k in ("绿色", "低碳", "环保", "绿色城市")):
        return "绿色城市"
    if any(k in t for k in ("科技", "智能", "ai", "数据", "未来")):
        return "科技城市"
    for name in STYLE_PRESETS:
        if name in text:
            return name
    return None


def _score_buildings(text: str) -> dict[str, int]:
    t = text.lower()
    scores = {key: 0 for key in BUILDING_TYPES}

    for key, hints in BUILDING_HINTS.items():
        for hint in hints:
            if hint in text or hint in t:
                scores[key] += 3

    for cat, hints in CATEGORY_HINTS.items():
        cat_hit = any(h in text or h in t for h in hints)
        if cat_hit:
            for key, bt in BUILDING_TYPES.items():
                if bt.category == cat:
                    scores[key] += 1

    style = _match_style(text)
    if style:
        for key in STYLE_PRESETS.get(style, []):
            scores[key] += 4

    return scores


def _mode_from_keys(keys: List[str], style: str) -> str:
    campus = sum(1 for k in keys if BUILDING_TYPES[k].category == "campus")
    if campus >= max(2, len(keys) // 2):
        return "campus"
    return get_mode_for_style(style)


def _style_label(text: str, keys: List[str]) -> str:
    matched = _match_style(text)
    if matched:
        return matched
    cats = {BUILDING_TYPES[k].category for k in keys}
    if len(cats) > 1:
        return "混搭未来场景"
    cat_names = {
        "smart": "智慧城市",
        "campus": "梦幻校园",
        "space": "宇宙太空",
        "fantasy": "梦幻科幻",
        "nature": "大自然",
    }
    only = next(iter(cats))
    return cat_names.get(only, "未来场景")


def _ensure_min_buildings(keys: List[str], style: str, min_count: int = PRESET_MIN_BUILDINGS) -> List[str]:
    """将预设建筑列表补足到至少 min_count 个"""
    result = list(keys)
    preset = STYLE_PRESETS.get(style, [])

    for key in preset:
        if len(result) >= min_count:
            break
        if key not in result:
            result.append(key)

    if len(result) < min_count:
        cats = {BUILDING_TYPES[k].category for k in preset if k in BUILDING_TYPES}
        pool = [k for k, bt in BUILDING_TYPES.items() if bt.category in cats and k not in result]
        random.shuffle(pool)
        for key in pool:
            if len(result) >= min_count:
                break
            result.append(key)

    random.shuffle(result)
    return result[:max(min_count, len(result))] if len(result) >= min_count else result


def _select_buildings(text: str, min_count: int = PRESET_MIN_BUILDINGS, max_count: int = 10) -> Tuple[List[str], str]:
    scores = _score_buildings(text)
    style = _match_style(text) or random.choice(list(STYLE_PRESETS))

    ranked = sorted(scores.keys(), key=lambda k: (-scores[k], random.random()))
    selected: List[str] = []
    for key in ranked:
        if scores[key] <= 0:
            break
        if key not in selected:
            selected.append(key)
        if len(selected) >= max_count:
            break

    if len(selected) < min_count:
        for key in STYLE_PRESETS[style]:
            if key not in selected:
                selected.append(key)
            if len(selected) >= min_count:
                break

    if len(selected) < min_count:
        pool = [k for k in BUILDING_TYPES if k not in selected]
        random.shuffle(pool)
        for key in pool:
            selected.append(key)
            if len(selected) >= min_count:
                break

    random.shuffle(selected)
    label = _style_label(text, selected)
    return selected[:max_count], label


def _free_grid_positions(count: int, cols: int = 8, rows: int = 6) -> List[Tuple[int, int]]:
    slots = [(x, y) for y in range(rows) for x in range(cols)]
    random.shuffle(slots)
    return slots[:count]


def generate_from_text(
    text: str,
    *,
    use_full_pool: bool = True,
    force_style: str | None = None,
) -> Tuple[str, List[Placement], str]:
    """根据自然语言生成布局，返回 (风格名, 放置列表, 模式)"""
    if force_style and force_style in STYLE_PRESETS:
        style = force_style
        keys = _ensure_min_buildings(STYLE_PRESETS[style][:], style)
        random.shuffle(keys)
        mode = get_mode_for_style(style)
    elif use_full_pool:
        keys, style = _select_buildings(text)
        mode = _mode_from_keys(keys, style)
    else:
        style = _match_style(text) or random.choice(list(STYLE_PRESETS))
        keys = _ensure_min_buildings(STYLE_PRESETS[style][:], style)
        random.shuffle(keys)
        mode = get_mode_for_style(style)

    positions = _free_grid_positions(len(keys))
    placements = [(k, gx, gy) for k, (gx, gy) in zip(keys, positions)]
    return style, placements, mode


def generate_from_style(style: str) -> List[Placement]:
    _, placements, _ = generate_from_text(style, use_full_pool=False)
    return placements
