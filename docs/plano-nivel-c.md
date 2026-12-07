# Plano do nível C, depois do deploy

Versão 1.0, 2026-12-04. Fonte: `docs/plano-entrega-nortetel.md` §3 (nível C), `docs/plano-implementacao.md` §5 (C2 a C8),
`docs/conhecido-nao-resolvido.md` e a comparação das telas construídas com os mockups do Figma (arquivo
`I84yUUH486vPHJ65Xtg08K`, página Mockups 459:5), feita em 2026-12-04.

## Resumo

O nível C **não entra antes do congelamento** de sábado, 15h. Ele soma uma regra nova da máquina de estados (Q22), duas
migrations (M7 e a do feed), uma dependência nova (Recharts), um editor com risco de XSS (Tiptap) e um passe de desenho
em todas as telas. Isso é mais de uma semana de trabalho com a régua do `CONSTRAINTS.md`, e o princípio do produto é
"funcional e sem risco de falha vale mais que entregar rápido". O plano abaixo começa **na semana de 07/12**, uma fase por
branch e por PR, como no resto do projeto. A ordem é a padrão: **o retorno da primeira semana de uso reordena** (o que a
equipe pedir na planilha passa na frente).

Antes do congelamento ficam só o **B2** (o plano está pronto, à espera do sim de Matthew) e o **B5** (o primeiro a sair
se o tempo apertar).

## 1. Decisões de arquitetura deste plano

- **Fatias verticais**: cada tarefa entrega backend, tela e teste da mesma funcionalidade; nenhuma fase "só backend".
- **Migration só com plano aprovado**: M7 e a do feed passam pelo `planejador` com esforço alto e pela
  `doubt-driven-development`, e o deploy de cada uma é precedido pelo `backup.sh agora`.
- **A Q22 mexe em dado de produção**: antes do código, um levantamento no banco da Nortetel (classificações em
  `EM_APROVACAO`, itens com a mesma pessoa colaboradora e aprovadora). A regra nova não pode deixar item preso.
- **O Figma é o contrato do desenho**: as diferenças da §3 já têm decisão no Figma; não pedem `/desenhar`, pedem a
  `figma-design-to-code` e a `frontend-ui-engineering`. A `/desenhar` só entra onde o Figma não decidiu (marcado abaixo).
- **Itens 🧑**: os que ensinam conceito novo ficam marcados com "🧑?". Matthew confirma no `/comecar-fase` de cada fase
  quais escreve.

## 2. As fases, na ordem

Tamanhos como no plano de implementação: S (1–2 arquivos), M (3–5), L (dividir). Cada tarefa termina com a `/verificar`
(com a suíte completa e o diff-cover quando toca o backend) e, se tiver tela, conferida no navegador a 1280 e a 375 px
(e a 1024 px, depois da 10.2).

### Fase C-1: Q22, a regra de quem aprova (risco alto, primeiro) ✅ (2026-12-04)

**Feita em 2026-12-04, na entrega** (Matthew puxou do nível C: a equipe só usa na volta das férias, e o banco é zerado
antes, então o levantamento 1.1 não teve dado real a tratar). O índice único (item, pessoa) na `Atribuicao` também entrou, com a limpeza dos dados da regra antiga antes dele.

Skills: `planejador` (xhigh), `doubt-driven-development`, `test-driven-development`. Conversa com a analista antes.

| #   | Tarefa                                                                                                             | Pronto quando                                                                                                                                                           | Depende | Tamanho |
| --- | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ------- |
| 1.1 | ✅ Levantamento no banco de produção e plano aprovado por Matthew                                                  | Contagem de classificações em `EM_APROVACAO` e de itens com a mesma pessoa nas duas funções; o que fazer com cada caso escrito no plano                                 | —       | S       |
| 1.2 | ✅ Colaborador e aprovador excludentes (`atribuicao.service.ts`): 409 dizendo o que fazer, nos dois sentidos       | Testes vermelhos antes: definir como aprovador um colaborador dá 409; incluir como colaborador o aprovador dá 409; a corrida entre os dois pelo `pausarNoMeio`          | 1.1     | M       |
| 1.3 | ✅ O filho não herda o aprovador da NC quando quem cria é esse aprovador (`herdar-aprovador.ts`)                   | Teste por tipo de filho; o resto da herança igual                                                                                                                       | 1.2     | S       |
| 1.4 | ✅ Classificação sem portão: conclui direto, como a Verificação (`portoes.ts`, `classificacao.service.ts`, a tela) | A máquina de estados da classificação reescrita no `maquina-estados.classificacao.test.ts`; a guarda da NC (RN-21) segue; os itens de 1.1 tratados como o plano decidiu | 1.1     | M       |
| 1.5 | ✅ A Verificação nasce só com o colaborador (`acao-corretiva.service.ts:82-83`)                                    | Teste: a verificação nova não tem aprovador; a do `PARCIALMENTE_EFICAZ` também                                                                                          | 1.2     | S       |

