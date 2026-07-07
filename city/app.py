"""Tkinter 主界面：拖拽、Canvas 绘制、仪表盘"""

import random
import tkinter as tk
from tkinter import messagebox, ttk

from city.ai_generator import STYLE_PRESETS, generate_from_text
from city.buildings import BUILDING_TYPES, BuildingType
from city.simulation import CityState, PlacedBuilding


class FutureCityApp:
    GRID = 80
    ORIGIN_X = 40
    ORIGIN_Y = 40
    COLS = 8
    ROWS = 6

    def __init__(self, root: tk.Tk):
        self.root = root
        self.root.title("AI未来城市：暑假科技规划师")
        self.root.geometry("1180x720")
        self.root.minsize(1000, 640)
        self.root.configure(bg="#0b1020")

        self.state = CityState()
        self.is_night = True
        self.weather = "晴"
        self.sim_running = True
        self.drag_key: str | None = None
        self.moving_from: tuple[int, int] | None = None
        self.palette_drag_active = False
        self.cars: list[dict] = []

        self._build_ui()
        self._draw_background()
        self._spawn_traffic_lights()
        self.root.bind("<B1-Motion>", self._root_motion)
        self.root.bind("<ButtonRelease-1>", self._root_release)
        self._loop()

    # ---------- UI ----------
    def _build_ui(self):
        top = tk.Frame(self.root, bg="#121a33", pady=8)
        top.pack(fill=tk.X)

        tk.Label(
            top,
            text="🚀 AI未来城市：暑假科技规划师",
            fg="#00e5ff",
            bg="#121a33",
            font=("Microsoft YaHei", 16, "bold"),
        ).pack(side=tk.LEFT, padx=12)

        self.ai_entry = tk.Entry(top, width=36, font=("Microsoft YaHei", 11))
        self.ai_entry.pack(side=tk.LEFT, padx=6)
        self.ai_entry.insert(0, "我想要一个绿色智能城市")

        tk.Button(
            top,
            text="AI 生成城市",
            command=self.on_ai_generate,
            bg="#ff7043",
            fg="white",
            font=("Microsoft YaHei", 10, "bold"),
            relief=tk.FLAT,
            padx=10,
        ).pack(side=tk.LEFT, padx=4)

        for style in STYLE_PRESETS:
            tk.Button(
                top,
                text=style,
                command=lambda s=style: self.on_preset(s),
                bg="#3949ab",
                fg="white",
                font=("Microsoft YaHei", 9),
                relief=tk.FLAT,
                padx=6,
            ).pack(side=tk.LEFT, padx=2)

        body = tk.Frame(self.root, bg="#0b1020")
        body.pack(fill=tk.BOTH, expand=True)

        # 左侧建筑面板
        left = tk.Frame(body, bg="#151f3b", width=170)
        left.pack(side=tk.LEFT, fill=tk.Y, padx=8, pady=8)
        left.pack_propagate(False)
        tk.Label(
            left,
            text="建筑工具箱\n（拖到城市放置）",
            fg="#b3e5fc",
            bg="#151f3b",
            font=("Microsoft YaHei", 11, "bold"),
            justify=tk.CENTER,
        ).pack(pady=8)

        self.palette_canvas = tk.Canvas(left, width=150, height=520, bg="#0d1528", highlightthickness=0)
        self.palette_canvas.pack(padx=8, pady=4)
        self._build_palette()

        # 中间城市画布
        center = tk.Frame(body, bg="#0b1020")
        center.pack(side=tk.LEFT, fill=tk.BOTH, expand=True, pady=8)
        self.canvas = tk.Canvas(center, width=820, height=660, bg="#050a18", highlightthickness=0)
        self.canvas.pack()
        self.canvas.bind("<ButtonPress-1>", self.on_building_press)
        self.canvas.bind("<B1-Motion>", self.on_building_motion)
        self.canvas.bind("<ButtonRelease-1>", self.on_building_release)

        # 右侧仪表盘
        right = tk.Frame(body, bg="#151f3b", width=180)
        right.pack(side=tk.RIGHT, fill=tk.Y, padx=8, pady=8)
        right.pack_propagate(False)
        tk.Label(
            right,
            text="城市数据仪表盘",
            fg="#ffeb3b",
            bg="#151f3b",
            font=("Microsoft YaHei", 12, "bold"),
        ).pack(pady=8)

        self.energy_var = tk.DoubleVar(value=self.state.energy)
        self.traffic_var = tk.DoubleVar(value=self.state.traffic)
        self.env_var = tk.DoubleVar(value=self.state.environment)

        self._meter(right, "能源指数", self.energy_var, "#ffb300")
        self._meter(right, "交通流量", self.traffic_var, "#29b6f6")
        self._meter(right, "环境指数", self.env_var, "#66bb6a")

        self.status_box = tk.Label(
            right,
            text="",
            fg="#e0e0e0",
            bg="#151f3b",
            font=("Microsoft YaHei", 9),
            justify=tk.LEFT,
            wraplength=160,
        )
        self.status_box.pack(pady=12, padx=8, anchor=tk.W)

        ctrl = tk.Frame(right, bg="#151f3b")
        ctrl.pack(pady=8)
        tk.Button(
            ctrl,
            text="▶ 模拟 / ⏸ 暂停",
            command=self.toggle_sim,
            bg="#00897b",
            fg="white",
            font=("Microsoft YaHei", 9, "bold"),
            relief=tk.FLAT,
        ).pack(fill=tk.X, pady=3)
        tk.Button(
            ctrl,
            text="🌙 日夜切换",
            command=self.toggle_day_night,
            bg="#5e35b1",
            fg="white",
            font=("Microsoft YaHei", 9),
            relief=tk.FLAT,
        ).pack(fill=tk.X, pady=3)
        tk.Button(
            ctrl,
            text="🌧 天气切换",
            command=self.toggle_weather,
            bg="#1565c0",
            fg="white",
            font=("Microsoft YaHei", 9),
            relief=tk.FLAT,
        ).pack(fill=tk.X, pady=3)
        tk.Button(
            ctrl,
            text="清空城市",
            command=self.clear_city,
            bg="#c62828",
            fg="white",
            font=("Microsoft YaHei", 9),
            relief=tk.FLAT,
        ).pack(fill=tk.X, pady=3)

        tk.Label(
            right,
            text="创意暑假 · 科技未来\n未来职业体验",
            fg="#80cbc4",
            bg="#151f3b",
            font=("Microsoft YaHei", 9),
            justify=tk.CENTER,
        ).pack(side=tk.BOTTOM, pady=10)

    def _meter(self, parent, title, var, color):
        frame = tk.Frame(parent, bg="#151f3b")
        frame.pack(fill=tk.X, padx=10, pady=6)
        tk.Label(frame, text=title, fg="white", bg="#151f3b", font=("Microsoft YaHei", 10)).pack(anchor=tk.W)
        bar = ttk.Progressbar(frame, variable=var, maximum=100, length=140)
        bar.pack(anchor=tk.W, pady=4)
        val = tk.Label(frame, textvariable=var, fg=color, bg="#151f3b", font=("Microsoft YaHei", 10, "bold"))
        val.pack(anchor=tk.W)

    def _build_palette(self):
        self.palette_canvas.delete("all")
        y = 16
        for bt in BUILDING_TYPES.values():
            rect = self.palette_canvas.create_rectangle(
                20, y, 20 + bt.width, y + bt.height, fill=bt.color, outline=bt.glow, width=2, tags=("palette", bt.key)
            )
            glow = self.palette_canvas.create_oval(
                24, y + 8, 36, y + 20, fill=bt.glow, outline="", tags=("palette", bt.key)
            )
            text = self.palette_canvas.create_text(
                52, y + bt.height // 2, text=bt.name, fill="white", anchor=tk.W, font=("Microsoft YaHei", 9), tags=("palette", bt.key)
            )
            for item in (rect, glow, text):
                self.palette_canvas.tag_bind(item, "<ButtonPress-1>", lambda e, k=bt.key: self.start_palette_drag(k))
            y += 88

    # ---------- 坐标 ----------
    def grid_to_pixel(self, gx: int, gy: int) -> tuple[int, int]:
        return self.ORIGIN_X + gx * self.GRID, self.ORIGIN_Y + gy * self.GRID

    def pixel_to_grid(self, px: int, py: int) -> tuple[int | None, int | None]:
        gx = int((px - self.ORIGIN_X) // self.GRID)
        gy = int((py - self.ORIGIN_Y) // self.GRID)
        if gx < 0 or gx >= self.COLS or gy < 0 or gy >= self.ROWS:
            return None, None
        return gx, gy

    def occupied(self, gx: int, gy: int, skip: PlacedBuilding | None = None) -> bool:
        for b in self.state.buildings:
            if b is skip:
                continue
            if b.grid_x == gx and b.grid_y == gy:
                return True
        return False

    # ---------- 绘制 ----------
    def _bg_colors(self):
        if self.is_night:
            return "#050a18", "#0a1530", "#1a237e"
        return "#c5e9fa", "#e3f5fd", "#4a9fd4"

    def _draw_background(self):
        self.canvas.delete("bg")
        sky, ground, grid = self._bg_colors()
        self.canvas.configure(bg=sky)
        w, h = 820, 660
        self.canvas.create_rectangle(0, h * 0.55, w, h, fill=ground, outline="", tags="bg")
        grid_width = 2 if not self.is_night else 1
        for i in range(self.COLS + 1):
            x = self.ORIGIN_X + i * self.GRID
            self.canvas.create_line(x, self.ORIGIN_Y, x, self.ORIGIN_Y + self.ROWS * self.GRID, fill=grid, width=grid_width, tags="bg")
        for j in range(self.ROWS + 1):
            y = self.ORIGIN_Y + j * self.GRID
            self.canvas.create_line(self.ORIGIN_X, y, self.ORIGIN_X + self.COLS * self.GRID, y, fill=grid, width=grid_width, tags="bg")
        if self.is_night:
            for _ in range(40):
                x, y = random.randint(0, w), random.randint(0, int(h * 0.5))
                self.canvas.create_text(x, y, text="✦", fill="#fff9c4", font=("Arial", random.randint(6, 10)), tags="bg")

    def draw_building(self, bt: BuildingType, gx: int, gy: int, tag: str) -> list[int]:
        x, y = self.grid_to_pixel(gx, gy)
        ids = []
        glow = self.canvas.create_rectangle(
            x - 4, y - 4, x + bt.width + 4, y + bt.height + 4, fill=bt.glow, outline="", tags=(tag, "building")
        )
        body = self.canvas.create_rectangle(
            x, y, x + bt.width, y + bt.height, fill=bt.color, outline=bt.glow, width=2, tags=(tag, "building", "draggable")
        )
        win = self.canvas.create_rectangle(
            x + 12, y + 12, x + 28, y + 28, fill="#e3f2fd" if self.is_night else "#ffffff", outline="", tags=(tag, "building")
        )
        label = self.canvas.create_text(
            x + bt.width // 2,
            y + bt.height + 12,
            text=bt.name,
            fill="#ffffff" if self.is_night else "#1a5276",
            font=("Microsoft YaHei", 8, "bold") if not self.is_night else ("Microsoft YaHei", 8),
            tags=(tag, "building"),
        )
        ids.extend([glow, body, win, label])
        return ids

    def redraw_all_buildings(self):
        self.canvas.delete("building")
        for b in self.state.buildings:
            bt = BUILDING_TYPES.get(b.key)
            if not bt:
                continue
            tag = f"b_{b.grid_x}_{b.grid_y}"
            b.canvas_ids = self.draw_building(bt, b.grid_x, b.grid_y, tag)

    def place_building(self, key: str, gx: int, gy: int) -> bool:
        if self.occupied(gx, gy):
            return False
        self.state.buildings.append(PlacedBuilding(key=key, grid_x=gx, grid_y=gy))
        bt = BUILDING_TYPES[key]
        tag = f"b_{gx}_{gy}"
        ids = self.draw_building(bt, gx, gy, tag)
        self.state.buildings[-1].canvas_ids = ids
        return True

    # ---------- 交互 ----------
    def start_palette_drag(self, key: str):
        self.palette_drag_active = True
        self.drag_key = key
        self.moving_from = None

    def _root_motion(self, event):
        if self.palette_drag_active:
            self._global_drag(event)

    def _root_release(self, event):
        if self.palette_drag_active:
            self._global_drop(event)
            self.palette_drag_active = False

    def _global_drag(self, event):
        if not self.drag_key:
            return
        x = event.x_root - self.canvas.winfo_rootx()
        y = event.y_root - self.canvas.winfo_rooty()
        if x < 0 or y < 0 or x > self.canvas.winfo_width() or y > self.canvas.winfo_height():
            self.canvas.delete("ghost")
            return
        gx, gy = self.pixel_to_grid(x, y)
        if gx is None:
            self.canvas.delete("ghost")
            return
        px, py = self.grid_to_pixel(gx, gy)
        bt = BUILDING_TYPES[self.drag_key]
        self.canvas.delete("ghost")
        self.canvas.create_rectangle(
            px, py, px + bt.width, py + bt.height, fill=bt.color, outline=bt.glow, width=2, tags="ghost"
        )

    def _global_drop(self, event):
        if not self.drag_key:
            return
        x = event.x_root - self.canvas.winfo_rootx()
        y = event.y_root - self.canvas.winfo_rooty()
        self.canvas.delete("ghost")
        if 0 <= x <= self.canvas.winfo_width() and 0 <= y <= self.canvas.winfo_height():
            gx, gy = self.pixel_to_grid(x, y)
            key = self.drag_key
            if gx is not None:
                if self.moving_from:
                    ogx, ogy = self.moving_from
                    self._remove_at(ogx, ogy)
                    if not self.occupied(gx, gy):
                        self.place_building(key, gx, gy)
                    else:
                        self.place_building(key, ogx, ogy)
                elif not self.occupied(gx, gy):
                    self.place_building(key, gx, gy)
        self.drag_key = None
        self.moving_from = None

    def on_building_press(self, event):
        item = self.canvas.find_closest(event.x, event.y)[0]
        tags = self.canvas.gettags(item)
        for t in tags:
            if t.startswith("b_"):
                parts = t.split("_")
                gx, gy = int(parts[1]), int(parts[2])
                key = self._building_key_at(gx, gy)
                if key:
                    self.drag_key = key
                    self.moving_from = (gx, gy)
                    self.canvas.delete(t)
                break

    def on_building_motion(self, event):
        if not self.drag_key or not self.moving_from:
            return
        gx, gy = self.pixel_to_grid(event.x, event.y)
        if gx is None:
            self.canvas.delete("ghost")
            return
        px, py = self.grid_to_pixel(gx, gy)
        bt = BUILDING_TYPES[self.drag_key]
        self.canvas.delete("ghost")
        self.canvas.create_rectangle(
            px, py, px + bt.width, py + bt.height, fill=bt.color, outline=bt.glow, width=2, tags="ghost"
        )

    def on_building_release(self, event):
        if not self.drag_key or not self.moving_from:
            return
        gx, gy = self.pixel_to_grid(event.x, event.y)
        key = self.drag_key
        ogx, ogy = self.moving_from
        self.canvas.delete("ghost")
        self._remove_at(ogx, ogy)
        if gx is not None and not self.occupied(gx, gy):
            self.place_building(key, gx, gy)
        else:
            self.place_building(key, ogx, ogy)
        self.drag_key = None
        self.moving_from = None

    def _building_key_at(self, gx: int, gy: int) -> str | None:
        for b in self.state.buildings:
            if b.grid_x == gx and b.grid_y == gy:
                return b.key
        return None

    def _remove_at(self, gx: int, gy: int):
        self.state.buildings = [b for b in self.state.buildings if not (b.grid_x == gx and b.grid_y == gy)]
        self.canvas.delete(f"b_{gx}_{gy}")

    # ---------- AI 生成 ----------
    def on_ai_generate(self):
        text = self.ai_entry.get().strip()
        if not text:
            messagebox.showinfo("提示", "请输入一句话描述你想要的城市，例如：\n我想要一个绿色智能城市")
            return
        style, placements = generate_from_text(text)
        self.apply_placements(placements)
        messagebox.showinfo("AI 生成完成", f"已根据「{text}」\n生成【{style}】布局！")

    def on_preset(self, style: str):
        self.ai_entry.delete(0, tk.END)
        self.ai_entry.insert(0, f"请生成{style}")
        _, placements = generate_from_text(style)
        self.apply_placements(placements)

    def apply_placements(self, placements):
        self.clear_city(confirm=False)
        for key, gx, gy in placements:
            if not self.occupied(gx, gy):
                self.place_building(key, gx, gy)

    def clear_city(self, confirm=True):
        if confirm and self.state.buildings and not messagebox.askyesno("确认", "确定清空所有建筑吗？"):
            return
        self.state.buildings.clear()
        self.canvas.delete("building")

    # ---------- 动画 ----------
    def _spawn_traffic_lights(self):
        self.canvas.delete("car")
        self.cars.clear()
        road_y = self.ORIGIN_Y + self.ROWS * self.GRID + 18
        for _ in range(12):
            self.cars.append(
                {
                    "id": self.canvas.create_oval(0, 0, 0, 0, fill="#ffeb3b", outline="", tags="car"),
                    "x": random.randint(self.ORIGIN_X, self.ORIGIN_X + self.COLS * self.GRID),
                    "y": road_y + random.randint(-6, 6),
                    "dx": random.choice([-2, -1.5, 1.5, 2]),
                }
            )

    def _animate_cars(self):
        left = self.ORIGIN_X
        right = self.ORIGIN_X + self.COLS * self.GRID
        for car in self.cars:
            car["x"] += car["dx"] * (0.6 + self.state.traffic / 80)
            if car["x"] < left:
                car["x"] = right
            if car["x"] > right:
                car["x"] = left
            r = 3 + int(self.state.traffic / 40)
            x, y = car["x"], car["y"]
            self.canvas.coords(car["id"], x - r, y - r, x + r, y + r)

    def _animate_rain(self):
        self.canvas.delete("rain")
        if self.weather != "雨":
            return
        for _ in range(35):
            x = random.randint(0, 820)
            y = random.randint(0, 660)
            self.canvas.create_line(x, y, x - 4, y + 12, fill="#90caf9", tags="rain")

    def toggle_sim(self):
        self.sim_running = not self.sim_running

    def toggle_day_night(self):
        self.is_night = not self.is_night
        self._draw_background()
        self.redraw_all_buildings()

    def toggle_weather(self):
        self.weather = "雨" if self.weather == "晴" else "晴"

    def _update_dashboard(self):
        self.energy_var.set(round(self.state.energy, 1))
        self.traffic_var.set(round(self.state.traffic, 1))
        self.env_var.set(round(self.state.environment, 1))
        self.status_box.config(text="\n".join(self.state.status_messages()))

    def _loop(self):
        if self.sim_running and self.state.buildings:
            self.state.tick()
        self._update_dashboard()
        self._animate_cars()
        self._animate_rain()
        self.root.after(500, self._loop)


def run_app():
    root = tk.Tk()
    style = ttk.Style()
    try:
        style.theme_use("clam")
    except tk.TclError:
        pass
    FutureCityApp(root)
    root.mainloop()
