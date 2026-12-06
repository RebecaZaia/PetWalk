function promessa(pedido) {
    return new Promise((resolve, reject) => {
        pedido.onsuccess = () => resolve(pedido.result);
        pedido.onerror = () => reject(pedido.error);
    });
}

function abrirBanco() {
    const pedido = indexedDB.open("petwalk-db", 1);

    pedido.onupgradeneeded = () => {
        const db = pedido.result;

        db.createObjectStore("pets", {
            keyPath: "id",
            autoIncrement: true
        });

        const passeios = db.createObjectStore("passeios", {
            keyPath: "id",
            autoIncrement: true
        });

        passeios.createIndex("petId", "petId", {
            unique: false
        });

        db.createObjectStore("favoritos", {
            keyPath: "id",
            autoIncrement: true
        });
    };
    return promessa(pedido);
}

function store(nome, modo) {
    return abrirBanco().then((db) => {
        return db.transaction(nome, modo).objectStore(nome);
    });
}

function listar(nome) {
    return store(nome, "readonly").then((s) => promessa(s.getAll()));
}

function buscar(nome, id) {
    return store(nome, "readonly").then((s) => promessa(s.get(Number(id))));
}

function salvar(nome, objeto) {
    return store(nome, "readwrite").then((s) => promessa(s.put(objeto)));
}

function excluir(nome, id) {
    return store(nome, "readwrite").then((s) => promessa(s.delete(Number(id))));
}

function limpar(nome) {
    return store(nome, "readwrite").then((s) => promessa(s.clear()));
}
