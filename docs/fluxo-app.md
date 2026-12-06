# QualityHub — Fluxo do App

> **O que é este documento:** quais telas existem, quem vê cada uma, o
> que dá pra fazer nelas e como se navega entre elas. Não trata de
> aparência (cores, tipografia, componentes) — isso é o documento de
> UI/UX. Os requisitos (RF-xx) e regras (RN-xx) citados estão em
> `docs/prd.md`.
>
> **Status:** v1 (2026-09-24). Decisões de navegação na §1 e §10.
>
> **Vocabulário:** este documento usa os termos do sistema (Submeter,
> Colaborador). **Na tela**, os textos seguem o glossário de
> `docs/ui-ux.md` §10.2 (ex.: "Enviar para aprovação", "Responsável").

---

## 1. Princípios de navegação

Decididos com Matthew em 2026-09-24:

1. **A tela inicial depende do papel** (§3).
2. **A NC é a página central, e cada filho tem página própria.** A página
   da NC mostra a etapa atual e um resumo de cada filho. Clicar num filho
   abre a página dele, com os próprios botões e anexos; **o feed é só da
   NC**, que junta os eventos dos filhos (PRD Q25), e o filho tem um
   atalho para a atividade dele no feed da NC. Cada item
   tem URL própria, que é também o destino das menções `#AC-2026-0003`.
3. **Botão bloqueado: depende do motivo.**
    - Falta **papel** (um `EDITOR` nunca aprova) → o botão **não aparece**.
    - Falta **algo que a pessoa pode resolver** (campo obrigatório vazio,
      guarda de fechamento não atendida) → o botão aparece **desabilitado,
     com a lista do que falta**.
    - Falta **atribuição** (tem o papel, mas não está no item) → o botão
      não aparece; o painel de atribuições mostra quem está.
