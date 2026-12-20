import math
from pathlib import Path

import requests
from flask import Flask, jsonify, request, send_from_directory

try:
    from backend.risco import classificar_risco, resumir_alertas
except ImportError:
    from risco import classificar_risco, resumir_alertas

FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend"
GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search"
FORECAST_URL = "https://api.open-meteo.com/v1/forecast"
REQUEST_TIMEOUT = 8

app = Flask(__name__, static_folder=str(FRONTEND_DIR), static_url_path="")


@app.get("/")
def index():
    """Serve a página principal do painel."""
    return send_from_directory(FRONTEND_DIR, "index.html")


@app.get("/api/cidades")
def buscar_cidades():
    """Consulta municípios brasileiros na API de geocodificação do Open-Meteo."""
    nome = request.args.get("nome", "").strip()
    if len(nome) < 2:
        return (
            jsonify(
                {"erro": "Informe pelo menos 2 caracteres para buscar a cidade."}
            ),
            400,
        )

    try:
        resp = requests.get(
            GEOCODING_URL,
            params={
                "name": nome,
                "count": 5,
                "language": "pt",
                "countryCode": "BR",
            },
            timeout=REQUEST_TIMEOUT,
        )
        resp.raise_for_status()
        dados = resp.json()
    except requests.Timeout:
        return (
            jsonify(
                {"erro": "Tempo limite excedido ao consultar o serviço de cidades."}
            ),
            504,
        )
    except (requests.RequestException, ValueError):
        return (
            jsonify(
                {
                    "erro": (
                        "Falha de comunicação com o serviço de busca de cidades. "
                        "Tente novamente."
                    )
                }
            ),
            502,
        )

    resultados = dados.get("results") or []
    cidades = [
        {
            "id": item.get("id"),
            "nome": item.get("name"),
            "estado": item.get("admin1"),
            "latitude": item.get("latitude"),
            "longitude": item.get("longitude"),
        }
        for item in resultados
    ]
    return jsonify({"cidades": cidades})


@app.get("/api/previsao")
def obter_previsao():
    """Consulta a previsão de 7 dias no Open-Meteo e calcula o risco diário."""
    lat_raw = request.args.get("lat", "").strip()
    lon_raw = request.args.get("lon", "").strip()

    try:
        lat = float(lat_raw)
        lon = float(lon_raw)
    except ValueError:
        return (
            jsonify({"erro": "Parâmetros 'lat' e 'lon' devem ser números válidos."}),
            400,
        )

    if not (
        math.isfinite(lat)
        and math.isfinite(lon)
        and -90 <= lat <= 90
        and -180 <= lon <= 180
    ):
        return (
            jsonify({"erro": "Coordenadas 'lat' ou 'lon' fora dos limites válidos."}),
            400,
        )

    try:
        resp = requests.get(
            FORECAST_URL,
            params={
                "latitude": lat,
                "longitude": lon,
                "daily": (
                    "precipitation_sum,precipitation_probability_max,"
                    "temperature_2m_max"
                ),
                "timezone": "America/Sao_Paulo",
                "forecast_days": 7,
            },
            timeout=REQUEST_TIMEOUT,
        )
        resp.raise_for_status()
        dados = resp.json()
    except requests.Timeout:
        return (
            jsonify(
                {"erro": "Tempo limite excedido ao consultar a previsão do tempo."}
            ),
            504,
        )
    except (requests.RequestException, ValueError):
        return (
            jsonify(
                {
                    "erro": (
                        "Falha de comunicação com o serviço de previsão do tempo. "
                        "Tente novamente."
                    )
                }
            ),
            502,
        )

    daily = dados.get("daily") or {}
    datas = daily.get("time") or []
    chuvas = daily.get("precipitation_sum") or []
    probs = daily.get("precipitation_probability_max") or []
    temps = daily.get("temperature_2m_max") or []

    dias = []
    for i, data in enumerate(datas):
        chuva_mm = chuvas[i] if i < len(chuvas) else None
        prob_pct = probs[i] if i < len(probs) else None
        temp_max = temps[i] if i < len(temps) else None
        dias.append(
            {
                "data": data,
                "chuva_mm": chuva_mm,
                "probabilidade_pct": prob_pct,
                "temp_max_c": temp_max,
                "risco": classificar_risco(chuva_mm),
            }
        )

    return jsonify({"dias": dias, "resumo": resumir_alertas(dias)})


if __name__ == "__main__":
    app.run(debug=True, host="127.0.0.1", port=5000)
