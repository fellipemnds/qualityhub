# Plano da entrega à Nortetel, de quinta 03/12 a domingo 06/12

> Montado na noite de 02/12 pelo `planejador`, pelo método da skill `planning-and-task-breakdown`
> (grafo de dependências, fatias verticais, tarefas S/M, checkpoints, riscos primeiro). **Decisões de
> Matthew (02/12, noite): "sim" para as 8 perguntas do §8, com uma troca: os anexos entram no nível A.**
> **Nada sai de antemão** (Matthew, 02/12): o nível A fica com os anexos, a A3 completa e as pendências
> inteiras (~40 h contra ~32 h de capacidade), com uma **ordem de sacrifício** decidida agora e o **deploy
> final fixo às 18h de domingo** (sem estender a noite). Os anexos entram na sexta ou no sábado (têm
> migration, e migration só até sábado). Fontes: `docs/plano-implementacao.md` §5 e §6, `docs/esquema-backend.md`
> §6.7 e §6.8, `docs/changelog-arquitetura.md` ("Entrega à Nortetel em 07/12"), `handoff.md` e o código
> da branch `entrega/2026-12-02-quarta`.

## Resumo

1. **O C0 a C8 inteiro não cabe**: ~90 tarefas e ~105 h de trabalho de agente, contra ~32 h em 4 dias (3,3×).
2. **O nível A cabe, sem folga**: 26 tarefas, ~34,5 h (8% acima). O ciclo 10.2 de ponta a ponta e a
   administração, **sem nenhuma migration**; no sábado à noite o ciclo completo já está em produção.
3. **O nível B** só entra se as telas saírem mais rápido que a estimativa.
4. **O e-mail de quinta ao supervisor** leva o corte (pergunta 1).

## 1. O que muda

- A entrega deixa de ser "C0 a C8 + D1" e passa a ser o **nível A**; os níveis B e C vão para a lista de
  "conhecido e não resolvido", com a planilha cobrindo.
- **Nenhuma migration até segunda no nível A.** As do nível B (M3 dos anexos, M6 das hipóteses) só até o
  deploy de sábado.
- Cada dia fecha uma fatia vertical: quinta, o ADMIN cadastra a equipe; sexta, registrar e ver uma NC;
  sábado, tratar a NC até o fechamento (em produção à noite); domingo, a A3 completa, as pendências e a adoção.

## 2. O tamanho, fase por fase

Premissas (±30%): S ≈ 45 min, M ≈ 1 h 30 de agente, com testes, `/verificar`, cliente do Orval e commit.
Capacidade ≈ 8 h/dia, ~32 h em 4 dias.

| Fase                     | Tarefas | Backend  | Tela     | Total      | O backend                                                                                                                                                                |
| ------------------------ | ------- | -------- | -------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| C0 restante              | 8       | 0,75 h   | 6,75 h   | 7,5 h      | Só a QH-3; o resto é tela (casca, estados, mapa de estados, tela inicial por papel, QH-7, QH-10, Prism, assinatura)                                                      |
| C1 NCs                   | 12      | 6,75 h   | 8,25 h   | 15 h       | `calcularEtapa` (não existe); `GET /nc/:id` com etapa e filhos; filtros e busca do `GET /nc`; `GET /registros/:id/atribuicoes` (não existe); colaboradores no `POST /nc` |
| C2 Filhos                | 18      | 9,75 h   | 10,5 h   | 20,25 h    | Rotas das hipóteses (L1); M6 e Q26; Q22 (não feita, `atribuicao.service.ts:146-225`); Q23 (`catalogo.ts:14`); checklist de submissão por tipo                            |
| C3 Pendências            | 6       | 3 h      | 3,75 h   | 6,75 h     | `GET /pendencias` (não existe)                                                                                                                                           |
| C4 Feed                  | 10      | 6,75 h   | 6,75 h   | 13,5 h     | M4, comentários, menções, feed, `GET /registros/busca`; Tiptap                                                                                                           |
| C5 Anexos                | 11      | 9 h      | 3,75 h   | 12,75 h    | M3, multipart (dependência nova), validação pelo conteúdo, volume no Compose, `restaurar.sh`; M7                                                                         |
| C6 Administração         | 7       | 3 h      | 4,5 h    | 7,5 h      | Opcional; **as telas funcionam com o backend de hoje**                                                                                                                   |
| C7 Relatórios            | 8       | 6 h      | 3,75 h   | 9,75 h     | 4 rotas (nenhuma existe)                                                                                                                                                 |
| C8 Revisão final         | 3       | —        | 3,75 h   | 3,75 h     | —                                                                                                                                                                        |
| D (deploy, guias, lista) | 7       | —        | —        | 8,25 h     | —                                                                                                                                                                        |
| **Total**                | **90**  | **45 h** | **52 h** | **~105 h** | contra ~32 h                                                                                                                                                             |

## 3. O corte em três níveis (decisão de Matthew)

### Nível A: o compromisso de segunda

