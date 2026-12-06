const formFavorito = document.querySelector("#form-favorito");
const nomeLocal = document.querySelector("#nome-local");
const observacoes = document.querySelector("#observacoes");
const btnLocalFavorito = document.querySelector("#btn-local-favorito");
const statusLocal = document.querySelector("#status-local");
const listaFavoritos = document.querySelector("#lista-favoritos");

let localAtual = null;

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

// Obtém a localização atual pelo GPS
function obterLocalFavorito() {
    statusLocal.textContent = "Obtendo sua localização...";
    btnLocalFavorito.disabled = true;

    pegarLocalizacao()
        .then((local) => {
            localAtual = local;
            statusLocal.textContent = `Localização obtida! Precisão aproximada: ${Math.round(local.precisao)} metros.`;
        })
        .catch((erro) => {
            console.error("Erro ao obter localização:", erro);

            if (erro.code === 1) {
                statusLocal.textContent = "Permita o acesso à localização para continuar.";
            } else if (erro.code === 2) {
                statusLocal.textContent = "Não foi possível identificar sua localização.";
            } else if (erro.code === 3) {
                statusLocal.textContent = "O tempo para obter a localização terminou. Tente novamente.";
            } else {
                statusLocal.textContent = "Não foi possível obter sua localização.";
            }
        })
        .finally(() => {
            btnLocalFavorito.disabled = false;
        });
}

// Exibe os lugares favoritos
function mostrarFavoritos() {
    return listar("favoritos").then((favoritos) => {
        if (favoritos.length === 0) {
            listaFavoritos.innerHTML = `<p class="estado-vazio">Você ainda não salvou nenhum lugar favorito.</p>`;
            return;
        }

        favoritos.sort((a, b) => {
            return new Date(b.data) - new Date(a.data);
        });

        listaFavoritos.innerHTML = favoritos.map((favorito) => {
            const observacao = favorito.observacoes
                ? `<p>${escaparHTML(favorito.observacoes)}</p>`
                : "";

            const mapa = Number.isFinite(favorito.lat) &&
                Number.isFinite(favorito.lon)
                ? `<a href="${linkMapa(favorito)}" target="_blank" rel="noopener noreferrer">Ver no mapa</a>`
                : "";

            return `
                <article class="card-favorito">
                    <div>
                        <h3>${escaparHTML(favorito.nome)}</h3>
                        ${observacao}
                        ${mapa}
                    </div>

                    <button
                        type="button"
                        class="botao botao-excluir"
                        onclick="removerFavorito(${favorito.id})">
                        Excluir
                    </button>
                </article>
            `;
        }).join("");
    });
}

// Salva um novo lugar favorito
function salvarFavorito(evento) {
    evento.preventDefault();

    const nome = nomeLocal.value.trim();
    const textoObservacoes = observacoes.value.trim();

    if (!nome) {
        statusLocal.textContent = "Informe o nome do lugar.";
        return;
    }

    if (!localAtual) {
        statusLocal.textContent = "Obtenha a localização do lugar antes de salvar.";
        return;
    }

    const favorito = {
        nome: nome,
        observacoes: textoObservacoes,
        lat: localAtual.lat,
        lon: localAtual.lon,
        data: new Date().toISOString()
    };

    salvar("favoritos", favorito)
        .then(() => {
            formFavorito.reset();
            localAtual = null;
            statusLocal.textContent = "Lugar salvo nos favoritos!";
            return mostrarFavoritos();
        })
        .catch((erro) => {
            console.error("Erro ao salvar favorito:", erro);
            statusLocal.textContent = "Não foi possível salvar o lugar.";
        });
}

// Exclui um lugar favorito
function removerFavorito(id) {
    const confirmar = window.confirm("Deseja realmente excluir este lugar dos favoritos?");

    if (!confirmar) return;

    excluir("favoritos", id)
        .then(() => {
            statusLocal.textContent = "Lugar excluído dos favoritos!";
            return mostrarFavoritos();
        })
        .catch((erro) => {
            console.error("Erro ao excluir favorito:", erro);
            statusLocal.textContent = "Não foi possível excluir o lugar.";
        });
}

// Eventos
btnLocalFavorito.addEventListener("click", obterLocalFavorito);
formFavorito.addEventListener("submit", salvarFavorito);

// Carrega os favoritos ao abrir a página
mostrarFavoritos().catch((erro) => {
    console.error("Erro ao carregar favoritos:", erro);
    statusLocal.textContent = "Não foi possível carregar os favoritos.";
});