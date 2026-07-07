"""Flask Web 应用"""

from flask import Flask, jsonify, render_template, request, send_from_directory

from city.ai_generator import STYLE_PRESETS
from city.llm_generator import generate_with_llm_fallback, is_llm_available
from city.serialize import all_buildings_json


def create_app() -> Flask:
    app = Flask(__name__, template_folder="../templates", static_folder="../static")

    @app.get("/")
    def index():
        return render_template("index.html")

    @app.get("/favicon.ico")
    def favicon():
        return send_from_directory(app.static_folder, "favicon.ico", mimetype="image/vnd.microsoft.icon")

    @app.get("/api/buildings")
    def api_buildings():
        return jsonify(all_buildings_json())

    @app.get("/api/presets")
    def api_presets():
        return jsonify(list(STYLE_PRESETS.keys()))

    @app.get("/api/llm-status")
    def api_llm_status():
        return jsonify({"available": is_llm_available()})

    @app.post("/api/generate")
    def api_generate():
        data = request.get_json(silent=True) or {}
        text = (data.get("text") or "").strip()
        if not text:
            return jsonify({"error": "请输入场景描述"}), 400
        use_full = bool(data.get("fullPool", True))
        force_style = (data.get("style") or "").strip() or None
        use_llm = bool(data.get("useLlm", False))
        style, placements, mode, source = generate_with_llm_fallback(
            text,
            use_full_pool=use_full,
            force_style=force_style,
            use_llm=use_llm,
        )
        return jsonify({
            "style": style,
            "mode": mode,
            "source": source,
            "placements": [{"key": k, "x": gx, "y": gy} for k, gx, gy in placements],
        })

    return app