Checkpoint C-1: suíte completa verde; o PRD (RN-27, RN-29, RN-46), o esquema e o "conhecido" atualizados; Matthew revisa
o diff do service antes do merge.

### Fase C-2: as telas dos itens iguais ao Figma ✅ (2026-12-04)

Skills: `figma-design-to-code`, `frontend-ui-engineering`, `incremental-implementation`. Sem backend novo, salvo onde dito.

| #   | Tarefa                                                                                                                                                                                                                    | Pronto quando                                                                                                                         | Depende | Tamanho |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ------- | ------- |
| 2.1 | ✅ **A capa** (`capa-do-item.tsx`): o caminho "NC-… · título › CT-…", os envolvidos em avatares ao lado do estado, os indicadores ("Plano aprovado", "⚠ Vencido há N dias") e as ações no canto (principal, Salvar, Mais) | A capa da NC e a dos cinco filhos batem com 503:63847 e 516:71589; o Salvar sai do pé do formulário; o teclado chega a todas as ações | —       | M       |
| 2.2 | ✅ **Duas colunas no computador** (T-06 e T-07): a lateral com Atribuições, Anexos e o lugar da Atividade; no celular, empilhado como hoje                                                                                | 1440 e 1280 com a lateral; 375 igual ao de hoje (510:67998)                                                                           | 2.1     | M       |
| 2.3 | ✅ **O `BotaoBloqueado`** no lugar da caixa do B6: o botão desabilitado com ⓘ e o popover "Para enviar, falta:"                                                                                                           | O mesmo `useOQueFalta`; o popover abre no clique e no foco; o leitor de tela lê o que falta (teste do componente)                     | 2.1     | S       |
| 2.4 | ✅ **"Sobre a NC"** nos filhos (o cartão com os dados da NC, pelo `GET /nc/:id` que já existe)                                                                                                                            | Em 516:71589 e 510:66145; recolhível no celular                                                                                       | 2.2     | S       |
| 2.5 | ✅ **Contenção**: as seções "Ação imediata" e "Execução" com as ajudas, a data com os atalhos Hoje e Ontem, a Disposição em cartões de rádio com a explicação                                                             | Bate com 510:66145; as explicações da disposição conferidas com a analista (pendência da B3)                                          | 2.2     | M       |
| 2.6 | ✅ **Ação Corretiva**: o plano aprovado em grade de duas colunas, "aprovado · só leitura"; a Execução com a área de arrastar dos anexos; o prazo vencido em vermelho                                                      | Bate com 516:71589 e 516:71511                                                                                                        | 2.2     | M       |
| 2.7 | ✅ **Detalhe da NC**: a lateral com o checklist em pontos de progresso, "Itens da NC" agrupado com o "+ Nova" por grupo e "1 de 4 fechados", o cartão "Envio para fechamento"                                             | Bate com 503:63847; o checklist continua o mesmo dado (`GET /nc/:id/checklist-fechamento`)                                            | 2.2     | M       |

| 2.8 | ✅ **A3, a casca** (516:71890 e 516:73292): a lateral vira a faixa de resumos no topo (Atribuições e Anexos abrem no lugar), o índice numa coluna fixa, cada etapa um cartão e as Contramedidas na sequência, antes do Check | Bate com os dois frames; o índice continua levando a cada etapa; no celular, a faixa recolhida no topo | 2.2 | M |
| 2.9 | ✅ **Check de efetividade**, a 10ª etapa da A3 (só leitura): por ação, como verificar, quem e quando, e o andamento Plano → Execução → Verificação | Bate com 516:71890; o andamento sai dos dados que a página já tem, ou de um campo novo no `GET /investigacoes/:id`, com teste de API | 2.8 | M |

