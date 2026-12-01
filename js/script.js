/* ==========================================================
   BELLA VISTA — PÃES E DOCES (Cafeteria & Doceria)
   1. Horários: selo "aberto/fechado" e régua do dia
   2. Menu do celular e topo
   3. Atalhos de pedido rápido + Formulário de encomenda (WhatsApp)
   4. Atalho fixo de encomenda no celular
   5. Hidratação dinâmica via data/conteudo.json (+ ?preview=1)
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
        var hoje = TURNOS[dia] || [];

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
            if (TURNOS[d] && TURNOS[d].length) {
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
        var turnos = TURNOS[agora.getDay()] || [];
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

    function sincronizarChips() {
        if (!form) return;
        var prod = form.querySelector("#produto");
        var chips = document.querySelectorAll(".chip[data-pedir]");
        chips.forEach(function (chip) {
            var ativo = prod && chip.getAttribute("data-pedir") === prod.value;
            chip.setAttribute("aria-pressed", String(Boolean(ativo)));
        });
    }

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

        document.addEventListener("click", function (e) {
            var btn = e.target.closest("[data-pedir]");
            if (!btn) return;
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
                } else if (!TURNOS[escolhida.getDay()] || !TURNOS[escolhida.getDay()].length) {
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

    /* ------------------------------------------------------
       5. HIDRATAÇÃO DINÂMICA (data/conteudo.json + ?preview=1)
       ------------------------------------------------------ */
    function el(tag, cls, text) {
        var node = document.createElement(tag);
        if (cls) node.className = cls;
        if (text !== undefined) node.textContent = text;
        return node;
    }

    function aplicarConteudo(data) {
        if (!data || typeof data !== "object") return;

        if (data.marca) {
            if (data.marca.whatsapp) WHATSAPP = String(data.marca.whatsapp).replace(/\D/g, "");
        }

        if (data.horarios && data.horarios.turnos) {
            TURNOS = data.horarios.turnos;
            atualizarHorarios();
        }

        // Hero
        if (data.hero) {
            var h1 = document.getElementById("titulo-abertura");
            if (h1) {
                h1.textContent = "";
                if (data.hero.tituloAntes) h1.append(data.hero.tituloAntes + " ");
                if (data.hero.tituloDestaque) {
                    var em = document.createElement("em");
                    em.textContent = data.hero.tituloDestaque;
                    h1.append(em);
                }
                if (data.hero.tituloDepois) h1.append(" " + data.hero.tituloDepois);
            }
            var subHero = document.querySelector(".abertura__sub");
            if (subHero && data.hero.subtitulo) subHero.textContent = data.hero.subtitulo;
            var imgHero = document.querySelector(".abertura__foto img");
            if (imgHero && data.hero.foto) imgHero.src = data.hero.foto;
        }
        var endHero = document.querySelector(".abertura__onde span:last-child");
        if (endHero && data.marca && data.marca.enderecoCurto) {
            endHero.textContent = data.marca.enderecoCurto;
        }

        // Horários textos
        if (data.horarios) {
            var hDia = document.getElementById("titulo-dia");
            if (hDia && data.horarios.titulo) hDia.textContent = data.horarios.titulo;
            var pDia = document.querySelector(".dia__texto p");
            if (pDia && data.horarios.descricao) pDia.textContent = data.horarios.descricao;
            var dlDia = document.querySelectorAll(".dia__semana dd");
            if (dlDia.length >= 3) {
                if (data.horarios.semana) dlDia[0].textContent = data.horarios.semana;
                if (data.horarios.sabado) dlDia[1].textContent = data.horarios.sabado;
                if (data.horarios.domingo) dlDia[2].textContent = data.horarios.domingo;
            }
        }

        // Destaques
        if (data.destaques) {
            var destSec = document.getElementById("destaques");
            if (destSec) {
                var eyD = destSec.querySelector(".eyebrow");
                var h2D = document.getElementById("titulo-destaques");
                var pD = destSec.querySelector(".secao-topo > p");
                if (eyD && data.destaques.eyebrow) eyD.textContent = data.destaques.eyebrow;
                if (h2D && data.destaques.titulo) h2D.textContent = data.destaques.titulo;
                if (pD && data.destaques.subtitulo) pD.textContent = data.destaques.subtitulo;

                var gradeD = destSec.querySelector(".destaques__grade");
                if (gradeD && Array.isArray(data.destaques.itens)) {
                    gradeD.textContent = "";
                    data.destaques.itens.forEach(function (item) {
                        var art = el("article", "produto");
                        var fig = el("figure", "produto__midia");
                        var img = document.createElement("img");
                        img.src = item.foto || "img/brownie-recheado.jpg";
                        img.alt = item.titulo || "";
                        img.loading = "lazy";
                        fig.appendChild(img);

                        var txt = el("div", "produto__texto");
                        if (item.nota) txt.appendChild(el("p", "produto__nota", item.nota));
                        txt.appendChild(el("h3", "", item.titulo || ""));
                        if (item.descricao) txt.appendChild(el("p", "", item.descricao));

                        var acao = el("div", "produto__acao");
                        if (item.produtoPedido) {
                            var btn = el("button", "botao botao--primario botao--pequeno", item.botaoTexto || "Encomendar");
                            btn.type = "button";
                            btn.setAttribute("data-pedir", item.produtoPedido);
                            acao.appendChild(btn);
                        } else {
                            var a = el("a", "botao botao--primario botao--pequeno", item.botaoTexto || "Ver cardápio");
                            a.href = "#cardapio";
                            acao.appendChild(a);
                        }
                        txt.appendChild(acao);
                        art.appendChild(fig);
                        art.appendChild(txt);
                        gradeD.appendChild(art);
                    });
                }
            }
        }

        // Cardápio
        if (data.cardapio) {
            var cardSec = document.getElementById("cardapio");
            if (cardSec) {
                var eyC = cardSec.querySelector(".eyebrow");
                var h2C = document.getElementById("titulo-cardapio");
                var pC = cardSec.querySelector(".secao-topo > p");
                if (eyC && data.cardapio.eyebrow) eyC.textContent = data.cardapio.eyebrow;
                if (h2C && data.cardapio.titulo) h2C.textContent = data.cardapio.titulo;
                if (pC && data.cardapio.subtitulo) pC.textContent = data.cardapio.subtitulo;

                var gradeC = cardSec.querySelector(".cardapio__grade");
                if (gradeC && Array.isArray(data.cardapio.categorias)) {
                    gradeC.textContent = "";
                    data.cardapio.categorias.forEach(function (cat, idx) {
                        var sec = el("section", "categoria");
                        var catId = cat.id || ("cat-" + idx);
                        sec.setAttribute("aria-labelledby", catId);
                        var h3 = el("h3", "", cat.titulo || "");
                        h3.id = catId;
                        sec.appendChild(h3);

                        var ul = document.createElement("ul");
                        (cat.itens || []).forEach(function (item) {
                            var li = document.createElement("li");
                            var info = el("div", "item__info");
                            info.appendChild(el("span", "item__nome", item.nome || ""));
                            if (item.descricao) info.appendChild(el("span", "item__desc", item.descricao));

                            var meta = el("div", "item__meta");
                            if (item.preco && String(item.preco).trim()) {
                                meta.appendChild(el("span", "item__preco", item.preco));
                            }
                            var isEncomenda = Boolean(item.encomenda) || item.disponibilidade === "Sob encomenda";
                            var dispTexto = item.disponibilidade || (isEncomenda ? "Sob encomenda" : "No balcão");
                            meta.appendChild(el("span", "tag " + (isEncomenda ? "tag--encomenda" : "tag--balcao"), dispTexto));

                            if (item.pedirProduto && String(item.pedirProduto).trim()) {
                                var ped = el("button", "pedir-link", "Pedir \u2192");
                                ped.type = "button";
                                ped.setAttribute("data-pedir", item.pedirProduto);
                                meta.appendChild(ped);
                            }
                            li.appendChild(info);
                            li.appendChild(meta);
                            ul.appendChild(li);
                        });
                        sec.appendChild(ul);
                        gradeC.appendChild(sec);
                    });
                }
            }
        }

        // Encomendas
        if (data.encomendas) {
            var h2E = document.getElementById("titulo-encomendas");
            if (h2E && data.encomendas.titulo) h2E.textContent = data.encomendas.titulo;
            var pE = document.querySelector(".encomendas__info > p:not(.eyebrow)");
            if (pE && data.encomendas.subtitulo) pE.textContent = data.encomendas.subtitulo;

            var chipsWrap = document.querySelector(".atalhos-rapidos__lista");
            if (chipsWrap && Array.isArray(data.encomendas.atalhos)) {
                chipsWrap.textContent = "";
                data.encomendas.atalhos.forEach(function (nome) {
                    var chip = el("button", "chip", nome);
                    chip.type = "button";
                    chip.setAttribute("data-pedir", nome);
                    chipsWrap.appendChild(chip);
                });
            }

            var selProd = document.getElementById("produto");
            if (selProd && Array.isArray(data.encomendas.produtosSelect)) {
                var valorAtual = selProd.value;
                selProd.textContent = "";
                var opt0 = document.createElement("option");
                opt0.value = "";
                opt0.textContent = "Escolha";
                selProd.appendChild(opt0);
                data.encomendas.produtosSelect.forEach(function (nome) {
                    var opt = document.createElement("option");
                    opt.textContent = nome;
                    selProd.appendChild(opt);
                });
                if (valorAtual) selProd.value = valorAtual;
                sincronizarChips();
            }
        }

        // Avisos (entrega & pagamento)
        if (data.marca) {
            var avisosDd = document.querySelectorAll(".avisos dd");
            if (avisosDd.length >= 2) {
                if (data.marca.entrega) avisosDd[0].textContent = data.marca.entrega;
                if (data.marca.pagamento) avisosDd[1].textContent = data.marca.pagamento;
            }
        }

        // Coffee Break
        if (data.coffeeBreak) {
            var cbSec = document.getElementById("coffee-break");
            if (cbSec) {
                var imgCb = cbSec.querySelector(".empresas__fundo img");
                if (imgCb && data.coffeeBreak.foto) imgCb.src = data.coffeeBreak.foto;
                var eyCb = cbSec.querySelector(".eyebrow");
                if (eyCb && data.coffeeBreak.eyebrow) eyCb.textContent = data.coffeeBreak.eyebrow;
                var h2Cb = document.getElementById("titulo-empresas");
                if (h2Cb && data.coffeeBreak.titulo) h2Cb.textContent = data.coffeeBreak.titulo;
                var pCb = cbSec.querySelector(".empresas__conteudo > p:not(.eyebrow)");
                if (pCb && data.coffeeBreak.subtitulo) pCb.textContent = data.coffeeBreak.subtitulo;
                var dts = cbSec.querySelectorAll(".empresas__itens dt");
                var dds = cbSec.querySelectorAll(".empresas__itens dd");
                if (dts.length >= 2 && dds.length >= 2) {
                    if (data.coffeeBreak.item1Titulo) dts[0].textContent = data.coffeeBreak.item1Titulo;
                    if (data.coffeeBreak.item1Desc) dds[0].textContent = data.coffeeBreak.item1Desc;
                    if (data.coffeeBreak.item2Titulo) dts[1].textContent = data.coffeeBreak.item2Titulo;
                    if (data.coffeeBreak.item2Desc) dds[1].textContent = data.coffeeBreak.item2Desc;
                }
                var aCb = cbSec.querySelector("a.botao");
                if (aCb) {
                    aCb.href = "https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent("Olá, Bella Vista! Gostaria de um orçamento de coffee break. Número de pessoas:  Data: ");
                }
            }
        }

        // História
        if (data.historia) {
            var histSec = document.getElementById("historia");
            if (histSec) {
                var eyH = histSec.querySelector(".eyebrow");
                var h2H = document.getElementById("titulo-historia");
                var psH = histSec.querySelectorAll(".historia__texto p:not(.eyebrow)");
                var imgH = histSec.querySelector(".historia__foto img");
                if (eyH && data.historia.eyebrow) eyH.textContent = data.historia.eyebrow;
                if (h2H && data.historia.titulo) h2H.textContent = data.historia.titulo;
                if (psH.length >= 2) {
                    if (data.historia.paragrafo1) psH[0].textContent = data.historia.paragrafo1;
                    if (data.historia.paragrafo2) psH[1].textContent = data.historia.paragrafo2;
                }
                if (imgH && data.historia.foto) imgH.src = data.historia.foto;
            }
        }

        // Galeria
        if (data.galeria) {
            var galSec = document.querySelector(".galeria");
            if (galSec) {
                var eyG = galSec.querySelector(".eyebrow");
                var h2G = document.getElementById("titulo-galeria");
                var pG = galSec.querySelector(".secao-topo > p");
                if (eyG && data.marca && data.marca.instagram) eyG.textContent = data.marca.instagram;
                if (h2G && data.galeria.titulo) h2G.textContent = data.galeria.titulo;
                if (pG && data.galeria.subtitulo) pG.textContent = data.galeria.subtitulo;

                var ulG = galSec.querySelector(".galeria__fotos");
                if (ulG && Array.isArray(data.galeria.fotos)) {
                    ulG.textContent = "";
                    data.galeria.fotos.forEach(function (f) {
                        var li = document.createElement("li");
                        var img = document.createElement("img");
                        img.src = f.src;
                        img.alt = f.alt || "Bella Vista — Pães e Doces";
                        img.loading = "lazy";
                        li.appendChild(img);
                        ulG.appendChild(li);
                    });
                }
            }
        }

        // Visite e Rodapé
        if (data.marca) {
            var addr = document.querySelector("#visite address");
            if (addr && data.marca.enderecoLinha1 && data.marca.enderecoLinha2) {
                addr.textContent = "";
                addr.append(data.marca.enderecoLinha1, document.createElement("br"), data.marca.enderecoLinha2);
            }
            var ref = document.querySelector(".visite__ref");
            if (ref && data.marca.referencia) ref.textContent = data.marca.referencia;

            var waBtn = document.querySelector(".visite__acoes a[href*='wa.me']");
            if (waBtn && data.marca.whatsappExibicao) {
                waBtn.href = "https://wa.me/" + WHATSAPP;
                waBtn.textContent = "WhatsApp " + data.marca.whatsappExibicao;
            }

            var rodLema = document.querySelector(".rodape__lema");
            if (rodLema && data.marca.lemaRodape) rodLema.textContent = data.marca.lemaRodape;

            var rodLinks = document.querySelectorAll(".rodape__lista a");
            if (rodLinks.length >= 2) {
                if (data.marca.whatsappExibicao) {
                    rodLinks[0].href = "https://wa.me/" + WHATSAPP;
                    rodLinks[0].textContent = "WhatsApp " + data.marca.whatsappExibicao;
                }
                if (data.marca.instagram) {
                    var handle = data.marca.instagram.replace(/^@/, "");
                    rodLinks[1].href = "https://www.instagram.com/" + handle + "/";
                    rodLinks[1].textContent = "Instagram @" + handle;
                }
            }

            var rodPs = document.querySelectorAll(".rodape__grade > div:last-child p");
            if (rodPs.length >= 2) {
                if (data.marca.enderecoLinha1 && data.marca.enderecoLinha2) {
                    rodPs[0].textContent = data.marca.enderecoLinha1 + ", " + data.marca.enderecoLinha2;
                }
                if (data.marca.pagamento) rodPs[1].textContent = data.marca.pagamento;
            }
        }
    }

    var params = new URLSearchParams(window.location.search);
    if (params.get("preview") === "1") {
        try {
            var rawDraft = localStorage.getItem("bv_preview_draft");
            if (rawDraft) {
                aplicarConteudo(JSON.parse(rawDraft));
                var banner = el("div", "preview-banner");
                banner.appendChild(el("span", "", "Modo prévia — alterações ainda não publicadas."));
                var closeBtn = el("button", "", "Fechar");
                closeBtn.type = "button";
                closeBtn.addEventListener("click", function () {
                    localStorage.removeItem("bv_preview_draft");
                    banner.remove();
                });
                banner.appendChild(closeBtn);
                document.body.appendChild(banner);
                return;
            }
        } catch (err) {
            // Ignora rascunho inválido
        }
    }

    function carregarFallbackLocal() {
        if (!window.fetch) return;
        fetch("data/conteudo.json?v=" + Date.now())
            .then(function (res) { return res.ok ? res.json() : null; })
            .then(function (data) { if (data) aplicarConteudo(data); })
            .catch(function () { /* Mantém HTML estático como fallback */ });
    }

    var sb = window.BV_SUPABASE;
    if (window.fetch && sb && sb.url && sb.key) {
        fetch(sb.url + "/rest/v1/site_conteudo?id=eq.principal&select=dados", {
            headers: { "apikey": sb.key }
        })
            .then(function (res) { return res.ok ? res.json() : null; })
            .then(function (rows) {
                if (Array.isArray(rows) && rows[0] && rows[0].dados) {
                    aplicarConteudo(rows[0].dados);
                } else {
                    carregarFallbackLocal();
                }
            })
            .catch(carregarFallbackLocal);
    } else {
        carregarFallbackLocal();
    }
})();
