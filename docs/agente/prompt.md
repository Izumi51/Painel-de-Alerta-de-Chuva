Crie um painel web de alerta de chuva para a Defesa Civil, para qualquer cidade do Brasil. Mantenha TUDO simples e leve sem banco de dados, sem Docker, sem frameworks de front-end, poucas dependências e poucos arquivos.

Stack back-end em Python 3.11+ com Flask; front-end em HTML, CSS e JavaScript puro (sem build).

Estrutura (use as pastas que já existem) backend (app.py, risco.py, requirements.txt), frontend (index.html, style.css, app.js), tests (test_risco.py), docs. README.md e .gitignore na raiz.

APIs (gratuitas, sem chave)
- Geocoding httpsgeocoding-api.open-meteo.comv1searchname=Petropolis&count=5&language=pt&countryCode=BR
- Forecast httpsapi.open-meteo.comv1forecastlatitude=-22.505&longitude=-43.179&daily=precipitation_sum,precipitation_probability_max,temperature_2m_max&timezone=AmericaSao_Paulo&forecast_days=7

Back-end rotas apicidadesnome= e apiprevisaolat=&lon= que chamam as APIs (com timeout) e devolvem JSON. O front é servido pelo próprio Flask.

Requisitos
1. Campo de busca de cidade com lista de resultados mostrando nome + estado (admin1). O usuário escolhe uma; nunca pegar o primeiro automaticamente (há cidades homônimas).
2. Tabela ou cards dos 7 dias com chuva prevista (mm), probabilidade (%) e temperatura máxima.
3. Classificação de risco por dia, na função classificar_risco(mm) em backendrisco.py, pura e sem rede. Limites inclusivos pelo lado inferior até 10 mm = baixo; acima de 10 até 30 = moderado; acima de 30 até 50 = alto; acima de 50 = muito alto. Valor None = sem dados.
4. Destaque visual (cor) nos dias de risco alto e muito alto e mensagem-resumo no topo listando esses dias; mensagem tranquilizadora se não houver.
5. Testes pytest da função de classificação, incluindo fronteiras exatas 0, 10, 10.01, 30, 30.01, 50, 50.01, além de None e valor negativo.

Estados de tela carregando, erro de redeAPI fora do ar, busca sem resultado, entrada inválida (vazio ou menos de 2 caracteres) e campos null da API (mostrar —).

README em português com descrição do problema, endpoints com exemplo, regras de risco, como instalar e rodar (comandos exatos para WindowsPowerShell), seção Limitações conhecidas e uma seção Minha contribuição manual deixada em branco para eu preencher. Inclua .gitignore (.venv, __pycache__, .pytest_cache, .env). Não crie nem commite chaves ou .env.