4. **Computador primeiro; celular para o essencial.** No celular precisam
   funcionar bem: registrar NC, anexar foto, ver pendências, aprovar ou
   reprovar, comentar. **A Investigação A3 também tem versão de celular**
   (revisto por Matthew em 2026-10-26, decisão (i) da B2: "nem todos os
   trabalhadores aqui possuem computador"): para preencher, uma etapa
   por tela; para aprovar, uma página corrida de leitura (`ui-ux.md` §7.5).
   **Relatórios e administração ganham versão de celular**
   (revisto por Matthew em 2026-10-22, na B2: a Gestão fica na tela Eu,
   T-13; `ui-ux.md` §6.1).

---

## 2. Mapa de telas

```mermaid
flowchart TD
    Login[T-01 Login] --> Inicio{Tela inicial<br/>por papel}
    Convite[T-02 Definir senha<br/>link do convite] --> Login

    Inicio --> Pend[T-03 Minhas pendências]
    Inicio --> Lista[T-04 Lista de NCs]
    Inicio --> Rel[T-08 Relatórios]
    Inicio --> Usu[T-09 Usuários]

    Pend --> NC[T-06 Detalhe da NC]
    Lista --> NC
    Lista --> Nova[T-05 Nova NC]
    Nova --> NC

    NC --> Filho[T-07 Detalhe do item filho<br/>Classificação · Contenção · Investigação<br/>Ação Corretiva · Verificação]
    Filho --> NC
    Pend --> Filho

    Rel --> NC
    Usu --> UsuDet[T-10 Detalhe do usuário]
    Usu --> UsuNovo[T-11 Novo usuário]
    Usu --> Set[T-12 Setores]
    Eu[T-13 Eu<br/>só no celular] --> Rel
    Eu --> Usu
```

| ID   | Tela                  | Rota                                                                                                         | Quem acessa                      |                                              Celular                                              |
| ---- | --------------------- | ------------------------------------------------------------------------------------------------------------ | -------------------------------- | :-----------------------------------------------------------------------------------------------: |
| T-01 | Login                 | `/login`                                                                                                     | Todos                            |                                                ✅                                                 |
| T-02 | Definir senha         | `/definir-senha?token=…`                                                                                     | Quem recebeu convite             |                                                ✅                                                 |
| T-03 | Minhas pendências     | `/pendencias`                                                                                                | `EDITOR`, `APROVADOR`, `GERENTE` |                                                ✅                                                 |
| T-04 | Lista de NCs          | `/nc`                                                                                                        | Todos com papel de negócio       |                                                ✅                                                 |
| T-05 | Nova NC               | `/nc/nova`                                                                                                   | `EDITOR`, `GERENTE`              |                                                ✅                                                 |
| T-06 | Detalhe da NC         | `/nc/:id`                                                                                                    | Todos com papel de negócio       |                                                ✅                                                 |
| T-07 | Detalhe do item filho | `/classificacoes/:id`, `/contencoes/:id`, `/investigacoes/:id`, `/acoes-corretivas/:id`, `/verificacoes/:id` | Todos com papel de negócio       |                    ✅ (a Investigação, uma etapa por tela, decisão (i) da B2)                     |
| T-08 | Relatórios            | `/relatorios`                                                                                                | `GERENTE`                        |                                          ✅ (a desenhar)                                          |
| T-09 | Usuários              | `/admin/usuarios`                                                                                            | `ADMIN`                          |                                  ✅ lista + painel (decisão (l))                                  |
| T-10 | Detalhe do usuário    | `/admin/usuarios/:id`                                                                                        | `ADMIN`                          |                                 ✅ o painel da T-09 (decisão (l))                                 |
| T-11 | Novo usuário          | `/admin/usuarios/novo`                                                                                       | `ADMIN`                          |                                 ✅ o painel da T-09 (decisão (l))                                 |
| T-12 | Setores               | `/admin/setores`                                                                                             | `ADMIN`                          |                           ✅ lista + painel, como a T-09 (decisão (m))                            |
| T-13 | Eu                    | `/eu`                                                                                                        | Todos                            | ✅ no celular, a aba Eu; no computador, **Minha conta**, aberta pelo menu da pessoa (decisão (l)) |

"Papel de negócio" = `VISUALIZADOR`, `EDITOR`, `APROVADOR` ou `GERENTE`.
Um `ADMIN` só com esse papel não vê NCs (PRD §8).

As rotas dos filhos seguem as rotas da API. O filho mostra no topo um
caminho de volta para a NC (`NC-2026-0042 › Investigação IV-2026-0007`).
Prefixos reais dos códigos: `NC`, `CL` (Classificação), `CT` (Contenção),
`IV` (Investigação), `AC` (Ação Corretiva), `VE` (Verificação).

### 2.1 Menu principal

Aparecem só os itens que o papel permite. No celular, eles se dividem
entre a barra flutuante (Pendências, NCs, Eu, com a **lupa** da busca ao lado; decisão (n)) e a tela **Eu** (T-13:
Tela inicial, a Gestão para quem tem o papel e as duas saídas;
`ui-ux.md` §6.1). No computador, os destinos ficam na **doca** flutuante
embaixo, com o **Buscar** em primeiro (Ctrl K), e Tela inicial e as
saídas ficam no **menu da pessoa**, que abre do fim da doca:

| Item                       | Papéis                                        | Detalhe                                                                                                                                                                                                                                                                                            |
| -------------------------- | --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Minhas pendências          | `EDITOR`, `APROVADOR`, `GERENTE`              | Com contador de itens                                                                                                                                                                                                                                                                              |
| Não Conformidades          | Papéis de negócio                             |                                                                                                                                                                                                                                                                                                    |
| Relatórios                 | `GERENTE`                                     |                                                                                                                                                                                                                                                                                                    |
| Administração              | `ADMIN`                                       | Usuários, Setores                                                                                                                                                                                                                                                                                  |
| Tela inicial               | Quem acessa mais de uma tela inicial possível | Preferência (§3)                                                                                                                                                                                                                                                                                   |
| Atalhos de teclado         | Todos (só no computador)                      | Abre a janela dos atalhos (o ?), onde fica o interruptor dos atalhos de uma tecla (`ui-ux.md` §6.1, WCAG 2.1.4); a escolha fica no navegador                                                                                                                                                       |
| Sair                       | Todos                                         |                                                                                                                                                                                                                                                                                                    |
| Minha conta                | Todos                                         | No computador, abre a T-13: a foto, o apelido (RN-52), a Tela inicial, o Tema (Sistema · Claro · Escuro, guardado no aparelho; 2026-11-03), a sessão (decisão (l)). (A **luz da NC**, parada ou em movimento, da decisão (s), saiu com a (u): a NC ficou sem luz, e a luz da T-03 é sempre parada) |
| Sair de todos os aparelhos | Todos                                         | No menu da pessoa, embaixo do Sair: encerra as sessões abertas em outros computadores (`POST /auth/sair-de-todos`, pronto desde a A4; Matthew, 2026-10-21)                                                                                                                                         |

---

## 3. Tela inicial por papel

Papéis se somam, então a pessoa pode ter vários. **Por padrão**, vale o
**primeiro** da lista que ela tiver:

| Ordem | Papel                          | Tela inicial padrão    | Por quê                                                                  |
| ----- | ------------------------------ | ---------------------- | ------------------------------------------------------------------------ |
| 1     | `EDITOR` ou `APROVADOR`        | T-03 Minhas pendências | Quem executa ou aprova precisa ver primeiro o que está esperando por ele |
| 2     | `GERENTE` (sem os anteriores)  | T-08 Relatórios        | Visão geral do processo                                                  |
| 3     | `VISUALIZADOR`                 | T-04 Lista de NCs      | Só leitura                                                               |
| 4     | `ADMIN` (sem papel de negócio) | T-09 Usuários          | Única área que ele acessa                                                |

**A pessoa pode trocar** (F1): no menu, **Tela inicial** lista as telas
que os papéis dela permitem, e a escolha fica salva na conta (vale em
qualquer computador ou celular). Exemplo: o gestor da qualidade
(`EDITOR` + `APROVADOR` + `GERENTE`) começa em Minhas pendências e pode
preferir Relatórios.

Se a pessoa perder o papel que dá acesso à tela escolhida (RN-43), volta
para o padrão.

---

## 4. Etapa da NC (RF-16)

A etapa é o "em que pé está" mostrado na lista e no detalhe. É
**calculada** a partir da NC e dos filhos, nunca armazenada. Vale a
**primeira** regra verdadeira, de cima para baixo:

| #   | Condição                                                                                              | Etapa exibida                                                                                                                                                                        |
| --- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | NC em `RASCUNHO`                                                                                      | Rascunho                                                                                                                                                                             |
| 2   | NC `CANCELADA`                                                                                        | **A etapa onde ela parou**: a primeira das regras 4 a 7, como se estivesse aberta (Matthew, 2026-11-03: o badge de estado já diz que foi cancelada; a etapa diz até onde ela chegou) |
| 3   | NC `EM_APROVACAO`                                                                                     | Aguardando aprovação do fechamento                                                                                                                                                   |
| 4   | NC `ABERTA`, sem Classificação `FECHADA`                                                              | Aguardando classificação                                                                                                                                                             |
| 5   | NC `ABERTA`, sem Investigação `FECHADA`, ou com alguma Investigação não cancelada ainda não `FECHADA` | Em investigação                                                                                                                                                                      |
| 6   | NC `ABERTA`, com Contenção pendente                                                                   | Aguardando contenção                                                                                                                                                                 |
| 7   | NC `ABERTA`, **filhos** atendidos (regras 4–6 não se aplicam)                                         | Pronta para fechamento                                                                                                                                                               |
| 8   | NC `FECHADA`, com Ação Corretiva não cancelada ainda não executada                                    | Fechada · ação em execução                                                                                                                                                           |
| 9   | NC `FECHADA`, com Verificação em aberto                                                               | Fechada · em verificação                                                                                                                                                             |
| 10  | NC `FECHADA`, nada pendente                                                                           | Concluída                                                                                                                                                                            |

As regras 4 a 7 seguem a ordem da guarda de fechamento (RN-21), então a
etapa sempre aponta **o próximo requisito que falta** nos filhos.

O plano de ação acontece **dentro** da investigação (RN-24, PRD Q17):
enquanto algum plano estiver por aprovar, a investigação não é enviada,
e a etapa continua _Em investigação_. Por isso não há uma etapa própria
para o plano.

A etapa olha **só os filhos**. Os requisitos do **próprio envio** —
riscos revisados, mudanças no SGQ e aprovador da NC definido — são
preenchidos pelo colaborador **depois** que a NC chega a _Pronta para
fechamento_ (J6). Se entrassem na etapa, a NC nunca chegaria a "Pronta"
sem alguém antes preencher esses campos, e ninguém seria avisado para
preenchê-los.

As regras 8 a 10 resolvem a preocupação da Q1 do PRD: uma NC fechada com
ação ainda em curso **não aparece como "Concluída"**. O auditor vê a
diferença.

**Indicadores paralelos** (aparecem junto da etapa, não no lugar dela):

- **Contenção em andamento** — há Contenção `ABERTA` ou `EM_APROVACAO`,
  em qualquer etapa. Contenção corre em paralelo (RN-19).
- **Prazo vencido** — alguma Ação Corretiva ou Verificação da NC passou
  do prazo.
- **Reaberta** — a NC já foi reaberta alguma vez.

---

## 5. Jornadas

Cada jornada é um caminho real, do começo ao fim. Juntas, cobrem todos os
requisitos do MVP (gate G0 do `arquitetura.md` §11).

### J1 — Registrar uma NC (colaborador, pode ser no celular) · RF-01, RF-02, RF-18

1. Menu → Não Conformidades → **Nova NC** (T-05).
2. Preenche título, descrição, requisito violado, processo afetado,
   setor, data de detecção, origem e, se houver, cliente. Opcional:
   escolhe colaboradores e anexa fotos.
3. **Salvar rascunho** a qualquer momento: a NC existe, sem código.
   Aparece nas pendências do autor como "Continuar rascunho".
4. **Publicar**: valida os campos obrigatórios; a NC ganha código
   (`NC-2026-0042`) e vai para `ABERTA` · etapa _Aguardando classificação_.
5. Cai no detalhe da NC (T-06).

### J2 — Triagem e classificação (QA) · RF-03, RF-10

1. A NC nova aparece nas pendências de **todo** `APROVADOR`/`GERENTE`
   como **"Triagem: NC sem aprovador"** (F5).
2. QA abre a NC → painel de atribuições → **Definir aprovador** (a si
   mesmo ou a outro QA). A pendência de triagem some para os outros.
   **Todo filho criado a partir daqui nasce com esse aprovador** (RN-46),
   que pode ser trocado item a item.
3. Seção Classificação → **Nova classificação** (só `APROVADOR`/`GERENTE`,
   RN-20) → escolhe Maior/Menor e escreve a justificativa. A
   classificação **não tem portão** nem aprovador (PRD Q22): classificar já
   é o julgamento da qualidade.
4. **Publicar** → **Concluir classificação**: ela fecha direto, como a
   Verificação (`ui-ux.md` §7.9). Antes da Q22, era Publicar → Submeter, e o
   próprio autor aprovava (RN-27/28, que saíram com a Q22).
5. Etapa da NC → _Em investigação_.

Se um filho for criado **antes** de a NC ter aprovador, ele nasce sem
aprovador e aparece na triagem até alguém definir (RN-46).

### J3 — Contenção (colaborador) · RF-04

1. Na NC → seção Contenção → **Nova contenção** → descreve a ação
   imediata.
2. Publica. Depois de executar, volta e preenche **data de execução** e
   **disposição** (Aceito / Corrigido / Anulado / Em análise).
3. **Submeter**: se faltar data ou disposição, o botão fica desabilitado
   com a lista do que falta (princípio 3).
4. Aprovador aprova → Contenção `FECHADA`. Se não funcionou: cria-se uma
   **nova** contenção, não se reabre a anterior (RN-42).

### J4 — Investigação A3 SPS (colaborador, computador ou celular) · RF-05

1. Na NC → seção Investigação → **Nova investigação** → descreve o
   **real problema**.
2. Publica. O trabalho acontece ao longo de dias, com a investigação em
   `ABERTA` (editável, RN-07b).
3. O formulário é **uma página com uma seção por etapa do A3** (F2):
   _Percepção inicial → Descrição → Real problema → Ishikawa → Causa
   direta → 5 Porquês → Causa raiz → Contramedidas → Check de
   efetividade_. Um índice lateral mostra quais etapas já estão
   preenchidas e leva direto a qualquer uma, porque a investigação é
   trabalhada ao longo de dias e fora de ordem. O _Check de efetividade_ não
   se preenche: resume as instruções de verificação de cada contramedida
   e, depois, a Verificação de cada uma (`ui-ux.md` §7.5).
4. **Hipóteses**: lista dentro da investigação. Cada uma tem descrição,
   número no Ishikawa (a causa numerada no diagrama), **como verificar**
   (o teste que confirma ou descarta a hipótese) e classificação (causa
   direta / fator contribuinte / sem relação), que é o resultado do
   teste. Pode ficar incompleta até a submissão. **A causa direta vem da
   hipótese marcada como causa direta**: a etapa traz a resposta para a
   pessoa confirmar ou ajustar a redação (PRD Q26).
5. **Contramedidas**: as ações corretivas nascem aqui, com a
   investigação ainda aberta, e têm os planos aprovados antes do envio
   (J5, passos 1 a 3). A investigação também pode concluir sem nenhuma
   ação (PRD Q17).
6. **Submeter**: exige método, conteúdo do A3, causa direta, causa raiz,
   todas as hipóteses completas (com o como verificar), **ao menos uma
   hipótese marcada como causa direta** e os planos de todas as ações
   ligadas a ela aprovados (RN-24, PRD Q26). Antes disso, o botão mostra a lista do que
   falta (ex.: "❌ Plano da AC-2026-0003 ainda não aprovado"). Aprovador
   aprova → a etapa da NC avança (§4).

### J5 — Ação Corretiva: plano, execução, verificação (colaborador + QA) · RF-06, RF-07

1. Na página da **Investigação**, já publicada e ainda aberta → **Nova
   ação corretiva**, já vinculada a ela. Pela página da NC também dá,
   mas a pessoa **escolhe a investigação** (só as desta NC abertas). O
   vínculo é obrigatório desde a criação e não se apaga
   (RN-49): é ele que garante que a investigação confira o plano, e que
   permite reabrir a investigação certa se a verificação der "não
   eficaz" (B10 do Esquema Backend).
2. Preenche o **plano**: descrição, prazo e instruções de verificação
   (como o QA vai checar a eficácia depois).
3. Publica → **Submeter plano** → aprovador aprova → a ação volta para
   `ABERTA`, agora com o selo **"Plano aprovado"**. Com todos os planos
   aprovados, a investigação pode ser enviada (J4); a NC segue para o
   fechamento (J6) sem esperar a execução.
4. O colaborador executa no mundo real e depois registra **data de
   execução** e **evidência** (texto + anexos).
5. **Finalizar execução**: pede "em quantos dias verificar?" → a ação
   fecha, **sem nova aprovação**, e a **Verificação nasce sozinha**, com
   prazo e instruções copiadas do plano, atribuída ao aprovador da ação.
6. A Verificação aparece nas pendências do QA como **"Verificar até
   dd/mm"** (J7).

### J6 — Fechar a NC · RF-08, RF-14

1. Quando a etapa chega a _Pronta para fechamento_ (filhos atendidos),
   os colaboradores da NC recebem a pendência **"Submeter para
   fechamento"**.
2. O colaborador preenche **riscos revisados** e **mudanças no SGQ**
   (ISO 10.2.1 e/f).
3. O botão **Submeter para fechamento** só habilita com **tudo**
   atendido — filhos e envio. Antes disso, aparece desabilitado com a
   **lista do que falta**, por exemplo:
    - ✅ Classificação aprovada
    - ❌ Investigação IV-2026-0007 ainda não aprovada
    - ❌ Riscos revisados não preenchido
    - ✅ Aprovador da NC definido
4. Submete → o aprovador da NC aprova → NC `FECHADA` · etapa _Fechada ·
   ação em execução_ (ou _em verificação_, ou _Concluída_, conforme os
   filhos).

### J7 — Verificação de eficácia (QA) · RF-07

1. Pendência **"Verificar até dd/mm"** → abre a Verificação.
2. Lê as instruções copiadas do plano, faz a checagem e preenche
   **resultado**, **conclusão** e **data da verificação**.
3. **Concluir**. Antes de confirmar, a tela explica o que vai acontecer:
    - _Eficaz_ → nada mais.
    - _Parcialmente eficaz_ → "A ação não é criada sozinha: os
      responsáveis recebem a pendência para criar outra ação em até 7
      dias, pelo botão "Criar outra ação"." (desde 2026-12-05: a
      pendência "Parcialmente eficaz" e o aviso na página da verificação,
      `docs/specs/acao-seguinte.md`)
    - _Não eficaz_ → "A investigação e a NC serão reabertas" (só as que
      estiverem fechadas).
