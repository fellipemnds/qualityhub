# Plano da C-6: o apelido e a foto (M7)

Feito pelo `planejador` em 2026-12-05, para Matthew aprovar **antes de qualquer código**. **Respondido por Matthew no mesmo dia: as respostas estão no §6.1 e valem sobre o resto do plano.** Fontes: `plano-nivel-c.md` (C-6), `esquema-backend.md` (M7 e §6.8), PRD RN-52, RN-53 e Q27, `fluxo-app.md` (T-03, T-09, T-13), `ui-ux.md` §6.1 item 6 e §7.13, TRD §8 e §10, e o código. As buscas foram lidas inteiras e as linhas são as da `main` de 2026-12-05.

## 0. O que muda e por quê

A pessoa pede um apelido, o ADMIN aprova ou recusa, e a resposta aparece uma vez. A pessoa também põe a própria foto, sem aprovação, e o ADMIN pode tirá-la. Hoje nada disso existe:

- O `Usuario` não tem nenhum dos campos (`prisma/schema.prisma:150-181`).
- Não há rota de apelido nem de foto: `auth.routes.ts` tem 6 rotas, `usuario.routes.ts` tem 10, e a busca por "apelido" e "foto" em `src/` só acha os anexos.
- O avatar é só as iniciais (`web/src/components/shell/avatar-da-pessoa.tsx:5-12`).

**Quatro faltas que o esquema não decidia e este plano decide:**

1. A rota do "visto" (o `esquema-backend.md:602` diz "nova, sem rota definida").
2. A rota que **mostra** a foto: a M7 tem trocar e remover, mas nenhuma rota entrega a foto ao `<img>`.
3. O que o ADMIN aprova é o valor que ele viu. Sem isso, a pessoa troca o pedido no meio e o ADMIN aprova o que não viu.
4. A lista de onde o apelido e a foto aparecem fora da tela Eu: 7 respostas da API e 12 avatares no front. A 6.3 do `plano-nivel-c` dizia "o avatar com foto", sem a lista.

