const formPet = document.querySelector("#form-pet");
const listaPets = document.querySelector("#lista-pets");
const avisoPet = document.querySelector("#aviso-pet");

// Exibe os pets cadastrados
function mostrarPets() {
    return listar("pets").then((pets) => {
        if (pets.length === 0) {
            listaPets.innerHTML = `<p class="estado-vazio">Você ainda não cadastrou nenhum pet.</p>`;
            return;
        }
        listaPets.innerHTML = pets.map((pet) => itemPetHTML(pet)).join("");
    });
}

// Monta o HTML de cada pet
function itemPetHTML(pet) {
    const foto = pet.foto
        ? `<img src="${pet.foto}" alt="Foto de ${pet.nome}">`
        : `<div class="foto-pet-vazia">🐾</div>`;

    const idade = pet.idade !== ""
        ? `<p>${pet.idade} anos</p>`
        : "";

    const raca = pet.raca
        ? `<p>${pet.raca}</p>`
        : "";

    return `
        <article class="card-pet">
            ${foto}

            <div class="info-pet">
                <h3>${pet.nome}</h3>
                ${idade}
                ${raca}
            </div>

            <button
                type="button"
                class="botao"
                onclick="removerPet(${pet.id})">
                Excluir
            </button>
        </article>
    `;
}

// Converte a fotografia em uma URL de dados
function converterFoto(arquivo) {
    return new Promise((resolve, reject) => {
        if (!arquivo) {
            resolve("");
            return;
        }
        const leitor = new FileReader();
        leitor.onload = () => resolve(leitor.result);
        leitor.onerror = () => reject(leitor.error);
        leitor.readAsDataURL(arquivo);
    });
}

// Cadastra um novo pet
function cadastrarPet(pet) {
    return salvar("pets", pet).then(() => mostrarPets());
}

// Exclui um pet
function removerPet(id) {
    const confirmar = window.confirm("Deseja realmente excluir este pet?");

    if (!confirmar) return;

    excluir("pets", id)
        .then(() => mostrarPets())
        .then(() => { avisoPet.textContent = "Pet excluído com sucesso!"; })
        .catch((erro) => {
            console.error("Erro ao excluir pet:", erro);
            avisoPet.textContent = "Não foi possível excluir o pet.";
        });
}

// Envio do formulário
formPet.addEventListener("submit", (evento) => {
    evento.preventDefault();

    const nome = formPet.nome.value.trim();
    const idade = formPet.idade.value;
    const raca = formPet.raca.value.trim();
    const arquivo = formPet.foto.files[0];

    if (!nome) {
        avisoPet.textContent = "Informe o nome do pet.";
        return;
    }

    if (idade !== "" && Number(idade) < 0) {
        avisoPet.textContent = "Informe uma idade válida.";
        return;
    }

    if (arquivo && !arquivo.type.startsWith("image/")) {
        avisoPet.textContent = "Selecione um arquivo de imagem válido.";
        return;
    }

    converterFoto(arquivo)
        .then((foto) => {
            return cadastrarPet({
                nome: nome,
                idade: idade,
                raca: raca,
                foto: foto
            });
        })
        .then(() => {
            formPet.reset();
            avisoPet.textContent = "Pet cadastrado com sucesso!";
        })
        .catch((erro) => {
            console.error("Erro ao cadastrar pet:", erro);
            avisoPet.textContent = "Não foi possível cadastrar o pet.";
        });
});

// Carrega os pets ao abrir a página
mostrarPets().catch((erro) => {
    console.error("Erro ao carregar pets:", erro);
    avisoPet.textContent = "Não foi possível carregar os pets.";
});
