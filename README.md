# Painel de Alerta de Chuva — Defesa Civil

> **Créditos e origem do projeto:** Este repositório é uma **melhoria autorizada** do projeto original desenvolvido por **Natan Rezende Kiffer Magalhães**, disponível em: https://github.com/Natanrezendee/avf5pjs-p06-23204708360030

| | |
| :--- | :--- |
| **Autor do projeto original** | Natan Rezende Kiffer Magalhães |
| **Repositório original** | [Natanrezendee/avf5pjs-p06-23204708360030](https://github.com/Natanrezendee/avf5pjs-p06-23204708360030) |
| **Projeto** | P06 — Alerta de chuva forte para a Defesa Civil |
| **Avaliação original** | AVF5 PJS (desenvolvido com apoio do Google Antigravity) |

## Descrição do problema

Após eventos de chuva intensa, como os da Região Serrana, a Defesa Civil de um município precisa saber rapidamente quais dos próximos dias trazem risco. Este painel web permite buscar qualquer cidade do Brasil, escolher a correta entre as cidades homônimas (mostrando o estado), e ver a previsão de 7 dias com chuva (mm), probabilidade (%) e temperatura máxima. Cada dia recebe uma classificação de risco, e os dias de risco alto ou muito alto são destacados em um resumo no topo da tela.

## Funcionalidades

- Busca de município por nome, com lista de resultados no formato **Nome — Estado**, exigindo escolha manual (nenhuma cidade é selecionada automaticamente).
- Previsão diária dos próximos 7 dias: chuva prevista (mm), probabilidade de chuva (%) e temperatura máxima (°C).
- Dia da semana junto da data em cada linha da previsão (alteração manual, ver seção própria).
- Classificação de risco por dia (baixo, moderado, alto, muito alto, sem dados), com regras descritas abaixo.
- Banner de resumo e destaque visual nas linhas de risco alto e muito alto; mensagem tranquilizadora quando não há dias críticos.
- Estados de tela: carregando, erro de rede/API fora do ar, busca sem resultado, entrada inválida e campos `null` (exibidos como "—").

## Estrutura do projeto

```text
.
├── backend/
│   ├── app.py              # Servidor Flask (serve o front-end e expõe /api/*)
│   ├── risco.py            # Função pura de classificação de risco e resumo de alertas
│   └── requirements.txt    # Dependências Python (Flask, requests, pytest)
├── frontend/
│   ├── index.html          # Estrutura da página única
│   ├── style.css           # Estilos e destaques visuais de risco
│   └── app.js              # Consumo da API e manipulação segura do DOM
├── tests/
│   └── test_risco.py       # Testes automatizados com pytest
├── docs/
│   ├── prints/             # Prints da aplicação e do processo
│   └── agente/             # Plano, tarefas e walkthrough gerados no Antigravity
├── .gitignore
└── README.md
```

## APIs usadas

Todas gratuitas e sem chave ([Open-Meteo](https://open-meteo.com/)). O back-end Flask atua como intermediário e serve o front-end.

**APIs externas (Open-Meteo):**

- Geocoding (nome da cidade para latitude e longitude):
  `https://geocoding-api.open-meteo.com/v1/search?name=Petropolis&count=5&language=pt&countryCode=BR`
- Forecast (previsão diária de 7 dias):
  `https://api.open-meteo.com/v1/forecast?latitude=-22.505&longitude=-43.179&daily=precipitation_sum,precipitation_probability_max,temperature_2m_max&timezone=America/Sao_Paulo&forecast_days=7`

**Endpoints do próprio back-end:**

### `GET /api/cidades?nome=<termo>`

Busca até 5 municípios no Brasil. Exige pelo menos 2 caracteres. O campo `estado` vem de `admin1` e serve para distinguir cidades homônimas.

```http
GET /api/cidades?nome=Petropolis
```

```json
{
  "cidades": [
    {
      "id": 3453643,
      "nome": "Petrópolis",
      "estado": "Rio de Janeiro",
      "latitude": -22.505,
      "longitude": -43.179
    }
  ]
}
```

### `GET /api/previsao?lat=<latitude>&lon=<longitude>`

Retorna a previsão diária de 7 dias (`timezone=America/Sao_Paulo`) com a classificação de risco e o resumo de alertas.

```http
GET /api/previsao?lat=-22.505&lon=-43.179
```

```json
{
  "dias": [
    {
      "data": "2026-12-08",
      "chuva_mm": 12.4,
      "probabilidade_pct": 80,
      "temp_max_c": 25.1,
      "risco": "moderado"
    },
    {
      "data": "2026-12-09",
      "chuva_mm": 42.0,
      "probabilidade_pct": 95,
      "temp_max_c": 22.8,
      "risco": "alto"
    }
  ],
  "resumo": {
    "tem_alerta": true,
    "dias_criticos": [
      {
        "data": "2026-12-09",
        "chuva_mm": 42.0,
        "risco": "alto"
      }
    ]
  }
}
```

## Regras de risco

A classificação diária é feita pela função pura `classificar_risco(mm)` em `backend/risco.py`, a partir do volume previsto (`precipitation_sum`, em mm). Os limites superiores de cada faixa são **inclusivos**:

| Volume de chuva (mm) | Nível de risco |
| :--- | :--- |
| `None`, valor negativo ou inválido | `sem dados` |
| de `0` até `10` (inclusive) | `baixo` |
| acima de `10` até `30` (inclusive) | `moderado` |
| acima de `30` até `50` (inclusive) | `alto` |
| acima de `50` | `muito alto` |

Exemplos nas fronteiras: `10` mm é **baixo**, `10,01` mm é **moderado**, `30` mm é **moderado**, `30,01` mm é **alto**, `50` mm é **alto** e `50,01` mm é **muito alto**.

Decisão de projeto: valores negativos (fisicamente impossíveis) são tratados como `sem dados`, para que o painel mostre a falha do dado em vez de quebrar ou passar uma falsa sensação de segurança.

Dias classificados como **alto** ou **muito alto** recebem destaque visual na tabela e entram no banner de alerta no topo.

## Como instalar e rodar (Windows / PowerShell)

Pré-requisito: **Python 3.11 ou superior**.

1. Abra o PowerShell na pasta raiz do projeto e crie o ambiente virtual:

```powershell
python -m venv .venv
```

2. Ative o ambiente virtual:

```powershell
.\.venv\Scripts\Activate.ps1
```

*(Se o PowerShell bloquear a execução de scripts, rode antes `Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser`.)*

3. Instale as dependências:

```powershell
pip install -r backend\requirements.txt
```

4. Execute os testes automatizados (todos devem passar):

```powershell
python -m pytest -v
```

5. Inicie o servidor:

```powershell
python backend\app.py
```

6. Abra o painel no navegador:

```text
http://127.0.0.1:5000
```

## Testes

Os testes ficam em `tests/test_risco.py` e cobrem a função `classificar_risco` nos valores de fronteira (`0`, `10`, `10.01`, `30`, `30.01`, `50`, `50.01`), em `None` e em valores negativos, além da função `resumir_alertas` com e sem dias de risco alto ou muito alto. Eles funcionam como uma rede de segurança das regras de negócio: se uma alteração quebrar um limite, o `pytest` falha e mostra qual valor deu errado.

## Prints da aplicação

| Descrição | Print |
| :--- | :--- |
| Configuração de segurança do agente (permissões de terminal) | ![Configuração de segurança](docs/prints/01-config-seguranca.png) |
| Comentário no Implementation Plan antes do Proceed | ![Comentário no plano](docs/prints/02-comentario-Implementation-plan.png) |
| Aplicação funcionando: busca de cidades e previsão de 7 dias | ![Aplicação funcionando](docs/prints/03-teste-aplicacao.png) |
| Fluxo de exceção: município inexistente | ![Município inexistente](docs/prints/04-teste-fluxo-de-excessao-municipio-inexistente.png) |
| Fluxo de exceção: sem internet | ![Sem internet](docs/prints/05-teste-fluxo-de-excessao-sem-internet.png) |
| Resultado após a melhoria manual (dia da semana) | ![Após melhoria manual](docs/prints/06-teste-apos-melhoria-manual.png) |
| Testes automatizados passando no pytest (fronteiras 0, 10, 10.01, 30, 30.01, 50, 50.01, `None` e negativos) | ![Pytest passando](docs/prints/07-pytest-passando.png) |
## Processo com o Google Antigravity

O projeto foi desenvolvido com o apoio do agente do Antigravity, seguindo o fluxo pedido na avaliação. Os registros estão em `docs/agente/` e `docs/prints/`.

- **Configuração de segurança:** o *Permission preset* e as permissões de ferramentas foram ajustados para que o agente peça minha aprovação antes de executar comandos de terminal. Na minha versão, o *Permission preset* corresponde ao "Security Preset" citado no enunciado. Cada comando foi lido e aprovado individualmente ("Yes, allow this time").
- **Prompt:** usei o prompt sugerido, melhorado com stack, estrutura de pastas, limites exatos de risco, testes de fronteira, estados de tela e regras do README (texto em `docs/agente/prompt.md`).
- **Plano revisado e comentado:** antes de clicar em *Proceed*, respondi às duas perguntas abertas do plano (renomear `test/` para `tests/` e tratar valor negativo como `sem dados`) e pedi três correções: (i) usar `textContent` em vez de `innerHTML` para dados vindos da API; (ii) testar também `resumir_alertas`; (iii) formatar datas dividindo a string `AAAA-MM-DD`, sem `new Date()` com texto, para evitar perder um dia por causa do fuso horário.
- **Registros:** `docs/agente/plano.md`, `tarefas.md` e `walkthrough.md`.

## Minha contribuição manual

**Alteração feita sem o agente:** exibir o **dia da semana** junto da data em cada linha da previsão (por exemplo, "terça, 08/12/2026"), para o operador se orientar mais rápido no planejamento.

- **Arquivo:** `frontend/app.js`
- **Função alterada:** `formatarDataBR`. Como a tabela e o banner de alerta usam essa função, o dia da semana aparece nos dois.

**Antes:**

```js
  const [ano, mes, dia] = partes;
  if (!ano || !mes || !dia) {
    return "—";
  }
  return `${dia}/${mes}/${ano}`;
```

**Depois:**

```js
  const [ano, mes, dia] = partes;
  if (!ano || !mes || !dia) {
    return "—";
  }
  const diasSemana = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  const indice = new Date(Number(ano), Number(mes) - 1, Number(dia)).getDay();
  if (Number.isNaN(indice)) {
    return `${dia}/${mes}/${ano}`;
  }
  return `${diasSemana[indice]}, ${dia}/${mes}/${ano}`;
```

**Como funciona:** o `split` devolve texto, então converto com `Number(...)`. O `new Date(ano, mes - 1, dia)` recebe números separados (o mês começa em 0), o que cria a data no fuso local. Isso evita o erro de `new Date("2026-12-08")`, que interpreta o texto como meia-noite UTC e, no Brasil (UTC−3), mostraria o dia anterior. O `.getDay()` devolve de 0 (domingo) a 6 (sábado), usado como posição na lista de nomes. Se a data vier inválida, a função mostra só a data, sem quebrar.

**Verificação:** testei no navegador e conferi que 08/12/2026 aparece como terça-feira.

## Limitações conhecidas

- **Dependência de serviço externo:** a disponibilidade e a precisão das previsões dependem das APIs públicas do Open-Meteo e da conexão com a internet.
- **Só a chuva prevista entra no risco:** a classificação usa apenas o acumulado diário previsto na coordenada central da cidade. Não considera chuva acumulada nos dias anteriores, saturação do solo, declividade, áreas de risco mapeadas nem o nível dos rios.
- **Sem histórico ou persistência:** como não há banco de dados, consultas e alertas anteriores não são guardados.
- **Limite de 5 municípios na busca:** nomes muito comuns podem ter mais de 5 correspondências no Brasil, e algumas não aparecem.
- **Testes automatizados só nas regras de negócio:** o front-end e as rotas do Flask foram verificados manualmente, sem testes automáticos.
- **Sem alertas ativos:** o painel só informa quando alguém abre a página; não envia avisos à população.
