# Spec da C-4: o feed, os comentários e as menções — V1

**Estado:** aprovada por Matthew em 2026-12-04: as decisões D-1 a D-6 como recomendadas e a D-7 (mencionar anexos
com o `#`, só os da própria NC). Item 4.1 do `docs/plano-nivel-c.md`. A 4.2 começa pelo plano do `planejador`.

## 1. Objetivo

Na NC, uma linha do tempo só (RF-11, PRD Q25): os **eventos** da NC e de todos os filhos (o que a auditoria já grava) e
os **comentários**, que só existem na NC. O filho não tem campo de comentário: o atalho "Atividade deste item" abre o
feed da NC filtrado por ele (`fluxo-app.md` J10). Quem é mencionado ganha a pendência "Você foi mencionado em NC-…" na
T-03, que some quando abre o feed.

**Para quem:** a equipe da qualidade que hoje conversa sobre a NC fora do sistema (WhatsApp, e-mail). O sucesso é a
conversa e a evidência morarem no mesmo lugar: quem abre a NC entende o que aconteceu sem perguntar a ninguém.

**Critérios de sucesso (a fase está pronta quando):**

1. Na NC, o painel Atividade mostra eventos e comentários do mais novo para o mais antigo, paginado, sem repetir nem
   pular linha.
2. Editor, aprovador e gerente comentam, respondem (um nível), editam o próprio comentário e mencionam `@pessoa` e
   `#item` / `#anexo`; o visualizador só lê.
3. O conteúdo é JSON do Tiptap com os nós da lista fechada (D-2); qualquer outra coisa recebe 400 no backend, e o front
   nunca monta HTML a partir de texto do usuário.
4. A menção nova vira a pendência "Mencionado" na T-03, e abrir o feed a tira.
5. Excluir comentário deixa rastro na auditoria (quem excluiu o de quem).
6. Todos os casos da §6 passam, com a cobertura do `CONSTRAINTS.md`.

## 2. O que já está decidido (fonte)

| Regra                                                                                                                     | Fonte                      |
| ------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| Comentário só na NC, com a mesma visibilidade dela                                                                        | RN-30, Q25                 |
| O autor edita o próprio comentário, sem limite de tempo; marcador "editado"                                               | RN-31                      |
| O autor ou o `GERENTE` exclui                                                                                             | RN-32                      |
| Comentário com respostas não pode ser excluído                                                                            | RN-33                      |
| Resposta tem um nível: a resposta de uma resposta aponta para o comentário raiz                                           | RN-34, esquema M4          |
| Editar recalcula as menções; só as **novas** viram pendência                                                              | RN-35                      |
| Editar não reordena o feed                                                                                                | RN-36                      |
| Depois do fechamento, o comentário continua editável                                                                      | RN-37                      |
| Os eventos vêm só da `Auditoria` (o "Aprovado pelo próprio autor" da RN-28 saiu com a RN-27, em 2026-12-05)               | esquema M4, RN-27          |
| As tabelas `Comentario`, `MencaoUsuario`, `MencaoRegistro`                                                                | esquema M4                 |
| As rotas `GET /nc/:id/feed`, `POST /nc/:id/comentarios`, `PATCH`/`DELETE /comentarios/:id`, `POST /nc/:id/mencoes/vistas` | esquema §6.5               |
| A pendência "Mencionado": `MencaoUsuario` da pessoa com `vistaEm` nulo                                                    | esquema §4.4               |
| Link no texto só `http`/`https`, nunca `javascript:`                                                                      | B8, `web/src/lib/links.ts` |

## 3. As decisões

- **(D-1, aprovada) O comentário é guardado como JSON do Tiptap**, numa lista fechada de nós, no lugar do texto com
  tokens do esquema M4 (ADR-27): o editor já produz o JSON, a menção vira um nó com o `id` (o mesmo efeito do token,
  sem parser de texto) e a validação é por estrutura. A 4.2 nasce com o JSON mínimo (parágrafo e texto); a 4.4 abre os
  outros nós. Risco aceito: o formato fica amarrado ao Tiptap; trocar de editor pede converter o conteúdo antigo. O
  esquema M4 e o changelog registram a troca na 4.2.
- **(D-2, aprovada) Os nós e as marcas:** `doc`, `paragraph`, `text`, `hardBreak`, `mencaoPessoa` (`id`),
  `mencaoItem` (`id`) e `mencaoAnexo` (`id`, D-7); as marcas `bold`, `italic` e `link` (só `http`/`https`). Sem lista,
  título, imagem, tabela ou código. Qualquer outro nó, marca ou atributo → 400.
- **(D-3, aprovada) O teto:** 5.000 caracteres de texto (o `TEXTO_LONGO`), contados no texto puro do JSON, e 64 KB
  para o JSON inteiro.
- **(D-4, aprovada) Os estados:** não se comenta na NC em `RASCUNHO` (409); em `ABERTO`, `EM_APROVACAO`, `FECHADO` e
  `CANCELADO`, sim.