Checkpoint C-2: captura de cada tela ao lado do frame do Figma, nos dois tamanhos, revisada por Matthew; o `revisor`
confere o protótipo contra a referência. **Comparados em 04/12** (no checkpoint): a Classificação (510:65828) e a
Verificação (510:66857) batem depois do `681f7f2` (os cartões de rádio com o efeito e o "Sobre a ação" no topo); a A3
virou a 2.8 e a 2.9; a T-03 (542:18539) virou a 3.5. Os frames de celular da lista ficam para a C-3.

### Fase C-3: a lista de NCs (T-04) igual ao Figma ✅ (2026-12-04)

Skills: `api-and-interface-design` (as mudanças no `GET /nc`), `figma-design-to-code`.

| #   | Tarefa                                                                                                                                                                                                                                  | Pronto quando                                                                                                      | Depende | Tamanho |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------- | ------- |
| 3.1 | ✅ Os responsáveis no `GET /nc` (a coluna "Com quem", esquema §6.8) e o setor como pílula; conserta o **B39** (o nome do setor vem no item)                                                                                             | Teste de API; a coluna com avatares em 506:65287                                                                   | —       | M       |
| 3.2 | ✅ As contagens: "38 abertas ⚠ 3 com prazo vencido", as contagens das abas e o "Mostrando 6 de 38"                                                                                                                                      | Uma rota de contagem paginação-segura (a trava L4 do `app.test.ts` continua passando); teste                       | —       | M       |
| 3.3 | ✅ Os filtros em pílulas (Estado, Etapa, Setor, Mais filtros: origem e período) no lugar da linha de hoje                                                                                                                               | Os quatro filtros do B4 continuam; estado, etapa, origem e período novos no `ncFiltrosListagemSchema` com teste    | 3.1     | M       |
| 3.4 | ✅ Agrupar por etapa                                                                                                                                                                                                                    | O agrupamento não quebra a paginação por cursor (decidir: agrupar só a página carregada ou uma consulta por grupo) | 3.3     | M       |
| 3.5 | ✅ **Pendências (T-03) igual ao 542:18539**: o avatar na saudação e "1 está vencida", "O mais urgente" com o ícone e as ações à direita, cada linha com o que fazer e há quanto tempo, a lateral "Suas NCs" e o rodapé "X tipos em dia" | "Suas NCs" de uma rota que já existe ou com teste de API; o mesmo `GET` das pendências                             | —       | M       |

Checkpoint C-3: as capturas da T-03 (542:18539) e da lista revisadas por Matthew em 04/12. A revisão da fase pôs o
contrato da API em dia (esquema v1.75) e a etapa no SQL no changelog; o levantamento da C-10 achou a tabela da lista
encavalada entre 768 e 1023 px, consertada antes do merge (a tabela só a partir de 1024 px). **C-3 concluída** (PR #23,
`34e0249`).

### Fase C-4: o feed, os comentários e as menções (C4) ✅ (2026-12-05)

Skills: `spec-driven-development` (a spec primeiro), `planejador` (xhigh: migration e XSS), `security-and-hardening`,
`source-driven-development` (Tiptap). **🧑?** o schema do JSON do Tiptap.

| #   | Tarefa                                                                                                                                    | Pronto quando                                                                                                                                                                                                                                             | Depende  | Tamanho |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------- |
| 4.1 | ✅ A spec da C4 (o que é evento, o que é comentário, quem vê, o teto do campo) aprovada por Matthew                                       | `docs/specs/c4-feed.md` com os casos de teste                                                                                                                                                                                                             | —        | S       |
| 4.2 | ✅ Comentário em texto simples: a migration, `POST`, `PATCH`, `DELETE` e o feed paginado, **na NC** (Q25; o filho só filtra os eventos)   | Testes de API (permissão, 404 do tipo, paginação, corridas); junto, o **B40** (o caractere nulo dava 500, 2026-12-05); a migration sobe no deploy final, com o backup antes                                                                               | 4.1      | M       |
| 4.3 | ✅ O painel Atividade na lateral da NC: o histórico do B7 e os comentários juntos, com o filtro Tudo · Comentários · Histórico e por item | Reaproveita `historicoNC`; teste da junção por data. Feito em 2026-12-05: `painel-atividade.tsx` no lugar do `HistoricoNC` (apagado), comentário em texto até a 4.4; a lateral desce para depois do conteúdo com o painel aberto (não recolhe em resumos) | 4.2, 2.2 | M       |
| 4.4 | ✅ O editor Tiptap, guardado como JSON, **validado no backend só com os nós permitidos**, nunca HTML                                      | Teste que manda um nó proibido e um `javascript:` e recebe 400; o link do B8 com a mesma regra                                                                                                                                                            | 4.2      | M       |
| 4.5 | ✅ Menções (`@` pessoa, `#` item) e a pendência "Mencionado" na T-03                                                                      | Teste da pendência; a menção de quem não vê a NC é recusada                                                                                                                                                                                               | 4.4      | M       |
| 4.6 | ✅ A resposta em fio (o comentário com o pai)                                                                                             | Um nível só; teste. As respostas de cada raiz no feed ganham teto (L4: hoje vêm todas, achado 7 da revisão da 4.2)                                                                                                                                        | 4.4      | S       |

