console.log("Catálogo de Filmes funcionando!");

const SUPABASE_URL = "https://bgjtutoqhbrkiamadcsn.supabase.co";
const SUPABASE_CHAVE_PUBLICA = "sb_publishable_9JPDybTWsnPCvSIT_jZBxQ_QAt0PcLn";
const banco = window.supabase.createClient(SUPABASE_URL, SUPABASE_CHAVE_PUBLICA);

let filmes =[];


async function carregarFilmes() {
  const resposta = await banco.from("filme").select("*").order("titulo");
  if (resposta.error) {
    console.log("Erro ao buscar filmes:", resposta.error);
    return;
  }
  filmes = resposta.data;
  mostrarFilmes();
}

function normalizar(texto) {
  return texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}
function mostrarPrateleira() {
	const prateleira = document.getElementById("prateleira");
	const emEstoque = filmes.filter(function (filme) {
	return filme.quantidade > 0;
	});
	prateleira.innerHTML = emEstoque.map(function (filme) {
	if (filme.capa && filme.capa.startsWith("http")) {
      return '<img class="capa-prateleira" src="' + filme.capa + '" alt="' + filme.titulo + '" data-titulo="' + filme.titulo + '">';
    }
    return '<div class="capa-prateleira" data-titulo="' + filme.titulo + '">🎬</div>';
  }).join("");
}
function mostrarFilmes() {
  const termo = normalizar(document.getElementById("busca").value.trim());
  const lista = document.getElementById("lista-filmes");
		  if (termo !== "") {
    document.getElementById("prateleira").innerHTML = "";
  }
		if (termo === "") {
	 	 lista.innerHTML = "";
	 	 mostrarPrateleira();
		return;
}
  const encontrados = filmes.filter(function (filme) {
    return normalizar(filme.titulo).includes(termo)
        || normalizar(filme.ator).includes(termo)
        || normalizar(filme.produtora).includes(termo);
  });

  if (encontrados.length === 0) {
    lista.innerHTML = "<li>Não tem em estoque</li>";
    return;
  }

  lista.innerHTML = encontrados.map(function (filme) {
        const capaHtml = filme.capa && filme.capa.startsWith("http")
      ? "<img class=\"capa-filme\" src=\"" + filme.capa + "\" alt=\"Capa de " + filme.titulo + "\">"
      : filme.capa + " ";
    return "<li>" + capaHtml + "<strong>" + filme.titulo + "</strong> — " + filme.quantidade +
     " em estoque<br><small>" + filme.ator + " · " + filme.produtora + "</small>" +
      (filme.sinopse ? "<details><summary>Sinopse</summary><small>" +
         filme.sinopse + "</small></details>" : "") + "<br><button class=\"botao-editar\" type=\"button\" data-titulo=\"" +
          filme.titulo + "\">Editar</button> <button class=\"botao-excluir\" type=\"button\" data-titulo=\"" +
           filme.titulo + "\">Excluir</button></li>";
     }).join("");
}

document.getElementById("busca").addEventListener("input", mostrarFilmes);
mostrarFilmes();
document.getElementById("botao-cadastrar").addEventListener("click", function () {
  const formulario = document.getElementById("formulario-cadastro");
  formulario.style.display = formulario.style.display === "none" ? "block" : "none";
});