- **(D-5, aprovada) Quem comenta:** `EDITOR`, `APROVADOR` e `GERENTE`; o `VISUALIZADOR` lê. O `ADMIN` sem outro papel
  não vê NC.
- **(D-6, aprovada) Quem é mencionado:** com `@`, pessoa **ativa** que comenta nas NCs (o visualizador saiu em 2026-12-05, Matthew: ele não tem as Pendências); outra → 409 com o nome e o motivo.
  Com `#`, item **publicado** com código, de qualquer NC (a busca por código do esquema, `GET /registros/busca`,
  RN-11; feita na 4.5).
- **(D-7, aprovada) Mencionar anexos com o mesmo `#`, não com um terceiro caractere.** O padrão das ferramentas
  conhecidas é ter **dois** gatilhos: o de pessoa (`@`) e o de "coisa" (`#` no GitHub e no Slack; o `@` faz tudo no
  Notion e no Linear). Nenhuma usa `*` ou `.`, e os dois brigam com o texto comum: o `.` termina toda frase, e o `*` é
  o negrito de quem digita Markdown. Então o `#` sugere os itens e, num grupo próprio, os **anexos da NC e dos filhos
  dela** (os anexos de outras NCs ficam de fora: a lista sairia enorme, e a evidência citada é quase sempre da própria
  NC). No comentário, o anexo aparece com o nome e o ícone e abre o arquivo. Anexo excluído depois: a menção mostra
  "anexo removido" (a tabela de menção cai em cascata). Pede a tabela `MencaoAnexo` (`comentarioId`, `anexoId`, as
  duas em cascata) na migration da 4.2.

## 4. O contrato da API

Todas atrás do `autenticar`; o `:id` da NC passa pela `buscarRegistroDoTipoOuFalhar` (B23: o id de um filho responde
404 na rota da NC). A escrita de comentário é uma transação; as menções são regravadas na mesma transação (RN-35).

| Rota                                          | Quem                           | Responde                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| --------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GET /nc/:id/feed?cursor=&limit=&item=&tipo=` | ação `VISUALIZAR`              | Página do mais novo para o mais antigo, misturando eventos e comentários raiz pelo `id` (UUIDv7, ordem de tempo; o cursor é o último `id`, como o `GET /nc/:id/historico`): busca `limit` de cada fonte com `id < cursor`, junta e corta em `limit`. `item` = id de um filho da NC (só os eventos dele; outro id → 404). `tipo` = `TUDO` · `COMENTARIOS` · `EVENTOS`. Cada linha: `{ tipo: "EVENTO", ... }` (o item do histórico) ou `{ tipo: "COMENTARIO", id, autor {id, nome}, conteudo, criadoEm, editadoEm, respostas: [...] }` |
| `POST /nc/:id/comentarios`                    | D-5, NC no estado da D-4       | 201 com o comentário. Corpo `{ conteudo, respostaAId? }`; resposta de resposta é gravada no raiz (RN-34); `respostaAId` de outra NC → 404                                                                                                                                                                                                                                                                                                                                                                                            |
| `PATCH /comentarios/:id`                      | só o autor (RN-31)             | 200; `editadoEm` preenchido; menções recalculadas, só as novas viram pendência (RN-35)                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `DELETE /comentarios/:id`                     | o autor ou o `GERENTE` (RN-32) | 204, com uma linha na auditoria (quem excluiu, de quem era); com respostas → 409 (RN-33)                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `POST /nc/:id/mencoes/vistas`                 | ação `VISUALIZAR`              | 204; marca como vistas as menções **à pessoa** nesta NC (o front chama ao abrir o feed)                                                                                                                                                                                                                                                                                                                                                                                                                                              |

**As buscas do editor (feitas na 4.5):** o `@` usa o `GET /pessoas?mencionavel=true` (só quem tem `COMENTAR`: o visualizador não tem as Pendências, Matthew, 2026-12-05); o `#` junta
o `GET /registros/busca?q=` (os itens com código) e o `GET /nc/:id/anexos?busca=` (os anexos da NC e dos filhos). Uma
menção a si mesmo já nasce vista; cada comentário aceita até 50 menções.

As respostas vêm **dentro** do comentário raiz (um nível só, RN-34), então uma página nunca corta um fio ao meio. **O
teto (4.6, L4):** o feed traz as 20 primeiras respostas de cada raiz e o `totalDeRespostas`; o
`GET /comentarios/:id/respostas?cursor=` traz as seguintes, e a tela mostra "Ver mais N respostas". O botão Responder
fica só no raiz.

**A trava da RN-33 (A7):** a chave estrangeira `respostaAId` é `ON DELETE RESTRICT`. Se uma resposta chega enquanto o
raiz é excluído, o banco recusa a exclusão, e a rota responde 409, nunca deixa uma resposta órfã. O teste é de
corrida, com o `pausarNoMeio` (`CLAUDE.md`, "Trava entre linhas").

## 5. Onde fica e como se roda

