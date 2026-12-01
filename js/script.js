/* ==========================================================
   BELLA VISTA — PÃES E DOCES (Cafeteria & Doceria)
   1. Horários: selo "aberto/fechado" e régua do dia
   2. Menu do celular e topo
   3. Atalhos de pedido rápido + Formulário de encomenda (WhatsApp)
   4. Atalho fixo de encomenda no celular
   ========================================================== */

(function () {
    "use strict";

    var WHATSAPP = "5591980193058";

    /* ------------------------------------------------------
       1. HORÁRIOS (fuso America/Belem)
       ------------------------------------------------------ */
    var TURNOS = {
        0: [],
        1: [[6, 11], [15, 19]],
        2: [[6, 11], [15, 19]],
        3: [[6, 11], [15, 19]],
        4: [[6, 11], [15, 19]],
        5: [[6, 11], [15, 19]],
        6: [[7, 11]]
    };
    var NOMES_DIA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
    var REGUA_INICIO = 5;
    var REGUA_FIM = 20;

    function agoraEmBelem() {
        return new Date(new Date().toLocaleString("en-US", { timeZone: "America/Belem" }));
    }

    function hora(h) { return h + "h"; }

    function situacao(agora) {
        var dia = agora.getDay();
        var h = agora.getHours() + agora.getMinutes() / 60;
        var hoje = TURNOS[dia];

        for (var i = 0; i < hoje.length; i++) {
            if (h >= hoje[i][0] && h < hoje[i][1]) {
                return { aberto: true, fecha: hoje[i][1] };
            }
        }
        for (var j = 0; j < hoje.length; j++) {
            if (h < hoje[j][0]) return { aberto: false, abre: hoje[j][0], quando: "hoje" };
        }
        for (var k = 1; k <= 7; k++) {
            var d = (dia + k) % 7;
            if (TURNOS[d].length) {
                return { aberto: false, abre: TURNOS[d][0][0], quando: k === 1 ? "amanhã" : NOMES_DIA[d] };
            }
        }
        return { aberto: false };
    }

    function atualizarSelos(s) {
        var selos = document.querySelectorAll("[data-status]");
        var texto = s.aberto
            ? "Aberto agora, até as " + hora(s.fecha)
            : "Fechado agora · Abre " + s.quando + " às " + hora(s.abre);

        selos.forEach(function (selo) {
            selo.textContent = texto;
            selo.toggleAttribute("data-aberto", s.aberto);
            selo.hidden = false;
        });
    }

    function atualizarRegua(agora, s) {
        var caixa = document.querySelector("[data-regua]");
        var trilho = document.querySelector("[data-regua-trilho]");
        var frase = document.querySelector("[data-regua-texto]");
        if (!caixa || !trilho || !frase) return;

        var total = REGUA_FIM - REGUA_INICIO;
        var turnos = TURNOS[agora.getDay()];
        var h = agora.getHours() + agora.getMinutes() / 60;

        trilho.textContent = "";
        turnos.forEach(function (t) {
            var faixa = document.createElement("span");
            faixa.className = "regua__turno";
            faixa.style.left = ((t[0] - REGUA_INICIO) / total) * 100 + "%";
            faixa.style.width = ((t[1] - t[0]) / total) * 100 + "%";
            faixa.textContent = hora(t[0]) + "–" + hora(t[1]);
            trilho.appendChild(faixa);
        });

        if (h >= REGUA_INICIO && h <= REGUA_FIM) {
            var marca = document.createElement("span");
            marca.className = "regua__agora";
            marca.style.left = ((h - REGUA_INICIO) / total) * 100 + "%";
            trilho.appendChild(marca);
        }

        frase.textContent = "";
        var dia = NOMES_DIA[agora.getDay()];
        var destaque = document.createElement("strong");
        if (!turnos.length) {
            frase.append("Hoje é " + dia + ", a loja não abre. Voltamos " + s.quando + " às ");
            destaque.textContent = hora(s.abre);
            frase.append(destaque, ".");
        } else if (s.aberto) {
            frase.append("Agora estamos abertos, até as ");
            destaque.textContent = hora(s.fecha);
            frase.append(destaque, ".");
        } else {
            frase.append("Agora estamos fechados. Abrimos " + s.quando + " às ");
            destaque.textContent = hora(s.abre);
            frase.append(destaque, ".");
        }

        caixa.hidden = false;
    }

    function atualizarHorarios() {
        var agora = agoraEmBelem();
        var s = situacao(agora);
        atualizarSelos(s);
        atualizarRegua(agora, s);
    }

    atualizarHorarios();
    setInterval(atualizarHorarios, 60000);

    /* ------------------------------------------------------
       2. MENU DO CELULAR E TOPO
       ------------------------------------------------------ */
    var topo = document.querySelector(".topo");
    var botaoMenu = document.querySelector(".menu-botao");
    var menu = document.getElementById("menu");

    function fecharMenu(devolverFoco) {
        if (!menu || !menu.hasAttribute("data-aberto")) return;
        menu.removeAttribute("data-aberto");
        botaoMenu.setAttribute("aria-expanded", "false");
        if (devolverFoco) botaoMenu.focus();
    }

    if (botaoMenu && menu) {
        botaoMenu.addEventListener("click", function () {
            var abrir = botaoMenu.getAttribute("aria-expanded") !== "true";
            botaoMenu.setAttribute("aria-expanded", String(abrir));
            menu.toggleAttribute("data-aberto", abrir);
            if (abrir) {
                var primeiro = menu.querySelector("a");
                if (primeiro) primeiro.focus();
            }
        });

        menu.addEventListener("click", function (e) {
            if (e.target.closest("a")) fecharMenu(false);
        });
        document.addEventListener("keydown", function (e) {
            if (e.key === "Escape") fecharMenu(true);
        });
        document.addEventListener("click", function (e) {
            if (!e.target.closest(".topo")) fecharMenu(false);
        });
    }

    function marcarRolagem() {
        if (topo) topo.toggleAttribute("data-rolou", window.scrollY > 8);
    }
    window.addEventListener("scroll", marcarRolagem, { passive: true });
    marcarRolagem();

    if ("IntersectionObserver" in window) {
        var links = {};
        document.querySelectorAll('.menu ul a[href^="#"]').forEach(function (a) {
            links[a.getAttribute("href").slice(1)] = a;
        });
        var observador = new IntersectionObserver(function (entradas) {
            entradas.forEach(function (en) {
                if (!en.isIntersecting) return;
                if (en.target.id === "inicio") {
                    Object.keys(links).forEach(function (k) { links[k].removeAttribute("aria-current"); });
                    return;
                }
                var link = links[en.target.id];
                if (!link) return;
                Object.keys(links).forEach(function (k) { links[k].removeAttribute("aria-current"); });
                link.setAttribute("aria-current", "true");
            });
        }, { rootMargin: "-45% 0px -50% 0px" });
        var inicioSec = document.getElementById("inicio");
        if (inicioSec) observador.observe(inicioSec);
        Object.keys(links).forEach(function (id) {
            var sec = document.getElementById(id);
            if (sec) observador.observe(sec);
        });
    }

    /* ------------------------------------------------------
       3. ATALHOS DE PEDIDO + FORMULÁRIO DE ENCOMENDA
       ------------------------------------------------------ */
    var form = document.getElementById("form-pedido");

    if (form) {
        var campos = {
            nome: form.querySelector("#nome"),
            produto: form.querySelector("#produto"),
            quantidade: form.querySelector("#quantidade"),
            data: form.querySelector("#data"),
            endereco: form.querySelector("#endereco"),
            observacao: form.querySelector("#observacao")
        };
        var blocoEndereco = form.querySelector("[data-campo-endereco]");
        var retorno = form.querySelector("[data-retorno]");
        var botaoEnviar = form.querySelector('button[type="submit"]');
        var chips = document.querySelectorAll(".chip[data-pedir]");

        function sincronizarChips() {
            chips.forEach(function (chip) {
                var ativo = chip.getAttribute("data-pedir") === campos.produto.value;
                chip.setAttribute("aria-pressed", String(ativo));
            });
        }

        document.querySelectorAll("[data-pedir]").forEach(function (btn) {
            btn.addEventListener("click", function () {
                var escolhido = btn.getAttribute("data-pedir");
                if (escolhido) {
                    campos.produto.value = escolhido;
                    limparErro(campos.produto);
                    sincronizarChips();
                }
                var secao = document.getElementById("encomendas");
                if (secao) secao.scrollIntoView({ behavior: "smooth" });
                setTimeout(function () {
                    if (!campos.nome.value.trim()) {
                        campos.nome.focus({ preventScroll: true });
                    } else {
                        campos.quantidade.focus({ preventScroll: true });
                    }
                }, 350);
            });
        });

        campos.produto.addEventListener("change", sincronizarChips);

        var hoje = agoraEmBelem();
        campos.data.min = paraISO(hoje);

        function paraISO(d) {
            return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
        }

        function querEntrega() {
            return form.querySelector('input[name="entrega"]:checked').value === "entregar";
        }

        form.querySelectorAll('input[name="entrega"]').forEach(function (r) {
            r.addEventListener("change", function () {
                var entrega = querEntrega();
                blocoEndereco.hidden = !entrega;
                campos.endereco.required = entrega;
                if (!entrega) limparErro(campos.endereco);
            });
        });

        function mostrarErro(campo, msg) {
            var caixa = document.getElementById("erro-" + campo.id);
            campo.setAttribute("aria-invalid", "true");
            if (caixa) { caixa.textContent = msg; caixa.hidden = false; }
        }

        function limparErro(campo) {
            var caixa = document.getElementById("erro-" + campo.id);
            campo.removeAttribute("aria-invalid");
            if (caixa) { caixa.textContent = ""; caixa.hidden = true; }
        }

        Object.keys(campos).forEach(function (k) {
            var c = campos[k];
            c.addEventListener("input", function () { limparErro(c); });
            c.addEventListener("change", function () { limparErro(c); });
        });

        function validar() {
            var erros = [];
            var qtd = Number(campos.quantidade.value);

            if (!campos.nome.value.trim()) erros.push([campos.nome, "Digite seu nome para a gente saber de quem é o pedido."]);
            if (!campos.produto.value) erros.push([campos.produto, "Escolha um produto da lista."]);
            if (!Number.isInteger(qtd) || qtd < 1 || qtd > 999) erros.push([campos.quantidade, "Use um número de 1 a 999."]);

            if (campos.data.value) {
                var partes = campos.data.value.split("-");
                var escolhida = new Date(Number(partes[0]), Number(partes[1]) - 1, Number(partes[2]));
                var inicioHoje = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
                if (escolhida < inicioHoje) {
                    erros.push([campos.data, "Essa data já passou. Escolha hoje ou um dia seguinte."]);
                } else if (!TURNOS[escolhida.getDay()].length) {
                    erros.push([campos.data, "Aos domingos a loja fica fechada. Escolha outro dia."]);
                }
            }

            if (querEntrega() && !campos.endereco.value.trim()) {
                erros.push([campos.endereco, "Informe rua, número e bairro para a entrega."]);
            }

            return erros;
        }

        function dataPorExtenso(iso) {
            var p = iso.split("-");
            var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
            return NOMES_DIA[d.getDay()] + ", " + p[2] + "/" + p[1];
        }

        function montarMensagem() {
            var linhas = [
                "Olá, Bella Vista! Meu nome é " + campos.nome.value.trim() + ".",
                "Gostaria de encomendar: " + campos.quantidade.value + " × " + campos.produto.value + "."
            ];
            if (campos.data.value) linhas.push("Para: " + dataPorExtenso(campos.data.value) + ".");
            linhas.push(querEntrega()
                ? "Entrega em: " + campos.endereco.value.trim() + "."
                : "Vou retirar na loja.");
            if (campos.observacao.value.trim()) linhas.push("Observação: " + campos.observacao.value.trim());
            return linhas.join("\n");
        }

        form.addEventListener("submit", function (e) {
            e.preventDefault();
            retorno.textContent = "";
            retorno.removeAttribute("data-tipo");

            Object.keys(campos).forEach(function (k) { limparErro(campos[k]); });
            var erros = validar();

            if (erros.length) {
                erros.forEach(function (er) { mostrarErro(er[0], er[1]); });
                retorno.setAttribute("data-tipo", "erro");
                retorno.textContent = erros.length === 1
                    ? "Falta corrigir 1 campo antes de enviar."
                    : "Falta corrigir " + erros.length + " campos antes de enviar.";
                erros[0][0].focus();
                return;
            }

            var link = "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(montarMensagem());

            botaoEnviar.setAttribute("data-carregando", "");
            botaoEnviar.disabled = true;
            botaoEnviar.textContent = "Abrindo o WhatsApp…";

            var janela = window.open(link, "_blank");
            if (janela) janela.opener = null;

            retorno.setAttribute("data-tipo", "sucesso");
            retorno.textContent = "";
            retorno.append(janela === null
                ? "O navegador bloqueou a nova aba. "
                : "Pedido pronto no WhatsApp. É só tocar em enviar por lá. Se não abriu, ");
            var reserva = document.createElement("a");
            reserva.href = link;
            reserva.target = "_blank";
            reserva.rel = "noopener";
            reserva.textContent = "abra o WhatsApp por aqui";
            retorno.append(reserva, ".");

            setTimeout(function () {
                botaoEnviar.removeAttribute("data-carregando");
                botaoEnviar.disabled = false;
                botaoEnviar.textContent = "Enviar pedido no WhatsApp";
            }, 1500);
        });
    }

    /* ------------------------------------------------------
       4. ATALHO FIXO DE ENCOMENDA (CELULAR)
       ------------------------------------------------------ */
    var atalho = document.querySelector("[data-atalho]");
    var abertura = document.getElementById("inicio");
    var encomendas = document.getElementById("encomendas");

    if (atalho && abertura && encomendas && "IntersectionObserver" in window) {
        var visiveis = new Set();
        var obs = new IntersectionObserver(function (entradas) {
            entradas.forEach(function (en) {
                if (en.isIntersecting) visiveis.add(en.target); else visiveis.delete(en.target);
            });
            atalho.toggleAttribute("data-escondido", visiveis.size > 0);
        });
        obs.observe(abertura);
        obs.observe(encomendas);
        var visite = document.getElementById("visite");
        var rodape = document.querySelector(".rodape");
        if (visite) obs.observe(visite);
        if (rodape) obs.observe(rodape);
        atalho.setAttribute("data-escondido", "");
    }
})();