let tituloEditando = null;
document.getElementById("lista-filmes").addEventListener("click", async function (evento) {
  if (!evento.target.classList.contains("botao-excluir")) {
    return;
  }

  const titulo = evento.target.dataset.titulo;

  if (!confirm("Excluir " + titulo + " do catálogo?")) {
    return;
  }

  const resposta = await banco.from("filme").delete().eq("titulo", titulo);

  if (resposta.error) {
    alert("Não excluiu na nuvem. Tenta de novo.");
    console.log("Erro ao excluir:", resposta.error);
    return;
  }

  await carregarFilmes();
});
document.getElementById("botao-salvar").addEventListener("click", async function () {
  const titulo = document.getElementById("novo-titulo").value.trim();
  const ator = document.getElementById("novo-ator").value.trim();
  const produtora = document.getElementById("nova-produtora").value.trim();
  const quantidade = Number(document.getElementById("nova-quantidade").value) || 1;
  const sinopse = document.getElementById("nova-sinopse").value.trim();

  if (titulo === "") {
    alert("Digite o nome do filme.");
    return;
  }

  const jaExiste = filmes.some(function (filme) {
    return normalizar(filme.titulo) === normalizar(titulo) &&
      normalizar(filme.titulo) !== normalizar(tituloEditando || "");
  });
  if (jaExiste) {
    alert("Esse filme já está no catálogo!");
    return;
  }
    let capaEndereco = tituloEditando
    ? filmes.find(function (filme) { return filme.titulo === tituloEditando; }).capa
        : capaSugerida || "🎬";
  const arquivoCapa = document.getElementById("foto-camera").files[0] || document.getElementById("nova-capa").files[0];
    if (arquivoCapa && !capaSugerida) {
    const caminho = Date.now() + "-" + arquivoCapa.name.replace(/[^a-zA-Z0-9.]/g, "-");
    const envio = await banco.storage.from("capas").upload(caminho, arquivoCapa);
    if (envio.error) {
      alert("Não enviou a foto da capa. Tenta de novo.");
      console.log("Erro ao enviar capa:", envio.error);
      return;
    }
    capaEndereco = banco.storage.from("capas").getPublicUrl(caminho).data.publicUrl;
  }

  let resposta;
  if (tituloEditando) {
    const filmeAtual = filmes.find(function (filme) {
      return filme.titulo === tituloEditando;
    });
    resposta = await banco.from("filme").update({
      titulo: titulo, ator: ator, produtora: produtora,
      quantidade: quantidade, capa: capaEndereco, sinopse: sinopse
    }).eq("titulo", tituloEditando);
    tituloEditando = null;
    document.getElementById("botao-salvar").textContent = "Salvar filme";
  } else {
    resposta = await banco.from("filme").insert({
      titulo: titulo, ator: ator, produtora: produtora,
      quantidade: quantidade, capa: capaEndereco, sinopse: sinopse
    });
  }

  if (resposta.error) {
    alert("Não salvou na nuvem. Tenta de novo.");
    console.log("Erro ao salvar:", resposta.error);
    return;
  }

  await carregarFilmes();

  document.getElementById("novo-titulo").value = "";
  document.getElementById("novo-ator").value = "";
  document.getElementById("nova-produtora").value = "";
  document.getElementById("nova-quantidade").value = "";
  document.getElementById("nova-quantidade").style.display = "none";
  document.getElementById("nova-sinopse").value = "";
  document.getElementById("formulario-cadastro").style.display = "none";
  document.getElementById("busca").value = titulo;
 document.getElementById("nova-capa").value = "";
document.getElementById("foto-camera").value = "";
  mostrarFilmes();
});

document.getElementById("lista-filmes").addEventListener("click", function (evento) {
  if (!evento.target.classList.contains("botao-editar")) {
    return;
  }

  const filme = filmes.find(function (item) {
    return item.titulo === evento.target.dataset.titulo;
  });

  tituloEditando = filme.titulo;
  document.getElementById("novo-titulo").value = filme.titulo;
  document.getElementById("novo-ator").value = filme.ator;
  document.getElementById("nova-produtora").value = filme.produtora;
  document.getElementById("nova-quantidade").value = filme.quantidade;
  document.getElementById("nova-quantidade").style.display = "block";
  document.getElementById("nova-sinopse").value = filme.sinopse || "";
  document.getElementById("formulario-cadastro").style.display = "block";
  document.getElementById("botao-salvar").textContent = "Salvar alterações";
  window.scrollTo(0, 0);
});

async function verificarLogin() {
  const resposta = await banco.auth.getSession();

  if (resposta.data.session) {
    document.getElementById("tela-login").style.display = "none";
    document.getElementById("botao-sair").style.display = "block";
    await carregarFilmes();
  } else {
    document.getElementById("tela-login").style.display = "block";
    document.getElementById("botao-sair").style.display = "none";
    filmes = [];
    mostrarFilmes();
  }
}