O padrão de módulo do `CLAUDE.md` ("Todo módulo de entidade segue"): `src/modulos/nc/comentario/` com
`comentario.schema.ts`, `conteudo.schema.ts` (o JSON do Tiptap validado em Zod, com a lista fechada),
`.repository.ts`, `.service.ts`, `.controller.ts`, `.routes.ts` e os testes ao lado. O feed ficou no módulo do
comentário (`comentarioService.feed`), e os eventos vêm do `eventosDaNC` (`nc/nc/eventos-da-nc.ts`), que o histórico
da NC também usa. No front, `web/src/components/painel-atividade.tsx` (o painel, o cartão, as respostas e a edição) e
`editor-de-comentario.tsx` (o Tiptap com o `@` e o `#`). Os
comandos são os do `CLAUDE.md` ("Comandos"): `npm test`, `npm run test:cobertura`, `npm run lint`,
`npm run typecheck`, e no front `npx tsc -b --noEmit` e `npx vitest run`; depois do schema, `npm run openapi` e
`npm run cliente` no `web/`.

## 6. Os casos de teste (os que falham primeiro)

**4.2, comentário em texto simples (API):**

1. O editor comenta numa NC aberta → 201, e o comentário aparece no feed.
2. O visualizador tenta comentar → 403 (D-5).
3. Comentar numa NC em rascunho → 409 (D-4).
4. O id de uma Contenção na rota da NC → 404 (B23).
5. Responder a uma resposta grava no comentário raiz (RN-34).
6. Outra pessoa tenta editar → 403; o autor edita → 200 com `editadoEm` (RN-31).
7. O gerente exclui o comentário de outro → 204, e a auditoria tem a linha; com resposta → 409 (RN-32, RN-33).
8. A corrida: a resposta chega com a exclusão do raiz pausada no meio → a exclusão responde 409, nada fica órfão.
9. O feed pagina sem repetir nem pular linha quando um comentário e um evento têm o mesmo segundo (o cursor pelo id).
10. O comentário continua editável com a NC fechada (RN-37).
11. Conteúdo acima do teto → 400 (D-3).

**4.3, o painel Atividade:** a junção com eventos e comentários alternados; o filtro por item só traz os eventos
daquele filho; o `tipo=COMENTARIOS` não traz evento.

**4.4, o editor (segurança):** um nó fora da lista (`image`, `codeBlock`) → 400; um atributo a mais num nó permitido →
400; a marca `link` com `javascript:alert(1)`, `data:`, `JAVASCRIPT:` ou espaço antes do esquema → 400; o `link` com
`https://` passa; o conteúdo nunca é guardado nem devolvido como HTML, e o front monta a tela a partir do JSON, sem
`dangerouslySetInnerHTML`.

**4.5, menções:** mencionar o aprovador cria a pendência "Mencionado" dele na T-03; abrir o feed (`mencoes/vistas`) a
tira; editar mantendo a menção **não** cria pendência de novo, e uma menção nova cria (RN-35); pessoa inativa ou sem
papel que vê NC → 409 (D-6); `#` com item em rascunho → 409; `#` com anexo de outra NC → 409 (D-7); o anexo excluído
depois aparece como "anexo removido".

**4.6, resposta em fio:** a resposta aparece dentro do raiz no feed; a resposta à resposta vira irmã, não filha.

## 7. A migration (4.2)

Cria `Comentario` (com o `conteudo` em `Jsonb`, D-1), `MencaoUsuario`, `MencaoRegistro` e `MencaoAnexo` (D-7), e a
ação de auditoria da exclusão de comentário. Não mexe em dado existente; ainda assim, o deploy dela vem depois de um
`backup.sh agora` (a regra das migrations da entrega). O plano da 4.2 passa pelo `planejador` em xhigh antes do código
(migration e XSS).

## 8. Fronteiras

- **Sempre:** o teste que falha antes do código; a validação do JSON no backend, mesmo que o editor já filtre; a
  transação na escrita do comentário e das menções; o 404 para o id de outro tipo; a `/verificar` antes do push.
- **Perguntar antes:** qualquer nó ou marca fora da D-2; mudar a regra de quem vê ou quem comenta; uma dependência
  nova além do Tiptap e das extensões oficiais dele (o `source-driven-development` confere a versão); o deploy da
  migration.
- **Nunca:** guardar ou devolver HTML do usuário; `dangerouslySetInnerHTML` com conteúdo de comentário; aceitar link
  fora de `http`/`https`; afrouxar a régua do `CONSTRAINTS.md` para a fase passar.

## 9. Fora desta versão (V2)

- Notificação por e-mail: a pendência na T-03 basta enquanto a equipe usa o sistema todo dia.
- Reação (👍): conforto, não evidência.
- Anexo enviado **pelo** comentário: o anexo continua indo pela seção Anexos do item, e o comentário o menciona (D-7).
- O feed no filho como lista própria: a Q25 diz que não.
- O histórico de edições de um comentário ("quem mudou o quê"): o marcador "editado" basta na V1.
- Mencionar anexo de outra NC (D-7).

## 10. Perguntas abertas

Nenhuma (a D-7 foi aprovada em 2026-12-04).
