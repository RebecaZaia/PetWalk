function mostrarInicio() {
    return Promise.all([
        listar("pets"),
        listar("passeios")
    ]).then(([pets, passeios]) => {
        atualizarContadores(pets, passeios);
        mostrarResumoPets(pets);
        mostrarUltimoPasseio(passeios, pets);
    });
}

// Atualiza os números do painel
function atualizarContadores(pets, passeios) {
    const totalPets = document.querySelector("#total-pets");
    const totalPasseios = document.querySelector("#total-passeios");

    if (totalPets) {
        totalPets.textContent = pets.length;
    }

    if (totalPasseios) {
        totalPasseios.textContent = passeios.length;
    }
}

// Exibe os pets cadastrados na página inicial
function mostrarResumoPets(pets) {
    const resumo = document.querySelector("#resumo-pets");

    if (!resumo) return;

    if (pets.length === 0) {
        resumo.innerHTML = `<p class="estado-vazio">Você ainda não cadastrou nenhum pet.</p>`;
        return;
    }

    resumo.innerHTML = pets.map((pet) => {
        const foto = pet.foto
            ? `<img src="${pet.foto}" alt="Foto de ${pet.nome}">`
            : `<div class="foto-pet-vazia">🐾</div>`;

        return `
            <article class="card-pet">
                ${foto}
                <div class="info-pet">
                    <h3>${pet.nome}</h3>
                    <p>${pet.raca || "Raça não informada"}</p>
                </div>
            </article>
        `;
    }).join("");
}

// Exibe o passeio mais recente
function mostrarUltimoPasseio(passeios, pets) {
    const ultimo = document.querySelector("#ultimo-passeio");

    if (!ultimo) return;

    if (passeios.length === 0) {
        ultimo.innerHTML = `<p class="estado-vazio">Você ainda não realizou nenhum passeio.</p>`;
        return;
    }

    const passeio = passeios
        .filter((item) => item.fim)
        .sort((a, b) => new Date(b.fim) - new Date(a.fim))[0];

    if (!passeio) {
        ultimo.innerHTML = `<p class="estado-vazio">Você ainda não finalizou nenhum passeio.</p>`;
        return;
    }

    const pet = pets.find((item) => item.id === passeio.petId);

    ultimo.innerHTML = `
        <div class="info-ultimo-passeio">
            <h3>${pet ? pet.nome : "Pet não encontrado"}</h3>
            <p>Distância: ${passeio.distancia || "Não informada"}</p>
            <p>Duração: ${passeio.duracao || "Não informada"}</p>
        </div>
    `;
}

// Carrega os dados ao abrir a página
mostrarInicio().catch((erro) => {
    console.error("Erro ao carregar página inicial:", erro);
});
