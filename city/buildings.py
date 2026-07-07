"""建筑类型定义与绘制"""

from dataclasses import dataclass


@dataclass
class BuildingType:
    key: str
    name: str
    color: str
    glow: str
    energy: int
    traffic: int
    environment: int
    category: str = "smart"
    icon: str = "▣"
    width: int = 64
    height: int = 64


BUILDING_TYPES = {
    # 智慧城市
    "ai_center": BuildingType("ai_center", "AI中心", "#5c6bc0", "#7986cb", -8, 12, 5, "smart", "🤖"),
    "solar": BuildingType("solar", "太阳能站", "#ffb300", "#ffd54f", 18, -2, 8, "smart", "☀"),
    "bus_station": BuildingType("bus_station", "无人公交站", "#26a69a", "#4db6ac", -4, -10, 3, "smart", "🚌"),
    "hospital": BuildingType("hospital", "智能医院", "#ef5350", "#ff8a80", -6, 8, 12, "smart", "🏥"),
    "park": BuildingType("park", "生态公园", "#66bb6a", "#a5d6a7", 2, -5, 18, "smart", "🌳"),
    "wind": BuildingType("wind", "风力发电机", "#42a5f5", "#90caf9", 15, 0, 10, "smart", "💨"),
    "data_center": BuildingType("data_center", "数据中心", "#7e57c2", "#b39ddb", -12, 15, -3, "smart", "💾"),
    # 梦幻校园
    "smart_classroom": BuildingType("smart_classroom", "智慧教室", "#42a5f5", "#90caf9", 15, 2, 3, "campus", "📚"),
    "library": BuildingType("library", "未来图书馆", "#8d6e63", "#bcaaa4", 20, 0, 5, "campus", "📖"),
    "coding_lab": BuildingType("coding_lab", "编程实验室", "#7e57c2", "#b39ddb", 18, 8, 0, "campus", "💻"),
    "club_center": BuildingType("club_center", "社团中心", "#ff7043", "#ffab91", 5, 20, 2, "campus", "🎭"),
    "playground": BuildingType("playground", "科创操场", "#66bb6a", "#a5d6a7", 8, 15, 12, "campus", "⚽"),
    "art_hall": BuildingType("art_hall", "艺术梦工厂", "#ec407a", "#f48fb1", 10, 12, 5, "campus", "🎨"),
    "canteen": BuildingType("canteen", "智能食堂", "#ffa726", "#ffcc80", 0, 10, 0, "campus", "🍱"),
    "dream_dorm": BuildingType("dream_dorm", "梦想宿舍", "#ab47bc", "#ce93d8", 6, 8, 8, "campus", "🏠"),
    # 宇宙太空
    "rocket_pad": BuildingType("rocket_pad", "火箭发射台", "#cfd8dc", "#90caf9", -10, 20, 2, "space", "🚀"),
    "space_station": BuildingType("space_station", "空间站", "#283593", "#5c6bc0", 12, 5, 8, "space", "🛸"),
    "mars_base": BuildingType("mars_base", "火星基地", "#bf360c", "#ff7043", -5, 3, 10, "space", "🔴"),
    "satellite": BuildingType("satellite", "卫星联络站", "#455a64", "#78909c", 8, 8, 5, "space", "📡"),
    "observatory": BuildingType("observatory", "天文台", "#1a237e", "#536dfe", -3, -2, 15, "space", "🔭"),
    "moon_port": BuildingType("moon_port", "月球港", "#eceff1", "#b0bec5", 6, 12, 6, "space", "🌙"),
    # 梦幻科幻
    "hologram_tower": BuildingType("hologram_tower", "全息塔", "#e040fb", "#ea80fc", -6, 10, 6, "fantasy", "✨"),
    "teleport_gate": BuildingType("teleport_gate", "传送门", "#00bcd4", "#84ffff", -15, 25, 0, "fantasy", "🌀"),
    "crystal_garden": BuildingType("crystal_garden", "水晶花园", "#00e5ff", "#80deea", 5, -8, 22, "fantasy", "💎"),
    "neon_plaza": BuildingType("neon_plaza", "霓虹广场", "#f50057", "#ff4081", -8, 15, 8, "fantasy", "🌈"),
    "dream_lab": BuildingType("dream_lab", "梦境实验室", "#7c4dff", "#b388ff", 10, 0, 12, "fantasy", "💭"),
    "starship_port": BuildingType("starship_port", "星舰港口", "#00838f", "#4dd0e1", -5, 18, 5, "fantasy", "⭐"),
    "quantum_core": BuildingType("quantum_core", "量子核心", "#aa00ff", "#e040fb", 20, -5, 3, "fantasy", "⚛"),
    # 大自然
    "forest_park": BuildingType("forest_park", "森林公园", "#2e7d32", "#66bb6a", 5, -8, 22, "nature", "🌲"),
    "flower_meadow": BuildingType("flower_meadow", "花海草原", "#ec407a", "#f48fb1", 3, -5, 20, "nature", "🌸"),
    "river_lake": BuildingType("river_lake", "江河湖泊", "#0288d1", "#4fc3f7", 8, -3, 18, "nature", "🏞️"),
    "waterfall": BuildingType("waterfall", "瀑布峡谷", "#0097a7", "#80deea", 10, -2, 16, "nature", "💧"),
    "bamboo_grove": BuildingType("bamboo_grove", "竹林幽径", "#558b2f", "#aed581", 4, -6, 19, "nature", "🎋"),
    "wildlife_home": BuildingType("wildlife_home", "动物家园", "#8d6e63", "#bcaaa4", 2, 5, 21, "nature", "🦌"),
    "snow_mountain": BuildingType("snow_mountain", "雪山峰顶", "#eceff1", "#b0bec5", 12, -4, 14, "nature", "🏔️"),
    "sunny_beach": BuildingType("sunny_beach", "阳光沙滩", "#ffb74d", "#ffe082", 6, 8, 15, "nature", "🏖️"),
}

CATEGORY_LABELS = {
    "smart": "智慧城市",
    "campus": "梦幻校园",
    "space": "宇宙太空",
    "fantasy": "梦幻科幻",
    "nature": "大自然",
}

# 风格 -> 界面模式（city 城市仪表盘 / campus 校园仪表盘）
STYLE_MODES = {
    "梦幻校园": "campus",
    "未来校园": "campus",
}


def palette_items():
    return list(BUILDING_TYPES.values())