4. Confirmação obrigatória, porque a ação dispara efeitos automáticos.

### J8 — Aprovar ou reprovar (aprovador, pode ser no celular) · RN-04, RN-16

1. Pendência **"Aprovar"** → abre o item.
2. **Aprovar**, ou **Reprovar** com motivo obrigatório.
3. Reprovado → o item volta para `ABERTO`, e os colaboradores veem a
   pendência **"Corrigir: reprovado por Fulana — motivo…"**.

### J9 — Reabrir uma NC (QA) · RN-05, RN-17

NC `FECHADA` → **Reabrir** → motivo obrigatório → NC volta para
`ABERTA`, com o indicador _Reaberta_. Qualquer `APROVADOR` pode, sem
precisar estar atribuído.

### J10 — Conversar no item (qualquer papel com escrita) · RF-11

1. Na NC, o **feed** mostra os eventos do sistema dela e de todos os
   filhos (publicado, aprovado, reprovado, reaberto...) e os comentários,
   em ordem cronológica. **Só se comenta na NC** (PRD Q25): o filho tem o
   atalho "Atividade deste item", que abre o feed da NC filtrado por ele,
   sem sair do filho (no celular, uma folha); o "×" do filtro mostra o feed
   inteiro, o mesmo da página da NC.
2. Comentar; `@` sugere pessoas e `#` sugere itens com código.
3. A pessoa mencionada recebe a pendência **"Você foi mencionado em
   NC-2026-0042"**, que some ao abrir o item. No celular, a NC abre
   direto na aba Feed (`ui-ux.md` §7.3).

