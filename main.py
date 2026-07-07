"""
AI未来城市：暑假科技规划师
Web 版 · 浏览器中操作
"""

from city.web_app import create_app

app = create_app()

if __name__ == "__main__":
    print("=" * 50)
    print("  AI未来城市：暑假科技规划师")
    print("  请在浏览器打开: http://127.0.0.1:5000")
    print("=" * 50)
    app.run(host="127.0.0.1", port=5000, debug=False)
