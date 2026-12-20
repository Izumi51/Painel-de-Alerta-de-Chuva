import sys
from pathlib import Path

import pytest

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from backend.risco import classificar_risco, resumir_alertas


@pytest.mark.parametrize(
    ("mm", "esperado"),
    [
        (0, "baixo"),
        (10, "baixo"),
        (10.01, "moderado"),
        (30, "moderado"),
        (30.01, "alto"),
        (50, "alto"),
        (50.01, "muito alto"),
        (None, "sem dados"),
        (-0.01, "sem dados"),
        (-10, "sem dados"),
    ],
)
def test_classificar_risco_fronteiras_e_especiais(mm, esperado):
    assert classificar_risco(mm) == esperado


def test_resumir_alertas_com_dias_criticos():
    dias = [
        {"data": "2026-12-08", "chuva_mm": 5.0, "risco": "baixo"},
        {"data": "2026-12-09", "chuva_mm": 22.0, "risco": "moderado"},
        {"data": "2026-12-10", "chuva_mm": 35.5, "risco": "alto"},
        {"data": "2026-12-11", "chuva_mm": None, "risco": "sem dados"},
        {"data": "2026-12-12", "chuva_mm": 64.0, "risco": "muito alto"},
    ]

    resumo = resumir_alertas(dias)

    assert resumo["tem_alerta"] is True
    assert resumo["dias_criticos"] == [
        {"data": "2026-12-10", "chuva_mm": 35.5, "risco": "alto"},
        {"data": "2026-12-12", "chuva_mm": 64.0, "risco": "muito alto"},
    ]


def test_resumir_alertas_sem_dias_criticos():
    dias = [
        {"data": "2026-12-08", "chuva_mm": 0.0, "risco": "baixo"},
        {"data": "2026-12-09", "chuva_mm": 18.0, "risco": "moderado"},
        {"data": "2026-12-10", "chuva_mm": None, "risco": "sem dados"},
    ]

    resumo = resumir_alertas(dias)

    assert resumo["tem_alerta"] is False
    assert resumo["dias_criticos"] == []