### J11 — Administrar usuários e setores (TI) · RF-13, RF-15, RF-20

1. **Novo usuário** (T-11): nome, e-mail, setor, papéis → o sistema gera
   o **link de convite** (válido por 72 h), que o ADMIN envia à pessoa
   por fora (sem e-mail no MVP).
2. A pessoa abre o link → **Definir senha** (T-02) → login.
3. **Inativar** ou **revogar papel** (T-10): se a pessoa for aprovadora
   de itens abertos, o sistema recusa e lista os itens; um `GERENTE`
   reatribui e o ADMIN tenta de novo (RN-43).
4. **Setores** (T-12): criar, renomear, desativar e reativar (RN-44).

### J12 — Acompanhar o processo (gestor) · RF-19

Relatórios (T-08) → os quatro relatórios da RF-19. Cada número leva à
lista de NCs já filtrada (ex.: clicar em "3 atrasadas" abre a lista
dessas três).

---

## 6. Telas em detalhe

### T-03 Minhas pendências (RF-17)

A tela de chegada (decisão (j) da B2, `ui-ux.md` §7.1): a saudação com o
primeiro nome, o cartão **O mais urgente** (a primeira pendência da ordem,
um atalho: o item continua no grupo dele) e o **Para você hoje**, uma
gaveta por grupo, ordenada por urgência (vencidos primeiro). Cada linha
tem: código, título da NC (ou o motivo, no Corrigir), prazo (se houver) e
um link direto para o item. No computador, ao lado, **Suas NCs** (a visão
Minhas da T-04, com a etapa). As gavetas dependem dos papéis da pessoa
(a tabela abaixo): quem só tem `EDITOR` nunca vê Aprovar nem Triagem, e a
linha **"em dia"** lista só os tipos que podem chegar a ela.