document.getElementById("botao-entrar").addEventListener("click", async function () {
  const email = document.getElementById("login-email").value.trim();
  const senha = document.getElementById("login-senha").value;

  if (email === "" || senha === "") {
    alert("Digite o e-mail e a senha.");
    return;
  }

  const resposta = await banco.auth.signInWithPassword({
    email: email,
    password: senha
  });

  if (resposta.error) {
    alert("E-mail ou senha não conferem.");
    console.log("Erro ao entrar:", resposta.error);
    return;
  }

  document.getElementById("login-senha").value = "";
  await verificarLogin();
});

document.getElementById("botao-sair").addEventListener("click", async function () {
  await banco.auth.signOut();
  await verificarLogin();
});

mostrarFilmes();
verificarLogin();
let capaSugerida = "";

function fotoParaBase64(arquivo) {
  return new Promise(function (resolve, reject) {
    const img = new Image();
    img.onload = function () {
      const escala = Math.min(1, 1024 / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * escala);
      canvas.height = Math.round(img.height * escala);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      const dados = canvas.toDataURL("image/jpeg", 0.8);
      resolve(dados.split(",")[1]);
    };
    img.onerror = reject;
    img.src = URL.createObjectURL(arquivo);
  });
}

document
  .getElementById("botao-preencher-foto")
  .addEventListener("click", async function () {
   const arquivo = document.getElementById("foto-camera").files[0] || document.getElementById("nova-capa").files[0];
    if (!arquivo) {
      alert("Escolhe a foto da capa primeiro.");
      return;
    }
    const botao = document.getElementById("botao-preencher-foto");
    botao.textContent = "Lendo a foto...";
    botao.disabled = true;
    try {
      const imagemBase64 = await fotoParaBase64(arquivo);
      const resposta = await banco.functions.invoke("preencher-filme", {
        body: { imagemBase64: imagemBase64, tipoImagem: "image/jpeg" },
      });
      if (resposta.error || !resposta.data || resposta.data.erro) {
        alert(
          (resposta.data && resposta.data.erro) ||
            "Não consegui preencher. Tenta outra foto.",
        );
        return;
      }
      const opcoes = resposta.data.opcoes;
      let filme = opcoes[0];
      if (opcoes.length > 1) {
        const lista = opcoes
          .map(function (opcao, indice) {
            return indice + 1 + ") " + opcao.titulo + " (" + opcao.ano + ")";
          })
          .join("\n");
        const escolha = prompt(
          "Achei mais de um. Digita o número:\n" + lista,
          "1",
        );
        const numero = Number(escolha);
        if (numero >= 1 && numero <= opcoes.length) {
          filme = opcoes[numero - 1];
        }
      }
      document.getElementById("novo-titulo").value = filme.titulo;
      document.getElementById("novo-ator").value = filme.ator;
      document.getElementById("nova-produtora").value = filme.produtora;
      document.getElementById("nova-sinopse").value = filme.sinopse;
	  capaSugerida = filme.capa;
      alert("Preenchido! Confere e salva.");
    } catch (erro) {
      console.log("Erro ao preencher com a foto:", erro);
      alert("Algo falhou ao ler a foto. Tenta de novo.");
    } finally {
      botao.textContent = "Preencher com a foto";
      botao.disabled = false;
    }
  });

document.getElementById("prateleira").addEventListener("click", function (evento) {
  const titulo = evento.target.dataset.titulo;
  if (!titulo) {
    return;
  }

  document.getElementById("busca").value = titulo;
  mostrarFilmes();
});
document.addEventListener("click", function (evento) {
  if (evento.target.closest("input, button, li, .capa-prateleira, #formulario-cadastro")) {
    return;
  }
  document.getElementById("busca").value = "";
  mostrarFilmes();
});
function fotoEscolhida(evento) {
  if (!evento.target.files[0]) {
    return;
  }

  if (evento.target.id === "foto-camera") {
    document.getElementById("nova-capa").value = "";
  } else {
    document.getElementById("foto-camera").value = "";
  }

  if (!tituloEditando) {
    document.getElementById("botao-preencher-foto").click();
  }
}

document.getElementById("foto-camera").addEventListener("change", fotoEscolhida);
document.getElementById("nova-capa").addEventListener("change", fotoEscolhida);

