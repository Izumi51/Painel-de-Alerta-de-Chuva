import math


def classificar_risco(mm: float | int | None) -> str:
    """Classifica o risco pluviométrico diário a partir do volume previsto em mm.

    Regras (limites inclusivos pelo lado inferior da faixa seguinte):
    - None ou valor negativo -> "sem dados"
    - 0 a 10 mm -> "baixo"
    - > 10 a 30 mm -> "moderado"
    - > 30 a 50 mm -> "alto"
    - > 50 mm -> "muito alto"
    """
    if mm is None or isinstance(mm, bool) or math.isnan(mm) or mm < 0:
        return "sem dados"
    if mm <= 10:
        return "baixo"
    if mm <= 30:
        return "moderado"
    if mm <= 50:
        return "alto"
    return "muito alto"


def resumir_alertas(dias: list[dict]) -> dict:
    """Resume os dias com risco 'alto' ou 'muito alto' a partir da lista diária."""
    dias_criticos = [
        {
            "data": dia.get("data"),
            "chuva_mm": dia.get("chuva_mm"),
            "risco": dia.get("risco"),
        }
        for dia in dias
        if dia.get("risco") in ("alto", "muito alto")
    ]
    return {
        "tem_alerta": len(dias_criticos) > 0,
        "dias_criticos": dias_criticos,
    }