| Tipo de pendência            | Quem vê                                                                                                  | Some quando                |
| ---------------------------- | -------------------------------------------------------------------------------------------------------- | -------------------------- |
| **Aprovar**                  | O aprovador de itens `EM_APROVACAO`                                                                      | Aprovar ou reprovar        |
| **Corrigir (reprovado)**     | Colaboradores de item reprovado                                                                          | O item é submetido de novo |
| **Continuar rascunho**       | Colaboradores de itens em `RASCUNHO`                                                                     | Publicar ou excluir        |
| **Triagem: sem aprovador**   | Todo `APROVADOR`/`GERENTE` (F5) — NCs publicadas sem aprovador e filhos publicados sem aprovador (RN-46) | Alguém define o aprovador  |
| **Executar ação**            | Colaboradores de AC com plano aprovado                                                                   | Finalizar a execução       |
| **Verificar**                | Colaboradores de Verificação `ABERTA`                                                                    | Concluir                   |
| **Submeter para fechamento** | Colaboradores de NC _Pronta para fechamento_                                                             | Submeter                   |
| **Você foi mencionado**      | O mencionado                                                                                             | Abrir o item               |

**Destaques de prazo:** vencido em vermelho; vencendo em até **7 dias**
em amarelo (F3). "Nunca só cor": o destaque também leva texto
("Vencido há 2 dias", "Vence em 5 dias").

**O aviso do apelido** (RN-52): a resposta do ADMIN aparece uma vez no topo
("O Rui aprovou o seu apelido", com ✕), fora das gavetas e da contagem. O
mesmo aviso aparece no topo da tela Eu (T-13), para quem chega por lá; o ✕
de qualquer uma das duas o tira das duas.

**Vazio, em dois casos:** **em dia** ("Você está em dia") e **primeiro
dia** ("Aqui aparece o que espera por você", com os tipos explicados), os
dois com o atalho para a lista de NCs.

### T-04 Lista de NCs

- Colunas: código, título, estado, etapa + indicadores, setor, **com quem**
  (os responsáveis, revisão de 2026-10-26), data de detecção; origem e
  classificação nos filtros.
- Visões: Todas · Minhas · Vencidas (abas no computador, controle
  segmentado no celular; decisão (f) da B2, `ui-ux.md` §7.2).
- Filtros: estado, origem, classificação, período, **etapa**, setor,
  "com prazo vencido". Etapa, setor e prazo vencido são novos na API (L5);
  "só as minhas" já existe (o `minhas` do `nc.schema.ts`) e virou a visão
  Minhas. Agrupar por etapa, opcional, só no computador.
- Busca por código ou por palavra no título.
- Botão **Nova NC** para `EDITOR`/`GERENTE` (no celular, no topo da tela, no lugar do ＋ flutuante; decisão (n) da B2).
- No celular, vira uma lista de linhas ricas (código, título, estado,
  etapa e setor), com os filtros em pílulas que abrem uma folha.

### T-05 Nova NC

Formulário único com os campos da NC, **colaboradores** (Q10 do PRD) e
**anexos**. Dois botões: **Salvar rascunho** e **Publicar**. Sair com
alterações não salvas pede confirmação.

### T-06 Detalhe da NC (a página central)

De cima para baixo:

1. **Cabeçalho**: código, título, estado, etapa + indicadores.
2. **Barra de ações** (§7).
3. **Dados da NC**: editáveis inline enquanto `RASCUNHO`/`ABERTA` para
   colaboradores; só leitura para o resto.
4. **Checklist de fechamento**: os requisitos da RN-21 (filhos) e do
   envio (riscos revisados, mudanças no SGQ, aprovador da NC), cada um
   com ✅/❌ e link para o que resolve. Visível enquanto a NC estiver
   `ABERTA`.
5. **Filhos**, num cartão só ("Itens da NC"), na ordem do processo:
   Classificação · Contenção · Investigação · Ação Corretiva ·
   Verificação, agrupados por tipo (os grupos abrem e fecham) ou numa
   lista plana, em lista ou cartões, ordenados por estado ou criação
   (`ui-ux.md` §7.3, decisão (g) da B2). Cada item mostra o código, o
   estado, o responsável e o prazo; o "+ Nova" aparece quando o papel e a
   regra permitem (a Ação Corretiva só com uma investigação aberta,
   RN-49). As Verificações aparecem, mas **não têm "Nova"**, porque nascem
   sozinhas.
6. **Painel de atribuições**: colaboradores e aprovador, com
   adicionar/remover/definir conforme RN-18. Só em `RASCUNHO` e
   `ABERTO`; em `EM_APROVACAO`, só o `GERENTE` troca o aprovador (RN-47).
   Nos outros estados, o painel é só leitura.
7. **Anexos**.
8. **Feed** (J10): no celular, a aba Feed; no computador, um painel à
   direita aberto pelo botão Atividade, que empurra a página e recolhe a
   coluna lateral numa faixa de resumo (`ui-ux.md` §7.3).

Os dados também mostram a **classificação vigente** (a última aprovada,
PRD Q19), e o envio para fechamento vem **depois** dos filhos.

No celular, as mesmas partes em quatro abas, Resumo · Detalhes · Itens ·
Feed, com o cabeçalho na capa plana da NC, a mesma dos filhos, sem luz (decisão (u), `ui-ux.md` §7.3).

### T-07 Detalhe do item filho

A mesma estrutura para os cinco tipos: cabeçalho (com o caminho de volta
para a NC) → barra de ações → formulário do tipo → atribuições → anexos
→ o atalho "Atividade deste item" (o feed é só da NC, PRD Q25). No
celular, tudo empilhado numa página só, sem abas (decisão (h) da B2,
`ui-ux.md` §7.4). O que muda é o formulário:

