# Walkthrough — Painel de Alerta de Chuva (Defesa Civil)

## Resumo das alterações realizadas

### Back-end (`backend/`)
- [risco.py](file:///c:/Users/natan/OneDrive/Desktop/avf5pjs-p06-23204708360030/backend/risco.py):
  - `classificar_risco(mm)`: função pura e sem chamadas de rede com limites inclusivos pelo lado inferior (`0..10` = `baixo`, `>10..30` = `moderado`, `>30..50` = `alto`, `>50` = `muito alto`, e `None`/negativo/`NaN` = `sem dados`).
  - `resumir_alertas(dias)`: agrega os dias de risco `alto` e `muito alto` para exibição no resumo do topo.
- [app.py](file:///c:/Users/natan/OneDrive/Desktop/avf5pjs-p06-23204708360030/backend/app.py):
  - Serve o front-end estático (`frontend/index.html`, `style.css`, `app.js`) na raiz `/`.
  - Expõe `GET /api/cidades?nome=` validando entrada mínima de 2 caracteres e consultando o Open-Meteo Geocoding (`countryCode=BR`, `language=pt`, `count=5`, `timeout=8s`).
  - Expõe `GET /api/previsao?lat=&lon=` validando coordenadas finitas e consultando o Open-Meteo Forecast (`forecast_days=7`, `timezone=America/Sao_Paulo`, `timeout=8s`), retornando os 7 dias classificados e o resumo de alertas.
- [requirements.txt](file:///c:/Users/natan/OneDrive/Desktop/avf5pjs-p06-23204708360030/backend/requirements.txt): `Flask`, `requests` e `pytest`.

### Front-end (`frontend/`)
- [index.html](file:///c:/Users/natan/OneDrive/Desktop/avf5pjs-p06-23204708360030/frontend/index.html): estrutura semântica em português com formulário de busca, lista de seleção manual de cidades, banner de resumo e tabela de 7 dias.
- [style.css](file:///c:/Users/natan/OneDrive/Desktop/avf5pjs-p06-23204708360030/frontend/style.css): estilos puros e responsivos com destaque visual para linhas e badges de risco `alto` e `muito alto`.
- [app.js](file:///c:/Users/natan/OneDrive/Desktop/avf5pjs-p06-23204708360030/frontend/app.js):
  - Insere todos os dados vindos da API exclusivamente via `textContent` (sem uso de `innerHTML`).
  - Formata datas `AAAA-MM-DD` dividindo a string com `split("-")` (sem `new Date()`), evitando deslocamento por fuso horário.
  - Exige seleção manual na lista `Nome — Estado`, nunca selecionando a primeira cidade automaticamente.
  - Trata estados de carregando, entrada inválida (`< 2` caracteres), busca sem resultados, erro de rede/API indisponível e campos `null` como `"—"`.

### Testes e Documentação
- [test_risco.py](file:///c:/Users/natan/OneDrive/Desktop/avf5pjs-p06-23204708360030/tests/test_risco.py): testes `pytest` cobrindo todas as fronteiras de `classificar_risco` (`0`, `10`, `10.01`, `30`, `30.01`, `50`, `50.01`, `None`, `-0.01`, `-10`) e os dois cenários de `resumir_alertas` (com e sem dias críticos).
- [.gitignore](file:///c:/Users/natan/OneDrive/Desktop/avf5pjs-p06-23204708360030/.gitignore): ignora `.venv/`, `__pycache__/`, `*.pyc`, `.pytest_cache/` e `.env`.
- [README.md](file:///c:/Users/natan/OneDrive/Desktop/avf5pjs-p06-23204708360030/README.md): documentação em português com descrição do problema, endpoints, regras de risco, comandos para Windows/PowerShell, `Limitações conhecidas` e seção `Minha contribuição manual` em branco.

## Verificações executadas e resultados

1. **Testes unitários (`.\.venv\Scripts\python.exe -m pytest -v`):**
   - **12 passed in 0.06s** (10 casos parametrizados de `classificar_risco` + 2 testes de `resumir_alertas`).
2. **Smoke test das rotas Flask (`app.test_client()` com integração Open-Meteo):**
   - `GET /`, `GET /style.css`, `GET /app.js` retornaram HTTP `200`.
   - `GET /api/cidades?nome=a` retornou HTTP `400` com mensagem de validação.
   - `GET /api/cidades?nome=Petropolis` retornou HTTP `200` com 5 resultados (incluindo `Petrópolis — Rio de Janeiro`).
   - `GET /api/previsao?lat=abc&lon=0` retornou HTTP `400`.
   - `GET /api/previsao?lat=-22.505&lon=-43.179` retornou HTTP `200` com 7 dias classificados e `resumo`.
