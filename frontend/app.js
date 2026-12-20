const formBusca = document.getElementById("form-busca");
const inputCidade = document.getElementById("input-cidade");
const btnBuscar = document.getElementById("btn-buscar");
const statusBusca = document.getElementById("status-busca");
const blocoResultados = document.getElementById("bloco-resultados");
const listaCidades = document.getElementById("lista-cidades");

const secaoPrevisao = document.getElementById("secao-previsao");
const tituloCidade = document.getElementById("titulo-cidade");
const statusPrevisao = document.getElementById("status-previsao");
const bannerResumo = document.getElementById("banner-resumo");
const bannerTitulo = document.getElementById("banner-titulo");
const bannerTexto = document.getElementById("banner-texto");
const tabelaWrapper = document.getElementById("tabela-wrapper");
const tbodyPrevisao = document.getElementById("tbody-previsao");

function mostrarMensagem(elemento, texto, tipo) {
  elemento.textContent = texto;
  elemento.className = `mensagem-status ${tipo}`;
}

function ocultarElemento(elemento) {
  elemento.classList.add("oculto");
}

function exibirElemento(elemento) {
  elemento.classList.remove("oculto");
}

function formatarDataBR(dataIso) {
  if (typeof dataIso !== "string") {
    return "—";
  }
  const partes = dataIso.trim().split("-");
  if (partes.length !== 3) {
    return dataIso.trim() || "—";
  }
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
}

function formatarNumero(valor, sufixo, casasDecimais = 1) {
  if (valor === null || valor === undefined || typeof valor === "boolean") {
    return "—";
  }
  const numero = Number(valor);
  if (Number.isNaN(numero)) {
    return "—";
  }
  const formatado =
    casasDecimais > 0
      ? numero.toFixed(casasDecimais).replace(".", ",")
      : String(Math.round(numero));
  return `${formatado}${sufixo}`;
}

function classeRisco(risco) {
  if (risco === "baixo") return "risco-baixo";
  if (risco === "moderado") return "risco-moderado";
  if (risco === "alto") return "risco-alto";
  if (risco === "muito alto") return "risco-muito-alto";
  return "risco-sem-dados";
}

function classificarRisco(mm) {
  if (mm === null || mm === undefined || typeof mm === "boolean") {
    return "sem dados";
  }
  const valor = Number(mm);
  if (!Number.isFinite(valor) || valor < 0) {
    return "sem dados";
  }
  if (valor <= 10) return "baixo";
  if (valor <= 30) return "moderado";
  if (valor <= 50) return "alto";
  return "muito alto";
}

async function buscarCidadesDiretaOpenMeteo(termo) {
  const params = new URLSearchParams({
    name: termo,
    count: "5",
    language: "pt",
    countryCode: "BR",
  });
  const resp = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`
  );
  if (!resp.ok) {
    throw new Error(`Open-Meteo geocoding HTTP ${resp.status}`);
  }
  const dados = await resp.json();
  const resultados = Array.isArray(dados.results) ? dados.results : [];
  return resultados.map((item) => ({
    id: item.id,
    nome: item.name,
    estado: item.admin1,
    latitude: item.latitude,
    longitude: item.longitude,
  }));
}

async function buscarPrevisaoDiretaOpenMeteo(lat, lon) {
  const params = new URLSearchParams({
    latitude: String(lat),
    longitude: String(lon),
    daily:
      "precipitation_sum,precipitation_probability_max,temperature_2m_max",
    timezone: "America/Sao_Paulo",
    forecast_days: "7",
  });
  const resp = await fetch(
    `https://api.open-meteo.com/v1/forecast?${params.toString()}`
  );
  if (!resp.ok) {
    throw new Error(`Open-Meteo forecast HTTP ${resp.status}`);
  }
  const dados = await resp.json();
  const daily = dados.daily || {};
  const datas = Array.isArray(daily.time) ? daily.time : [];
  const chuvas = Array.isArray(daily.precipitation_sum)
    ? daily.precipitation_sum
    : [];
  const probs = Array.isArray(daily.precipitation_probability_max)
    ? daily.precipitation_probability_max
    : [];
  const temps = Array.isArray(daily.temperature_2m_max)
    ? daily.temperature_2m_max
    : [];

  return datas.map((data, i) => {
    const chuvaMm = i < chuvas.length ? chuvas[i] : null;
    const probPct = i < probs.length ? probs[i] : null;
    const tempMax = i < temps.length ? temps[i] : null;
    return {
      data,
      chuva_mm: chuvaMm,
      probabilidade_pct: probPct,
      temp_max_c: tempMax,
      risco: classificarRisco(chuvaMm),
    };
  });
}

