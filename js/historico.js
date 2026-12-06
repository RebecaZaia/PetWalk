const listaHistorico = document.querySelector("#lista-historico");
const detalhesPasseio = document.querySelector("#detalhes-passeio");
const conteudoDetalhes = document.querySelector("#conteudo-detalhes");
const elementoMapaHistorico = document.querySelector("#mapa-historico");

let mapaHistorico = null;

// Formata a data e o horário
function formatarData(data) {
    return new Date(data).toLocaleString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

// Formata a distância
function formatarDistancia(distancia) {
    if (!distancia || distancia < 1000) {
        return `${Math.round(distancia || 0)} m`;
    }
    return `${(distancia / 1000).toFixed(2)} km`;
}

// Formata a duração
function formatarDuracao(segundos) {
    const horas = Math.floor(segundos / 3600);
    const minutos = Math.floor((segundos % 3600) / 60);
    const segundosRestantes = segundos % 60;

    const formatar = (valor) => String(valor).padStart(2, "0");

    if (horas > 0) {
        return `${formatar(horas)}:${formatar(minutos)}:${formatar(segundosRestantes)}`;
    }
    return `${formatar(minutos)}:${formatar(segundosRestantes)}`;
}

// Evita interpretar dados cadastrados como HTML
function escaparHTML(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, (caractere) => {
        const caracteres = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };
        return caracteres[caractere];
    });
}

// Exibe todos os passeios salvos
function mostrarHistorico() {
    return Promise.all([
        listar("passeios"),
        listar("pets")
    ]).then(([passeios, pets]) => {
        if (passeios.length === 0) {
            listaHistorico.innerHTML = `<p class="estado-vazio">Você ainda não realizou nenhum passeio.</p>`;
            return;
        }

        // Mostra primeiro os passeios mais recentes
        passeios.sort((a, b) => {
            return new Date(b.fim || b.inicio) - new Date(a.fim || a.inicio);
        });

        listaHistorico.innerHTML = passeios.map((passeio) => {
            const pet = pets.find((item) => item.id === passeio.petId);
            const nomePet = pet ? pet.nome : "Pet não encontrado";

            return `
                <article class="card-historico">
                    <div>
                        <h3>${escaparHTML(nomePet)}</h3>
                        <p>${formatarData(passeio.inicio)}</p>
                        <p>Distância: ${formatarDistancia(passeio.distancia)}</p>
                        <p>Duração: ${formatarDuracao(passeio.duracao || 0)}</p>
                    </div>

                    <div class="acoes-historico">
                        <button
                            type="button"
                            class="botao"
                            onclick="abrirDetalhesPasseio(${passeio.id})">
                            Ver detalhes
                        </button>

                        <button
                            type="button"
                            class="botao botao-excluir"
                            onclick="removerPasseio(${passeio.id})">
                            Excluir
                        </button>
                    </div>
                </article>
            `;
        }).join("");
    });
}

// Abre os detalhes de um passeio
function abrirDetalhesPasseio(id) {
    Promise.all([
        buscar("passeios", id),
        listar("pets")
    ]).then(([passeio, pets]) => {
        if (!passeio) {
            conteudoDetalhes.innerHTML = `<p class="estado-vazio">Passeio não encontrado.</p>`;
            return;
        }

        const pet = pets.find((item) => item.id === passeio.petId);
        const nomePet = pet ? pet.nome : "Pet não encontrado";

        conteudoDetalhes.innerHTML = `
            <button
                type="button"
                class="botao"
                onclick="fecharDetalhesPasseio()">
                Voltar ao histórico
            </button>

            <h2>Passeio de ${escaparHTML(nomePet)}</h2>

            <p><strong>Início:</strong> ${formatarData(passeio.inicio)}</p>

            <p><strong>Finalização:</strong>
                ${passeio.fim ? formatarData(passeio.fim) : "Não informado"}
            </p>

            <p><strong>Distância:</strong>
                ${formatarDistancia(passeio.distancia)}
            </p>

            <p><strong>Duração:</strong>
                ${formatarDuracao(passeio.duracao || 0)}
            </p>
        `;

        detalhesPasseio.hidden = false;
        listaHistorico.hidden = true;

        mostrarMapaHistorico(passeio.coordenadas || []);
    }).catch((erro) => {
        console.error("Erro ao abrir passeio:", erro);
        conteudoDetalhes.innerHTML = `<p class="estado-vazio">Não foi possível carregar os detalhes.</p>`;
    });
}

// Exibe o trajeto registrado no mapa
function mostrarMapaHistorico(coordenadas) {
    if (mapaHistorico) {
        mapaHistorico.remove();
        mapaHistorico = null;
    }

    const pontos = coordenadas
        .filter((ponto) => Number.isFinite(ponto.lat) && Number.isFinite(ponto.lon))
        .map((ponto) => [ponto.lat, ponto.lon]);

    if (typeof L === "undefined") {
        elementoMapaHistorico.innerHTML = `<p class="estado-vazio">Não foi possível carregar o mapa. Verifique sua conexão.</p>`;
        return;
    }

    if (pontos.length === 0) {
        elementoMapaHistorico.innerHTML = `<p class="estado-vazio">Este passeio não possui coordenadas registradas.</p>`;
        return;
    }

    elementoMapaHistorico.innerHTML = "";

    mapaHistorico = L.map("mapa-historico").setView(pontos[0], 16);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(mapaHistorico);

    L.polyline(pontos, {
        color: "#344D40",
        weight: 5
    }).addTo(mapaHistorico);

    L.circleMarker(pontos[0], {
        radius: 8,
        color: "#344D40",
        fillColor: "#A8B99A",
        fillOpacity: 1
    }).addTo(mapaHistorico).bindPopup("Início do passeio");

    if (pontos.length > 1) {
        L.circleMarker(pontos[pontos.length - 1], {
            radius: 8,
            color: "#344D40",
            fillColor: "#E9AD8C",
            fillOpacity: 1
        }).addTo(mapaHistorico).bindPopup("Fim do passeio");
    }

    mapaHistorico.fitBounds(pontos, {
        padding: [25, 25],
        maxZoom: 17
    });

    setTimeout(() => mapaHistorico.invalidateSize(), 100);
}

// Volta para a lista de passeios
function fecharDetalhesPasseio() {
    detalhesPasseio.hidden = true;
    listaHistorico.hidden = false;

    if (mapaHistorico) {
        mapaHistorico.remove();
        mapaHistorico = null;
    }
}

// Exclui um passeio do histórico
function removerPasseio(id) {
    const confirmar = window.confirm("Deseja realmente excluir este passeio? Essa ação não pode ser desfeita.");

    if (!confirmar) return;

    excluir("passeios", id)
        .then(() => {
            if (!detalhesPasseio.hidden) {
                fecharDetalhesPasseio();
            }
            return mostrarHistorico();
        })
        .catch((erro) => {
            console.error("Erro ao excluir passeio:", erro);
            alert("Não foi possível excluir o passeio.");
        });
}

// Carrega o histórico ao abrir a página
mostrarHistorico().catch((erro) => {
    console.error("Erro ao carregar histórico:", erro);
    listaHistorico.innerHTML = `<p class="estado-vazio">Não foi possível carregar o histórico.</p>`;
});