| Entra                                                                              | Como, no mínimo                                                                                      |
| ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Login, definir senha, sair, sair de todos                                          | Pronto (QH-9) mais o menu da pessoa                                                                  |
| Casca (doca, barra do celular, Eu)                                                 | Simples, sem busca nem atalhos; tema do aparelho                                                     |
| Administração (T-09 a T-12)                                                        | Sobre o backend de hoje; a recusa da RN-43 lida do 409                                               |
| NC: lista, nova, detalhe com checklist, ações e atribuições                        | Visões Todas e Minhas, filtro de estado, etapa calculada; colaboradores em duas chamadas             |
| Classificação, Contenção, Ação Corretiva, Verificação                              | Uma página genérica de item e um formulário por tipo                                                 |
| Investigação A3                                                                    | Uma página com seções, hipóteses (L1) e contramedidas; empilhada no celular; só leitura no aprovador |
| Aprovar e reprovar com motivo, retirar, cancelar, reabrir                          | Os diálogos de motivo e de efeito                                                                    |
| Minhas pendências                                                                  | `GET /pendencias` com 7 tipos (sem o "Mencionado"); T-03 como lista agrupada, com o contador         |
| Deploy, backup, restauração, guia de operação, guias mínimos, lista de "conhecido" | —                                                                                                    |

### Nível B: só se sobrar tempo, nesta ordem (com migration, só até sábado)

| #   | Item                                                                           | Tamanho                         | Sem ele, a equipe faz…                                                  |
| --- | ------------------------------------------------------------------------------ | ------------------------------- | ----------------------------------------------------------------------- |
| B1  | Anexos sem a M7 (M3, envio com nova tentativa, câmera, volume, `restaurar.sh`) | ~5,5 h; migration e dependência | A foto vai pelo canal de hoje, com o código da NC; a evidência em texto |
| B2  | Q23: o colaborador define o aprovador. **Feito** 04/12                         | S                               | A analista define pela Triagem                                          |
| B3  | M6 e Q26 (o "como verificar", ao menos uma causa direta). **Feito** 04/12      | 2S, migration                   | A analista confere ao aprovar                                           |
| B4  | Filtros da T-04 (busca, setor, sem aprovador, vencido)                         | M + S                           | Visões Todas e Minhas e o Ctrl F                                        |
| B5  | Relatórios mínimos (abertas e atrasados, em tabela). **Feito** 04/12           | 2M + S                          | A lista e a planilha                                                    |
| B6  | Lista do que falta **antes** do clique, nos filhos                             | M + S                           | A lista aparece **depois** do clique                                    |
| B7  | Histórico da NC, só leitura, da `Auditoria`                                    | M + S                           | Consulta só pelo suporte                                                |
| B8  | Link clicável nas descrições (só `http` e `https`; Matthew, 04/12)             | S                               | Copiar o endereço do texto                                              |

### Nível C: a lista de "conhecido e não resolvido" (a planilha cobre)

O plano de cada item, depois do deploy, em fases e tarefas, com a comparação com o Figma: `docs/plano-nivel-c.md`.

| Item                                                                                                                                                | No lugar                                            |
| --------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| C4 inteira (feed, comentários, menções, Ctrl K, Tiptap)                                                                                             | A conversa no canal de hoje, citando o código da NC |
| Q22 (colaborador e aprovador excludentes, Classificação sem portão, Verificação só com o colaborador). **Feito** 04/12, puxada do nível C (Matthew) | —                                                   |
| M7 (apelido e foto)                                                                                                                                 | O avatar com as iniciais                            |
| T-08 completa (régua, gráficos, comparação, PDF)                                                                                                    | A planilha                                          |
| C8 (teclado completo, atalhos, a janela "?")                                                                                                        | O teclado básico do shadcn                          |
| A Investigação no celular, uma etapa por tela                                                                                                       | A mesma página, empilhada                           |
| Agrupar por etapa, contagens de setores, "Em andamento com ela", validade do convite                                                                | Lista simples; convite de 72 h                      |
| Prism, brilho, "O mais urgente", esqueletos com forma, faixa de resumo                                                                              | Um "Carregando…" padrão                             |
| QH-3, QH-7, Redocly, homologação, PWA, "reduzir movimento", "Andon" nos documentos, limpeza de órfãos                                               | —                                                   |

## 4. O grafo de dependências

```
API pronta (A1–A7) ──────────────────────────────┐
T01 caminho de produção ──> Deploy 1 (qui)       │
T02 casca ─> T03 peças comuns ─> T04/T05/T06 admin
T07 calcularEtapa ─> T08 GET /nc/:id e /nc ─┐
T09 GET atribuições ────────────────────────┼─> [npm run openapi + npm run cliente --prefix web]
T10 hipóteses (L1) ─────────────────────────┤
T14/T15 GET /pendencias ────────────────────┘
        ├─> T11 T-04 ─> T12 T-05 ─> T13 T-06 ações ─> T16 atribuições ─> T17 T-06 itens
        │                                   └─> T18 página do item (CL, CT, IV básica) ─> T19 AC e VE ─> Deploy 2 (sáb)
        ├─> T20 A3 seções ─> T21 hipóteses e contramedidas (precisa de T10 e T19)
        └─> T22 T-03 (precisa de T14 e T15)
T23 teste de ponta a ponta ─> T24 guia e lista ─> T25 guias D1a ─> T26 deploy final
```