### Fase C-5: relatórios completos (T-08, depois do B5) ✅ (2026-12-06)

Skills: `spec-driven-development` (a regra do "O que mudou" com a analista), `dataviz`, `source-driven-development`
(Recharts, entra no changelog). **🧑?** o primeiro gráfico.

| #   | Tarefa                                                                                                                                                                                          | Pronto quando                                                                 | Depende | Tamanho |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- | ------- | ------- |
| 5.1 | A régua do período e a comparação com o período anterior nas rotas do B5 ✅ (5.1a `ncs-abertas`; 5.1b `tempo-fechamento` e `eficacia`)                                                          | Teste das datas na virada do mês e no fuso de São Paulo (`hojeEmSaoPaulo`)    | B5      | M       |
| 5.2 | ✅ O "O que mudou" com a regra (PRD RF-19, Matthew; `web/src/lib/o-que-mudou.ts`)                                                                                                               | Regra escrita no PRD antes do código; teste                                   | 5.1     | M       |
| 5.3 | ✅ A tela com a régua e o gráfico de linha (Recharts direto, 116,5 kB gzip à parte), sem cor; o ↗ é a 5.4                                                                                       | O changelog com a dependência; o peso do pacote medido                        | 5.1     | M       |
| 5.4 | ✅ Os números levam à lista filtrada (o recorte `?de=&ate=` vira uma pílula na lista, com o `publicada`; o tempo médio e a eficácia sem ↗: a lista não filtra por fechamento nem por resultado) | Clique e teclado                                                              | 3.3     | S       |
| 5.5 | ✅ O PDF dos relatórios, pela impressão do navegador, **sem o logo da empresa** (Matthew, 2026-12-07)                                                                                           | O PDF claro, sem a doca e a régua, conferido no claro, no escuro e no celular | 5.3     | M       |

**Decisões de Matthew (2026-12-05):**

1. **O "O que mudou" (5.2)**, provisório até a analista opinar: (a) as NCs com prazo vencido viram sempre uma frase,
   com o ⚠ vermelho; (b) o número de NCs abertas vira frase se mudou mais de 20% em relação ao período anterior, com
   pelo menos 3 de diferença; (c) o setor ou a origem que mais cresceu. A regra entra no PRD antes do código.
2. **O Recharts (5.3)** aprovado, carregado só na tela de relatórios (entra no changelog com o código).
3. **De quem:** de Claude, toda a fase, o primeiro gráfico também.
4. **O PDF (5.5)** fica por último, à espera do logo em vetor. Revisto em 2026-12-07: vai sem o logo da empresa.

### Fase C-6: apelido e foto (M7) ✅ (2026-12-06)

Skills: `planejador` (xhigh: migration), `security-and-hardening` (a imagem enviada), a biblioteca do recorte no
changelog. Usa o armazenamento dos anexos (B1).

| #   | Tarefa                                                                                    | Pronto quando                                                                   | Depende | Tamanho |
| --- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- | ------- | ------- |
| 6.1 | ✅ A migration M7 e as rotas do apelido (pedir, cancelar, aprovar, recusar, visto)        | Testes de API, inclusive a rota do "visto" que o esquema §6.8 ainda não definiu | —       | M       |
| 6.2 | ✅ A foto (trocar, remover), pela validação de conteúdo dos anexos                        | Teste com arquivo que mente a extensão                                          | 6.1     | M       |
| 6.3 | ✅ As telas: o Eu e o Minha conta, os pedidos na T-09, o aviso na T-03, o avatar com foto | Conferido nos dois tamanhos                                                     | 6.2     | M       |

