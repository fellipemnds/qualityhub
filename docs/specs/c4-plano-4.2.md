# Plano da 4.2 (C-4): comentário em texto simples, a migration e o feed

Feito pelo `planejador` (xhigh) em 2026-12-04, a partir da spec aprovada (`c4-feed.md`). **Aprovado por Matthew em
2026-12-04**, com as respostas:

1. O autor que perdeu o papel de comentar (ficou só visualizador) **não** edita nem exclui o próprio comentário; o
   gerente continua excluindo.
2. A exclusão aparece no feed ("Fulano excluiu um comentário"); o texto excluído fica só na auditoria.
3. Claude escreve as tarefas 🧑? (a exceção da entrega); Matthew revisa.
4. A migration sobe no **deploy final**, com tudo pronto (depois de um `backup.sh agora`).
5. O "Aprovado pelo próprio autor" (RN-28) fica **fora** da C-4.

## Três correções da spec, achadas no código

- A linha de evento do feed é `{ tipo: "EVENTO", id, evento: <item do histórico> }`: o item do histórico já tem um
  campo `tipo` (o tipo do item, `nc.schema.ts:185`).
- A ação de auditoria não entra na migration: a coluna `acao` é texto (`schema.prisma:238`) e o catálogo é um tipo no
  código (`acoes-auditadas.ts`).
- O `plano-nivel-c.md` (4.2) dizia "na NC e nos filhos"; pela Q25, só a NC.

## 1. A migration

`Comentario` (`id` uuid(7), `naoConformidadeId` em cascata, `autorId`, `conteudo Json`, `respostaAId String?` com a
relação nomeada `"Respostas"` e **`onDelete: Restrict` explícito** (o padrão do Prisma para relação opcional é
`SET NULL`, que viraria as respostas em raízes), `criadoEm`, `editadoEm DateTime?` sem `@updatedAt`); `MencaoUsuario`
(`@@id([comentarioId, usuarioId])`, `vistaEm DateTime?`), `MencaoRegistro` (`@@id([comentarioId, registroId])`,
registro em cascata), `MencaoAnexo` (`@@id([comentarioId, anexoId])`, anexo em cascata). As relações de volta em
`NaoConformidade`, `Usuario`, `Registro` e `Anexo`. Sem índice além das chaves (volume pequeno, esquema §2.5).

Gerar com `npx prisma migrate dev --name feed_comentarios_e_mencoes --create-only`, **ler o SQL** (4 `CREATE TABLE`,
`respostaAId` em `RESTRICT`, as menções em `CASCADE`, `autorId` e `usuarioId` em `RESTRICT`), depois aplicar e
`prisma generate`. **Se o `migrate dev` pedir reset do banco: parar e perguntar a Matthew.**

A exclusão grava `EXCLUIR_COMENTARIO` (grupo novo em `acoes-auditadas.ts`) na **trilha da NC**, como o anexo
(`anexo.service.ts:151-158`): `entidade: NAO_CONFORMIDADE`, `entidadeId` = a NC, `antes` = o comentário inteiro.

## 2. O conteúdo (`src/modulos/nc/comentario/conteudo.schema.ts`)

Todo nó em `z.strictObject`: `doc` (`content: paragraph[]`, 1 a `NOS_POR_LISTA`), `paragraph` (`content?: text[]`,
vazio vale), `text` (`text` com `.min(1)` e `.max(TEXTO_LONGO)`, recusa `\u0000` com `.refine`). No `doc` inteiro
(`superRefine`): o texto puro (a soma dos `text`) tem algo além de espaço, no máximo 5.000 caracteres, e o JSON no
máximo 64 KB (`JSON_DO_COMENTARIO` em `tetos.ts`). `NOS_POR_LISTA` alto o bastante para os 64 KB serem alcançáveis
(≈ 2.000). Corpos: POST `{ conteudo, respostaAId?: uuid }` e PATCH `{ conteudo }`, estritos. A 4.4 amplia trocando
o `content` do parágrafo por uma `discriminatedUnion` e dando `marks` ao `text`; nessa hora a trava L4 do
`app.test.ts` precisa entrar também no `oneOf`.

## 3. As rotas (módulo `src/modulos/nc/comentario/`, registrado em `app.ts` depois de `ncRoutes`)

| Rota (operationId)                               | Conferências, em ordem                                                                                                                                                                   | Responde      |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| `POST /nc/:id/comentarios` (`comentarNC`)        | o tipo (404, B23) → `RASCUNHO` 409 (D-4) → `temPapel(COMENTAR)` 403 (D-5) → `respostaAId` inexistente ou de outra NC 404 → grava com `respostaAId = alvo.respostaAId ?? alvo.id` (RN-34) | 201           |
| `PATCH /comentarios/:id` (`editarComentario`)    | trava o comentário → 404 → `temPapel(COMENTAR)` e é o autor, senão 403 (RN-31; resposta 1) → `conteudo` e `editadoEm`                                                                    | 200           |
| `DELETE /comentarios/:id` (`excluirComentario`)  | trava o comentário → 404 → `temPapel(COMENTAR)` e é o autor, ou é `GERENTE`, senão 403 (RN-32; resposta 1) → exclui; P2003 vira 409 (RN-33) → auditoria                                  | 204           |
| `GET /nc/:id/feed` (`feedNC`, em `nc.routes.ts`) | o tipo (404) → `temPapel(VISUALIZAR)` 403                                                                                                                                                | 200, paginado |

