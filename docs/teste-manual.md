# Teste manual — a jornada crítica

A lista que se roda à mão antes de cada entrega (QH-10): a NC do registro ao
fechamento, pelas jornadas do `fluxo-app.md` §5, **como a entrega à Nortetel
as tem** (o que os documentos prometem e o código ainda não faz está marcado
_fora da entrega_). Cada fase roda a sua parte; a entrega roda a lista
inteira, no computador **e** no celular de verdade.

**Contas:** uma para cada papel (`EDITOR`, `APROVADOR`, `GERENTE`,
`VISUALIZADOR`, `ADMIN`). No ambiente local, as do
`testes/setup-usuarios-teste.sql` (`<papel>@teste.com`). Em produção, as
pessoas de verdade, criadas pelo convite (J11). Duas janelas abertas lado a
lado (uma anônima), uma conta em cada, para ver o que uma faz aparecer na
outra.

## 1. A jornada crítica

Marque ✓ ou ✗ em cada linha. Um ✗ vira um relato (§4) antes de seguir.

### J1 — Registrar a NC (EDITOR, no celular)

- [ ] **Nova NC** pela lista de NCs; preencher só o título e **Salvar
      rascunho**: a NC existe sem código e aparece nas Pendências do autor,
      em **Rascunhos**.
- [ ] Abrir o rascunho, completar os campos e **Publicar**: ganha o código
      `NC-AAAA-NNNN`, fica **Aberta** · _Aguardando classificação_.
- [ ] Anexar uma foto pela câmera (**Tirar foto**) e um PDF.

### J2 — Triagem e classificação (APROVADOR)

- [ ] A NC nova aparece nas Pendências do APROVADOR e do GERENTE em
      **Triagem**; não aparece para o EDITOR.
- [ ] **Definir aprovador** no painel de atribuições: a Triagem some. O EDITOR
      que criou a NC também vê o botão (Q23); um EDITOR de fora, não.
- [ ] **Nova classificação** (o EDITOR não vê o botão): Maior ou Menor e a
      justificativa → Publicar → **Concluir classificação…** (sem aprovação,
      Q22): **Fechada**. A etapa da NC muda.
- [ ] Quem é responsável pela NC tenta **Definir aprovador** com o próprio
      nome: a recusa diz para sair dos responsáveis antes (Q22). Quem **criou**
      a NC, mesmo fora dos responsáveis: a recusa diz que quem criou não aprova
      (RN-27).

### J3 — Contenção, com uma reprovação (EDITOR + APROVADOR)

- [ ] **Nova contenção**: descrição, data e disposição → Publicar → Enviar
      para aprovação. Aparece em **Aprovar** nas Pendências do aprovador.
- [ ] O aprovador **Reprova** com motivo. Nas Pendências do EDITOR, em
      **Corrigir**, aparece o motivo; na página, também.
- [ ] Corrigir, enviar de novo, aprovar: **Fechada**.

### J4 — Investigação A3 (EDITOR, no computador)

- [ ] **Nova investigação** pela NC → o real problema (20 caracteres ou
      mais) → Publicar.
- [ ] As seções da A3 na ordem; o índice muda de ○ para ◐ e ✓ conforme se
      preenche, e leva a cada seção.
- [ ] O Ishikawa: três causas em duas categorias; tirar a do meio não
      embaralha as outras; os números seguem a ordem das categorias.
- [ ] **Salvar**, recarregar: tudo voltou.
- [ ] **Hipóteses**: o "Adicionar" só habilita com a descrição, a causa
      do Ishikawa e o "como verificar". Criar duas; classificar só uma,
      como fator contribuinte; tentar enviar a investigação: recusa, com
      o código da que falta (`H2`) e "ao menos uma causa direta".
      Classificar uma como causa direta e a outra (ou apagar). _Fora da
      entrega: a causa direta da investigação vinda da hipótese._
- [ ] Com o celular: a mesma página empilhada, o índice em cima.

### J5 — Ação corretiva: plano, aprovação, execução (EDITOR + APROVADOR)

- [ ] Na investigação, **Nova ação corretiva** (em Contramedidas): o plano
      (o que será feito, prazo, como verificar) → Publicar → **Enviar o
      plano para aprovação**.
- [ ] Enviar a investigação antes da aprovação do plano: recusa, com o
      código da ação.
- [ ] O aprovador aprova o plano: a ação volta para **Aberta** com o selo
      **Plano aprovado**; o plano trava e a execução abre.