Feita pelo `docs/specs/c6-plano.md` (6.1 a 6.8 lá; as respostas de Matthew no §6.1): o recorte com a
`react-easy-crop`, as dimensões conferidas no servidor, o voltar ao nome sem aprovação, inativar apaga a foto, o aviso
com quem respondeu também na tela Eu, o apelido e a foto nos 7 lugares da API e nos 12 avatares, e o teste de
restauração conferindo as fotos.

### Fase C-7: a Investigação no celular, uma etapa por tela ✅ (2026-12-06)

Skills: `figma-design-to-code` (frames 518:68264 a 518:69333), `accessibility-engineering`.

| #   | Tarefa                                                                     | Pronto quando                                                                    | Depende | Tamanho |
| --- | -------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------- | ------- |
| 7.1 | ✅ O stepper no celular: uma seção da A3 por tela, com o índice e o salvar | Abaixo de 640 px; o computador igual ao de hoje; nada perdido ao trocar de etapa | 2.2     | M       |
| 7.2 | ✅ A leitura corrida do aprovador no celular                               | Só leitura, tudo numa rolagem                                                    | 7.1     | S       |

### Fase C-8: teclado, busca e acabamento ✅ (2026-12-06)

Skills: `accessibility-engineering`, `/desenhar` (a janela "?" e a busca, se o Figma não tiver frame).

| #   | Tarefa                                                                                     | Pronto quando                                                             | Depende | Tamanho |
| --- | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------- | ------- | ------- |
| 8.1 | ✅ Buscar na doca e o Ctrl K (a janela de busca, decisão (e) do `ui-ux.md`)                | Usa a busca do B4 e a das pessoas; teste do atalho fora de campo de texto | 3.3     | M       |
| 8.2 | ✅ Os atalhos do conjunto curto (?, J/K, Enter, Esc, G+P/N), desligáveis no menu da pessoa | Teste de cada atalho; nenhum dispara dentro de campo                      | 8.1     | M       |
| 8.3 | ✅ As jornadas do teste com colegas feitas só com teclado; foco visível; rótulos (G5)      | Auditoria com axe sem erro nas telas principais                           | 8.2     | M       |
| 8.4 | ✅ Esqueletos com forma, "O mais urgente", faixa de resumo, brilho; "reduzir movimento"    | Um esqueleto por tipo de tela; nada se move com a preferência ligada      | —       | M       |
| 8.5 | ✅ O Prism no login (licença decidida, changelog; a capa da NC ficou plana na decisão (u)) | Fundo liso sem WebGL2; medido num PC fraco e num celular de verdade       | 8.4     | S       |

### Fase C-9: casa em ordem ✅ (2026-12-06)

Skills: `documentation-and-adrs`, `ci-cd-and-automation`, `security-and-hardening`.

| #   | Tarefa                                                                                                                                                | Pronto quando                                                                        | Depende | Tamanho |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ------- | ------- |
| 9.1 | ✅ A limpeza de anexos órfãos (TRD §10.4): diária, só do lado do disco; conta também a `Usuario.foto` (C-6)                                           | Rotina com teste; roda sem apagar anexo ligado                                       | —       | M       |
| 9.2 | ✅ A validade do convite: 72 h no primeiro acesso, ~24 h na redefinição (C6)                                                                          | Teste das duas validades                                                             | —       | S       |
| 9.3 | ✅ "Em andamento com ela" na T-09 e as contagens de pessoas nos setores                                                                               | Testes de API; as duas telas                                                         | —       | M       |
| 9.4 | ✅ QH-3 (o código morto da auditoria), QH-7 (variáveis do CSS, Code Connect, foco), Redocly no CI                                                     | Cada um no seu item; o CI com o Redocly                                              | —       | M       |
| 9.5 | ✅ O PWA mínimo (o manifest e os ícones provisórios, sem offline) e o "Andon" fora dos documentos que valem; a homologação, depois da primeira semana | O Chrome aceita instalar (sem erro de instalabilidade); o histórico como foi escrito | —       | S       |

**A 9.5, decidida por Matthew (2026-12-05):** (1) a **homologação** vale, depois da primeira semana de uso: uma
segunda cópia no mesmo servidor, com outro banco, para ensaiar cada deploy; (2) o **PWA** vale, na versão mínima (o
ícone e a tela cheia, sem offline; o ícone provisório enquanto a marca não fecha); (3) **"Andon" sai dos documentos que
valem**, trocado por QualityHub; o histórico fica como foi escrito.

