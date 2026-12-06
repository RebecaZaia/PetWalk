function aviso(texto, seletor = "#aviso-pet") {
    const elemento = document.querySelector(seletor);
    if (elemento) {
        elemento.textContent = texto;
    }
}

// Obtém a localização atual
function pegarLocalizacao() {
    return new Promise((resolve, reject) => {
        if (!("geolocation" in navigator)) {
            reject(new Error("Seu navegador não oferece suporte ao GPS."));
            return;
        }

        navigator.geolocation.getCurrentPosition(
            (posicao) => {
                resolve({
                    lat: posicao.coords.latitude,
                    lon: posicao.coords.longitude,
                    precisao: posicao.coords.accuracy,
                    timestamp: posicao.timestamp
                });
            },
            (erro) => reject(erro),
            {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 0
            }
        );
    });
}

// Acompanha a localização durante o passeio
function acompanharLocalizacao(atualizar, erro) {
    if (!("geolocation" in navigator)) {
        erro(new Error("Seu navegador não oferece suporte ao GPS."));
        return null;
    }

    return navigator.geolocation.watchPosition(
        (posicao) => {
            atualizar({
                lat: posicao.coords.latitude,
                lon: posicao.coords.longitude,
                precisao: posicao.coords.accuracy,
                timestamp: posicao.timestamp
            });
        },
        erro,
        {
            enableHighAccuracy: true,
            timeout: 15000,
            maximumAge: 0
        }
    );
}

// Interrompe o acompanhamento da localização
function pararAcompanhamento(id) {
    if (id !== null && id !== undefined) {
        navigator.geolocation.clearWatch(id);
    }
}

// Cria um link para visualizar a localização no OpenStreetMap
function linkMapa(local) {
    return (
        "https://www.openstreetmap.org/" +
        `?mlat=${local.lat}&mlon=${local.lon}` +
        `#map=17/${local.lat}/${local.lon}`
    );
}

// Compartilha informações
function compartilhar(texto) {
    if (navigator.share) {
        return navigator.share({
            title: "PetWalk",
            text: texto
        });
    }

    if (navigator.clipboard) {
        return navigator.clipboard.writeText(texto)
            .then(() => aviso("Texto copiado!", "#status-passeio"))
            .catch(() => aviso("Não foi possível compartilhar.", "#status-passeio"));
    }

    aviso("Compartilhamento indisponível.", "#status-passeio");
}

// Solicita permissão para notificações
function pedirPermissao() {
    if (!("Notification" in window)) {
        return Promise.resolve("indisponível");
    }
    return Notification.requestPermission();
}

// Exibe uma notificação
function notificar(titulo, corpo) {
    if (!("Notification" in window)) {
        return Promise.resolve();
    }

    if (Notification.permission !== "granted") {
        return Promise.resolve();
    }

    return navigator.serviceWorker.ready.then((registro) => {
        return registro.showNotification(titulo, {
            body: corpo,
            icon: "/icons/icon-192.png",
            badge: "/icons/icon-192.png",
            tag: "petwalk"
        });
    });
}