- [ ] Enviar a investigação e aprová-la.
- [ ] A ação aparece em **Executar** nas Pendências do EDITOR, com o prazo
      em palavras ("Vence em 3 dias", "Vencido há 2 dias" em vermelho).
- [ ] Preencher a execução → **Finalizar execução…** → os dias até a
      verificação → a ação fecha e a **Verificação** nasce.

### J6 — Fechar a NC (EDITOR + APROVADOR)

- [ ] Na NC, o **Checklist de fechamento** lista o que falta, com o link
      para cada pendência; o envio só passa com tudo ✓.
- [ ] Riscos revisados e mudanças no SGQ → Salvar → **Enviar para
      fechamento** → o aprovador aprova: **Fechada**.

### J7 — Verificação de eficácia (APROVADOR)

- [ ] A verificação aparece em **Verificar** nas Pendências de quem aprovou
      a ação.
- [ ] Resultado, conclusão e data → **Concluir verificação…**: o diálogo
      diz o efeito de cada resultado antes de confirmar.
- [ ] **Não eficaz**: a investigação e a NC voltam para **Aberta**.
      **Parcialmente eficaz**: nenhuma ação nasce; os responsáveis da ação
      e o gerente veem a pendência **Parcialmente eficaz** (vence em 7
      dias), e a página da verificação mostra **Criar outra ação**.
- [ ] **Criar outra ação** (como responsável): abre a ação nova em
      rascunho, com os mesmos responsáveis e o aprovador da anterior; a
      pendência some e a verificação mostra **Abrir a ação seguinte**.

### J8 — Aprovar ou reprovar no celular (APROVADOR)

- [ ] Pela aba Pendências, com o selo da contagem: abrir um item em
      **Aprovar**, aprovar; outro, reprovar com motivo (o motivo é
      obrigatório).

### J9 — Reabrir a NC (APROVADOR)

- [ ] NC **Fechada** → **Reabrir…** → motivo → **Aberta**.

- [ ] **J12, mínimo** (GERENTE): **Relatórios** na doca → as NCs abertas por setor e por origem batem com a lista
      de NCs; uma ação com o prazo vencido aparece em "Atrasadas", com o atraso em dias e com quem está. O EDITOR
      e o APROVADOR não veem Relatórios.

_Fora da entrega:_ J10 (o feed e as menções) e o resto da J12 (o período, os gráficos e o PDF).

## 2. As duas contas

- [ ] O que é de uma pessoa não aparece nas Pendências da outra: o
      rascunho do EDITOR A não aparece para o EDITOR B; o Aprovar de um
      aprovador não aparece para outro aprovador.
- [ ] O VISUALIZADOR vê as NCs e não tem a aba Pendências; nenhum botão de
      ação aparece para ele.
- [ ] Endereço digitado à mão (o `/usuarios` pelo EDITOR, uma rota de
      Pendências pelo VISUALIZADOR): volta para a tela dele, sem erro.
- [ ] Papel tirado pelo ADMIN vale na próxima ação da pessoa, sem sair e
      entrar.

## 3. O celular de verdade e os bloqueios de lançamento

No aparelho de cada perfil que vai usar (Android e iPhone, se houver), em
produção:

- [ ] Abrir o link, entrar, ficar na tela inicial do papel.
- [ ] J1 inteira no celular, com a foto pela câmera.
- [ ] J8 inteira no celular.
- [ ] Girar a tela e voltar; nada some do formulário.

**Bloqueiam o lançamento** (qualquer ✗ aqui para a entrega):

- [ ] Perder o que foi digitado ao salvar ou ao enviar.
- [ ] Uma pessoa ver ou mudar o que o papel dela não permite.
- [ ] A NC não fechar pelo caminho da §1.
- [ ] O backup do dia não existir (`backup.sh`, `SETUP.md` §14).
- [ ] Erro na tela sem dizer o que fazer.

## 4. O relato de falha

Um por falha, no formato abaixo (num issue, no chat ou num papel):

```
O que eu esperava:
O que aconteceu:
Passos (do login até a falha):
Conta e papel:
Aparelho e navegador:
Endereço da página:
Captura de tela:
```

## Histórico

| Data       | Mudança                                                                                       |
| ---------- | --------------------------------------------------------------------------------------------- |
| 2026-12-04 | v1 — a lista da entrega à Nortetel (T23, QH-10): J1 a J9, as duas contas, o celular, o relato |
| 2026-12-04 | v1.1 — J4 com a M6: o "como verificar", a causa obrigatória e a causa direta                  |
