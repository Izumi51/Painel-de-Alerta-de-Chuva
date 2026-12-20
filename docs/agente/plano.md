# Plano de Implementação — Painel de Alerta de Chuva (Defesa Civil)

## Goal Description
Construir um painel web leve e sem banco de dados para monitoramento preventivo de chuvas pela Defesa Civil, atendendo qualquer município brasileiro via APIs gratuitas do Open-Meteo (Geocoding e Forecast). O back-end em Python/Flask servirá a interface estática (HTML, CSS e JavaScript puro) e exporá dois endpoints JSON (`/api/cidades` e `/api/previsao`), além de concentrar a classificação pura de risco pluviométrico em `backend/risco.py` com cobertura de testes unitários via `pytest`.

---

## User Review Required

> [!IMPORTANT]
> **Pasta de testes existente (`test/` vs `tests/`):**
> O workspace já possui a pasta `test/` (no singular), enquanto a especificação cita `tests/ (test_risco.py)` e pede para usar as pastas que já existem. O plano propõe criar `test/test_risco.py` dentro da pasta `test/` existente (o `pytest` descobre automaticamente ambos os padrões), ou podemos renomear/criar `tests/` caso você prefira o nome no plural.

> [!NOTE]
> **Comportamento para valor negativo em `classificar_risco(mm)`:**
> Precipitação negativa é fisicamente inválida. A proposta padrão neste plano é tratar valores negativos (`mm < 0`) como `"sem dados"` (assim como `None`), mantendo a função total e segura contra dados anômalos no painel; alternativamente, ela pode lançar `ValueError`. Confira a seção **Open Questions** caso prefira `ValueError`.

---

## Open Questions

1. **Pasta de testes:** Devemos usar a pasta existente `test/test_risco.py` (preservando a estrutura atual do repositório) ou criar/renomear para `tests/test_risco.py`?
2. **Valor negativo em `classificar_risco(mm)`:** Para `mm < 0`, você prefere que a função retorne `"sem dados"` (tratamento defensivo no painel) ou lance `ValueError` (erro explícito de domínio nos testes)?

---

## Proposed Changes

### Arquitetura e Fluxo de Dados

```mermaid
flowchart LR
    U["Operador (Navegador)"] -->|"GET /"| F["Flask (backend/app.py)"]
    F -->|"Serve HTML/CSS/JS"| U
    U -->|"GET /api/cidades?nome=..."| F
    F -->|"HTTP GET (timeout 8s)"| G["Open-Meteo Geocoding API"]
    U -->|"Seleção manual da cidade"| U
    U -->|"GET /api/previsao?lat=...&lon=..."| F
    F -->|"HTTP GET (timeout 8s)"| W["Open-Meteo Forecast API"]
    F -->|"classificar_risco(mm)"| R["backend/risco.py"]
```

---

### Back-end (`backend/`)

#### [NEW] [risco.py](file:///c:/Users/natan/OneDrive/Desktop/avf5pjs-p06-23204708360030/backend/risco.py)
Função pura, sem chamadas de rede ou dependências externas:
- `classificar_risco(mm: float | int | None) -> str`
  - `mm is None` ou `mm < 0` → `"sem dados"` *(sujeito à decisão da Open Question 2)*
  - `0 <= mm <= 10` → `"baixo"`
  - `10 < mm <= 30` → `"moderado"`
  - `30 < mm <= 50` → `"alto"`
  - `mm > 50` → `"muito alto"`
- Helper opcional `resumir_alertas(dias: list[dict]) -> dict` (ou lógica equivalente) para identificar os dias com risco `"alto"` ou `"muito alto"` de forma centralizada e testável.

```python
def classificar_risco(mm: float | int | None) -> str:
    """Classifica o risco pluviométrico diário a partir do volume em mm."""
    if mm is None or mm < 0:
        return "sem dados"
    if mm <= 10:
        return "baixo"
    if mm <= 30:
        return "moderado"
    if mm <= 50:
        return "alto"
    return "muito alto"
```