function renderizarCidades(cidades) {
  listaCidades.replaceChildren();

  for (const cidade of cidades) {
    const li = document.createElement("li");
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "btn-cidade";

    const nomeSpan = document.createElement("span");
    const nome = cidade.nome || "—";
    const estado = cidade.estado || "Estado não informado";
    nomeSpan.textContent = `${nome} — ${estado}`;

    const coordsSpan = document.createElement("span");
    coordsSpan.className = "cidade-coords";
    const lat = formatarNumero(cidade.latitude, "", 2);
    const lon = formatarNumero(cidade.longitude, "", 2);
    coordsSpan.textContent = `(${lat}, ${lon})`;

    botao.appendChild(nomeSpan);
    botao.appendChild(coordsSpan);

    botao.addEventListener("click", () => {
      const botoes = listaCidades.querySelectorAll(".btn-cidade");
      for (const b of botoes) {
        b.classList.remove("selecionada");
      }
      botao.classList.add("selecionada");
      carregarPrevisao(cidade);
    });

    li.appendChild(botao);
    listaCidades.appendChild(li);
  }

  exibirElemento(blocoResultados);
}

function renderizarResumo(dias) {
  const diasCriticos = dias.filter(
    (dia) => dia.risco === "alto" || dia.risco === "muito alto"
  );

  if (diasCriticos.length > 0) {
    bannerResumo.className = "banner-resumo alerta";
    bannerTitulo.textContent =
      "Atenção: há dias com risco alto ou muito alto de chuva";
    const resumoItens = diasCriticos.map((dia) => {
      const dataFmt = formatarDataBR(dia.data);
      const chuvaFmt = formatarNumero(dia.chuva_mm, " mm", 1);
      return `${dataFmt} (${dia.risco}, ${chuvaFmt})`;
    });
    bannerTexto.textContent = `Dias em alerta: ${resumoItens.join("; ")}.`;
  } else {
    bannerResumo.className = "banner-resumo tranquilo";
    bannerTitulo.textContent =
      "Situação sob controle nos próximos 7 dias";
    bannerTexto.textContent =
      "Não há previsão de dias com risco alto ou muito alto de chuva para este município.";
  }

  exibirElemento(bannerResumo);
}

function renderizarTabela(dias) {
  tbodyPrevisao.replaceChildren();

  for (const dia of dias) {
    const tr = document.createElement("tr");
    if (dia.risco === "alto") {
      tr.className = "linha-alto";
    } else if (dia.risco === "muito alto") {
      tr.className = "linha-muito-alto";
    }

    const tdData = document.createElement("td");
    tdData.textContent = formatarDataBR(dia.data);

    const tdChuva = document.createElement("td");
    tdChuva.textContent = formatarNumero(dia.chuva_mm, " mm", 1);

    const tdProb = document.createElement("td");
    tdProb.textContent = formatarNumero(dia.probabilidade_pct, "%", 0);

    const tdTemp = document.createElement("td");
    tdTemp.textContent = formatarNumero(dia.temp_max_c, " °C", 1);

    const tdRisco = document.createElement("td");
    const badge = document.createElement("span");
    const riscoTexto = dia.risco || "sem dados";
    badge.className = `badge ${classeRisco(riscoTexto)}`;
    badge.textContent = riscoTexto;
    tdRisco.appendChild(badge);

    tr.appendChild(tdData);
    tr.appendChild(tdChuva);
    tr.appendChild(tdProb);
    tr.appendChild(tdTemp);
    tr.appendChild(tdRisco);

    tbodyPrevisao.appendChild(tr);
  }

  exibirElemento(tabelaWrapper);
}

