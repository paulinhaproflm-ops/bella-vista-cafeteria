(function () {
    "use strict";

    var STORAGE_DRAFT = "bv_preview_draft";
    var sbCfg = window.BV_SUPABASE || {};
    var sb = window.supabase && sbCfg.url && sbCfg.key
        ? window.supabase.createClient(sbCfg.url, sbCfg.key)
        : null;

    var dados = null;
    var pendingUploads = {}; // { "upload-123.jpg": { blob: Blob, dataUrl: "data:..." } }

    function $(id) { return document.getElementById(id); }

    function mostrarToast(msg, tipo, linkHref, linkTexto) {
        var toast = $("adm-toast");
        toast.textContent = "";
        if (tipo) toast.setAttribute("data-tipo", tipo);
        else toast.removeAttribute("data-tipo");
        toast.append(msg);
        if (linkHref && linkTexto) {
            toast.append(" ");
            var a = document.createElement("a");
            a.href = linkHref;
            a.target = "_blank";
            a.rel = "noopener";
            a.textContent = linkTexto;
            toast.append(a);
        }
        toast.hidden = false;
    }

    function marcarAlterado() {
        $("status-rascunho").textContent = "Alterações não salvas";
    }

    // Troca de abas
    document.querySelectorAll(".aba[data-aba]").forEach(function (btn) {
        btn.addEventListener("click", function () {
            var alvo = btn.getAttribute("data-aba");
            document.querySelectorAll(".aba[data-aba]").forEach(function (b) {
                b.setAttribute("aria-selected", String(b === btn));
            });
            document.querySelectorAll(".painel").forEach(function (p) {
                p.hidden = p.id !== "painel-" + alvo;
            });
            window.scrollTo({ top: 0, behavior: "smooth" });
        });
    });

    // Redimensiona e comprime foto no celular antes de enviar
    function processarFoto(file, callback) {
        var reader = new FileReader();
        reader.onload = function (ev) {
            var img = new Image();
            img.onload = function () {
                var maxW = 1400;
                var w = img.width;
                var h = img.height;
                if (w > maxW) {
                    h = Math.round((h * maxW) / w);
                    w = maxW;
                }
                var canvas = document.createElement("canvas");
                canvas.width = w;
                canvas.height = h;
                var ctx = canvas.getContext("2d");
                ctx.drawImage(img, 0, 0, w, h);
                var dataUrl = canvas.toDataURL("image/jpeg", 0.82);
                canvas.toBlob(function (blob) {
                    var key = "upload-" + Date.now() + "-" + Math.floor(Math.random() * 1000) + ".jpg";
                    pendingUploads[key] = { blob: blob, dataUrl: dataUrl };
                    callback(key, dataUrl);
                    marcarAlterado();
                }, "image/jpeg", 0.82);
            };
            img.src = ev.target.result;
        };
        reader.readAsDataURL(file);
    }

    function srcPreview(caminho) {
        if (!caminho) return "../img/hero-brownie.jpg";
        if (pendingUploads[caminho]) return pendingUploads[caminho].dataUrl;
        if (/^(data:|https?:)/.test(caminho)) return caminho;
        return "../" + caminho;
    }

    function preencherCamposSimples() {
        $("hero-antes").value = dados.hero.tituloAntes || "";
        $("hero-destaque").value = dados.hero.tituloDestaque || "";
        $("hero-depois").value = dados.hero.tituloDepois || "";
        $("hero-sub").value = dados.hero.subtitulo || "";
        $("prev-hero-foto").src = srcPreview(dados.hero.foto);
        $("txt-hero-foto").textContent = dados.hero.foto || "";

        $("dest-eyebrow").value = dados.destaques.eyebrow || "";
        $("dest-titulo").value = dados.destaques.titulo || "";
        $("dest-sub").value = dados.destaques.subtitulo || "";

        $("card-titulo").value = dados.cardapio.titulo || "";
        $("card-sub").value = dados.cardapio.subtitulo || "";

        $("prev-cb-foto").src = srcPreview(dados.coffeeBreak.foto);
        $("txt-cb-foto").textContent = dados.coffeeBreak.foto || "";
        $("prev-hist-foto").src = srcPreview(dados.historia.foto);
        $("txt-hist-foto").textContent = dados.historia.foto || "";

        $("gal-titulo").value = dados.galeria.titulo || "";
        $("gal-sub").value = dados.galeria.subtitulo || "";

        $("info-wpp").value = dados.marca.whatsapp || "";
        $("info-wpp-exib").value = dados.marca.whatsappExibicao || "";
        $("info-insta").value = dados.marca.instagram || "";
        $("info-end1").value = dados.marca.enderecoLinha1 || "";
        $("info-end2").value = dados.marca.enderecoLinha2 || "";
        $("info-end-curto").value = dados.marca.enderecoCurto || "";
        $("info-ref").value = dados.marca.referencia || "";
        $("info-entrega").value = dados.marca.entrega || "";
        $("info-pag").value = dados.marca.pagamento || "";
        $("info-lema").value = dados.marca.lemaRodape || "";

        $("hor-titulo").value = dados.horarios.titulo || "";
        $("hor-desc").value = dados.horarios.descricao || "";
        $("hor-sem").value = dados.horarios.semana || "";
        $("hor-sab").value = dados.horarios.sabado || "";
        $("hor-dom").value = dados.horarios.domingo || "";

        $("cb-titulo").value = dados.coffeeBreak.titulo || "";
        $("cb-sub").value = dados.coffeeBreak.subtitulo || "";
        $("hist-titulo").value = dados.historia.titulo || "";
        $("hist-p1").value = dados.historia.paragrafo1 || "";
        $("hist-p2").value = dados.historia.paragrafo2 || "";

        $("enc-produtos").value = (dados.encomendas.produtosSelect || []).join("\n");
        $("enc-atalhos").value = (dados.encomendas.atalhos || []).join("\n");
    }

    function renderDestaques() {
        var wrap = $("lista-destaques");
        wrap.textContent = "";
        (dados.destaques.itens || []).forEach(function (item, idx) {
            var box = document.createElement("div");
            box.className = "card";
            box.innerHTML =
                '<div class="item-box__topo">' +
                '  <span class="item-box__titulo">Destaque ' + (idx + 1) + '</span>' +
                '  <button type="button" class="btn btn--perigo" data-rm-dest="' + idx + '">Remover</button>' +
                '</div>' +
                '<div class="foto-upload" style="margin-bottom:12px">' +
                '  <img class="thumb-lg" data-dest-prev="' + idx + '" src="' + srcPreview(item.foto) + '" alt="">' +
                '  <div class="foto-upload__acoes">' +
                '    <label class="btn btn--sec btn--mini btn--full">Trocar foto<input type="file" accept="image/*" hidden data-dest-file="' + idx + '"></label>' +
                '    <span class="caminho-atual" data-dest-txt="' + idx + '">' + (item.foto || "") + '</span>' +
                '  </div>' +
                '</div>' +
                '<div class="campo"><label>Etiqueta</label><input type="text" data-dest-k="nota" data-dest-i="' + idx + '"></div>' +
                '<div class="campo"><label>Título</label><input type="text" data-dest-k="titulo" data-dest-i="' + idx + '"></div>' +
                '<div class="campo"><label>Descrição</label><textarea rows="2" data-dest-k="descricao" data-dest-i="' + idx + '"></textarea></div>' +
                '<div class="linha-2">' +
                '  <div class="campo"><label>Texto do botão</label><input type="text" data-dest-k="botaoTexto" data-dest-i="' + idx + '"></div>' +
                '  <div class="campo"><label>Produto no WhatsApp (opcional)</label><input type="text" data-dest-k="produtoPedido" data-dest-i="' + idx + '" placeholder="Ex.: Brownie recheado"></div>' +
                '</div>';
            wrap.appendChild(box);
            box.querySelector('[data-dest-k="nota"]').value = item.nota || "";
            box.querySelector('[data-dest-k="titulo"]').value = item.titulo || "";
            box.querySelector('[data-dest-k="descricao"]').value = item.descricao || "";
            box.querySelector('[data-dest-k="botaoTexto"]').value = item.botaoTexto || "";
            box.querySelector('[data-dest-k="produtoPedido"]').value = item.produtoPedido || "";
        });
    }

    function renderCardapio() {
        var wrap = $("lista-categorias");
        wrap.textContent = "";
        (dados.cardapio.categorias || []).forEach(function (cat, ci) {
            var card = document.createElement("div");
            card.className = "card";

            var head = document.createElement("div");
            head.className = "item-box__topo";
            head.innerHTML =
                '<span class="item-box__titulo">Categoria ' + (ci + 1) + '</span>' +
                '<button type="button" class="btn btn--perigo" data-rm-cat="' + ci + '">Excluir categoria</button>';
            card.appendChild(head);

            var campoCat = document.createElement("div");
            campoCat.className = "campo";
            campoCat.innerHTML = '<label>Nome da categoria</label><input type="text" data-cat-titulo="' + ci + '">';
            campoCat.querySelector("input").value = cat.titulo || "";
            card.appendChild(campoCat);

            (cat.itens || []).forEach(function (item, ii) {
                var ib = document.createElement("div");
                ib.className = "item-box";
                ib.innerHTML =
                    '<div class="item-box__topo">' +
                    '  <span class="item-box__titulo">' + (item.nome || "Novo item") + '</span>' +
                    '  <div class="item-box__acoes">' +
                    '    <button type="button" class="btn btn--sec btn--mini" data-up="' + ci + ':' + ii + '">&uarr;</button>' +
                    '    <button type="button" class="btn btn--sec btn--mini" data-dn="' + ci + ':' + ii + '">&darr;</button>' +
                    '    <button type="button" class="btn btn--perigo" data-rm-item="' + ci + ':' + ii + '">Excluir</button>' +
                    '  </div>' +
                    '</div>' +
                    '<div class="campo"><label>Nome do produto</label><input type="text" data-it="' + ci + ':' + ii + ':nome"></div>' +
                    '<div class="campo"><label>Descrição curta</label><textarea rows="2" data-it="' + ci + ':' + ii + ':descricao"></textarea></div>' +
                    '<div class="linha-2">' +
                    '  <div class="campo"><label>Preço (opcional)</label><input type="text" data-it="' + ci + ':' + ii + ':preco" placeholder="Ex.: R$ 12,00"></div>' +
                    '  <div class="campo"><label>Disponibilidade</label>' +
                    '    <select data-it="' + ci + ':' + ii + ':disponibilidade">' +
                    '      <option value="No balcão">No balcão</option>' +
                    '      <option value="Sob encomenda">Sob encomenda</option>' +
                    '    </select>' +
                    '  </div>' +
                    '</div>' +
                    '<div class="campo"><label>Abrir no WhatsApp como (deixe vazio se só no balcão)</label><input type="text" data-it="' + ci + ':' + ii + ':pedirProduto" placeholder="Ex.: Bolo inteiro"></div>';
                card.appendChild(ib);
                ib.querySelector('[data-it="' + ci + ':' + ii + ':nome"]').value = item.nome || "";
                ib.querySelector('[data-it="' + ci + ':' + ii + ':descricao"]').value = item.descricao || "";
                ib.querySelector('[data-it="' + ci + ':' + ii + ':preco"]').value = item.preco || "";
                ib.querySelector('[data-it="' + ci + ':' + ii + ':disponibilidade"]').value = item.disponibilidade || (item.encomenda ? "Sob encomenda" : "No balcão");
                ib.querySelector('[data-it="' + ci + ':' + ii + ':pedirProduto"]').value = item.pedirProduto || "";
            });

            var addBtn = document.createElement("button");
            addBtn.type = "button";
            addBtn.className = "btn btn--sec btn--full";
            addBtn.setAttribute("data-add-item", String(ci));
            addBtn.textContent = "+ Adicionar produto em " + (cat.titulo || "categoria");
            card.appendChild(addBtn);

            wrap.appendChild(card);
        });
    }

    function renderGaleria() {
        var wrap = $("lista-galeria");
        wrap.textContent = "";
        (dados.galeria.fotos || []).forEach(function (foto, idx) {
            var g = document.createElement("div");
            g.className = "gal-card";
            g.innerHTML =
                '<img src="' + srcPreview(foto.src) + '" alt="">' +
                '<input type="text" data-gal-alt="' + idx + '" placeholder="Legenda da foto">' +
                '<button type="button" class="btn btn--perigo btn--full" data-rm-gal="' + idx + '">Remover</button>';
            g.querySelector("input").value = foto.alt || "";
            wrap.appendChild(g);
        });
    }

    function sincronizarCamposSimples() {
        dados.hero.tituloAntes = $("hero-antes").value.trim();
        dados.hero.tituloDestaque = $("hero-destaque").value.trim();
        dados.hero.tituloDepois = $("hero-depois").value.trim();
        dados.hero.subtitulo = $("hero-sub").value.trim();

        dados.destaques.eyebrow = $("dest-eyebrow").value.trim();
        dados.destaques.titulo = $("dest-titulo").value.trim();
        dados.destaques.subtitulo = $("dest-sub").value.trim();

        dados.cardapio.titulo = $("card-titulo").value.trim();
        dados.cardapio.subtitulo = $("card-sub").value.trim();

        dados.galeria.titulo = $("gal-titulo").value.trim();
        dados.galeria.subtitulo = $("gal-sub").value.trim();

        dados.marca.whatsapp = $("info-wpp").value.replace(/\D/g, "");
        dados.marca.whatsappExibicao = $("info-wpp-exib").value.trim();
        dados.marca.instagram = $("info-insta").value.trim();
        dados.marca.enderecoLinha1 = $("info-end1").value.trim();
        dados.marca.enderecoLinha2 = $("info-end2").value.trim();
        dados.marca.enderecoCurto = $("info-end-curto").value.trim();
        dados.marca.referencia = $("info-ref").value.trim();
        dados.marca.entrega = $("info-entrega").value.trim();
        dados.marca.pagamento = $("info-pag").value.trim();
        dados.marca.lemaRodape = $("info-lema").value.trim();

        dados.horarios.titulo = $("hor-titulo").value.trim();
        dados.horarios.descricao = $("hor-desc").value.trim();
        dados.horarios.semana = $("hor-sem").value.trim();
        dados.horarios.sabado = $("hor-sab").value.trim();
        dados.horarios.domingo = $("hor-dom").value.trim();

        dados.coffeeBreak.titulo = $("cb-titulo").value.trim();
        dados.coffeeBreak.subtitulo = $("cb-sub").value.trim();
        dados.historia.titulo = $("hist-titulo").value.trim();
        dados.historia.paragrafo1 = $("hist-p1").value.trim();
        dados.historia.paragrafo2 = $("hist-p2").value.trim();

        dados.encomendas.produtosSelect = $("enc-produtos").value.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
        dados.encomendas.atalhos = $("enc-atalhos").value.split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
    }

    // Listeners de campos simples
    document.querySelectorAll(".adm-conteudo input, .adm-conteudo textarea").forEach(function (inp) {
        if (inp.type === "file") return;
        inp.addEventListener("input", marcarAlterado);
    });

    // Uploads fixos
    $("file-hero-foto").addEventListener("change", function (e) {
        var f = e.target.files[0];
        if (!f) return;
        processarFoto(f, function (nome, url) {
            dados.hero.foto = nome;
            $("prev-hero-foto").src = url;
            $("txt-hero-foto").textContent = nome;
        });
    });

    $("file-cb-foto").addEventListener("change", function (e) {
        var f = e.target.files[0];
        if (!f) return;
        processarFoto(f, function (nome, url) {
            dados.coffeeBreak.foto = nome;
            $("prev-cb-foto").src = url;
            $("txt-cb-foto").textContent = nome;
        });
    });

    $("file-hist-foto").addEventListener("change", function (e) {
        var f = e.target.files[0];
        if (!f) return;
        processarFoto(f, function (nome, url) {
            dados.historia.foto = nome;
            $("prev-hist-foto").src = url;
            $("txt-hist-foto").textContent = nome;
        });
    });

    $("file-add-galeria").addEventListener("change", function (e) {
        var f = e.target.files[0];
        if (!f) return;
        processarFoto(f, function (nome) {
            dados.galeria.fotos.push({ src: nome, alt: "Bella Vista — Pães e Doces" });
            renderGaleria();
        });
        e.target.value = "";
    });

    // Delegação para Destaques, Cardápio e Galeria
    document.addEventListener("input", function (e) {
        var t = e.target;
        if (t.hasAttribute("data-dest-k")) {
            var i = Number(t.getAttribute("data-dest-i"));
            var k = t.getAttribute("data-dest-k");
            dados.destaques.itens[i][k] = t.value;
            marcarAlterado();
        } else if (t.hasAttribute("data-cat-titulo")) {
            var ci = Number(t.getAttribute("data-cat-titulo"));
            dados.cardapio.categorias[ci].titulo = t.value;
            marcarAlterado();
        } else if (t.hasAttribute("data-it")) {
            var p = t.getAttribute("data-it").split(":");
            var cat = dados.cardapio.categorias[Number(p[0])];
            var it = cat.itens[Number(p[1])];
            it[p[2]] = t.value;
            if (p[2] === "disponibilidade") {
                it.encomenda = t.value === "Sob encomenda";
            }
            if (p[2] === "nome") {
                var box = t.closest(".item-box");
                if (box) box.querySelector(".item-box__titulo").textContent = t.value || "Novo item";
            }
            marcarAlterado();
        } else if (t.hasAttribute("data-gal-alt")) {
            var gi = Number(t.getAttribute("data-gal-alt"));
            dados.galeria.fotos[gi].alt = t.value;
            marcarAlterado();
        }
    });

    document.addEventListener("change", function (e) {
        var t = e.target;
        if (t.hasAttribute("data-dest-file") && t.files[0]) {
            var idx = Number(t.getAttribute("data-dest-file"));
            processarFoto(t.files[0], function (nome, url) {
                dados.destaques.itens[idx].foto = nome;
                var img = document.querySelector('[data-dest-prev="' + idx + '"]');
                var txt = document.querySelector('[data-dest-txt="' + idx + '"]');
                if (img) img.src = url;
                if (txt) txt.textContent = nome;
            });
        }
    });

    document.addEventListener("click", function (e) {
        var btn = e.target.closest("button");
        if (!btn) return;

        if (btn.hasAttribute("data-rm-dest")) {
            dados.destaques.itens.splice(Number(btn.getAttribute("data-rm-dest")), 1);
            renderDestaques();
            marcarAlterado();
        } else if (btn.id === "btn-add-destaque") {
            dados.destaques.itens.push({
                nota: "Novidade",
                titulo: "Novo destaque",
                descricao: "Descrição curta do produto.",
                foto: "img/brownie-artesanal.jpg",
                botaoTexto: "Encomendar",
                produtoPedido: ""
            });
            renderDestaques();
            marcarAlterado();
        } else if (btn.hasAttribute("data-add-item")) {
            var ciAdd = Number(btn.getAttribute("data-add-item"));
            dados.cardapio.categorias[ciAdd].itens.push({
                nome: "Novo produto",
                descricao: "Descrição do produto.",
                preco: "",
                disponibilidade: "No balcão",
                encomenda: false,
                pedirProduto: ""
            });
            renderCardapio();
            marcarAlterado();
        } else if (btn.hasAttribute("data-rm-item")) {
            var pRm = btn.getAttribute("data-rm-item").split(":");
            dados.cardapio.categorias[Number(pRm[0])].itens.splice(Number(pRm[1]), 1);
            renderCardapio();
            marcarAlterado();
        } else if (btn.hasAttribute("data-up") || btn.hasAttribute("data-dn")) {
            var isUp = btn.hasAttribute("data-up");
            var pMv = btn.getAttribute(isUp ? "data-up" : "data-dn").split(":");
            var arr = dados.cardapio.categorias[Number(pMv[0])].itens;
            var pos = Number(pMv[1]);
            var alvo = isUp ? pos - 1 : pos + 1;
            if (alvo >= 0 && alvo < arr.length) {
                var tmp = arr[pos];
                arr[pos] = arr[alvo];
                arr[alvo] = tmp;
                renderCardapio();
                marcarAlterado();
            }
        } else if (btn.hasAttribute("data-rm-cat")) {
            dados.cardapio.categorias.splice(Number(btn.getAttribute("data-rm-cat")), 1);
            renderCardapio();
            marcarAlterado();
        } else if (btn.id === "btn-add-categoria") {
            dados.cardapio.categorias.push({
                id: "cat-" + Date.now(),
                titulo: "Nova categoria",
                itens: []
            });
            renderCardapio();
            marcarAlterado();
        } else if (btn.hasAttribute("data-rm-gal")) {
            dados.galeria.fotos.splice(Number(btn.getAttribute("data-rm-gal")), 1);
            renderGaleria();
            marcarAlterado();
        }
    });

    // Prévia local instantânea
    function gerarCopiaPrevia() {
        sincronizarCamposSimples();
        var copia = JSON.parse(JSON.stringify(dados));
        function trocar(caminho) {
            return pendingUploads[caminho] ? pendingUploads[caminho].dataUrl : caminho;
        }
        copia.hero.foto = trocar(copia.hero.foto);
        copia.coffeeBreak.foto = trocar(copia.coffeeBreak.foto);
        copia.historia.foto = trocar(copia.historia.foto);
        (copia.destaques.itens || []).forEach(function (it) { it.foto = trocar(it.foto); });
        (copia.galeria.fotos || []).forEach(function (f) { f.src = trocar(f.src); });
        return copia;
    }

    $("btn-previa").addEventListener("click", function () {
        var copia = gerarCopiaPrevia();
        localStorage.setItem(STORAGE_DRAFT, JSON.stringify(copia));
        window.open("../?preview=1", "_blank");
    });

    // Salvar direto no Supabase (0 segundos)
    async function enviarFotoStorage(key, blob) {
        var upRes = await sb.storage.from("fotos").upload(key, blob, {
            contentType: "image/jpeg",
            upsert: true
        });
        if (upRes.error) throw upRes.error;
        var pub = sb.storage.from("fotos").getPublicUrl(key);
        return pub.data.publicUrl;
    }

    $("btn-publicar").addEventListener("click", async function () {
        if (!sb) {
            mostrarToast("Supabase não configurado.", "erro");
            return;
        }
        sincronizarCamposSimples();
        var btn = $("btn-publicar");
        btn.disabled = true;
        btn.textContent = "Salvando…";

        try {
            var keys = Object.keys(pendingUploads);
            var urlMap = {};
            for (var i = 0; i < keys.length; i++) {
                var k = keys[i];
                mostrarToast("Enviando foto " + (i + 1) + " de " + keys.length + "…");
                urlMap[k] = await enviarFotoStorage(k, pendingUploads[k].blob);
                delete pendingUploads[k];
            }

            function aplicarUrl(caminho) {
                return urlMap[caminho] || caminho;
            }
            dados.hero.foto = aplicarUrl(dados.hero.foto);
            dados.coffeeBreak.foto = aplicarUrl(dados.coffeeBreak.foto);
            dados.historia.foto = aplicarUrl(dados.historia.foto);
            (dados.destaques.itens || []).forEach(function (it) { it.foto = aplicarUrl(it.foto); });
            (dados.galeria.fotos || []).forEach(function (f) { f.src = aplicarUrl(f.src); });

            mostrarToast("Salvando no site…");
            var res = await sb.from("site_conteudo").upsert({
                id: "principal",
                dados: dados,
                updated_at: new Date().toISOString()
            });
            if (res.error) throw res.error;

            localStorage.removeItem(STORAGE_DRAFT);
            preencherCamposSimples();
            renderDestaques();
            renderGaleria();
            $("status-rascunho").textContent = "Tudo salvo e no ar";
            mostrarToast("Salvo! O site já foi atualizado.", "ok", "../", "Abrir site");
        } catch (err) {
            mostrarToast("Não foi possível salvar: " + (err.message || err), "erro");
        } finally {
            btn.disabled = false;
            btn.textContent = "Salvar no site";
        }
    });

    // Carregar conteúdo do Supabase (com fallback para data/conteudo.json)
    async function carregarConteudo() {
        $("status-rascunho").textContent = "Carregando…";
        try {
            var res = await sb.from("site_conteudo").select("dados").eq("id", "principal").maybeSingle();
            if (res.data && res.data.dados) {
                dados = res.data.dados;
            } else {
                var f = await fetch("../data/conteudo.json?v=" + Date.now());
                dados = await f.json();
            }
            preencherCamposSimples();
            renderDestaques();
            renderCardapio();
            renderGaleria();
            $("status-rascunho").textContent = "Pronto para editar";
        } catch (err) {
            $("status-rascunho").textContent = "Erro ao carregar dados";
            mostrarToast("Erro ao carregar dados do site.", "erro");
        }
    }

    function mostrarPainel(autenticado) {
        $("tela-login").hidden = autenticado;
        $("app-admin").hidden = !autenticado;
        if (autenticado && !dados) {
            carregarConteudo();
        }
    }

    // Login e Logout
    $("form-login").addEventListener("submit", async function (e) {
        e.preventDefault();
        if (!sb) return;
        var email = $("login-email").value.trim();
        var password = $("login-senha").value;
        var erroEl = $("login-erro");
        var btn = $("btn-entrar");

        erroEl.hidden = true;
        btn.disabled = true;
        btn.textContent = "Entrando…";

        var res = await sb.auth.signInWithPassword({ email: email, password: password });
        btn.disabled = false;
        btn.textContent = "Entrar no painel";

        if (res.error) {
            erroEl.textContent = "E-mail ou senha incorretos.";
            erroEl.hidden = false;
            return;
        }
        mostrarPainel(true);
    });

    $("btn-sair").addEventListener("click", async function () {
        if (sb) await sb.auth.signOut();
        dados = null;
        mostrarPainel(false);
    });

    if (sb) {
        sb.auth.getSession().then(function (res) {
            mostrarPainel(Boolean(res.data && res.data.session));
        });
    }
})();