#### [NEW] [app.py](file:///c:/Users/natan/OneDrive/Desktop/avf5pjs-p06-23204708360030/backend/app.py)
Aplicação Flask configurada para servir a pasta `frontend/` como arquivos estáticos e expor a API JSON:
- `GET /`: entrega `frontend/index.html`.
- `GET /api/cidades`:
  - Lê `nome = request.args.get("nome", "").strip()`.
  - Se `len(nome) < 2`: retorna HTTP `400` com `{"erro": "Informe pelo menos 2 caracteres para buscar a cidade."}`.
  - Chama `https://geocoding-api.open-meteo.com/v1/search` com `name=nome`, `count=5`, `language=pt`, `countryCode=BR` e `timeout=8`.
  - Trata `requests.Timeout` / `requests.RequestException` / HTTP != 200 retornando HTTP `502` com mensagem clara em JSON.
  - Mapeia cada resultado para `{id, nome, estado, pais, latitude, longitude}` (`estado` vindo de `admin1`). Se não houver `results`, retorna `{"cidades": []}` (HTTP `200`).
- `GET /api/previsao`:
  - Lê e valida `lat` e `lon` como `float` dentro dos limites válidos (`-90 <= lat <= 90`, `-180 <= lon <= 180`). Se ausentes ou inválidos, retorna HTTP `400`.
  - Chama `https://api.open-meteo.com/v1/forecast` com `latitude`, `longitude`, `daily=precipitation_sum,precipitation_probability_max,temperature_2m_max`, `timezone=America/Sao_Paulo`, `forecast_days=7` e `timeout=8`.
  - Trata erros de rede/timeout/API retornando HTTP `502`.
  - Monta lista `dias` com até 7 registros `{data, chuva_mm, probabilidade_pct, temp_max_c, risco}`, preservando campos `None` vindos da API e calculando `risco` via `classificar_risco(chuva_mm)`.
  - Retorna JSON com `{dias, alertas}` onde `alertas` lista os dias de risco `"alto"` e `"muito alto"`.

#### [NEW] [requirements.txt](file:///c:/Users/natan/OneDrive/Desktop/avf5pjs-p06-23204708360030/backend/requirements.txt)
Dependências mínimas fixadas de forma enxuta:
- `Flask>=3.0,<4.0`
- `requests>=2.31,<3.0`
- `pytest>=8.0,<9.0`

---

### Front-end (`frontend/`)

#### [NEW] [index.html](file:///c:/Users/natan/OneDrive/Desktop/avf5pjs-p06-23204708360030/frontend/index.html)
Página única responsiva e semântica em português (PT-BR):
- Cabeçalho institucional discreto ("Painel de Alerta de Chuva — Defesa Civil").
- Formulário de busca de município (`<input>` + botão "Buscar") com validação no cliente e legenda de uso.
- Área de status/feedback para estados de carregando, erro de entrada, erro de API/rede e busca sem resultado.
- Lista interativa de cidades encontradas exibindo `Nome — Estado (admin1)` (sem seleção automática; o operador clica na cidade desejada).
- Painel de resultado da cidade selecionada contendo:
  - Banner de resumo no topo: destaque de alerta quando houver dias `"alto"` ou `"muito alto"` (listando datas e volumes), ou mensagem tranquilizadora quando não houver.
  - Tabela/cards dos 7 dias com Data, Chuva prevista (mm), Probabilidade (%) e Temperatura máxima (°C), exibindo `—` sempre que algum campo vier `null`.
  - Legenda de faixas de risco no rodapé para consulta rápida do operador.

#### [NEW] [style.css](file:///c:/Users/natan/OneDrive/Desktop/avf5pjs-p06-23204708360030/frontend/style.css)
CSS puro com variáveis de tema, alto contraste e acessibilidade:
- Paleta sóbria de painel operacional (fundo claro neutro, cartões brancos com borda sutil).
- Cores semânticas distintas para níveis de risco:
  - `baixo`: verde/neutro suave
  - `moderado`: amarelo/âmbar claro
  - `alto`: laranja forte com destaque visual na linha/card e badge
  - `muito alto`: vermelho de alerta com destaque visual acentuado na linha/card e badge
  - `sem dados`: cinza neutro