async function carregarPrevisao(cidade) {
  const nome = cidade.nome || "—";
  const estado = cidade.estado || "Estado não informado";
  tituloCidade.textContent = `${nome} — ${estado}`;

  exibirElemento(secaoPrevisao);
  ocultarElemento(bannerResumo);
  ocultarElemento(tabelaWrapper);
  mostrarMensagem(statusPrevisao, "Carregando previsão de 7 dias...", "info");

  try {
    const params = new URLSearchParams({
      lat: String(cidade.latitude),
      lon: String(cidade.longitude),
    });
    const resposta = await fetch(`/api/previsao?${params.toString()}`);
    const dados = await resposta.json().catch(() => ({}));

    let dias;
    if (!resposta.ok) {
      if ([429, 502, 503, 504].includes(resposta.status)) {
        try {
          dias = await buscarPrevisaoDiretaOpenMeteo(
            cidade.latitude,
            cidade.longitude
          );
        } catch (_fallbackErr) {
          mostrarMensagem(
            statusPrevisao,
            dados.erro || "Não foi possível obter a previsão do tempo.",
            "erro"
          );
          return;
        }
      } else {
        mostrarMensagem(
          statusPrevisao,
          dados.erro || "Não foi possível obter a previsão do tempo.",
          "erro"
        );
        return;
      }
    } else {
      dias = Array.isArray(dados.dias) ? dados.dias : [];
    }
    if (dias.length === 0) {
      mostrarMensagem(
        statusPrevisao,
        "A API não retornou dados diários para este município.",
        "aviso"
      );
      return;
    }

    ocultarElemento(statusPrevisao);
    renderizarResumo(dias);
    renderizarTabela(dias);
  } catch (_err) {
    mostrarMensagem(
      statusPrevisao,
      "Erro de rede ou serviço indisponível ao carregar a previsão.",
      "erro"
    );
  }
}

formBusca.addEventListener("submit", async (evento) => {
  evento.preventDefault();
  const termo = inputCidade.value.trim();

  ocultarElemento(blocoResultados);
  listaCidades.replaceChildren();

  if (termo.length < 2) {
    mostrarMensagem(
      statusBusca,
      "Entrada inválida: digite pelo menos 2 caracteres para buscar.",
      "aviso"
    );
    return;
  }

  btnBuscar.disabled = true;
  mostrarMensagem(statusBusca, "Buscando municípios...", "info");

  try {
    const params = new URLSearchParams({ nome: termo });
    const resposta = await fetch(`/api/cidades?${params.toString()}`);
    const dados = await resposta.json().catch(() => ({}));

    let cidades;
    if (!resposta.ok) {
      if ([429, 502, 503, 504].includes(resposta.status)) {
        try {
          cidades = await buscarCidadesDiretaOpenMeteo(termo);
        } catch (_fallbackErr) {
          mostrarMensagem(
            statusBusca,
            dados.erro || "Não foi possível concluir a busca de cidades.",
            "erro"
          );
          return;
        }
      } else {
        mostrarMensagem(
          statusBusca,
          dados.erro || "Não foi possível concluir a busca de cidades.",
          "erro"
        );
        return;
      }
    } else {
      cidades = Array.isArray(dados.cidades) ? dados.cidades : [];
    }
    if (cidades.length === 0) {
      mostrarMensagem(
        statusBusca,
        `Nenhuma cidade brasileira encontrada para "${termo}".`,
        "aviso"
      );
      return;
    }

    ocultarElemento(statusBusca);
    renderizarCidades(cidades);
  } catch (_err) {
    mostrarMensagem(
      statusBusca,
      "Erro de rede ou API fora do ar. Verifique sua conexão e tente novamente.",
      "erro"
    );
  } finally {
    btnBuscar.disabled = false;
  }
});