| Tipo           | Campos                                                                                             | Particularidade na tela                                                                                                                                                                                                         |
| -------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Classificação  | Valor (Maior/Menor), justificativa                                                                 | Formulário curto                                                                                                                                                                                                                |
| Contenção      | Descrição, data de execução, disposição                                                            | —                                                                                                                                                                                                                               |
| Investigação   | Real problema, método (A3 SPS), conteúdo do A3, causa direta, causa raiz, **hipóteses**            | Página com seções + índice lateral (J4) no computador; no celular, uma etapa por tela e, para o aprovador, uma página corrida de leitura (decisão (i) da B2). Lista de ações corretivas vinculadas, com **Nova ação corretiva** |
| Ação Corretiva | **Plano:** descrição, prazo, instruções de verificação · **Execução:** data de execução, evidência | Dois blocos. O bloco Execução só fica editável depois do plano aprovado. Selo "Plano aprovado"                                                                                                                                  |
| Verificação    | Instruções (só leitura), prazo, resultado, conclusão, data da verificação                          | Confirmação do efeito automático antes de concluir (J7)                                                                                                                                                                         |

### T-08 Relatórios

Os quatro relatórios da RF-19, todos com o mesmo período, escolhido na
**régua** do topo, com os atalhos embaixo (decisão (k) da B2, revista na (u); `ui-ux.md` §7.12). Antes deles, o
**"O que mudou"** no período, em até 3 frases, e cada relatório compara com o
período anterior. Os números e o ↗ de cada relatório levam à lista de NCs
filtrada. **A decidir na C7:** a T-08 é a tela inicial do `GERENTE` (§3),
mas no celular ela abre pela tela Eu; ou o gerente ganha a T-08 na barra do
celular, ou começa nas Pendências lá.

### T-09 a T-12 Administração

- **T-09 Usuários, T-10 e T-11 numa tela só** (decisão (l) da B2, `ui-ux.md`
  §7.13): no computador, a **lista** à esquerda e o **painel** à direita, que
  mostra a pessoa escolhida (T-10) ou o Novo usuário (T-11) e, depois de
  criar, o convite. Os endereços continuam e só abrem o painel certo. No
  celular, lista → a pessoa → o Novo usuário → o convite, em telas.
  Trocar de pessoa com edição não salva pergunta antes; sair do convite sem
  copiar o link, também.
- **A recusa da RN-43** é uma lista do que fazer: os itens com o **Trocar
  aprovador** (para quem é gerente) e o andamento "0 de 3".
