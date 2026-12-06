const selectPet = document.querySelector("#pet-passeio");
const btnIniciar = document.querySelector("#btn-iniciar");
const btnFinalizar = document.querySelector("#btn-finalizar");
const statusPasseio = document.querySelector("#status-passeio");
const elementoDistancia = document.querySelector("#distancia");
const elementoDuracao = document.querySelector("#duracao");
const elementoMapa = document.querySelector("#mapa");
const selectIntervaloAgua = document.querySelector("#intervalo-agua");
const statusLembrete = document.querySelector("#status-lembrete");

// Dados do passeio em andamento
let passeioAtual = null;
let idAcompanhamento = null;
let intervaloDuracao = null;
let intervaloAgua = null;

// Elementos do mapa
let mapa = null;
let linhaTrajeto = null;
let marcadorAtual = null;

// Carrega os pets cadastrados no seletor
function carregarPets() {
    return listar("pets").then((pets) => {
        selectPet.innerHTML = `<option value="">Selecione um pet</option>`;

        pets.forEach((pet) => {
            selectPet.innerHTML += `<option value="${pet.id}">${pet.nome}</option>`;
        });
    });
}

// Calcula a distância entre duas coordenadas
function calcularDistancia(ponto1, ponto2) {
    const raioTerra = 6371000;

    const radianos = (graus) => graus * Math.PI / 180;

    const lat1 = radianos(ponto1.lat);
    const lat2 = radianos(ponto2.lat);

    const diferencaLat = radianos(ponto2.lat - ponto1.lat);
    const diferencaLon = radianos(ponto2.lon - ponto1.lon);

    const a =
        Math.sin(diferencaLat / 2) ** 2 +
        Math.cos(lat1) *
        Math.cos(lat2) *
        Math.sin(diferencaLon / 2) ** 2;

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return raioTerra * c;
}

// Formata a distância para exibição
function formatarDistancia(distancia) {
    if (distancia < 1000) {
        return `${Math.round(distancia)} m`;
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

// Inicializa o mapa
function iniciarMapa(local) {
    if (typeof L === "undefined") {
        elementoMapa.innerHTML = `<p class="estado-vazio">Não foi possível carregar o mapa. Verifique sua conexão.</p>`;
        return;
    }

    elementoMapa.innerHTML = "";

    mapa = L.map("mapa").setView([local.lat, local.lon], 17);

    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
    }).addTo(mapa);

    linhaTrajeto = L.polyline(
        [[local.lat, local.lon]],
        { color: "#344D40", weight: 5 }
    ).addTo(mapa);

    marcadorAtual = L.marker([local.lat, local.lon])
        .addTo(mapa)
        .bindPopup("Localização atual");

    mapa.invalidateSize();
}

// Atualiza a posição no mapa
function atualizarMapa(local) {
    if (!mapa) return;
    const coordenada = [local.lat, local.lon];
    linhaTrajeto.addLatLng(coordenada);
    marcadorAtual.setLatLng(coordenada);
    mapa.setView(coordenada, mapa.getZoom());
}

// Recebe uma nova localização
function registrarCoordenada(local) {
    if (!passeioAtual) return;

    // Ignora posições com precisão muito baixa
    if (local.precisao > 100) {
        statusPasseio.textContent ="Aguardando uma localização mais precisa...";
        return;
    }

    const coordenadas = passeioAtual.coordenadas;
    const ultima = coordenadas[coordenadas.length - 1];

    if (ultima) {
        const distancia = calcularDistancia(ultima, local);

        // Evita registrar pequenas oscilações do GPS
        if (distancia >= 3) {
            passeioAtual.distancia += distancia;
            coordenadas.push(local);
        }
    } else {
        coordenadas.push(local);
    }

    atualizarMapa(local);

    elementoDistancia.textContent = formatarDistancia(passeioAtual.distancia);
    statusPasseio.textContent = "Passeio em andamento.";
}

// Atualiza o cronômetro
function atualizarDuracao() {
    if (!passeioAtual) return;
    const segundos = Math.floor((Date.now() - new Date(passeioAtual.inicio).getTime()) / 1000);
    elementoDuracao.textContent = formatarDuracao(segundos);
}

// Atualiza a mensagem conforme o intervalo escolhido
function atualizarMensagemLembrete() {
    const minutos = Number(selectIntervaloAgua.value);
    statusLembrete.textContent =`Lembretes de hidratação a cada ${minutos} minutos.`;
}

