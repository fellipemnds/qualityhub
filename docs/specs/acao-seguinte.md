# Spec: a ação seguinte do Parcialmente eficaz — V1

**Estado:** aprovada por Matthew em 2026-12-05, feita no mesmo dia (entrega à Nortetel). Muda a PRD §5.4, RN-23 e Q3;
o banco ganha a M8 (`docs/esquema-backend.md`).

## 1. Objetivo

Antes, concluir a verificação como `PARCIALMENTE_EFICAZ` criava sozinho uma ação corretiva nova. O autor dela era quem
concluiu (B3), e a RN-27 (quem criou nunca aprova) a deixava sem aprovador. Agora a ação **não nasce sozinha**: quem
cuida da ação anterior vê o que aconteceu e cria a próxima por um botão. O autor passa a ser alguém que já é
responsável, e a RN-27 fica sem exceção.

## 2. As regras

1. **Concluir não cria nada.** O `PARCIALMENTE_EFICAZ` só fecha a verificação; o `NAO_EFICAZ` continua reabrindo a
   investigação e a NC (B4).
2. **Quem cria:** um responsável **ativo** da ação anterior com `EDITOR` (`GERENCIAR_RASCUNHO`), ou o `GERENTE`. Outro:
   403. O gerente que cria **não** entra nos responsáveis.
3. **A ação nova** nasce em rascunho, na mesma investigação da anterior, com **todos os responsáveis ativos** da anterior
   (B6, B28).
4. **O aprovador** é o da ação anterior; se não der (inativo, ou é quem clicou, RN-27), o da NC; senão, nenhum (a
   Triagem pega).
5. **Recusas (409):** o resultado não é `PARCIALMENTE_EFICAZ` (ou a verificação não foi concluída); a ação seguinte já
   existe (uma só por verificação, também na corrida); a NC foi cancelada.
6. **A pendência "Parcialmente eficaz"** (T-03), com a linha "AC-xxxx foi parcialmente eficaz: falta criar outra ação",
   para os responsáveis da regra 2 e o gerente. Prazo: 7 dias a contar do dia da conclusão; depois, vai para Vencidas.
   Some quando a ação é criada ou a NC é cancelada.
7. **Na página da verificação**, o aviso "Esta ação foi parcialmente eficaz. Falta criar outra ação para completar a
   correção." com o botão **"Criar outra ação"** (para quem pode, regra 2). Criada a ação: "A ação seguinte já foi
   criada." e o link **"Abrir a ação seguinte"**.

## 3. Fora do escopo

O aviso por e-mail (Matthew: "Até então basta. Depois a gente pensa em outras coisas").

## 4. Como ficou

- Banco: `AcaoCorretiva.verificacaoOrigemId` (único, `ON DELETE RESTRICT`), migration `20261205030000_acao_seguinte`.
  Sobe no deploy, depois do `backup.sh agora`.
- API: `POST /verificacoes/:id/acao-seguinte` (`criarAcaoSeguinte`); o `GET` da verificação traz o `acaoSeguinteId`.
  A rota trava a linha da verificação antes de conferir (A7).
- Pendência: o tipo `CRIAR_ACAO_SEGUINTE`, depois do Corrigir.
- Tela: a gaveta "Parcialmente eficaz" em Pendências e o aviso `AcaoSeguinte` na página da verificação.
- Testes: `verificacao.routes.test.ts` (`POST /verificacoes/:id/acao-seguinte`) e `pendencia.routes.test.ts`.