**Regra do contrato:** cada dia começa pelo backend; toda mudança de rota regera o `web/openapi.json` e o
`web/src/api/gerado.ts` no mesmo commit (o CI compila o `web/`).

## 5. O plano, dia a dia

**Verificação.** [back]: `npx vitest run <teste>`; `npm run lint && npm run typecheck && npm run build`;
`npm run test:cobertura`; `npm run openapi && npm run cliente --prefix web && npm run build --prefix web`;
o `diff-cover` pela `/verificar`. [front]: `npm test --prefix web`, `npm run build --prefix web`,
`npm run lint`, e a conferência no navegador a 375 px e a 1280 px com os usuários de teste.

### Quinta 03/12 (`entrega/2026-12-03-quinta`): "o ADMIN cadastra a equipe"

Antes: Matthew manda o e-mail (com o corte) e faz o merge do PR #16.

- **T01 · O caminho de produção e o passo a passo do deploy 1** (M, risco primeiro). Provar
  `node dist/criar-admin.js` na imagem (o `npm run criar-admin` usa o `tsx`, que não está na imagem final);
  o `SETUP.md` §14 "Operação em produção" em ordem (build no PC, os `.env`, o front, `up -d --build`, o
  primeiro ADMIN, o canário, o backup, a restauração, o alarme, o monitor externo, o teste a frio e **como
  voltar atrás**); o plano B com `DOMINIO=localhost` no PC. Matthew revisa o passo a passo inteiro. **Feito** (2026-12-03, no PC do trabalho): o ensaio inteiro com os Dockerfiles reais (as duas imagens, a subida com as 19 migrations, o `node dist/criar-admin.js` na imagem, o canário, o backup, o teste de restauração, a restauração da produção e a falha provocada do backup); o `SETUP.md` §14; o front compilado num contêiner do Node (a VPS não precisa de Node). Achados: o **B38** (a trava do `restaurar.sh` deixava passar com o app subindo; corrigido), o nome de projeto `qualityhub` igual ao do banco de desenvolvimento (no PC, `-p qualityhub-ensaio`) e a pasta `deploy/front` que não pode ser apagada. Matthew revisou o §14 (2026-12-03): ok no papel; o que travar no deploy 1 corrige o guia na hora. **Falta:** o que só a VPS prova (DNS, certificado, destino da Oracle, avisos, teste a frio).
- **T02 · A casca** (M, QH-8): doca e barra do celular sem busca; menu da pessoa com Sair e Sair de todos;
  rota por papel; `/` leva à tela inicial do `GET /auth/eu` (com a troca enquanto a tela não existe); T-13 Eu
  mínima. `destinosDoPapel` com teste. Matthew revisa a guarda de rota. **Feito** (2026-12-03, `3f7f2b4`): a doca, a barra, o menu da pessoa, a guarda (`ExigirTela`), o `/` pela tela inicial (a que não existe cai no primeiro destino) e a T-13 mínima; 21 testes do front; conferido no Aside a 375 px e a 1280 px. Fora: a busca, a assinatura da empresa (o logo, com o repositório privado), a Tela inicial e os Atalhos no menu. A revisão da guarda foi dispensada por Matthew (2026-12-03: até a entrega, só entregar; os conceitos ficam para o Sunglass).
- **T03 · Peças comuns** (M): `EstadoDaTela`; `ListaDoQueFalta` (o 400 e o 409 em português); o mapa de
  rótulos dos enums e o `rotuloDoItem`, com teste. **Feito** (2026-12-03, `525350d`): o `lib/rotulos.ts` (o mapa único e o `rotuloDoItem`), o `lib/erros.ts` (o 400 nos dois formatos e o 409 das guardas, testados com corpos reais da API), a `ListaDoQueFalta`, o `EstadoDaTela`, o esqueleto e a `TelaDaConsulta`. Fora: a ilustração em ASCII dos estados (decisão (q)).
- **T04 · Usuários: lista, novo e o link do convite** (M), com teste da montagem do link. **Feito** (2026-12-03, `9efb70e`): a T-09 (busca e o filtro da situação; lista e painel lado a lado no computador, uma tela por vez no celular) e a T-11 (o convite com o Copiar link); o `lib/convite.ts` com teste. Fora: o "Carregar mais" (a lista traz até 100 pessoas).
- **T05 · O painel da pessoa (T-10)** (S): editar, papéis, convite, inativar e reativar; a RN-43 como lista. **Feito** (2026-12-03, `9efb70e`): nome e setor, os papéis por interruptor (tirar pede confirmação), o novo convite, inativar (com confirmação) e reativar; as recusas da API na `ListaDoQueFalta`. Conferido no Aside a 1280 px e a 375 px, o fluxo inteiro. Fora: apelido, foto e "Em andamento com ela".
- **T06 · Setores (T-12)** (S). **Feito** (2026-12-03, `49ef65b`): as abas Ativos e Desativados, o painel (renomear, as pessoas com o Ver pessoa, desativar com confirmação e a recusa da RN-44 com os nomes, reativar) e o Novo setor. Conferido no Aside a 1280 px e a 375 px. A contagem de pessoas sai do `GET /usuarios` (até 100), porque a API ainda não conta por setor (B2, item 16). Fora: o "0 de 4 resolvidas" da recusa.
- **Checkpoint (~18h):** merge; Matthew revisa no navegador; **deploy 1** pelo T01. O ADMIN da Nortetel cria
  os **setores**; as pessoas só a partir de domingo à noite (o convite vale 72 h). Sem VPS: o ensaio no PC.
