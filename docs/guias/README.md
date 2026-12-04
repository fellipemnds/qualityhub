# Guias de uso — rascunho (T25, D1a)

Um guia curto por jornada, para a equipe da Nortetel, em **PDF com capturas** (formato decidido por Matthew em
2026-12-04). Os textos esperam a revisão da analista (que sabe onde as pessoas travam). O que se envia são os PDFs de
`pdf/`; o Markdown é a fonte, e as capturas ficam em `capturas/` (celular, 390 px).

**Gerar os PDFs de novo** (depois de mudar um texto), na sessão da nuvem, que tem o pandoc e o Playwright:
`node docs/guias/gerar/pdf.mjs $PWD/docs/guias $PWD/docs/guias/pdf convidar-uma-pessoa registrar-uma-nc aprovar-ou-reprovar`.

| Guia                          | Para quem           | Estado |
| ----------------------------- | ------------------- | ------ |
| `convidar-uma-pessoa.md`      | ADMIN               | PDF    |
| `registrar-uma-nc.md`         | Todos que registram | PDF    |
| `aprovar-ou-reprovar.md`      | Aprovadores         | PDF    |
| Preencher a Investigação A3   | Quem investiga      | Falta  |
| Executar e verificar uma ação | Responsável e QA    | Falta  |