- Responsividade para desktop e celular (tabela adaptável ou layout em cards em telas menores).

#### [NEW] [app.js](file:///c:/Users/natan/OneDrive/Desktop/avf5pjs-p06-23204708360030/frontend/app.js)
JavaScript puro (ES6+, `fetch`, sem dependências):
- Listener de submit do formulário: valida `nome.trim().length >= 2` antes de requisitar `/api/cidades`.
- Controle de estado de carregamento e tratamento de falhas (`!response.ok` ou exceção de rede `catch`).
- Renderização da lista de cidades homônimas (`Nome — Estado`), garantindo que nenhuma cidade seja selecionada automaticamente.
- Ao clicar em uma cidade, solicita `/api/previsao?lat=...&lon=...` e atualiza:
  - Resumo superior (dias em risco alto/muito alto ou mensagem tranquilizadora).
  - Previsão dos 7 dias formatando datas em PT-BR e exibindo `"—"` para qualquer valor `null` ou `undefined`.

---

### Testes (`test/` ou `tests/`)

#### [NEW] [test_risco.py](file:///c:/Users/natan/OneDrive/Desktop/avf5pjs-p06-23204708360030/test/test_risco.py)
Testes unitários em `pytest` cobrindo todas as fronteiras exigidas e casos extremos para `classificar_risco`:
- Fronteiras exatas:
  - `0` -> `"baixo"`
  - `10` -> `"baixo"`
  - `10.01` -> `"moderado"`
  - `30` -> `"moderado"`
  - `30.01` -> `"alto"`
  - `50` -> `"alto"`
  - `50.01` -> `"muito alto"`
- Casos especiais:
  - `None` -> `"sem dados"`
  - Valor negativo (ex.: `-0.1`, `-5`) -> conforme definição da Open Question 2 (`"sem dados"` ou `pytest.raises(ValueError)`).

---

### Configuração e Documentação (Raiz)

#### [NEW] [.gitignore](file:///c:/Users/natan/OneDrive/Desktop/avf5pjs-p06-23204708360030/.gitignore)
Ignorar `.venv/`, `__pycache__/`, `*.pyc`, `.pytest_cache/`, `.env`. Não criar nem versionar nenhum `.env` ou chave.

#### [NEW] [README.md](file:///c:/Users/natan/OneDrive/Desktop/avf5pjs-p06-23204708360030/README.md)
Documentação completa em português contendo:
1. Descrição do problema
2. Estrutura do projeto e regras de classificação de risco
3. Endpoints da API (`/api/cidades` e `/api/previsao`) com exemplos de requisição e resposta JSON
4. Como instalar e rodar no Windows / PowerShell (criação de `.venv`, ativação, `pip install -r backend/requirements.txt`, execução do Flask e do `pytest`)
5. `Limitações conhecidas`
6. `Minha contribuição manual` (seção deixada em branco para preenchimento do autor)

---

## Verification Plan

### Automated Tests
Após implementação, executar no PowerShell a partir da raiz do projeto:
```powershell
python -m pytest -v
```
Validando que todos os casos de fronteira (`0`, `10`, `10.01`, `30`, `30.01`, `50`, `50.01`, `None` e negativo) passam sem falhas.

### Manual Verification
1. Subir o servidor Flask localmente (`python backend/app.py`) e abrir no navegador (`http://127.0.0.1:5000`).
2. Testar entrada inválida: busca vazia e com 1 caractere (deve exibir mensagem de erro sem chamar a API).
3. Testar busca com cidade homônima (ex.: `"Santa Maria"` ou `"Bom Jesus"`) e verificar que a lista exibe `Nome — Estado (admin1)` e **não** seleciona nenhuma automaticamente.
4. Selecionar uma cidade da lista e confirmar exibição dos 7 dias (chuva em mm, probabilidade em %, temperatura máxima em °C, classificação de risco e banner-resumo no topo).
5. Testar cidade inexistente (ex.: `"Xyzabc123"`) para validar o estado de "busca sem resultado".
6. Testar resposta com campos `null` (via inspeção ou simulação de API) e falha de rede/timeout para validar `"—"` e a mensagem de erro amigável.
