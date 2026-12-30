import requests
from bs4 import BeautifulSoup
from flask import Flask, jsonify,request

app =Flask(__name__)
watches =[]#this are temp

@app.get("/practice/product")
def practice_product():
    return '<meta charset="utf-8"><h1>Toothbrush</h1><p id="price">₹1999</p>'


def get_price():
    page = requests.get("http://127.0.0.1:5000/practice/product", timeout=10)
    soup = BeautifulSoup(page.content, "html.parser")
    return float(soup.select_one("#price").text.replace("₹", ""))


@app.get("/api/watches")
def list_watches():
    email = request.args.get("email")
    return jsonify([w for w in watches if w["email"] == email])


@app.post("/api/watches")
def add_watch():
    data = request.get_json() or {}
    raw_target = data.get("target_price")
    target_price = float(raw_target) if raw_target is not None else None
    watch = {
        "id": len(watches) + 1,
        "email": data["email"],
        "product_url": data.get("product_url", ""),
        "title": None,
        "target_price": target_price,
        "currency": "INR",
        "last_price": None,
        "status": "watching",
        "alert_sent": False,
    }
    watches.append(watch)
    return jsonify(watch), 201


@app.get("/api/check")
def check():
    price = get_price()
    reached = [
        w
        for w in watches
        if (w["target_price"] is not None and price <= w["target_price"])
        or (w["last_price"] is not None and price < w["last_price"])
    ]
    return jsonify(current_price=price, reached=reached)


if __name__ == "__main__":
    app.run(debug=True, port=5000)