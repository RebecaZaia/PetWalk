function atualizarStatus() {
    const status = document.querySelector("#status");

    if (!status) return;

    if (navigator.onLine) {
        status.textContent = "Online";
        status.className = "online";
    } else {
        status.textContent = "Offline";
        status.className = "offline";
    }
}

window.addEventListener("online", atualizarStatus);
window.addEventListener("offline", atualizarStatus);

atualizarStatus();

// Registro do Service Worker
if ("serviceWorker" in navigator) {
    const caminhoSW = new URL("../sw.js", document.currentScript.src);

    navigator.serviceWorker
        .register(caminhoSW)
        .then((registro) => {
            console.log(
                "Service Worker registrado com sucesso:",
                registro
            );
        })
        .catch((erro) => {
            console.error(
                "Erro ao registrar Service Worker:",
                erro
            );
        });
}