- **T07 · `calcularEtapa`** (M, se couber; senão abre a sexta): as 10 regras e os 3 indicadores do
  `fluxo-app.md` §4, função pura com teste de tabela. Matthew revisa a tabela. **Feito** (2026-12-03, `324641c`, na branch da sexta): `src/modulos/nc/nc/calcular-etapa.ts`, com as regras 4 a 6 tiradas da `avaliarFechamentoNC` (uma definição só) e o "hoje" recebido de fora; 36 casos na tabela. A revisão da tabela foi dispensada (até a entrega, só entregar).

### Sexta 04/12 (`entrega/2026-12-04-sexta`): "registrar e ver uma NC"

- **T08 · `GET /nc/:id` e `GET /nc` com etapa, indicadores e o resumo dos filhos** (M), só acrescentando. **Feito** (2026-12-03, `334ae27`): `etapa` e `indicadores` na lista e no detalhe; `filhos` no detalhe (os cinco tipos, com o texto do `rotuloDoItem`, os prazos, o `planoAprovado` e o código da ação de cada verificação), de uma consulta só (`INCLUIR_FILHOS`). 8 testes de rota; 549 na suíte, cobertura 97,74%, diff-cover 100%. O `openapi.json` e o cliente do front regerados.
- **T09 · `GET /registros/:id/atribuicoes`** (S). **Feito** (2026-12-03, `56a3e58`): uma linha por pessoa, com o nome, `ativo` e as funções dela no item; paginada pelo id da pessoa (a trava L4 do `app.test` cobra paginação em toda lista, e o item não tem teto de colaboradores). 7 testes; 556 na suíte, diff-cover 100%.
- **T10 · Hipóteses (L1): criar, editar, apagar, e o detalhe da investigação com hipóteses e ações** (M),
  com a trava do B19 e a auditoria. **Feito** (2026-12-03, `3ea9200`): `POST /investigacoes/:id/hipoteses`,
  `PATCH` e `DELETE /hipoteses/:id`, com as regras da edição da investigação (colaborador, rascunho ou aberta); cada
  mudança toca o registro dela pela trava do B19 (a hipótese criada no meio do envio recebe 409, com prova de quebra)
  e entra na auditoria dela como `EDITAR`. O `GET /investigacoes/:id` traz `hipoteses` e `acoesCorretivas` (com o
  `planoAprovado`). O `comoVerificar` (M6) continua para a T21. 22 testes; 578 na suíte, cobertura 98,04%,
  diff-cover 100%.
- **T11 · T-04 Lista de NCs** (M). **Feito** (2026-12-03, `6690740`): a tabela no computador e o cartão no celular,
  com as visões Todas e Minhas, o `EstadoBadge`, a `EtapaNC` com os indicadores e o "Carregar mais" (25 por vez); a
  Nova NC só para `EDITOR` e `GERENTE`. Conferida no navegador (1280 e 375 px). Fora, para o nível B (B4): a busca,
  os filtros, a Vencidas, o Com quem e as contagens. A lista sai na ordem da criação (a mais antiga primeiro), a ordem
  do cursor da API.
- **T12 · T-05 Nova NC** (M); colaboradores em duas chamadas; confirmação ao sair sem salvar. **Feito** (2026-12-03, `7c261dc`): os
  campos em três grupos com a ajuda fixa; os responsáveis pela busca no nome (`GET /pessoas`), numa segunda chamada; o
  Publicar na terceira (se uma falha, a NC já é rascunho e o próximo clique a atualiza). O que falta para publicar é
  conferido na tela antes de gravar (`faltaParaPublicar`, com teste). Sair com algo preenchido pede confirmação.
  Conferida no navegador (1280 e 375 px). Sem anexos (nível B, B1).
- **T13 · T-06: cabeçalho, dados e ações** (M), com a função pura `acoesDisponiveis` (testada, reaproveitada
  pela T18) e o `DialogoMotivo`. Matthew revisa a `acoesDisponiveis`. **Feito** (2026-12-03, `85c2644`): a capa (código, título, estado, etapa,
  indicadores e as ações, com o Mais), os Dados editáveis por quem colabora (só leitura para o resto) e o último
  motivo de reprovação. A `acoesDisponiveis` cobre os seis tipos (18 casos de teste); a revisão de Matthew fica para a
  volta, como as outras do modo entrega. Conferida no navegador: salvar, publicar, o envio recusado com o motivo,
  cancelar com motivo, excluir rascunho e a NC excluída (404). Aprovar, reprovar, retirar e reabrir não foram
  clicados no navegador (falta um aprovador no banco de dev): a regra está nos testes, e a chamada é a mesma das
  outras.