// Inicia os lembretes de hidratação
function iniciarLembreteAgua() {
    clearInterval(intervaloAgua);

    const minutos = Number(selectIntervaloAgua.value);
    const milissegundos = minutos * 60 * 1000;

    statusLembrete.textContent = `Lembrete de água ativado a cada ${minutos} minutos.`;

    intervaloAgua = setInterval(() => {
        const mensagem = "Hora de oferecer água! Faça uma pausa para seu pet se hidratar.";
        statusLembrete.textContent = mensagem;
        notificar("Hora de hidratar!", mensagem);
    }, milissegundos);
}

// Inicia um passeio
function iniciarPasseio() {
    const petId = Number(selectPet.value);

    if (!petId) {
        statusPasseio.textContent = "Selecione um pet primeiro.";
        return;
    }

    // Solicita permissão para enviar notificações
    if ("Notification" in window &&
        Notification.permission === "default") {
        pedirPermissao();
    }

    btnIniciar.disabled = true;
    statusPasseio.textContent = "Obtendo sua localização...";

    pegarLocalizacao()
        .then((local) => {
            passeioAtual = {
                petId: petId,
                inicio: new Date().toISOString(),
                fim: null,
                distancia: 0,
                duracao: 0,
                coordenadas: [],
                fotos: []
            };

            iniciarMapa(local);
            registrarCoordenada(local);

            btnFinalizar.disabled = false;

            // Bloqueia os campos durante o passeio
            selectPet.disabled = true;
            selectIntervaloAgua.disabled = true;

            intervaloDuracao = setInterval(atualizarDuracao, 1000);
            iniciarLembreteAgua();

            idAcompanhamento = acompanharLocalizacao(
                registrarCoordenada,
                (erro) => {
                    console.error("Erro no acompanhamento do GPS:", erro);
                    statusPasseio.textContent = "Não foi possível atualizar sua localização. Verifique o GPS.";
                }
            );
        })
        .catch((erro) => {
            console.error("Erro ao obter localização:", erro);

            btnIniciar.disabled = false;

            if (erro.code === 1) {
                statusPasseio.textContent = "Permita o acesso à localização para iniciar o passeio.";
            } else if (erro.code === 2) {
                statusPasseio.textContent = "Não foi possível identificar sua localização.";
            } else if (erro.code === 3) {
                statusPasseio.textContent = "O tempo para obter a localização terminou. Tente novamente.";
            } else {
                statusPasseio.textContent = "Não foi possível iniciar o passeio.";
            }
        });
}

// Finaliza e salva o passeio
function finalizarPasseio() {
    if (!passeioAtual) return;

    pararAcompanhamento(idAcompanhamento);
    idAcompanhamento = null;

    clearInterval(intervaloDuracao);
    intervaloDuracao = null;

    // Interrompe os lembretes de hidratação
    clearInterval(intervaloAgua);
    intervaloAgua = null;

    statusLembrete.textContent = "Lembretes de hidratação pausados.";
    passeioAtual.fim = new Date().toISOString();
    passeioAtual.duracao = Math.floor((new Date(passeioAtual.fim) - new Date(passeioAtual.inicio)) / 1000);
    statusPasseio.textContent = "Salvando passeio...";

    salvar("passeios", passeioAtual)
        .then(() => {
            passeioAtual = null;

            btnIniciar.disabled = false;
            btnFinalizar.disabled = true;

            // Libera os campos novamente
            selectPet.disabled = false;
            selectIntervaloAgua.disabled = false;

            statusPasseio.textContent = "Passeio salvo com sucesso!";

            notificar(
                "Passeio finalizado!",
                "Seu passeio foi salvo no histórico do PetWalk."
            );

            atualizarMensagemLembrete();
            return carregarPets();
        })
        .catch((erro) => {
            console.error("Erro ao salvar passeio:", erro);

            statusPasseio.textContent = "Não foi possível salvar o passeio.";

            // Mantém os dados em memória para permitir tentar novamente.
            btnIniciar.disabled = true;
            btnFinalizar.disabled = false;

            iniciarLembreteAgua();
        });
}

// Eventos dos botões
btnIniciar.addEventListener("click", iniciarPasseio);
btnFinalizar.addEventListener("click", finalizarPasseio);

// Atualiza a mensagem quando o intervalo é alterado
selectIntervaloAgua.addEventListener("change", atualizarMensagemLembrete );

// Carrega a mensagem inicial
atualizarMensagemLembrete();

// Carrega os pets ao abrir a página
carregarPets().catch((erro) => {
    console.error("Erro ao carregar pets:", erro);
    statusPasseio.textContent = "Não foi possível carregar os pets.";
});