**Antes de começar:** a C-9 está em andamento noutra sessão, nos mesmos arquivos (`entrega/2026-12-05-c9-casa`, PR #29, verde e à espera do deploy). A C-6 sai da `main` **depois do merge da C-9**.

## 1. O modelo de dados (M7), conferido com o `schema.prisma`

No `model Usuario` (`schema.prisma:150`) entram cinco colunas, todas opcionais, e um enum novo:

| Campo                    | Tipo                                        | Para quê                                                  |
| ------------------------ | ------------------------------------------- | --------------------------------------------------------- |
| `apelido`                | `String?`                                   | O apelido aprovado; nulo = a pessoa é chamada pelo nome   |
| `apelidoPedido`          | `String?`                                   | O pedido pendente                                         |
| `apelidoResposta`        | `RespostaApelido?` (`APROVADO`, `RECUSADO`) | O aviso que aparece uma vez                               |
| `apelidoRespostaVistaEm` | `DateTime?`                                 | O aviso aparece enquanto for nulo e houver resposta       |
| `foto`                   | `String? @unique`                           | A chave do arquivo no armazenamento (um UUID do servidor) |

- O `@unique` repete o do `Anexo.chave` (`schema.prisma:420`). Se um erro futuro desse a mesma chave a duas pessoas, remover a foto de uma apagaria o arquivo da outra.
- O filtro dos pedidos não precisa de índice: são dezenas de pessoas.
- O enum ganha o espelho `as const` em `compartilhado/entidades/resposta-apelido.ts`.
- Não há coluna para o tipo da foto: o tipo sai dos bytes também na leitura (§3).

**O que a migration faz:**

- `CREATE TYPE "RespostaApelido"`.
- Cinco `ALTER TABLE "Usuario" ADD COLUMN`, todas nulas e sem default.
- `CREATE UNIQUE INDEX "Usuario_foto_key"`.

**Ela só acrescenta:**

- Não tem `UPDATE`, `DROP`, `SET NOT NULL` nem troca de tipo, e não converte dado nenhum.
- No Postgres 17, uma coluna nula sem default não reescreve a tabela.
- O índice nasce sobre uma coluna toda nula, então não há conflito possível.
- A imagem anterior do app funciona com o banco novo, porque o Prisma dela ignora as colunas que não conhece. Voltar o app não obriga a voltar o banco.

**Como gerar:**

1. `npx prisma migrate dev --name apelido_e_foto --create-only`.
2. **Ler o SQL**: só pode ter as linhas acima.
3. Aplicar e rodar o `prisma generate`.

Se o `migrate dev` pedir reset do banco, parar e perguntar a Matthew. No deploy, rodar o `backup.sh agora` antes; o `migrate deploy` roda quando o app sobe (TRD §10.1).

## 2. As rotas

### 2.1 Quem pode (o catálogo de permissões)

Nenhuma ação nova entra no catálogo:

- **As rotas da própria pessoa** (`/auth/eu/...`) pedem só a sessão, como o `PATCH /auth/eu` (`auth.routes.ts:62-72`).
- **As rotas do ADMIN** usam o `GERENCIAR_USUARIOS` (`catalogo.ts:19`). A permissão é conferida **antes** da busca (`usuario.service.ts:36-40`): quem não pode não descobre se o id existe.
- **Ver a foto** pede só a sessão. A RN-53 diz "só aparece para quem usa o sistema", e o ADMIN sem papel de negócio também precisa vê-la na T-09.

### 2.2 As rotas, uma a uma

| Rota (operationId)                                                  | Quem            | Conferências, na ordem                                                                                                                                    | Responde                                      |
| ------------------------------------------------------------------- | --------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| `POST /auth/eu/apelido` (`pedirApelido`)                            | a pessoa        | corpo `{ apelido }` estrito → grava o pedido e limpa o aviso anterior → auditoria `PEDIR_APELIDO`                                                         | 200 `euResposta` · 400 · 401                  |
| `DELETE /auth/eu/apelido` (`cancelarPedidoDeApelido`)               | a pessoa        | sem pedido, responde como está e não audita → limpa o pedido → `CANCELAR_PEDIDO_APELIDO`                                                                  | 200 · 401                                     |
| `DELETE /auth/eu/apelido/aprovado` (`voltarAoNome`), **pergunta 3** | a pessoa        | sem apelido, responde como está → limpa o `apelido` (o pedido pendente fica) → `REMOVER_APELIDO`                                                          | 200 · 401                                     |
| `POST /auth/eu/apelido/visto` (`marcarAvisoDoApelidoVisto`)         | a pessoa        | preenche o `apelidoRespostaVistaEm` se houver aviso; sem aviso, nada. Não audita (como o `/nc/:id/mencoes/vistas`, `comentario.routes.ts:86`)             | 200 · 401                                     |
| `POST /usuarios/:id/apelido/aprovar` (`aprovarApelido`)             | ADMIN           | 403 → corpo `{ apelido }` com o valor que o ADMIN viu → `UPDATE` condicional (§2.5) → 0 linhas: 404 se a pessoa não existe, senão 409 → `APROVAR_APELIDO` | 200 `usuarioResposta` · 400 · 403 · 404 · 409 |
| `POST /usuarios/:id/apelido/recusar` (`recusarApelido`)             | ADMIN           | igual ao aprovar, sem mexer no `apelido` → `RECUSAR_APELIDO`                                                                                              | o mesmo do aprovar                            |
| `PUT /auth/eu/foto` (`trocarMinhaFoto`)                             | a pessoa        | §3                                                                                                                                                        | 200 `euResposta` · 400 · 401 · 413 · 415      |
| `DELETE /auth/eu/foto` (`removerMinhaFoto`)                         | a pessoa        | sem foto, responde como está → §3 → `REMOVER_FOTO`                                                                                                        | 200 · 401                                     |
| `DELETE /usuarios/:id/foto` (`removerFotoDoUsuario`)                | ADMIN           | 403 → 404 → sem foto, responde como está → §3 → `REMOVER_FOTO`, com o ADMIN como autor                                                                    | 200 `usuarioResposta` · 403 · 404             |
| `GET /usuarios/:id/foto` (`verFotoDoUsuario`), **nova**             | quem tem sessão | pessoa ou foto inexistente: 404 → lê o arquivo e detecta o tipo → responde com o tipo detectado e `cache-control: private, no-store`                      | 200 (a imagem) · 401 · 404                    |
| `GET /usuarios?comPedidoDeApelido=true` (muda `listarUsuarios`)     | ADMIN           | só as pessoas ativas que têm pedido                                                                                                                       | 200, paginado                                 |

- **As escritas respondem 200 com o corpo**, como o `PATCH /auth/eu` e as rotas do ADMIN (`usuario.routes.ts:95-142`): a tela se atualiza com a resposta.
- **"Já está assim" não é erro** (cancelar sem pedido, remover sem foto), como no `concederPapel` e no `inativarUsuario` (`usuario.service.ts:122, 197`).

### 2.3 O que as respostas ganham

- **`euRespostaSchema`** (`auth.schema.ts:38-46`): `apelido`, `apelidoPedido`, `foto` e `avisoDoApelido: { resposta, por } | null`. O `por` só entra se a pergunta 6 for sim.
- **`usuarioRespostaSchema`** (`usuario.schema.ts:78-86`): `apelido`, `apelidoPedido` e `foto`. É daí que sai o "Pede: Bel" da T-09.
- **A `foto` que sai na resposta é a chave, usada como versão.** O front pede `/api/usuarios/<id>/foto?v=<foto>`: uma foto nova é um endereço novo, e a tela não fica com a imagem antiga.
    - Isso diverge do anexo, que esconde a chave (`anexo.schema.ts:18`).
    - Sozinha, a chave não abre nada: toda leitura passa pela rota, com sessão.
    - A alternativa é uma coluna `fotoEm`: uma coluna a mais para o mesmo efeito.
- **O total de pedidos** ("2 pedidos de apelido") é o tamanho da página filtrada, com teto de 100. A T-09 já carrega 100 de uma vez (`pagina-usuarios.tsx:24-25`). É um `shortcut:` sem rota de contagem; trocar por uma rota de contagem se um dia houver mais de 100 pedidos abertos.

### 2.4 O valor do apelido

- **Validação:** `z.string().trim().min(1).max(40)`, com um `refine` que recusa:
    - `\p{Cc}`: caracteres de controle, inclusive a quebra de linha;
    - `\p{Cf}`: formatação invisível, como o U+202E, que inverte o texto. Com ele, o ADMIN aprovaria uma coisa e todo mundo veria outra.
- **O mesmo teto** vale no corpo do aprovar e do recusar.
- **Apelido igual ao nome de outra pessoa:** é para isso que existe a aprovação. E o avatar mantém as iniciais do nome completo (RN-52).

### 2.5 As travas de concorrência (A7 e B19)

| Corrida                                                                                                   | Trava                                                                                                                                                                                                                                                   | Teste                                                                                                                                                                                                                  |
| --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A pessoa troca ou cancela o pedido enquanto o ADMIN aprova o valor que viu                                | **`UPDATE` condicional**, como o B19: `updateMany({ where: { id, apelidoPedido: esperado } })`. O `UPDATE` trava a linha e confere no mesmo comando, sem "ler e depois gravar". 0 linhas → 409 "O pedido mudou ou foi cancelado: abra a pessoa de novo" | A3 (valor velho: 409, nada gravado). A7 (`pausarNoMeio` no `auditoriaRepository.registrar` do aprovar, com um pedido novo no meio: o pedido espera, depois grava; no fim, o apelido aprovado e o pedido novo pendente) |
| Duas trocas da foto (clique duplo, duas abas), ou a troca da pessoa ao mesmo tempo que a remoção do ADMIN | **`usuarioRepository.travar` antes de ler a chave antiga** (`usuario.repository.ts:84`, `FOR NO KEY UPDATE`). Sem a trava, as duas leem a mesma chave antiga e o arquivo de uma delas fica sem dono                                                     | F7 e F8 (`pausarNoMeio` no método que grava a chave)                                                                                                                                                                   |
| A troca da foto ao mesmo tempo que a inativação (se a pergunta 4 for sim)                                 | O `inativarUsuario` já trava a pessoa (`usuario.service.ts:203`)                                                                                                                                                                                        | F13                                                                                                                                                                                                                    |

**Por que `FOR NO KEY UPDATE`:** a auditoria tem chave estrangeira para o `Usuario`. Com o `FOR UPDATE`, dois ADMINs removendo a foto um do outro se travariam (`usuario.repository.ts:80-83`).

Pedir, cancelar e o visto mexem só na linha da própria pessoa, de uma vez, e não precisam de trava.

## 3. A foto

**O envio.** O corpo é o arquivo cru (`application/octet-stream`), como o do anexo. As rotas ficam num módulo próprio, `src/modulos/foto/`, e só ele registra o leitor de `octet-stream`, como o `anexo.routes.ts:15-17`. Se o leitor ficasse no `authRoutes`, valeria também no login, e a API voltaria a aceitar corpo que não é JSON (B20).

**A ordem do `PUT /auth/eu/foto`** (a do `anexo.service.ts:66-108`, mais a troca):

1. Corpo que não é `Buffer` (veio JSON): 400 (`anexo.controller.ts:26-28`).
2. O tipo pelo `detectarTipoDoArquivo` (`modulos/anexo/tipo-do-arquivo.ts:17-24`). A foto aceita **só JPEG, PNG e WebP**: a função também aceita PDF (linha 22), e a foto recusa. SVG nunca passa.
3. As dimensões, até 1024 × 1024 (pergunta 2).
4. Uma chave nova (`randomUUID`) e o `armazenamento.salvar`, com a flag `wx`, que não sobrescreve (`armazenamento.ts:24`). Isso fica fora da transação.
5. Uma transação: `travar` a pessoa → ler a chave antiga → gravar a nova → auditoria `TROCAR_FOTO` com `{ tipoMime, tamanhoBytes }`, sem a chave. Se falhar, apaga o arquivo novo e repassa o erro.
6. Depois do commit, apaga o arquivo antigo. Se o apagar falhar, sobra um arquivo sem dono, e nunca um registro sem arquivo (`anexo.service.ts:178`).

**Remover** (pela pessoa ou pelo ADMIN): transação com `travar` → lê a chave → `foto = null` → auditoria → commit → apaga o arquivo.

**Ver:**

- Lê o arquivo inteiro (`buffer` de `node:stream/consumers`, no máximo 1 MB), detecta o tipo de novo e responde com ele.
- Arquivo sumido no disco: 404, com um aviso no log, e não um 500 a cada avatar.

**O tamanho:** 1 MB, o teto padrão do corpo (`app.test.ts:57`), escrito no `bodyLimit` da rota para não depender do padrão. Sem variável de ambiente.

**Onde fica:**

- Na mesma pasta dos anexos (`ANEXO_PASTA`, `exigir-ambiente.ts:8`); o `armazenamento.ts` não muda.
- A chave é sempre um UUID do servidor, conferido antes de virar caminho (`armazenamento.ts:13-18`).
- O backup já leva a pasta inteira (`deploy/backup/backup.sh:64-66`).

**A foto antiga** sai do disco na troca e na remoção. Assim o disco guarda no máximo uma foto por pessoa.

**No navegador:**

1. `createImageBitmap` decodifica a imagem escolhida.
2. Recorta o quadrado do centro e reduz para 512 px num `canvas`, com fundo branco.
3. Envia como JPEG (`toBlob`).

Isso tira os metadados EXIF da foto do celular (podem ter a localização) e converte o HEIC do iPhone.

**Os riscos de segurança e o que cobre cada um:**

| Ameaça                                            | Cobertura                                                                                              |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| HTML, SVG ou PDF com cara de foto                 | Tipo pelos bytes, com uma lista fechada de três; teste F2                                              |
| Arquivo poliglota (JPEG válido que também é HTML) | A resposta sai com o tipo detectado e o `nosniff` do helmet (`app.ts:70`; `app.test.ts:41-53`)         |
| Imagem-bomba (pequena no disco, enorme ao abrir)  | As dimensões no cabeçalho (pergunta 2)                                                                 |
| Encher o disco                                    | Teto de 1 MB e uma foto por pessoa                                                                     |
| Caminho para fora da pasta                        | A chave é do servidor e é conferida antes de virar caminho                                             |
| Ver a foto sem login                              | Rota com sessão; o cookie `SameSite=Strict` acompanha o `<img>` do próprio site                        |
| Trocar a foto de outra pessoa                     | As rotas de `/auth/eu` agem só no `request.user`; a do ADMIN exige `GERENCIAR_USUARIOS`                |
| Requisição forjada de outro site                  | `PUT`/`DELETE` com `octet-stream` exigem o preflight do navegador; mais o Fetch Metadata (`app.ts:60`) |
| LGPD                                              | Remover apaga o arquivo; `no-store`; inativar (pergunta 4); backups com até ~4 semanas (pergunta 9)    |
| Metadados (localização)                           | O navegador refaz a imagem antes de enviar                                                             |

## 4. As tarefas, em fatias verticais (`plano-nivel-c.md` §1)

| #   | Tarefa                                                                                                             | Arquivos                                                                                                                                                       | Pronto quando                                                                                            | De quem                          | Tamanho         |
| --- | ------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | -------------------------------- | --------------- |
| 6.0 | As respostas de Matthew nos documentos                                                                             | este plano, PRD RN-52/53, esquema M7                                                                                                                           | Perguntas respondidas                                                                                    | implementador                    | S               |
| 6.1 | A migration M7                                                                                                     | `schema.prisma`, a migration, `entidades/resposta-apelido.ts`                                                                                                  | O SQL lido; M1 verde; a suíte completa verde                                                             | implementador (Matthew lê o SQL) | S               |
| 6.2 | O pedido de apelido, de ponta a ponta: a API da pessoa e o "Como chamar você" na tela Eu                           | `auth.schema/routes/controller/service.ts`, `usuario.repository.ts`, `acoes-auditadas.ts`, `paginas/eu.tsx`, `lib/pessoa.ts`, o cliente gerado                 | P1–P4, C1–C2, R1, V1, E1, W1; conferido no navegador a 375, 1024 e 1280 px                               | implementador                    | M (2 commits)   |
| 6.3 | A resposta do ADMIN, de ponta a ponta: aprovar, recusar, o filtro; a T-09; o aviso na T-03 e na tela Eu            | `usuario.schema/routes/controller/service/repository.ts`, `app.test.ts` (os corpos da B23), `pagina-usuarios.tsx`, `pessoa.tsx`, `pendencias.tsx`, `eu.tsx`    | A1–A7, L1; o 409 aparece na tela como "o pedido mudou" e recarrega a pessoa; conferido nos três tamanhos | o `UPDATE` condicional           | M (2–3 commits) |
| 6.4 | As dimensões da imagem (pergunta 2)                                                                                | `modulos/foto/dimensoes-da-imagem.ts` e o teste                                                                                                                | D1–D5                                                                                                    | ler bytes                        | S               |
| 6.5 | A foto, de ponta a ponta: a API, a foto na tela Eu, o "Remover a foto" na T-09, inativar apaga a foto (pergunta 4) | `modulos/foto/*`, `usuario.repository.ts`, `usuario.service.ts`, `acoes-auditadas.ts`, `app.ts`, `lib/foto.ts`, `eu.tsx`, `pessoa.tsx`, `avatar-da-pessoa.tsx` | F1–F13, W2–W4; o 400 e o 413 dizem o motivo em texto                                                     | a ordem entre o disco e o banco  | M (3 commits)   |
| 6.6 | O teste de restauração confere as fotos                                                                            | `deploy/backup/testar-restauracao.sh`                                                                                                                          | Lista também a `foto` do `Usuario`, com a guarda para backups de antes da M7; ensaiado                   | configuração                     | S               |
| 6.7 | O apelido e a foto onde a pessoa aparece                                                                           | `compartilhado/pessoa/pessoa-resumida.ts` (o `select` e o schema num lugar só), os 7 lugares da API, os 12 avatares e os nomes                                 | S1–S9; os testes de formato exato atualizados (sem tirar nenhum `expect`)                                | implementador                    | L → 4 commits M |
| 6.8 | Os documentos (§7)                                                                                                 | —                                                                                                                                                              | —                                                                                                        | implementador                    | S               |

**Os 7 lugares da API na 6.7:**

1. Atribuições: `atribuicao.repository.ts:14-16`, `atribuicao.schema.ts:38-43`.
2. `GET /pessoas`: `usuario.repository.ts:59` e `usuario.schema.ts:36-40`. A busca também passa a achar pelo apelido (`usuario.repository.ts:48`).
3. O comentário: `comentario.repository.ts:9,16` e `comentario.schema.ts:22,31`.
4. Os eventos do feed e o histórico: `auditoria.repository.ts:43`, `eventos-da-nc.ts:42`, `nc.schema.ts:188`. O `pessoa` deixa de ser texto e vira o objeto da pessoa; quem o lê é o `web/src/lib/historico.ts:42`, que muda no mesmo commit.
5. Os responsáveis: `nc.repository.ts:41-45`, `nc.schema.ts:130`, `pendencia.schema.ts:46`.
6. O aprovador no Check de efetividade: `acao-corretiva.repository.ts:41`, `investigacao.schema.ts:69`.
7. Quem enviou o anexo: `anexo.repository.ts:12`, `anexo.schema.ts:27`.

Ficam com o nome completo (RN-52): os relatórios (`relatorio.repository.ts:29`) e a T-09.

**Os 12 avatares:** `capa-do-item.tsx:197`, `colunas-do-item.tsx:118,125`, `painel-atividade.tsx:426`, `painel-atribuicoes.tsx:89`, `menu-da-pessoa.tsx:30`, `eu.tsx:36`, `check-de-efetividade.tsx:84`, `pagina-ncs.tsx:535`, `pendencias.tsx:91,332`, `setor.tsx:205`, `pagina-usuarios.tsx:89`, `pessoa.tsx:128`.

O `AvatarDaPessoa` usa o `AvatarImage` que já existe (`components/ui/avatar.tsx:27`): sem foto, ou se a imagem não carregar, mostra as iniciais. As iniciais continuam sendo as do nome completo. A foto ao lado do nome escrito leva `alt=""`.

**Checkpoint:** antes de começar o front da 6.5, Matthew revisa o `foto.service.ts` e o aprovar. Antes do merge, a `/verificar` com a suíte completa e o diff-cover.

**Figma:**

- A T-09 com o pedido tem frame (B3, item 12).
- A tela Eu está na página Decisões, "Decisão (a)".
- O aviso da T-03 só existe como texto (`fluxo-app.md:405-406`): conferir no Figma antes e, se faltar, `/desenhar`.

## 5. Os testes que falham primeiro

**6.1 (o banco):**

- M1: duas pessoas com a mesma `foto` → P2002.

**6.2 (`auth.routes.test.ts`):**

- P1: pedir "Bel" → 200; o `GET /auth/eu` mostra o pedido; a auditoria `PEDIR_APELIDO`.
- P2: 400 sem gravar nada para: vazio, só espaços, 41 caracteres, quebra de linha, U+202E, campo a mais.
- P3: um pedido novo troca o anterior e apaga o aviso ainda não visto.
- P4: 401 sem sessão.
- C1: cancelar → o pedido sai, o apelido aprovado fica, e a auditoria registra.
- C2: cancelar sem pedido → 200, sem auditoria.
- R1: voltar ao nome (pergunta 3).
- V1: o visto tira o aviso, e repetir o visto não muda nada.
- E1: o `GET /auth/eu` com os campos novos nulos (o teste perto da linha 483 muda junto).

**6.3 (`usuario.routes.test.ts`):**

- A1: aprovar → 200; o aviso APROVADO aparece no `GET /auth/eu` da pessoa; a auditoria com o antes e o depois.
- A2: recusar → o apelido anterior fica; o aviso RECUSADO.
- **A3: o ADMIN aprova "Bel", mas o pedido já é "Beto" → 409, nada gravado.**
- A4: sem pedido → 409.
- A5: quem não é ADMIN → 403, com um id que existe e com um que não existe.
- A6: pessoa inexistente → 404.
- A7: a corrida pelo `pausarNoMeio` (§2.5).
- L1: o filtro dos pedidos mostra só as pessoas ativas com pedido.
- A trava B23 (`app.test.ts:329-396`) precisa dos corpos `aprovar` e `recusar` no mapa das linhas 352-363.

**6.4 (`dimensoes-da-imagem.test.ts`, com bytes montados à mão, como o `tipo-do-arquivo.test.ts`):**

- D1: PNG.
- D2: JPEG baseline e progressivo.
- D3: WebP VP8, VP8L e VP8X.
- D4: cabeçalho cortado → `null`.
- D5: JPEG com EXIF antes do bloco do tamanho.

**6.5 (`foto.routes.test.ts`):**

- F1: trocar com um JPEG → 200; o arquivo no disco é igual ao enviado; a auditoria sem a chave.
- **F2: o arquivo que mente: HTML, SVG e PDF mandados como `octet-stream` → 400, nada no disco, a foto anterior intacta.**
- F3: acima de 1 MB → 413.
- F4: corpo JSON → 400; `image/jpeg` → 415.
- F5: trocar apaga o arquivo antigo.
- F6: o banco falha depois de salvar → o arquivo novo não fica no disco.
- F7: PUT × PUT → um arquivo só, e é o da chave gravada.
- F8: PUT da pessoa × DELETE do ADMIN → nenhum arquivo sem dono.
- F9: a pessoa remove a foto; sem foto, 200 sem auditoria.
- F10: o ADMIN remove (200, auditoria com o ADMIN); quem não é ADMIN → 403; pessoa inexistente → 404.
- F11: o GET responde com o tipo do conteúdo (um PNG sai como `image/png`), `nosniff` e `no-store`, para qualquer papel; sem foto → 404; sem sessão → 401.
- F12: um PNG de 2000 px → 400 (pergunta 2).
- F13: inativar apaga a foto (pergunta 4).

**Front (Vitest de `web/`):**

- W1: `nomeDeChamada` devolve o apelido quando existe.
- W2: `urlDaFoto` monta o endereço com a versão.
- W3: `recorteCentral` acerta a foto deitada, a em pé e a quadrada.
- W4: as iniciais continuam sendo as do nome completo.

**6.7:**

- S1–S8: nos 7 lugares, a pessoa com apelido "Bel" e foto aparece com os dois; `GET /pessoas?busca=Bel` acha a pessoa.
- S9: os relatórios continuam só com `{ id, nome }`.
- Mudam junto os testes de formato exato: `investigacao.routes.test.ts:660`, `comentario.routes.test.ts:336`, `nc.routes.test.ts:738`, `pendencia.routes.test.ts:150,250`, `usuario.routes.test.ts:659`, `atribuicao.routes.test.ts:697`.

## 6. Perguntas para Matthew

1. **O recorte:** o sistema recorta o centro, sem biblioteca (**recomendo**), ou a pessoa enquadra com a `react-easy-crop`?
2. **As dimensões no servidor** (até 1024 px, ~35 linhas com teste, contra a imagem-bomba)? **Recomendo sim.** A opção menor: só o teto de 1 MB, e o ADMIN remove a foto ruim.
3. **Voltar ao nome** sem aprovação, com uma rota a mais? **Sim.**
4. **Inativar apaga a foto?** **Sim**: quem saiu não precisa de foto.
5. **Recusar pede motivo?** **Não.**
6. **O aviso diz quem respondeu**, lido da auditoria? **Sim.**
7. **O aviso aparece também na tela Eu**, para quem não tem a T-03? **Sim.**
8. **O ADMIN aprova o próprio pedido?** **Sim**: ele já muda o próprio nome completo (`usuario.service.ts:264-285`).
9. **A RN-53 diz que os backups guardam a foto removida por até ~4 semanas?** **Sim.**
10. **Quais você escreve:** 6.3, 6.4, 6.5, 6.6?

### 6.1 As respostas de Matthew (2026-12-05)

1. **O recorte:** a pessoa **ajusta o enquadramento**, com a `react-easy-crop` (a dependência nova fica aprovada por
   esta resposta). O navegador recorta a área escolhida e reduz para 512 px no `canvas`, como no §3; o teste W3 passa a
   ser o recorte da área que a biblioteca devolve, e não o do centro.
2. **As dimensões no servidor:** sim, até 1024 × 1024 (a 6.4).
3. **Voltar ao nome:** sim, sem aprovação, quando a pessoa **apaga o apelido** (o `DELETE /auth/eu/apelido/aprovado`).
4. **Inativar apaga a foto:** sim (F13).
5. **Recusar pede motivo:** não.
6. **O aviso diz quem respondeu:** sim, lido da auditoria.
7. **O aviso também na tela Eu:** sim.
8. **O ADMIN aprova o próprio pedido:** sim.
9. **A RN-53 fala dos backups (~4 semanas):** sim.
10. **De quem são as tarefas:** de Claude, todas ("não vou conseguir escrever em tempo hábil"). Nenhuma é 🧑; Matthew
    revisa no checkpoint do §4 e lê o SQL da migration.

## 7. Os documentos (6.8)

- **Esquema:** M7 ✅ com as rotas deste plano; §6.8 (o visto e a foto); a contagem de rotas do §6.7.
- **PRD:** RN-52 e RN-53.
- **TRD:** §8 (a foto) e §10.4 (a limpeza conta a `Usuario.foto`).
- **Changelog:** a chave como versão; o tipo pelos bytes também na leitura; o `UPDATE` condicional; o módulo `foto/`; o recorte.
- **`fluxo-app.md`:** o aviso também na tela Eu.
- **`ui-ux.md` §6.1:** o recorte.
- **`plano-nivel-c.md`:** a C-6 nesta forma e, **na 9.1, "conta também a `Usuario.foto`"**.
- **`conhecido-nao-resolvido.md:31`:** a linha sai.

## 8. Os riscos

| Risco                                            | Impacto | Como o plano cobre                                                                           |
| ------------------------------------------------ | ------- | -------------------------------------------------------------------------------------------- |
| A limpeza de órfãos (9.1) apagar todas as fotos  | Alto    | Uma nota na 9.1; o teste de restauração (6.6); as fotos na mesma pasta, ditas no TRD §10.4   |
| A migration falhar no deploy                     | Alto    | Só acrescenta; o SQL lido antes; `backup.sh agora`; o app anterior funciona com o banco novo |
| Arquivo malicioso disfarçado de foto             | Alto    | O tipo pelos bytes; nunca SVG; o tipo detectado na resposta e o `nosniff`; F2                |
| O ADMIN aprovar um apelido que não viu           | Médio   | O valor esperado no corpo; A3 e A7                                                           |
| Arquivo sem dono por corrida ou falha no meio    | Médio   | A trava da pessoa e a ordem entre o disco e o banco; F5–F8                                   |
| LGPD                                             | Médio   | `no-store`; remover apaga o arquivo; perguntas 4 e 9                                         |
| Conflito com a C-9                               | Médio   | A C-6 começa depois do merge da C-9                                                          |
| Imagem-bomba                                     | Médio   | Pergunta 2                                                                                   |
| O front ficar quebrado entre dois commits da 6.7 | Baixo   | Cada commit gera o cliente e muda o leitor junto                                             |

## 9. A ordem dos commits

Cada commit passa pela `/verificar`. Os que mexem em `prisma/` ou `compartilhado/` rodam a suíte completa.

1. `docs(c6)`: o plano e as respostas — S
2. `feat(c6)`: a migration M7 — S
3. `feat(c6)`: o pedido de apelido, a API — M
4. `feat(c6)`: o "Como chamar você" na tela Eu, com o cliente gerado — S
5. `feat(c6)`: o ADMIN aprova e recusa; o filtro — M
6. `feat(c6)`: os pedidos na T-09 — M
7. `feat(c6)`: o aviso na T-03 e na tela Eu — S
8. `feat(c6)`: as dimensões da imagem — S
9. `feat(c6)`: a foto, a API (e inativar) — M
10. `feat(c6)`: a foto na tela Eu e na T-09 — M
11. `chore(c6)`: o teste de restauração — S
12. `feat(c6)`: a pessoa nas respostas, parte 1 (atribuições, pessoas, comentário, feed, e o `historico.ts`) — M
13. `feat(c6)`: parte 2 (responsáveis, Check de efetividade, anexos) — M
14. `feat(c6)`: o avatar com a foto em toda tela — M
15. `feat(c6)`: o apelido onde a pessoa é chamada — M
16. `docs(c6)`: os documentos — S

---

Não fiz: a revisão da `doubt-driven-development` e a conferência dos frames no Figma. O risco principal é a 9.1 apagar as fotos, se for feita sem esta nota.