- **Os pedidos de apelido** (RN-52) aparecem no topo da lista ("2 pedidos de
  apelido") e no painel da pessoa (Aprovar, Recusar); o **Mais** tem
  "Remover a foto" (RN-53) e "Inativar".
- **T-12 Setores** (decisão (m)): lista + painel, como a T-09. As abas Ativos/Desativados; o painel do setor com os **Dados** (o nome), as **Pessoas** (as ativas com o Ver pessoa, que abre a T-09 com ela escolhida; as inativas à parte) e o **Desativar o setor**, que avisa antes quantas pessoas ativas impedem. A recusa da RN-44 é uma lista do que fazer no topo do painel, como a da RN-43. O Novo setor abre o painel vazio; no setor desativado, o Reativar no lugar do Desativar.

---

## 7. Ações por estado (a barra de ações)

A barra mostra só o que faz sentido **no estado atual**, filtrado pelo
papel e pela atribuição da pessoa (princípio 3).

| Estado         | Ação                 | Quem                              | Tipos                                                                   |
| -------------- | -------------------- | --------------------------------- | ----------------------------------------------------------------------- |
| `RASCUNHO`     | Salvar               | Colaborador                       | Todos (exceto Verificação, que nunca é rascunho)                        |
|                | Publicar             | Colaborador                       | Todos                                                                   |
|                | Excluir rascunho     | Colaborador                       | Todos                                                                   |
| `ABERTO`       | Salvar               | Colaborador                       | Todos                                                                   |
|                | Submeter             | Colaborador                       | NC ("Submeter para fechamento"), Classificação, Contenção, Investigação |
|                | Submeter plano       | Colaborador                       | Ação Corretiva, antes do plano aprovado                                 |
|                | Finalizar execução   | Colaborador                       | Ação Corretiva, depois do plano aprovado                                |
|                | Concluir             | Colaborador com papel `APROVADOR` | Verificação                                                             |
|                | Cancelar             | Aprovador do item ou `GERENTE`    | Todos, **exceto Classificação**                                         |
| `EM_APROVACAO` | Aprovar · Reprovar   | **O** aprovador                   | Todos com portão                                                        |
|                | Retirar da aprovação | Colaborador (RN-48)               | Todos com portão                                                        |
|                | Cancelar             | Aprovador do item ou `GERENTE`    | Todos, exceto Classificação                                             |
| `FECHADO`      | Reabrir              | Qualquer `APROVADOR`              | **Só NC** (RN-42)                                                       |
| `CANCELADO`    | —                    | —                                 | —                                                                       |

**Rascunho não se cancela** (RN-06): para desistir de um rascunho,
exclui-se. Por isso Cancelar só aparece em `ABERTO` e `EM_APROVACAO`.

**Submeter** de qualquer tipo exige o **aprovador definido** (RN-13),
além dos campos obrigatórios; quando falta, ele entra na lista do botão
bloqueado.

Comentar vale em qualquer estado, **só na NC** (PRD Q25). Anexar vale enquanto o item estiver
editável (`RASCUNHO`/`ABERTO`); anexos de item fechado não são removidos
(RN-45).

**Exceção da Classificação:** nela, salvar, publicar, submeter e excluir
rascunho exigem papel `APROVADOR` ou `GERENTE`, não `EDITOR` (RN-20).

---

## 8. Estados de tela (valem para toda tela)

Base do gate G4. O documento de UI/UX define a aparência; aqui fica o
comportamento:

| Situação                               | Comportamento                                                                                           |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| **Carregando**                         | Esqueleto da tela (cinza, pulsando; `ui-ux.md` §5.2), sem piscar conteúdo antigo                        |
| **Vazio**                              | Frase explicando o vazio + a ação que resolve, se houver ("Nenhuma NC ainda. **Registrar a primeira**") |
| **Erro de rede/servidor**              | Mensagem + **Tentar de novo**. Formulários **não perdem** o que foi digitado                            |
| **Erro de validação**                  | Mensagem ao lado de cada campo, como o backend devolveu                                                 |
| **Sem permissão** (URL digitada à mão) | "Você não tem acesso a esta página" + link para a tela inicial                                          |
| **Não encontrado**                     | "Este item não existe ou foi excluído" (rascunho excluído) + link para a lista                          |
| **Sessão expirada**                    | Volta para o login e, depois de entrar, retorna para onde a pessoa estava                               |

**Onde cada erro aparece** (pedido de Matthew, 2026-10-28, B3): a **tela inteira**, no lugar do conteúdo e com a casca de pé (a doca, a barra), só quando **não há tela para mostrar**: não deu para abrir (rede ou 5xx ao carregar), não encontrado (404), sem permissão (403) e o erro inesperado do próprio app. Esses quatro ganham a **ilustração** (a decisão (q) da B3, arte em ASCII, a escolher). O resto aparece **no lugar**, sem tirar a pessoa do que estava fazendo: a validação (400) no campo; a falha ao salvar ou enviar num aviso no formulário, com **Tentar de novo** e nada perdido; o conflito (409: alguém mexeu antes, ou falta algo para enviar) no diálogo ou na lista do que falta; o excesso de tentativas do login (429) na própria T-01; a sessão expirada (401) na volta ao login; a falta de rede numa faixa no topo, enquanto durar; o convite vencido na T-02.

---

## 9. Lacunas encontradas no backend

O fluxo acima precisa de coisas que a API ainda não tem. Isto alimenta o
TRD e o Plano de Implementação:

| #   | Lacuna                                                                                                                                                                                                                                                                                                                                                                   | Usada em                                  |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------- |
| L1  | **Hipóteses não têm rota**: o repository existe, mas nada as cria, edita ou exclui pela API                                                                                                                                                                                                                                                                              | J4, T-07 Investigação                     |
| L13 | **A hipótese não tem o como verificar**: a `Hipotese` só tem descrição, número do Ishikawa e classificação (`prisma/schema.prisma:347-354`); o campo novo (`comoVerificar`) entra na C2, na mesma migration das rotas da L1. Junto, o envio da investigação passa a exigir o campo em toda hipótese e ao menos uma hipótese de causa direta (PRD Q26, decisão (i) da B2) | J4, T-07 Investigação                     |
| L2  | **Etapa calculada** (§4) não existe                                                                                                                                                                                                                                                                                                                                      | T-04, T-06                                |
| L3  | **"Plano aprovado"** não é distinguível pelo estado: a AC volta para `ABERTO` tanto antes de submeter quanto depois de aprovada. Precisa de um sinal explícito (o `Aprovacao` existe; falta expor)                                                                                                                                                                       | §7, J5, etapa 8                           |
| L4  | **Pendências** (T-03): nenhuma consulta junta tudo isso hoje                                                                                                                                                                                                                                                                                                             | T-03                                      |
| L5  | **Filtros novos na lista**: etapa, setor, prazo vencido, "sem aprovador"                                                                                                                                                                                                                                                                                                 | T-04, triagem                             |
| L6  | **Checklist de fechamento**: a guarda da RN-21 só responde com erro; a tela precisa perguntar _o que falta_ sem tentar submeter                                                                                                                                                                                                                                          | T-06, J6                                  |
| L7  | **Último motivo de reprovação** exposto no item                                                                                                                                                                                                                                                                                                                          | J8, pendência "Corrigir"                  |
| L8  | Tudo o que o PRD já listou: Feed, anexos, usuários, setores, relatórios, NC com colaboradores na criação                                                                                                                                                                                                                                                                 | —                                         |
| L9  | **Preferência de tela inicial** salva por usuário                                                                                                                                                                                                                                                                                                                        | §3, menu                                  |
| L11 | **Foto da pessoa**: o `Usuario` não tem foto (`prisma/schema.prisma`); os avatares são as iniciais, geradas pelo nome. A foto pede envio, armazenamento e o cuidado da LGPD (escopo novo, sem fase; achado na decisão (g) da B2)                                                                                                                                         | T-06, T-09, T-10                          |
| L12 | **Resposta em fio no feed**: o "Responder" num comentário pede que o comentário saiba quem é o pai (uma coluna a mais na tabela de comentários, que nasce na C4); e o filtro Tudo · Comentários · Histórico do painel (decisão (g) da B2)                                                                                                                                | T-06, J10                                 |
| L10 | **Total e contagens na lista**: a paginação devolve só a página e o cursor (`paginacao-cursor.ts`); a frase de estado ("38 abertas"), o "Mostrando 6 de 38", o "Ver 20 NCs" da folha e as contagens por etapa precisam de um total (decisão (f) da B2, 2026-10-23)                                                                                                       | T-04, a frase de estado (`ui-ux.md` §6.2) |

---

## 10. Decisões tomadas

Com Matthew, em 2026-09-24.

| #      | Pergunta                                 | Decisão                                                                                                 |
| ------ | ---------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| —      | Tela inicial                             | Depende do papel → §3                                                                                   |
| —      | Organização da NC e dos filhos           | NC como página central + página própria por filho → §1                                                  |
| —      | Botão bloqueado                          | Some se falta papel ou atribuição; desabilitado com a lista do que falta se a pessoa pode resolver → §1 |
| —      | Aparelhos                                | Computador primeiro; celular para registrar, anexar, pendências, aprovar, comentar → §1                 |
| **F1** | Quem tem vários papéis cai em qual tela? | **A pessoa escolhe**, com o padrão da §3                                                                |
| **F2** | Formulário da Investigação A3            | **Página com seções** e índice lateral → J4                                                             |
| **F3** | O que é "prazo vencendo"?                | **7 dias** antes do prazo → T-03                                                                        |
| **F4** | Publicar e submeter num clique só?       | **Não**, botões separados → §7                                                                          |
| **F5** | Quem vê a triagem de NC sem aprovador?   | **Todos os QAs** (`APROVADOR`/`GERENTE`); some quando alguém assume → T-03                              |

---

## Histórico

| Data       | Mudança                                                                                                                                                                                                                                                                                                       |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-09-24 | v1 — decisões de navegação e F1–F5                                                                                                                                                                                                                                                                            |
| 2026-09-24 | v1.1 — revisão cruzada: etapa "Pronta para fechamento" olha só os filhos; aprovador no checklist; herança do aprovador (RN-46); rascunho não se cancela; vínculo obrigatório da AC com investigação; prefixos reais dos códigos                                                                               |
| 2026-09-30 | v1.2 — atribuições só em `RASCUNHO`/`ABERTO` (RN-47); ação "Retirar da aprovação" (RN-48)                                                                                                                                                                                                                     |
| 2026-10-01 | v1.3 — planos de ação conferidos pela Investigação (PRD Q17): etapa "Em plano de ação" removida (10 etapas), J4 com as contramedidas, J5 com o vínculo desde a criação (RN-49), checklist da J6 sem os planos                                                                                                 |
| 2026-10-21 | v1.4 — o reativar setor (RN-44, pronto desde a A6) na J11 e na T-12                                                                                                                                                                                                                                           |
| 2026-10-21 | v1.5 — "Sair de todos os aparelhos" no menu (§2.1)                                                                                                                                                                                                                                                            |
| 2026-10-22 | v1.6 — a T-06 no celular em quatro abas (decisão (b) da B2, `ui-ux.md` §7.3); a menção abre na aba Feed (J10)                                                                                                                                                                                                 |
| 2026-10-22 | v1.7 — J4: o check de efetividade resume as contramedidas, e a hipótese aponta a causa numerada do Ishikawa                                                                                                                                                                                                   |
| 2026-10-22 | v1.8 — §2.1: no computador, a doca flutuante embaixo, com a busca e o menu da pessoa (decisão (e) da B2)                                                                                                                                                                                                      |
| 2026-10-23 | v1.9 — T-04: as visões separadas dos filtros, o agrupar opcional, a linha rica no celular (decisão (f) da B2); o "só as minhas" já existe na API; a lacuna L10, o total e as contagens na lista                                                                                                               |
| 2026-10-23 | v1.10 — T-06: os filhos num cartão só (agrupados ou não, lista ou cartões), o feed no painel Atividade no computador, a classificação vigente nos dados, o envio depois dos filhos (decisão (g) da B2); as lacunas L11 (a foto da pessoa) e L12 (a resposta em fio e o filtro do painel)                      |
| 2026-10-26 | v1.11 — O feed mora só na NC, com os eventos dos filhos, e só se comenta nela (§1, J10, T-07; PRD Q25); a T-07 no celular empilhada, sem abas (decisão (h) da B2)                                                                                                                                             |
| 2026-10-26 | v1.12 — A Investigação no celular (§1, princípio 4 revisto; mapa; J4; T-07): uma etapa por tela e, para o aprovador, a leitura corrida (decisão (i) da B2); a hipótese com o como verificar, a causa direta vinda da hipótese e o envio com ao menos uma hipótese de causa direta (J4, PRD Q26); a lacuna L13 |
| 2026-10-26 | v1.13 — J10: o atalho do filho abre o feed da NC sem sair dele (no celular, uma folha), e o × do filtro mostra o feed inteiro                                                                                                                                                                                 |
| 2026-10-26 | v1.14 — T-03: a tela de chegada (decisão (j) da B2): o cartão do mais urgente, as gavetas por grupo conforme os papéis, o "em dia", Suas NCs no computador e o vazio em dois casos                                                                                                                            |
| 2026-10-26 | v1.15 — §2.1: o "Atalhos de teclado" no menu da pessoa (o conjunto curto, `ui-ux.md` §6.1)                                                                                                                                                                                                                    |
| 2026-10-26 | v1.16 — T-08: a régua do período, o "O que mudou", a comparação com o período anterior e a pergunta da tela inicial do gerente no celular (decisão (k) da B2)                                                                                                                                                 |
| 2026-10-26 | v1.17 — T-09 a T-11 numa tela só (lista + painel), a recusa da RN-43 como lista do que fazer, os pedidos de apelido; T-13 também no computador (Minha conta); o aviso do apelido na T-03 (decisão (l) da B2)                                                                                                  |
| 2026-10-26 | v1.18 — T-04: a coluna Com quem (os responsáveis), na revisão do estilo                                                                                                                                                                                                                                       |
| 2026-10-27 | v1.19 — T-12 (decisão (m)): lista + painel como a T-09, com as pessoas do setor e a recusa da RN-44 como lista do que fazer                                                                                                                                                                                   |
| 2026-10-27 | v1.20 — §2.1 e T-04: a lupa da busca na barra do celular, no lugar do ＋; a Nova NC no topo da T-04 (decisão (n))                                                                                                                                                                                             |
| 2026-10-27 | v1.21 — revisão da fase B2: o Atalhos de teclado do menu abre a janela do ?, com o interruptor dentro (§2.1)                                                                                                                                                                                                  |
| 2026-10-28 | v1.22 — §8: onde cada erro aparece (a tela inteira só para não abrir, não encontrado, sem permissão e o erro inesperado; o resto no lugar)                                                                                                                                                                    |
| 2026-10-29 | v1.23 — T-06 na capa da NC (decisão (s)) e a luz da NC na Minha conta                                                                                                                                                                                                                                         |
| 2026-10-29 | v1.24 — §8: o Carregando em ASCII (decisão (t)), testado e desfeito no mesmo dia                                                                                                                                                                                                                              |
| 2026-10-30 | v1.25 — a decisão (u): a T-06 com a capa plana, sem luz; a luz da NC sai da Minha conta; a T-08 com os atalhos embaixo da régua                                                                                                                                                                               |
| 2026-11-03 | v1.26 — Minha conta (T-13) com o Tema: Sistema · Claro · Escuro, guardado no aparelho                                                                                                                                                                                                                         |
| 2026-11-03 | v1.27 — §4, regra 2: a NC cancelada mostra a etapa onde parou, não "Cancelada" (Matthew, na B4)                                                                                                                                                                                                               |
| 2026-11-03 | v1.28 — J2, passos 3 e 4: a Classificação sem portão, com o Concluir classificação (alinhado ao PRD Q22 e ao `ui-ux.md` §7.9, que já diziam isso; achado da revisão do protótipo da B4)                                                                                                                       |
| 2026-12-06 | v1.29 — T-03: o aviso do apelido também na tela Eu (C-6)                                                                                                                                                                                                                                                      |