### Fase C-10: a interface nas telas médias (pedido de Matthew, 2026-12-04) ✅ (2026-12-06)

As telas foram desenhadas e conferidas a 1440 px e a 375 px. Entre as duas (o notebook de 13", a janela dividida, o
tablet deitado, de 768 a 1280 px), as colunas ficam achatadas: na T-04 a 1024 px, a etapa quebra em duas linhas e o
título trunca cedo (visto na 3.1). O nome não é "D" porque o `plano-implementacao.md` §6 já chama a produção de Bloco D.

**Ordem (Matthew, 2026-12-04):** a 10.1 e a 10.2 vêm **logo depois da C-3**, antes da C-4: as fases seguintes já nascem
conferidas também a 1024 px, em vez de virarem retrabalho. A 10.3 (os consertos das telas que já existem) fica no fim.

Skills: `frontend-ui-engineering`, `accessibility-engineering`, `/desenhar` (quando um caso pedir decisão de desenho).

| #    | Tarefa                                                                                                              | Pronto quando                                                                          | Depende | Tamanho |
| ---- | ------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ------- | ------- |
| 10.1 | ✅ O levantamento: captura de cada tela a 768, 1024 e 1280 px, com a lista do que achata, quebra ou some            | Uma tabela tela × largura × problema, com as capturas, revista com Matthew             | —       | M       |
| 10.2 | ✅ As larguras de referência no `DESIGN.md`: onde cada grade muda (`md`, `lg`, `xl`) e o que sai primeiro da tabela | A regra escrita; a tela nova passa a ser conferida também a 1024 px                    | 10.1    | S       |
| 10.3 | ✅ Os consertos, um item por tela, na ordem do uso (lista de NCs, NC, itens, Pendências, relatórios)                | Cada tela legível nas três larguras, conferida pela captura; os testes do front iguais | 10.2    | L       |

Checkpoint C-10 (parcial): a 10.1 (`docs/c10/levantamento.md`, com as capturas) e a regra da 10.2 (a regra 9 do
`DESIGN.md`) revistas e aprovadas por Matthew em 04/12; mescladas antes da C-4. A **10.3** (os consertos, a lista no
fim do levantamento) continua no fim do nível C, numa branch própria. **Feita em 05/12** (branch
`entrega/2026-12-05-c10-telas-medias`): os cinco consertos do levantamento, cada um conferido pela captura; o que ficou
de cada um está no fim do `c10/levantamento.md`.

## 3. A comparação com o Figma (2026-12-04)

Feita a 1440 px com o usuário gerente, contra os frames 503:63847 (NC), 506:65287 (lista), 510:66145 (Contenção) e
516:71589 (Ação Corretiva). O que existe hoje funciona e segue as regras; a diferença é de **forma**, e vira as fases
C-2 e C-3:

1. **Uma coluna em vez de duas**: o Figma tem a lateral com a Atividade, as Atribuições e os Anexos (2.2).
2. **A capa**: falta o caminho até o item, os avatares, os indicadores e as ações no canto; o Salvar está no pé (2.1).
3. **O B6**: o Figma usa o botão bloqueado com o popover; o construído mostra a caixa acima dos Dados (2.3).
4. **Os campos**: a data com atalhos, a disposição em cartões e as seções com ajuda ainda são o select e a data nativa
   (2.5, 2.6); falta o "Sobre a NC" nos filhos (2.4).
5. **A lista**: faltam as contagens, as pílulas de filtro, o agrupar, a coluna "Com quem" e o "Mostrando X de Y" (C-3).

## 4. Riscos

| Risco                                                                       | Impacto | Como o plano cobre                                                                  |
| --------------------------------------------------------------------------- | ------- | ----------------------------------------------------------------------------------- |
| A Q22 deixar item preso em produção (classificação em aprovação sem portão) | Alto    | O levantamento 1.1 antes do código; o plano de dados aprovado por Matthew           |
| XSS pelo texto formatado do feed                                            | Alto    | O JSON do Tiptap validado no backend só com os nós permitidos; teste do nó proibido |
| Migration nova com a equipe usando                                          | Alto    | `backup.sh agora` antes; migration só aditiva; deploy fora do horário de uso        |
| O passe de desenho reabrir lógica que já está testada                       | Médio   | A C-2 não muda rota nem regra; os testes de API e os do front continuam iguais      |
| O retorno da primeira semana mudar a prioridade                             | Médio   | A ordem é padrão; reordenar na segunda de manhã, antes do `/comecar-fase`           |

