"""城市模拟引擎：能源 / 交通 / 环境"""

from dataclasses import dataclass, field
from typing import Dict, List

from city.buildings import BUILDING_TYPES, BuildingType


@dataclass
class PlacedBuilding:
    key: str
    grid_x: int
    grid_y: int
    canvas_ids: List[int] = field(default_factory=list)


@dataclass
class CityState:
    energy: float = 72.0
    traffic: float = 45.0
    environment: float = 68.0
    buildings: List[PlacedBuilding] = field(default_factory=list)

    def building_types(self) -> List[BuildingType]:
        return [BUILDING_TYPES[b.key] for b in self.buildings if b.key in BUILDING_TYPES]

    def totals(self) -> Dict[str, int]:
        e = t = env = 0
        for bt in self.building_types():
            e += bt.energy
            t += bt.traffic
            env += bt.environment
        return {"energy": e, "traffic": t, "environment": env}

    def tick(self):
        totals = self.totals()
        base_energy = 50 + totals["energy"] * 1.2
        self.energy = max(5, min(100, self.energy * 0.92 + base_energy * 0.08))
        self.traffic = max(5, min(100, self.traffic + totals["traffic"] * 0.06 + random_drift()))
        self.environment = max(5, min(100, self.environment + totals["environment"] * 0.05 + random_drift()))

    def status_messages(self) -> List[str]:
        msgs = []
        if self.energy < 30:
            msgs.append("⚠ 能源不足，请增加太阳能站")
        elif self.energy > 85:
            msgs.append("✓ 能源充足")
        if self.traffic > 75:
            msgs.append("⚠ 交通拥堵，建议增设无人公交站")
        elif self.traffic < 35:
            msgs.append("✓ 交通畅通")
        if self.environment < 40:
            msgs.append("⚠ 环境指数偏低，请增加公园")
        elif self.environment > 80:
            msgs.append("✓ 环境优美")
        if not msgs:
            msgs.append("城市运行平稳 · 暑假科技实践进行中")
        return msgs


def random_drift() -> float:
    import random
    return random.uniform(-1.5, 1.5)
