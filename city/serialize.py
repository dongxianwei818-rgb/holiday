"""建筑类型序列化"""

from city.buildings import BUILDING_TYPES, CATEGORY_LABELS, BuildingType


def building_to_dict(bt: BuildingType) -> dict:
    return {
        "key": bt.key,
        "name": bt.name,
        "color": bt.color,
        "glow": bt.glow,
        "energy": bt.energy,
        "traffic": bt.traffic,
        "environment": bt.environment,
        "category": bt.category,
        "icon": bt.icon,
        "width": bt.width,
        "height": bt.height,
    }


def all_buildings_json() -> list[dict]:
    return [building_to_dict(bt) for bt in BUILDING_TYPES.values()]


def categories_json() -> dict:
    return CATEGORY_LABELS