- **Checkpoint:** merge (sem deploy); criar, publicar, reprovar e cancelar uma NC no navegador; Matthew
  decide os itens do B que ainda valem. **Feito em parte** (2026-12-04, na nuvem): criar, publicar, enviar,
  reprovar com motivo e cancelar com motivo, percorridos pelo Playwright com o editor e o aprovador de teste, em 9
  capturas mandadas a Matthew (a Classificação e a Investigação fechadas pela API, como no `cenarios.ts`); tudo
  respondeu como esperado. A passada de Matthew com as próprias mãos fica para o deploy; o merge e os itens do B,
  com ele.

### Sábado 05/12 (`entrega/2026-12-05-sabado`): "tratar a NC até o fechamento"

- **B1 · Anexos** (sem a M7). **Feito** (2026-12-04, na nuvem; `f504374`, `fc9a600`, `3fd4ad7` e a restauração): a M3, a
  API (enviar com o arquivo cru, listar, baixar e remover; changelog, "Anexos: o arquivo cru no lugar do
  multipart"), o volume no Compose e no `Dockerfile` e a seção Anexos no detalhe da NC (câmera no celular, vários
  arquivos, 3 novas tentativas). Conferida no navegador (1280 e 375 px). O backup: o `testar-restauracao.sh` confere
  que todo anexo do banco tem o arquivo no backup, e o `restaurar.sh --substituir-producao` devolve os arquivos antes
  do banco (`SETUP.md` §14.8); ensaiados na nuvem com a imagem real (o backup bom, a linha sem arquivo pega, o arquivo
  perdido de volta com o dono do app). A seção nas páginas dos filhos vem com a T18. Fora:
  a limpeza de órfãos (nível C) e a foto HEIC do iPhone, não conferida num aparelho.

- **T14 · `GET /pendencias`: Aprovar, Corrigir, Continuar rascunho, Triagem** (M). Matthew revisa as regras
  contra o `esquema-backend.md` §4.4. **Feito** (2026-12-04, na nuvem, `72411c1`): `src/modulos/pendencia/`, a lista
  inteira na ordem da urgência, com a NC de cada item e o motivo no Corrigir; teto de 200 com o `cortada`. A
  Triagem só traz os tipos com aprovação (a Verificação fica de fora) e só para quem define aprovador. Fora: o
  papel não é conferido no Aprovar, no Corrigir e no Continuar rascunho (quem perdeu o papel e continua atribuído
  vê o item e recebe 403 ao agir). A revisão de Matthew fica para a volta.
- **T15 · `GET /pendencias`: Executar, Verificar, Submeter para fechamento e o prazo** (M). **Feito** (2026-12-04, na
  nuvem, `a2e8245`): o Submeter usa a etapa da lista de NCs (`resumoDaNC`), uma regra só; o prazo vem com a
  `situacaoDoPrazo` (vencido, vencendo até 7 dias, em dia), pelo dia de São Paulo. A verificação aparece para o
  colaborador dela, que é quem aprovou a ação. A revisão de Matthew fica para a volta.
- **T16 · Painel de atribuições** (M). **Feito** (2026-12-04, na nuvem, `f5f1b1f`): o `PainelAtribuicoes` no detalhe da NC
  (adicionar e tirar responsáveis, definir e trocar o aprovador, com a regra na `podeNoPainel`, testada) e a
  `BuscaDePessoa`, que a Nova NC passou a usar. Conferido no navegador (1280 e 375 px). Nas páginas dos filhos, entra
  com a T18.
- **T17 · T-06: checklist de fechamento e itens da NC** (S). **Feito** (2026-12-04, na nuvem, `d939b1a`): o cartão
  "Itens da NC" (os filhos na ordem do processo, com o "+ Nova" pela `podeCriar`, testada; com duas investigações
  abertas, a ação pergunta de qual nasce) e o checklist de fechamento com a NC aberta, com o caminho do que falta. As
  páginas dos itens respondem "Esta tela está chegando" até a T18. Sem o responsável de cada item (o `filhos` da API
  não o traz) e sem o medidor do checklist. Conferido no navegador (1280 e 375 px).
- **T18 · A página do item (T-07): Classificação, Contenção e Investigação básica** (M); uma tabela de
  configuração por tipo; o ciclo fecha já no sábado. **Feito** (2026-12-04, na nuvem, `4688b10`): a `PaginaDoItem`
  comum com a tabela `paginas/itens/config.ts` (testada) e a capa comum `CapaDoItem` (a da NC também). A
  investigação guarda o A3 em texto livre em `conteudo.textoLivre` (a T20 precisa ler esse formato), com as ações
  ligadas e a "Nova ação corretiva"; sem as hipóteses (T21). O ciclo fechou no navegador: classificação, contenção
  reprovada e reenviada, investigação, envio e aprovação da NC.