## 5. Perguntas para Matthew

1. A ordem padrão (Q22, telas dos itens, lista, feed, relatórios, apelido, investigação no celular, teclado, casa em
   ordem) serve, ou o retorno da equipe já pede outra?
2. Quais tarefas 🧑? você quer escrever?
3. A C-2 (o passe de desenho) vem antes do feed? Recomendo sim: o feed mora na lateral que a 2.2 cria.

## Histórico

| Data       | Mudança                                                                                                                                                                                          |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 2026-12-04 | v1.0 — o nível C em nove fases depois do deploy, com a comparação com o Figma (Claude, a pedido)                                                                                                 |
| 2026-12-04 | v1.1 — o checkpoint da C-2 (a 2.8, a 2.9 e a 3.5) e o B39 na 3.1                                                                                                                                 |
| 2026-12-04 | v1.2 — a C-10, a interface nas telas médias (768 a 1280 px), a pedido de Matthew                                                                                                                 |
| 2026-12-04 | v1.3 — a 10.1 e a 10.2 antecipadas para logo depois da C-3 (Matthew)                                                                                                                             |
| 2026-12-04 | v1.4 — C-3 concluída (PR #23), com o checkpoint e a lista em cartão abaixo de 1024 px                                                                                                            |
| 2026-12-04 | v1.5 — a 10.1 e a 10.2 feitas (o levantamento e a regra 9 do DESIGN.md); a 10.3 fica no fim                                                                                                      |
| 2026-12-04 | v1.6 — a 4.2 feita (o plano em `docs/specs/c4-plano-4.2.md`), na NC só                                                                                                                           |
| 2026-12-05 | v1.7 — a 4.3 feita: o painel Atividade na NC e nos filhos                                                                                                                                        |
| 2026-12-05 | v1.8 — a 4.4 feita: o editor Tiptap, com o JSON validado só pelos nós da D-2                                                                                                                     |
| 2026-12-05 | v1.9 — a 4.5 e a 4.6 feitas: as menções, a pendência Mencionado e as respostas em fio                                                                                                            |
| 2026-12-05 | v1.10 — a revisão da fase: B41, B42, a edição do comentário na tela e o Criar outra ação                                                                                                         |
| 2026-12-05 | v1.11 — C-4 concluída (PR #25, `32fcd66`); a C-5 aberta na `entrega/2026-12-05-c5-relatorios`                                                                                                    |
| 2026-12-06 | v1.12 — C-5 concluída (PR #26); a 9.1 (a limpeza dos órfãos) e a 9.5 (o PWA mínimo e o nome) feitas                                                                                              |
| 2026-12-06 | v1.13 — C-6 feita: o apelido e a foto (M7), pelo `docs/specs/c6-plano.md`                                                                                                                        |
| 2026-12-06 | v1.14 — C-8: a 8.1 (a busca, Ctrl K e a lupa) e a 8.2 (os atalhos) feitas                                                                                                                        |
| 2026-12-06 | v1.15 — C-8 concluída: a 8.3 (axe sem erro em 17 telas, o foco no Tab), a 8.4 (os esqueletos, o reduzir movimento) e a 8.5 (o Prism no login); a medição num celular de verdade fica com Matthew |
| 2026-12-07 | v1.16 — C-7: a A3 em etapas no celular de quem preenche (7.1) e a leitura corrida do aprovador (7.2)                                                                                             |
| 2026-12-07 | v1.17 — 9.4: a QH-3 (o código morto), a QH-7 conferida (o Code Connect fica de fora, pelo plano do Figma) e o Redocly no CI, com o OpenAPI em dia                                                |
| 2026-12-07 | v1.18 — 5.5: o PDF dos relatórios pela impressão, sem o logo da empresa (decisão de Matthew); o nível C fechado                                                                                  |
| 2026-12-07 | v1.19 — o ✅ de cada item da C-1 à C-4 e da C-10, e o ✅ com a data do merge no título de cada fase (as fases já estavam mescladas)                                                              |
