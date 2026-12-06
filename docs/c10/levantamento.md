# C-10, item 10.1: o levantamento das telas médias

Feito em 2026-12-04 (na nuvem, Claude), depois da C-3. Cada tela capturada a **768, 1024 e 1280 px** de largura
(900 de altura, só a primeira dobra), como gerente (as telas de negócio) e como admin (Usuários e Setores). As capturas
estão em `capturas/`, uma montagem por tela com as três larguras lado a lado (768 · 1024 · 1280).

**Resultado geral:** nenhuma tela tem rolagem horizontal nas três larguras (`scrollWidth` igual à janela). O único
defeito grave, a tabela da lista de NCs encavalada a 768 px, foi consertado antes do merge da C-3 (`01100f9`: a tabela
só a partir de 1024 px, e o cartão do celular abaixo disso). O resto é aperto, não quebra.

## Onde cada tela muda de forma hoje (lido no código)

| Tela                    | Abaixo do ponto                                | A partir do ponto                  | Ponto      |
| ----------------------- | ---------------------------------------------- | ---------------------------------- | ---------- |
| Casca (toda tela)       | `max-w-5xl` (1024 px) ou `max-w-[85rem]` larga | —                                  | rota larga |
| Lista de NCs (T-04)     | cartão por NC                                  | tabela de 7 colunas                | `lg` 1024  |
| NC e itens (T-06, T-07) | uma coluna; Atribuições e Anexos no fim        | duas colunas, lateral de 21rem     | `lg` 1024  |
| "Sobre a NC" nos itens  | recolhido, com "Ler mais"                      | rótulos em 12rem e valores ao lado | `lg` 1024  |
| A3 (Investigação)       | o índice vira faixa no topo                    | o índice numa coluna fixa de 13rem | `lg` 1024  |
| Pendências (T-03)       | uma coluna; "Suas NCs" no fim da página        | duas colunas, "Suas NCs" em 22rem  | `lg` 1024  |
| Usuários e Setores      | uma coluna                                     | lista em 22rem e o detalhe ao lado | `md` 768   |
| Relatórios              | as duas tabelas empilhadas                     | lado a lado                        | `md` 768   |

## A tabela tela × largura × problema

✅ legível, sem problema · ⚠️ aperto ou coisa importante longe da vista · ❌ quebra

| Tela                                        | 768 px                                                                                                | 1024 px                                                                                                 | 1280 px                                            |
| ------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Lista de NCs (`ncs.jpg`)                    | ✅ cartão (era ❌ antes do `01100f9`: a Etapa por cima do "Com quem", o Setor sumia)                  | ⚠️ o título trunca com uns 18 caracteres e a etapa quebra em duas linhas: as 7 colunas disputam ~960 px | ✅ (o título longo ainda trunca)                   |
| Detalhe da NC (`nc.jpg`)                    | ⚠️ uma coluna: Atribuições e Anexos ficam depois dos Itens da NC, fora da primeira dobra              | ✅ duas colunas                                                                                         | ✅                                                 |
| Contenção, Classificação, Ação, Verificação | ⚠️ o mesmo da NC (Atribuições no fim); o "Sobre a NC" recolhido como no celular, com sobra de largura | ⚠️ a lateral de 21rem trunca o nome ao lado do selo ("Aprovador Te…" na Verificação)                    | ✅                                                 |
| Investigação, A3 (`investigacao.jpg`)       | ✅ o índice em faixa no topo                                                                          | ✅                                                                                                      | ✅                                                 |
| Pendências (`pendencias.jpg`)               | ⚠️ "Suas NCs" vai para o fim da página, depois de todas as gavetas (29 linhas para o gerente)         | ✅ duas colunas                                                                                         | ✅ (a tela não é larga: fica em 1024 px, centrada) |
| Nova NC (`nova-nc.jpg`)                     | ✅                                                                                                    | ✅                                                                                                      | ✅                                                 |
| Relatórios, Eu                              | ✅                                                                                                    | ✅                                                                                                      | ✅                                                 |
| Usuários, Novo usuário, Setores             | ✅ lista e detalhe lado a lado                                                                        | ✅                                                                                                      | ✅                                                 |

Fora da faixa, anotado para não se perder: a **375 px**, a linha da pendência corta o rótulo ainda no código
("NC-2026-000…") e o título não aparece.

## O que vira a 10.2 e a 10.3

1. **A regra (10.2):** o ponto de troca das telas de duas colunas é o `lg` (1024 px); entre 768 e 1023 a tela usa a
   forma do celular. Tabela com mais de 5 colunas também só a partir do `lg`. Toda tela nova é conferida a 375, 1024 e
   1440 px.
2. **Os consertos (10.3), na ordem do uso:**
    - lista de NCs a 1024 px: o que sai primeiro da tabela (proposta: a Detecção e o Setor vão para baixo do título, como
      no cartão);
    - NC e itens a 768 px: Atribuições e Anexos logo depois da capa, recolhidos (como os resumos da A3), em vez do fim;
    - a lateral dos itens a 1024 px: o nome em cima e o selo embaixo, ou a lateral em 18rem com o nome inteiro;
    - Pendências a 768 px: "Suas NCs" antes das gavetas, recolhida, ou um link no topo;
    - a 375 px, o rótulo da pendência com o título antes do código.

## Feito na 10.3 (2026-12-05)

1. **Lista de NCs:** de 1024 a 1279 px, 5 colunas; o Setor e a Detecção embaixo do título. A partir de 1280, as 7.
2. **NC e itens:** abaixo de 1024 px (o celular também), as Atribuições e os Anexos são a faixa de resumos da A3, logo
   depois da capa. O `useTelaLarga` (`web/src/lib/tela.ts`) escolhe entre a faixa e a lateral.
3. **Atribuições:** o nome em cima e as etiquetas embaixo, em toda largura (a lateral tem 21rem em todas).
4. **Pendências:** abaixo de 1024 px, o link "Suas NCs em andamento" logo depois do mais urgente; a lista continua no fim.
5. **A 375 px:** o rótulo da pendência vai até duas linhas, em vez de pôr o título antes do código (a função do rótulo
   é a mesma das outras telas).