- **T19 · Ação Corretiva e Verificação** (M), com o `DialogoEfeito`. **Nunca se corta.** **Feito** (2026-12-04, na
  nuvem, `56d1389`): as duas na tabela dos itens (a ação com o plano e a execução em blocos, travados pelo
  `planoAprovado`; a verificação com o "Sobre a ação") e o `DialogoEfeito` (os dias no Finalizar; o efeito do
  resultado no Concluir). No caminho, um bug da tela consertado (`c076e81`): o Salvar da verificação era do EDITOR, e
  o backend o dá ao colaborador com papel de aprovador. O resultado ficou num seletor, sem as três colunas com o
  efeito de cada um (o diálogo explica). Conferido no navegador até o Não eficaz reabrir a investigação.
- **Checkpoint (noite, PC de casa):** merge; `backup.sh agora`; **deploy 2**; Matthew roda as jornadas J1 a
  J8 no celular, em produção, até "Concluída"; decide zerar o banco no domingo (pergunta 4). **O merge feito**
  (2026-12-04, na nuvem, `f110f3f`, a pedido de Matthew); o backup, o deploy 2 e as jornadas esperam a VPS.

### Domingo 06/12 (`entrega/2026-12-06-domingo`): "A3, pendências e adoção"

Congelamento: nenhuma migration; a partir das 15h, só consertos; deploy final às 18h.

- **T20 · A3: as seções** (M): Ishikawa como 6 listas numeradas, 5 porquês, índice ✓ ◐ ○ (função pura). **Feito**
  (2026-12-04, madrugada, na nuvem, `691e0d5`): o `FormularioA3` (8 seções na ordem do A3, com o índice ✓ ◐ ○ fixo ao lado no
  computador e em cima no celular) e as funções puras em `paginas/itens/a3.ts` (testadas, com mutação). Tudo vai no
  `conteudo` da investigação, sem migration; o `textoLivre` da T18 aparece em "Anotações" enquanto tiver algo. O
  Ishikawa conta como completo com 1 causa (decisão de produto pendente, no handoff). Conferido no navegador (1280 e
  375 px): do 1 ao 6 de 8, a causa do meio tirada sem embaralhar as outras, e o aprovador só lê.
- **T21 · A3: hipóteses e contramedidas** (M). **Feito** (2026-12-04, madrugada, na nuvem): a seção Hipóteses na
  A3 (`paginas/itens/hipoteses.tsx`), pelas rotas que já existiam (L1), salva na hora como as contramedidas: criar
  com a causa do Ishikawa, classificar na linha, apagar; entra no índice (9 etapas), completa como o envio pede. As
  contramedidas são o cartão das ações (T18/T19). **Sem o `comoVerificar`** (M6, L13: pede migration, e o domingo
  congela) e sem editar a descrição depois de criada (corte do domingo). No caminho, um bug da tela antes de sair:
  o "Adicionar" num `form` dentro do form da página disparava o Salvar da A3. Conferido no navegador (1280 e 375 px).
  **Depois, a M6** (2026-12-04, manhã, decisão de Matthew: "como avançamos muito, pode entrar agora"): o "Como
  verificar" e a causa do Ishikawa obrigatórios na hipótese (sem o "Sem causa do Ishikawa"), o envio exige ao menos
  uma causa direta, e a recusa diz qual hipótese falta (`H2`). O índice segue a mesma regra. Migration
  `hipotese_como_verificar`: **entra no primeiro deploy da VPS, com o backup antes**. Conferido no navegador.
- **T22 · T-03 Minhas pendências e o contador** (M), com a formatação do prazo testada. **Feito**
  (2026-12-04, madrugada, na nuvem): a T-03 em `/pendencias` (a saudação, o mais urgente e as gavetas na ordem do
  `ui-ux.md` §7.1, com o "em dia"), as funções puras em `lib/pendencias.ts` (o prazo em palavras pelo dia de São
  Paulo, testado na virada do ano) e o selo na doca e na barra. As Pendências viram a tela inicial de quem tem
  EDITOR, APROVADOR ou GERENTE. Fora (no código, com `shortcut:`): o brilho da porta, Suas NCs, o Assumir da Triagem
  e as gavetas fechadas no celular. O rascunho sem código aparece só como "Rascunho · Contenção" (a API não manda o
  texto). Conferido no navegador com os 4 papéis (1280 e 375 px); o vencido, só no teste (nenhuma ação aberta com
  prazo no banco local).
- **T23 · Teste de ponta a ponta e consertos** (M; **nunca se corta**): `docs/teste-manual.md` (QH-10). **A parte local
  feita** (2026-12-04, madrugada, na nuvem): o `docs/teste-manual.md` escrito (não existia; J1 a J9 como a entrega
  os tem, as duas contas, o celular e os bloqueios, o formato do relato) e rodado no navegador por um script, com 4
  contas: a NC registrada no celular, triada, classificada, contida com uma reprovação, investigada na A3 com
  hipóteses, com a ação aprovada, executada e verificada, fechada e reaberta. Um conserto (`797cdbe`): a recusa de
  uma guarda não dizia quais itens faltavam (o código da ação do plano). **Falta (Matthew):** a §3, no celular de
  verdade e em produção, que a nuvem não alcança.
