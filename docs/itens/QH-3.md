---

id: QH-3
titulo: Sai o código morto da auditoria do Ponytail
estado: feito
silo: Back-End
gate: 0C
responsavel: ia
rotulos: [feature]
ordem: 1
depende: [QH-2]
criado: 2026-11-12
atualizado: 2026-12-07
---

## Por quê

A auditoria de 2026-10-13 achou código sem uso. Sai antes de tudo na C0, num `refactor:`.

## Aceite

- [x] 1. O `compartilhado/acoes/acoes.ts` não existe mais
- [x] 2. Nenhum tipo `*Input` sem import sobra nos `*.schema.ts`
- [x] 3. A suíte e o lint ficam verdes

## Fora

- Outros achados da auditoria

## Onde

- `src/compartilhado/acoes/`, os `*.schema.ts`

## Notas

- 2026-11-12 · Veio do `docs/plano-implementacao.md` (o SG-15 do Sunglass).
- 2026-11-12 · O `acoes.ts` é um catálogo antigo, sem uso.
- 2026-12-07 · Feito na C-9 (9.4): o `acoes.ts` saiu, e 20 tipos `*Input` sem import nos `*.schema.ts` (os `Base`, `Publicacao` e `Fechamento` da NC e dos filhos, o `AprovadorInput` e o `ColaboradoresInput`).