- `:id`, não `:naoConformidadeId`: assim o feed e o POST entram na trava B23 do `app.test.ts`, que só testa `{id}`. A
  trava precisa dos corpos novos (`comentarios: { conteudo: DOC_MINIMO }` e o PATCH de `/api/comentarios/{id}`,
  buscado pela rota inteira antes da ação).
- **Comentar não trava nem toca a NC** (B19): não é transição nem edição; tocar o `atualizadoEm` daria 409 sem motivo
  a quem envia para aprovação ao mesmo tempo. Nenhuma transição volta a `RASCUNHO`, e só o rascunho (sem comentário)
  é excluído.
- **A RN-33 é o `RESTRICT`**: o caso comum e a corrida passam pelo mesmo caminho (P2003 → 409). O outro lado da
  corrida (a resposta chega depois do raiz excluído) é o P2003 no `INSERT` → 404. PATCH e DELETE travam o comentário
  com `SELECT 1 ... FOR NO KEY UPDATE` (nunca `FOR UPDATE`, que seguraria a chave estrangeira da resposta e trocaria o
  409 por 204 + 404). Testes de corrida pelo `pausarNoMeio`.

## 4. O feed

Query: `paginacaoCursorSchema.extend({ item: uuid opcional, tipo: TUDO | COMENTARIOS | EVENTOS, default TUDO })`.

1. Separar do `historicoNC` a leitura dos eventos (o mapa de ids e códigos e o `listarDosRegistros`), num commit de
   refatoração; os testes do histórico são a rede.
2. `item` fora da NC (nem ela nem um filho) → 404; com `item`, só os eventos dele e nenhum comentário.
3. Eventos (se `tipo ≠ COMENTARIOS`): até `limit + 1` com `id < cursor`, desc.
4. Comentários raiz (se `tipo ≠ EVENTOS` e sem `item`): até `limit + 1` com `id < cursor`, desc, com o autor e as
   respostas (asc, com o autor) num `include`, sem N+1.
5. Juntar, ordenar por `id` desc com `<` simples (nunca `localeCompare`) e `paginar(linhas, limit)`.

A exclusão aparece como evento (resposta 2), com o rótulo na 4.3.

## 5. As tarefas e os testes, em ordem

1. **A migration** — testes A1 (o banco recusa apagar raiz com resposta, P2003), A2 (apagar o comentário leva as
   menções), A3 (apagar o anexo leva a menção e o comentário fica).
2. **O conteúdo** — B1 a B9 (`conteudo.schema.test.ts`): o mínimo passa; parágrafo vazio passa; nó fora da lista,
   atributo a mais e `marks` recusados; texto vazio e só espaços recusados; 5.000 passa e 5.001 não (somando
   parágrafos); 64 KB com menos de 5.000 caracteres recusado; `\u0000` recusado.
3. **POST** — C1 a C7 (`comentario.routes.test.ts`): 201; visualizador, admin e sem papel 403; rascunho 409; id de
   contenção 404; resposta de resposta no raiz; resposta a comentário de outra NC 404; acima do teto 400 sem gravar.
4. **PATCH** — D1 (outra pessoa, mesmo o gerente, 403), D2 (o autor, 200 com `editadoEm`, `criadoEm` igual), D3 (NC
   fechada: comenta e edita), D4 (o autor que ficou só visualizador, 403).
5. **DELETE e auditoria** — E1 (o autor, 204, auditoria com o `antes`), E2 (o gerente, o de outro), E3 (o aprovador
   que não é o autor, 403), E4 (com resposta, 409), E5 (corrida: a resposta entra com a exclusão pausada → 409 e 201),
   E6 (a resposta a um raiz excluído no meio → 404), E7 (editar × excluir → 200 e 204, sem 500).
6. **Refatoração do `historicoNC`** — os testes do histórico passam sem mudança.
7. **O feed** — G1 a G7 (`nc.routes.test.ts`): a junção com a resposta dentro do raiz; páginas de 1 iguais a uma de
   100 com comentário e evento no mesmo instante; editar não reordena; `item=` só o filho; `item=` de fora 404;
   `tipo=`; 403 sem papel de leitura.
8. **O contrato** — `npm run openapi` e `npm run cliente` no `web/`.
9. **Documentos** — esquema M4 e §6.5, changelog ("C-4 — o feed": o JSON no lugar dos tokens do ADR-27, o
   `RESTRICT`, por que o comentário não toca a NC, o feed pelo id, a trava, a regra "a lista de nós só cresce"),
   `plano-nivel-c.md` (4.2 na NC só, e feita), `trd.md` (`feed/` vira `nc/comentario/`).

## 6. Riscos

O `SET NULL` silencioso (coberto pelo `Restrict` explícito, a leitura do SQL e A1/E4/E5); um 500 nas corridas
(trava e catch, E6/E7); a ordem do JS diferente da do banco (o `<` simples e o G2); a exclusão quebrar o histórico
com uma entidade fora do `TipoRegistro` (a trilha da NC, E1); o `\u0000` dar 500 (B9; o mesmo 500 provavelmente
existe nos campos de texto de hoje: teste vermelho e `/bug`, fora da 4.2); o `migrate dev` oferecer reset (parar e
perguntar); a lista de nós encolher e um comentário antigo derrubar o feed (a lista só cresce); o tempo da suíte
(medir na `/verificar`).