- **T24 · Guia de operação e a lista "conhecido e não resolvido"** (S). **Feito** (2026-12-04, madrugada, na
  nuvem): o `docs/guia-operacao.md` (para o ADMIN da Nortetel e Matthew: quem resolve o quê, o que fazer em cada
  falha, o relato e a rotina; os comandos ficam no `SETUP.md` §14) e o `docs/conhecido-nao-resolvido.md` (os níveis B
  e C e o que a T20 a T23 deixaram, cada um com o que a equipe faz no lugar). Matthew revisa antes de entregar.
- **T25 · Guias de uso por jornada (D1a)** (M; se faltar tempo, só o do ADMIN e o de registrar a NC). **Rascunho**
  (2026-12-04, madrugada, na nuvem): `docs/guias/`, três textos (convidar uma pessoa, registrar a NC, aprovar ou
  reprovar), com os rótulos conferidos no código e o lugar das capturas marcado. **Em PDF** (2026-12-04, manhã;
  formato decidido por Matthew): seis capturas no celular (390 px, pt-BR), tiradas por script que também confere os
  botões citados, e os PDFs em `docs/guias/pdf/` (`docs/guias/gerar/pdf.mjs`). **Falta (Matthew):** a revisão com a
  analista (depois dela, os PDFs se geram de novo) e os dois guias restantes (A3, executar e verificar).
- **T26 · Deploy final** (S; **nunca se corta**): backup, deploy, zerar o banco se decidido, restauração,
  teste a frio, o ADMIN cria as pessoas.

### Sexta 04/12 e sábado 05/12 (`entrega/2026-12-04-nivel-b`): "o nível B que sobrou"

Com o domingo adiantado (PR #20), Matthew mandou seguir com o resto (04/12, manhã): "pode seguir com todos". Uma
branch a partir da do domingo, como a do sábado nasceu da sexta; o PR dela encolhe depois do merge do #20. **Nenhuma
migration** (a regra do §1: só até o deploy de sábado, e nada aqui precisa). Todos 🤖, cada um com teste, a
`/verificar` e um commit; conferidos no navegador a 1280 e a 375 px. **O código congela sábado às 15h**: o que não
estiver verde até lá fica fora do deploy.

| Ordem | Item                                                                                      | Tamanho | Backend                                                  |
| ----- | ----------------------------------------------------------------------------------------- | ------- | -------------------------------------------------------- |
| 1     | B8 · link clicável nas descrições (só `http` e `https`) ✅                                | S       | —                                                        |
| 2     | Editar a hipótese depois de criada (descrição, causa, como verificar) ✅                  | S       | — (o `PATCH /hipoteses/:id` já aceita)                   |
| 3     | O **Assumir** da Triagem ✅                                                               | S       | — (o `PUT /registros/:id/aprovador` já existe)           |
| 4     | O contador da aba se atualiza sozinho; as gavetas fechadas no celular ✅                  | S       | —                                                        |
| 5     | O texto do Gerente na tela de usuários, igual ao guia (sem "relatórios") ✅               | S       | —                                                        |
| 6     | B6 · a lista do que falta **antes** do clique, nos filhos ✅                              | M + S   | Um checklist de envio por tipo, como o da NC             |
| 7     | B7 · o histórico da NC, só leitura ✅                                                     | M + S   | Uma rota que lê a `Auditoria` da NC e dos filhos         |
| 8     | B4 · os filtros da lista de NCs (busca, setor, sem aprovador, vencido) ✅                 | M + S   | Quatro filtros novos no `GET /nc`                        |
| 9     | B2 · Q23, o colaborador define o aprovador — **permissão: plano aprovado por Matthew** ✅ | S       | A ação de definir aprovador aceita o colaborador do item |
| 10    | B5 · relatórios mínimos (abertas e atrasadas, em tabela) ✅                               | 2M + S  | Duas rotas de contagem                                   |

**Sexta:** de 1 a 8. **Sexta à noite:** o plano do B2 (permissão, `planejador` com esforço alto) para Matthew aprovar.
**Sábado de manhã:** o B2, depois o B5. **Ordem de sacrifício** (se o tempo apertar): o B5, depois o B4, depois o B7.
O resto (1 a 6) não sai. Fora de vez, antes de segunda: a C4, a M7 (migration) e a T-08 completa.

### Regra de corte diária

**Ordem de sacrifício** (Matthew, 02/12; vale acima das regras abaixo): (1) a A3 completa; (2) a T15; (3) a
T14 e a T22. Os anexos (B1, agora no A) entram na sexta ou no sábado, antes do deploy 2.

- **Quinta:** a T07 passa para a sexta.
- **Sexta:** a T10 passa para domingo; o cancelar e o reabrir da T13 esperam.
- **Sábado:** a T15 passa para domingo. A T19 nunca sai.
- **Domingo**, nesta ordem: a T25 só com dois guias; a T22 sem contador; a T21 sem edição na tabela.
  A T23 e a T26 não se cortam.

## 6. Simplificações que mantêm a régua

Nenhuma tira teste, cobertura ou check (`CONSTRAINTS.md` §6). O corte é no escopo.

1. Uma página de item para os cinco filhos, com uma tabela de configuração e a `acoesDisponiveis`.
2. Só 4 mudanças de backend no nível A (T07 e T08, T09, T10, T14 e T15); o resto já serve.
3. A lista do que falta depois do clique (o 400 e o 409 já trazem os itens).
4. Colaboradores da Nova NC em duas chamadas.
5. Os filhos da T-06 vêm de uma rota só (T08).
6. A3 numa página, sem migration (o `conteudo` já é livre). Risco aceito: a forma do A3 validada só no front.
7. Investigação básica no sábado, A3 completa no domingo.
8. Enfeite adiável: Prism, brilho, "O mais urgente", esqueletos com forma, atalhos, gráficos, seletor de tema,
   Ishikawa em grade, linha do tempo dos porquês, assistente do celular.
9. Texto simples com @ no lugar do Tiptap **não resolve**: até o comentário simples pede a M4 e uma rota de
   feed. A C4 sai inteira.
10. Testes do front só em funções puras, sem dependência nova.

## 7. Riscos

| Risco                                                 | Impacto           | Cobertura                                                                                                    |
| ----------------------------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------ |
| VPS, DNS ou repositório privado não prontos na quinta | Alto              | Ensaio no PC (T01); deploy na VPS na sexta ou no sábado; sem deploy até domingo 18h, segunda é só a planilha |
| Dockerfiles reais nunca rodados fora da nuvem         | Alto              | T01 primeiro; `docker compose build` no PC antes                                                             |
| Capacidade: o nível A está 8% acima                   | Alto              | Regra de corte diária; ciclo em produção no sábado                                                           |
| Migration com dado real depois de segunda             | Alto              | O A não tem migration; o B só até sábado; congelamento no domingo                                            |
| Dados de teste no banco de produção                   | Médio             | Pergunta 4                                                                                                   |
| Convite de 72 h vencendo no fim de semana             | Médio             | Setores na sexta, pessoas a partir de domingo à noite                                                        |
| CI lento e `diff-cover` a 100%                        | Médio             | Backend no começo do dia; merge à noite                                                                      |
| `osv-scanner` barrando dependência nova               | Médio             | O A não tem dependência nova                                                                                 |
| Q22 fora: a analista aprova a própria classificação   | Médio (auditoria) | ~~Escrito na lista para o auditor~~ A Q22 entrou em 04/12 (Matthew): o risco saiu                            |
| Tela confusa sem o teste G3                           | Médio             | Risco aceito; planilha em paralelo; T23 no celular                                                           |
| Front que Matthew não escreveu                        | Médio             | Ele revisa a `calcularEtapa`, a `acoesDisponiveis` e as pendências; passeio guiado na volta                  |

## 8. Perguntas para Matthew

1. **O compromisso de segunda é o nível A** **Sim (Matthew, 02/12).**, e o e-mail de quinta diz isso? Recomendado: sim.
2. **Anexos (B1) no B ou trocados para o A?** **Decidido: no A, sem tirar nada de antemão** (Matthew, 02/12).
   Com eles, o nível A tem ~40 h contra ~32 h: se um dia atrasar, cai nesta **ordem de sacrifício**, sem
   discussão na hora: (1) a A3 completa (T10, T20, T21; a investigação fica a básica da T18, com o texto
   livre); (2) a parte de Executar, Verificar e Fechar das pendências (T15); (3) as pendências restantes (T14,
   T22). O deploy final continua às 18h de domingo, fixo.
3. **Q22 fora da entrega** **Sim (Matthew, 02/12).**, escrita na lista? Recomendado: sim. **Revisto em 04/12:** a equipe só usa na volta das férias, e a Q22 entrou junto com o B2.
4. **Testar em produção no sábado **Sim (Matthew, 02/12).** e zerar o banco no domingo**, antes das pessoas reais? Recomendado: sim.
5. **Congelamento no domingo** **Sim (Matthew, 02/12).** (sem migration; só consertos a partir das 15h; deploy às 18h)?
6. **Formato dos guias (D1a):** **Sim (Matthew, 02/12).** Markdown curto por jornada, com capturas, exportado em PDF? Recomendado: sim.
7. **A Investigação no celular como página empilhada** **Sim (Matthew, 02/12).**, revendo a decisão (i) só para a entrega? Recomendado: sim.
8. **Quem é o ADMIN da Nortetel**, e ele começa pelos setores na sexta e pelas pessoas no domingo à noite? **Sim, setores na sexta e pessoas no domingo à noite (Matthew, 02/12); o nome da pessoa vem com a VPS.**
