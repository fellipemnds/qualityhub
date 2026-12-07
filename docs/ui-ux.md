# QualityHub — UI/UX

> **O que é este documento:** como o QualityHub **parece** e **se comporta
> ao toque** — fundações visuais, componentes, layout das telas, padrões
> de interação, acessibilidade e textos. _Quais_ telas existem e o que
> fazem está em `docs/fluxo-app.md`; as regras de negócio, em
> `docs/prd.md`.
>
> **Status:** v1 (2026-09-24). Decisões na §1 e na §12. Valores de cor
> e fonte são provisórios até a identidade visual ser definida (fase B1:
> a plataforma **QualityHub** (o nome desde 2026-12-02; antes, o provisório Andon), com identidade própria, decidida em 2026-10-13;
> o nome, em 2026-10-15, no `docs/marca.md`).

---

## 1. Decisões

Com Matthew, em 2026-09-24:

| Decisão                   | Escolha                                                                                                                                                                                                                                                                                                                                                                          | Observação                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Biblioteca de componentes | **shadcn/ui** (Radix + Tailwind)                                                                                                                                                                                                                                                                                                                                                 | **Diverge do `arquitetura.md`** (ADR-28 recomendava Mantine). Os componentes são copiados para dentro do projeto e viram código nosso                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| Identidade visual         | **Própria da plataforma QualityHub** (o nome desde 2026-12-02; o Andon foi o provisório de 2026-10-20 a 2026-12-02, `docs/marca.md`), com a **assinatura** da empresa (revisto em 2026-10-13; antes, "decidir depois"; o nome Andon é de 2026-10-15 e substitui "Dusk & Dawn" no texto ao lado, onde as **faces Dawn e Dusk estão suspensas** desde 2026-10-14, `docs/marca.md`) | A identidade oficial da empresa não combina com o app, e Matthew tem liberdade para decidir. **Andon** é o nome da **plataforma**, que vai ganhar módulos além das NCs (o roteiro no `README.md`); cada módulo mantém um nome que diz o que faz ("Andon · Qualidade"). O código continua `qualityhub`: o nome só aparece na tela. A plataforma tem **uma cara só**, com um login: as faces Dawn (colaborador) e Dusk (gestão) da direção de 2026-10-13 estão **suspensas** (`docs/marca.md`, "Suspenso"). O que muda por pessoa é o menu e a tela inicial, pelos papéis (`fluxo-app.md` §2.1 e §3). A autoria de Matthew fica numa tela **"Sobre"** ("Criado por Matthew", com o aviso de copyright), não na marca. A empresa aparece só como assinatura, com o logo dela **monocromático** (cinza ou a cor do texto, nunca as cores originais): no login, no menu da pessoa (que abre da doca do computador e na tela Eu do celular), no rodapé do e-mail de convite e no cabeçalho dos relatórios exportados. O ícone da aba, o topo das telas e os botões são do Andon. Os tokens continuam por **função** (`--perigo`, `--primary`...); a B1 definiu os valores (`docs/marca.md`: o **Grafite**, sem cor de destaque; as faces não entram no tema), e o `DESIGN.md` da B3 registra tudo |
| Processo de design        | **Documento → Figma → protótipo HTML**                                                                                                                                                                                                                                                                                                                                           | Wireframes e mockups no Figma; protótipo HTML clicável quando o design fechar, para o teste do gate G3                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| Tema                      | **Claro e escuro**, seguindo o aparelho, com a escolha **Sistema · Claro · Escuro** na tela Eu (Conta) (revisto em 2026-10-13; antes, "só claro no MVP"; as duas faces saíram com o Dusk & Dawn; a escolha é de 2026-11-03, B4)                                                                                                                                                  | Decidido na entrevista da B1 (`docs/marca.md`). As cores já são tokens, então o escuro não refaz telas; o custo fica na B3, com o contraste conferido nos dois modos. **A escolha** (Matthew, 2026-11-03, vendo o protótipo mudar com o modo do celular): o padrão é Sistema; a escolha fica **neste aparelho** (no navegador), sem campo no banco nem rota: quem troca de aparelho escolhe de novo, e o tema certo aparece já antes do login, sem piscar                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |

### 1.1 O que a escolha do shadcn/ui traz junto

O shadcn/ui cobre a base (botão, campo, diálogo, menu, tabela simples,
calendário, popover...). O QualityHub precisa de algumas peças que ele
**não** traz prontas:

| Necessidade                        | Complemento                         | Por quê                                                                                      |
| ---------------------------------- | ----------------------------------- | -------------------------------------------------------------------------------------------- |
| Estilo                             | **Tailwind CSS**                    | Obrigatório no shadcn/ui                                                                     |
| Formulários                        | **React Hook Form + Zod**           | É o que o componente `Form` do shadcn/ui já usa; reaproveita a lógica dos schemas do backend |
| Tabelas com ordenação e filtro     | **TanStack Table**                  | É o que o `Data Table` do shadcn/ui usa                                                      |
| Datas                              | **react-day-picker** + **date-fns** | É o que o `Calendar` do shadcn/ui usa; date-fns formata em pt-BR                             |
| Avisos rápidos ("Salvo")           | **Sonner**                          | É o toast oficial do shadcn/ui                                                               |
| Editor de comentário com `@` e `#` | **Tiptap** + extensão _Mention_     | Menções com sugestão são difíceis de fazer bem à mão                                         |
| Anexos (arrastar e soltar)         | **react-dropzone**                  | Valida tipo e tamanho antes de enviar                                                        |
| Ícones                             | **Lucide**                          | Padrão do shadcn/ui                                                                          |

Versões e configuração ficam para o TRD. **Regra:** não adicionar
biblioteca além destas sem registrar o motivo no changelog, porque cada
dependência é mais uma coisa que pode quebrar (princípio do PRD §2).
Quando o shadcn/ui não tem o componente, a escada da §2.2 (regra 3 da
governança) decide entre compor, buscar um pacote ou escrever o nosso.

---

## 2. Processo de design e gates

Os gates vêm do `arquitetura.md` §11. Cada um tem um critério de saída e
um lugar onde acontece:

| Gate                         | Onde                                                         | Critério de saída                                                                           |
| ---------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| **G0 — Jornadas**            | `fluxo-app.md` §5                                            | ✅ **Feito.** Todo RF aparece em alguma jornada                                             |
| **G1 — Wireframes**          | Este documento (§7) → **Figma**                              | Toda tela do mapa (`fluxo-app.md` §2) tem wireframe; toda ação da §7 do fluxo é alcançável  |
| **G2 — Fundações visuais**   | Este documento (§3–§5) → **Figma** (Variables + componentes) | O badge cobre os 5 estados; contraste ≥ 4,5:1; nada comunicado só por cor                   |
| **G3 — Protótipo navegável** | **Protótipo HTML**                                           | 3 colegas completam sem ajuda: registrar NC com rascunho, aprovar item, comentar com menção |
| **G4 — Handoff**             | Figma, por tela                                              | Cada tela tem os estados vazio, carregando, erro e sem permissão (`fluxo-app.md` §8)        |
| **G5 — Revisão pós-código**  | Frontend pronto                                              | Jornadas do G3 funcionam só com teclado; foco visível; rótulos presentes                    |

### 2.1 Estrutura do arquivo no Figma

As páginas de componentes seguem o Atomic Design (§2.2; revisto em
2026-10-23, antes uma página só, "Componentes"):

| Página                   | Conteúdo                                                                                                               |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| **Fundações**            | Variables de cor (primitivos e semânticos, §2.2), tipografia, espaçamento e raio, com os mesmos nomes dos tokens da §3 |
| **Átomos**               | As peças que não se dividem: botão, campo, estado/etapa/prazo, ícone, avatar                                           |
| **Moléculas**            | Átomos juntos com uma função (a linha de pendência, o campo com rótulo e erro)                                         |
| **Organismos**           | As partes inteiras de uma tela (a doca, a barra do celular, o feed, a seção de filhos)                                 |
| **Wireframes**           | Cinza, sem cor, um frame por tela (desktop e, quando indicado, celular)                                                |
| **Mockups**              | As mesmas telas com os componentes e as fundações aplicados, e os estados do G4                                        |
| **Decisões (histórico)** | Uma seção por decisão de desenho, com as variantes comparadas e o "Antes" (skill `/desenhar`)                          |

**A arrumação das páginas Átomos, Moléculas e Organismos** (2026-10-28,
pedido de Matthew: "deixa tudo padronizado"): em cima, o inventário da
B2 (o retrato, só com cópias); embaixo, a 160 px, o quadro
**Componentes**, com **um cartão por peça** ("Componente · Nome": o
título em `Título/Seção`, uma frase de uso em `Apoio/Padrão` e o
componente), em `fundo/card` com a borda `borda/padrao`, na ordem do
inventário. **A vitrine de uma peça nunca é cinza:** o `fundo/selecao`
some com a Tag, o Contador, o Estado e a Área de arrastar. A Wireframes
fica só com as telas.

Em todas: as variantes têm os nomes do enum (`RASCUNHO`, `EM_APROVACAO`...),
e o componente tem o nome do componente React (§5), assim o handoff é
mecânico: o nome no Figma é a chave no código.

### 2.2 Como o Design System é construído (B3)

Decidido com Matthew em 2026-10-23, na B2, antes da B3. Os componentes
seguem o **Atomic Design** de Brad Frost como **modelo para organizar e
dar nome** (átomos, moléculas, organismos, telas), não como ordem de
construção: o próprio Frost diz que ele não é um processo em linha reta.
A ordem é puxada pelas telas, sobre uma base de tokens.

1. **Os tokens em duas camadas.** Os **primitivos** são a paleta crua,
   sem função (`cinza/900`, `vermelho/600`); os **semânticos** dizem a
   função e apontam para um primitivo em cada modo (`estado/vencida` → um
   vermelho no claro, outro no escuro). O modo escuro é trocar para onde o
   semântico aponta, e o contraste se confere nos pares de primitivos.
   **Token de componente** (`botao/primario/fundo`) só por exceção, com o
   motivo escrito: quando um componente precisar fugir do semântico. Em
   2026-10-23, a coleção Cor tem só os 18 semânticos, com o valor direto: a
   B3 começa criando os primitivos embaixo deles.
   **Reservado: `marca/toque`** (2026-10-23), o único semântico onde a
   cor de uma empresa cliente poderia entrar, se o QualityHub virar SaaS (a
   sessão antes da C0, no plano): só em lugar sem significado (o fundo do
   login, o anel do avatar, o ícone da aba), nunca num estado nem numa
   ação, e com o contraste conferido nos dois modos antes de valer. Começa
   no cinza.
2. **A construção: uma base comum, depois as telas puxam.** A base são os
   tokens das duas camadas e os 5 átomos que toda tela usa (botão, campo,
   estado/etapa/prazo, ícone e avatar). Depois, uma tela por vez, na ordem
   das fatias da fase C: T-01 Login (C0; testa o caminho do token à tela)
   → T-05, T-06 e T-04 (C1) → T-07 (C2) → T-03 (C3) → T-09 a T-12 (C6) →
   T-08 (C7). Cada tela monta só as moléculas e os organismos que faltam e
   reaproveita o resto. Quando ela não cabe num componente, o ajuste é
   **no componente**, nunca uma cópia solta na tela. A ordem também cobre a
   B4 a tempo: a Nova NC, a aprovação e o comentário vêm cedo.
3. **A governança**, cinco regras:
    1. **Onde está a verdade:** no Figma, durante o Bloco B. O `DESIGN.md`
       (fim da B3) é o contrato escrito que os agentes leem na fase C. A
       partir da C0, o CSS nasce do `DESIGN.md`, e uma mudança de token
       mexe nos três no mesmo commit.
    2. **Quem decide:** Matthew decide, Claude propõe. Semântico novo só
       com uma função nova (um estado novo, por exemplo), nunca por "um tom
       diferente"; primitivo novo só quando nenhum dos que existem passa o
       contraste; token de componente, com o motivo escrito.
    3. **Quando um componente entra:** quando uma tela precisa e nada do
       que existe serve. A mesma função é **variante** (variante = enum,
       §2.1), não componente novo. No código, a escada da `/desenhar`, que
       para no primeiro degrau que resolve: o shadcn tem → compor com o que
       ele tem → um registro da comunidade do shadcn → um pacote de fora
       (pesado pelo peso, manutenção, acessibilidade, encaixe nos tokens e
       licença) → escrever o nosso. Degrau 4 ou 5 vai para o changelog
       (§1.1).
    4. **Quando um componente está pronto:** toda cor e medida ligada a
       uma variável, sem valor solto (Claude confere pelo conector, com o
       script `docs/identidade/figma/valor-solto.js`, que lista o que
       está sem variável; o `acabar.js`, ao lado, faz o primeiro conserto
       do que vem solto do wireframe, e o `esqueleto.js` monta o Carregando
       de cada tela a partir de uma cópia dela, §5.2); os estados que fizerem
       sentido (padrão, hover, foco, desabilitado, erro); claro e escuro,
       com o contraste conferido; a descrição de uso no Figma; o nome no
       padrão (§2.1). Da retrospectiva da B3 (item 5, 2026-10-28,
       aprovadas por Matthew): **a variante feita por cópia é conferida
      numa cópia de teste** (o Figma perde as ligações das camadas com
       as propriedades); **o miolo estica com quem usa** (nada de largura
       fixa por dentro); e **toda mudança termina numa foto nos dois
      modos**.
    5. **Registro e saída:** toda mudança numa tabela de histórico do
       `DESIGN.md` (data, o quê, por quê), sem número de versão (um
       produto e um time: o histórico e o Git bastam). O componente que sai
       não é apagado: vai para o histórico marcado "não usar" e sai de vez
       quando nenhuma tela o usar.
4. **A ponte com o código** (na C0). Os primitivos ficam no tema do
   Tailwind, e os semânticos, nas variáveis do shadcn (claro e escuro),
   cada um apontando para um primitivo; o formato exato é conferido na
   documentação na hora. Os valores vão do Figma para o `DESIGN.md` e o
   CSS pelo conector, escritos pelo Claude (uns 40 tokens, uma plataforma
   só), sem o Style Dictionary, que existe para gerar para várias
   plataformas e seria dependência sem motivo. O componente do Figma tem
   o nome do componente React, e as variantes, os valores dos enums do
   backend (`compartilhado/entidades/`). **O Code Connect fica a
   conferir na C0.** A ajuda do Figma diz que ele vale no plano
   Professional (uma biblioteca e um framework) com um assento Full ou Dev,
   e Matthew tem um assento Full no plano de estudante; mas o conector
   recusou a leitura em 2026-10-23, pedindo um plano Organization ou
   Enterprise. A prova na C0: publicar a biblioteca, ligar um componente
   pelo Dev Mode ("Connect to code") e ler pelo conector. Se não
   funcionar, fica a tabela no `DESIGN.md` (componente do Figma → arquivo
   React), que Claude lê antes de montar cada tela. O script que compara os tokens do
   `DESIGN.md` com os do CSS só entra se os dois se desencontrarem na
   prática.

---

## 3. Fundações (tokens)

### 3.1 Cores

Os nomes abaixo são os **semânticos** (a função, não a cor), que desde
2026-10-28 apontam para os **primitivos** (§2.2; a tabela e o contraste
na §3.1.1). As colunas "provisório" das duas tabelas abaixo (tons do
Tailwind) ficaram como histórico: os valores que valem são os da §3.1.1,
iguais aos das coleções **Primitivos** e **Cor** do Figma.

**Base** (mapeiam direto nas variáveis do shadcn/ui):

| Token                            | Uso                                                                                                                                                                                           | Provisório                                                                                                   |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `--background`                   | Fundo da página                                                                                                                                                                               | branco                                                                                                       |
| `--foreground`                   | Texto principal                                                                                                                                                                               | `slate-900`                                                                                                  |
| `--muted` / `--muted-foreground` | Fundos secundários / texto de apoio                                                                                                                                                           | `slate-100` / `slate-600`                                                                                    |
| `--border`                       | Bordas e divisórias                                                                                                                                                                           | `slate-200`                                                                                                  |
| `--primary`                      | **Destaque**: ação principal de cada tela                                                                                                                                                     | o **grafite** da marca, `#121214` / `#ECECEF` (definido em 2026-10-20: sem cor de destaque, `docs/marca.md`) |
| `--destructive`                  | O botão final do diálogo do que não se desfaz: excluir, descartar, cancelar, concluir como não eficaz (a exceção do `docs/marca.md`; reprovar e reabrir são reversíveis e usam o `--primary`) | `red-600`                                                                                                    |
| `--ring`                         | Contorno de foco do teclado                                                                                                                                                                   | o grafite, como o `--primary` (2026-10-20); o link é sublinhado                                              |

**Semânticas** (nossas, adicionadas ao tema):

| Token         | Uso                                  | Fundo / texto provisórios  |
| ------------- | ------------------------------------ | -------------------------- |
| `--sucesso`   | Aprovado, eficaz, fechado            | `green-50` / `green-700`   |
| `--alerta`    | Prazo vencendo, parcialmente eficaz  | `amber-50` / `amber-800`   |
| `--perigo`    | Prazo vencido, não eficaz, reprovado | `red-50` / `red-700`       |
| `--info`      | Aberto, em andamento                 | `blue-50` / `blue-700`     |
| `--aprovacao` | Aguardando decisão                   | `violet-50` / `violet-700` |
| `--neutro`    | Rascunho, cancelado                  | `slate-100` / `slate-700`  |

Por que o destaque provisório é **quase preto e não uma cor**: em uma
ferramenta de trabalho, o que deve chamar atenção é o **estado** das
coisas (vencido, reprovado, aguardando você). Um botão principal colorido
competiria com os badges.

#### 3.1.1 Primitivos e contraste (B3, item 1, 2026-10-28)

**Os primitivos** (coleção **Primitivos** do Figma, um modo, escondida
dos seletores: só os semânticos apontam para eles). Os 18 cinzas que os
semânticos usavam viraram uma escala de 12 degraus: os tons quase iguais
se juntaram (decisão de Matthew), com o contraste conferido abaixo.

| Primitivo     | Hex       | Claro: quem aponta                                                   | Escuro: quem aponta                                            |
| ------------- | --------- | -------------------------------------------------------------------- | -------------------------------------------------------------- |
| `grafite/0`   | `#FFFFFF` | `fundo/card`, `acao/primaria-texto`                                  | —                                                              |
| `grafite/25`  | `#FBFBFC` | `fundo/lateral`                                                      | —                                                              |
| `grafite/50`  | `#F7F7F8` | `fundo/pagina`                                                       | —                                                              |
| `grafite/100` | `#ECECEF` | `fundo/selecao` (antes `#EEEEEF`)                                    | `texto/principal`, `acao/primaria`, `foco/anel`, `marca/toque` |
| `grafite/150` | `#E6E6EA` | `borda/padrao`                                                       | —                                                              |
| `grafite/400` | `#A1A1AA` | —                                                                    | `texto/apoio` (antes `#9C9CA5`), `estado/rascunho`             |
| `grafite/500` | `#8A8A8F` | `borda/controle`                                                     | —                                                              |
| `grafite/600` | `#68686D` | `texto/apoio` (antes `#62626B`), `estado/rascunho` (antes `#6B6B75`) | `borda/controle`                                               |
| `grafite/800` | `#25252A` | —                                                                    | `borda/padrao`, `fundo/selecao` (antes `#222225`)              |
| `grafite/900` | `#121214` | `texto/principal`, `acao/primaria`, `foco/anel`, `marca/toque`       | `fundo/card` (antes `#131316`)                                 |
| `grafite/925` | `#0E0E11` | —                                                                    | `fundo/lateral`                                                |
| `grafite/950` | `#09090B` | —                                                                    | `fundo/pagina`, `acao/primaria-texto`                          |

As cores, uma por estado e modo, com os valores do `docs/marca.md`:
`azul/600` `#2E6FE0` e `azul/400` `#6AA6FF` (aberta), `violeta/600`
`#7C4FE0` e `violeta/400` `#AE92FF` (em aprovação), `verde/700` `#16883F`
e `verde/400` `#4CD486` (fechada), `ambar/800` `#975700` e `ambar/400`
`#F5B83D` (vence em breve), `vermelho/600` `#D12E2E` e `vermelho/400`
`#FF7B73` (vencida e `acao/destrutiva`). O primeiro de cada par é o do
claro.

**`marca/toque`** (reservado, §2.2, item 1) aponta para o grafite do
texto nos dois modos, até a sessão do SaaS decidir outra coisa.

**A luz** (decisão (u), B4, 2026-10-30; antes, o vidro da (s)). O espectro,
`luz/vermelho`, `luz/ambar`, `luz/verde`, `luz/ciano`, `luz/azul` e
`luz/magenta`: no Figma, a aproximação do Prism (o componente **Luz do
Prism**, no login) e o **Brilho iridescente** (a T-03, §7.1); no código, o
Prism é o shader e o brilho, gradientes de CSS. **Saíram** em 2026-10-30
os primitivos do vidro (`vidro/branco-50`, `vidro/grafite-45`,
`sombra/grafite-5`, `sombra/preto-25`, `brilho/branco-30`,
`brilho/branco-3`), os semânticos `vidro/tinta`, `vidro/sombra-interna` e
`vidro/brilho-interno`, o `raio/vidro` e o estilo **Vidro/Capa da NC**:
a capa da NC ficou plana (§7.3). Antes, em 2026-10-29, já tinham saído o
`fundo/destaque` e o `texto/sobre-destaque`, da barra escura.

**O contraste** (WCAG 2; texto ≥ 4,5:1, ícone e borda de controle ≥
3:1), o pior caso entre os quatro fundos (página, card, lateral e
seleção):

| Par                                         | Claro           | Escuro               | Mínimo |
| ------------------------------------------- | --------------- | -------------------- | ------ |
| `texto/principal`                           | 15,87 (seleção) | 12,94 (seleção)      | 4,5 ✅ |
| `texto/apoio`                               | 4,70 (seleção)  | 5,95 (seleção)       | 4,5 ✅ |
| `acao/primaria-texto` sobre `acao/primaria` | 18,71           | 16,87                | 4,5 ✅ |
| Texto do botão sobre `acao/destrutiva`      | 5,07 (branco)   | 7,89 (`grafite/950`) | 4,5 ✅ |
| `foco/anel`                                 | 15,87           | 12,94                | 3 ✅   |
| `estado/rascunho`                           | 4,70            | 5,95                 | 3 ✅   |
| `estado/aberta`                             | 3,99            | 6,18                 | 3 ✅   |
| `estado/em-aprovacao`                       | 4,40            | 6,07                 | 3 ✅   |
| `estado/fechada`                            | 3,85            | 8,04                 | 3 ✅   |
| `estado/vence-em-breve`                     | 4,84            | 8,58                 | 3 ✅   |
| `estado/vencida`                            | 4,30            | 6,05                 | 3 ✅   |
| `borda/controle` (página, card, lateral)    | 3,21            | 3,38                 | 3 ✅   |
| `borda/controle` sobre `fundo/selecao`      | 2,91            | 2,75                 | 3 ⚠️   |

As cores dos estados são de **ícone** (≥ 3:1): o rótulo ao lado vai em
`texto/principal`, e nada é dito só por cor (G2). No claro, como texto,
só o `vence-em-breve` e o `rascunho` passariam de 4,5 em todos os
fundos. **O ⚠️:** a borda de um campo dentro de uma linha selecionada
fica abaixo de 3:1, e já ficava antes dos primitivos (2,96 e 2,86). Fica
para o G2: só vale se uma tela puser um campo numa linha selecionada.

**Sobre a luz da T-03** (decisão (u)): a saudação e o cartão "O mais
urgente" passam sobre o brilho, mais fraco que a luz da antiga capa de
vidro (60% em modo _screen_ no escuro, 32% no claro) e fora do centro do
Prism. **A conferir na C3**, no navegador e no pior ponto do brilho: o
`texto/apoio` da saudação e do cartão translúcido (≥ 4,5:1). Se não
passar, a saída é baixar o brilho, nunca clarear o texto. O botão
bloqueado fica no cinza dele: controle desabilitado está fora da regra de
contraste do WCAG, e o cinza é o que diz que ele está bloqueado. (A regra
da (s), "sobre o vidro, texto só em `texto/principal`", saiu com o vidro.)

### 3.2 Tipografia

- **Fonte:** **Figtree** (decidida na B1, 2026-10-13; `docs/marca.md`).
  Servida pelo **nosso próprio servidor**, porque o sistema roda
  _on-premise_ e pode não ter acesso a serviços externos de fonte.
  Números tabulares por `font-variant-numeric: tabular-nums` (a Figtree
  tem o recurso `tnum`, mas os dígitos não são tabulares por padrão):
  obrigatório em tabelas, códigos, datas e indicadores.
- **Escala** (Tailwind): `text-xs` 12 · `text-sm` 14 (**padrão** de
  tabelas e formulários) · `text-base` 16 (texto corrido, feed) ·
  `text-lg` 18 · `text-xl` 20 (título de seção) · `text-2xl` 24 (título
  de página).
- **Números tabulares** (`tabular-nums`) em códigos, datas e colunas de
  números, para alinharem.
- **Códigos** (`NC-2026-0042`) em peso médio, nunca em fonte mono (lê
  melhor e cabe mais).

### 3.3 Espaçamento, raio e densidade

- **Espaçamento:** escala do Tailwind (múltiplos de 4 px).
- **Raio:** `--radius` = 8 px (padrão do shadcn/ui).
- **Densidade:** **compacta no computador** (linhas de tabela de ~40 px,
  campos de 36 px), **confortável no celular** (alvos de toque ≥ 44 px).
  Ferramenta de trabalho: a pessoa quer ver mais linhas, não mais ar.

### 3.4 Breakpoints

| Nome       | Largura     | Layout                                                                                           |
| ---------- | ----------- | ------------------------------------------------------------------------------------------------ |
| Celular    | < 768 px    | Uma coluna; navegação inferior; tabelas viram cartões                                            |
| Tablet     | 768–1023 px | Uma coluna, menu recolhível                                                                      |
| Computador | ≥ 1024 px   | Doca flutuante embaixo + a tela inteira para o conteúdo (§6.1); detalhe da NC com coluna lateral |

---

## 4. Mapa de estados, etapas e valores

Princípios (do `arquitetura.md` §11, mantidos):

1. **O backend devolve o enum cru** (`"EM_APROVACAO"`), nunca cor ou
   rótulo.
2. **Um mapa tipado por enum** no frontend
   (`Record<EstadoRegistro, ConfigEstado>`): ao criar um valor novo no
   enum, o TypeScript obriga a configurar o visual dele.
3. **Nunca só cor:** todo badge tem **ícone + texto**.

As seis entidades são femininas em português (a Não Conformidade, a
Ação...), então os rótulos são sempre no feminino.

### 4.1 Estado (`EstadoRegistro`)

| Enum           | Rótulo       | Tom                       | Ícone (Lucide) |
| -------------- | ------------ | ------------------------- | -------------- |
| `RASCUNHO`     | Rascunho     | `--neutro`                | `pencil`       |
| `ABERTO`       | Aberta       | `--info`                  | `circle-dot`   |
| `EM_APROVACAO` | Em aprovação | `--aprovacao`             | `hourglass`    |
| `FECHADO`      | Fechada      | `--sucesso`               | `circle-check` |
| `CANCELADO`    | Cancelada    | `--neutro`, texto riscado | `circle-slash` |

### 4.2 Etapa da NC (`fluxo-app.md` §4)

A etapa aparece **ao lado** do estado, em texto simples com ícone, não
como um segundo badge colorido (dois badges coloridos lado a lado
confundem):

| Etapa                              | Ícone                        |
| ---------------------------------- | ---------------------------- |
| Rascunho                           | — (o badge de estado já diz) |
| Aguardando aprovação do fechamento | `hourglass`                  |
| Aguardando classificação           | `tag`                        |
| Em investigação                    | `search`                     |
| Aguardando contenção               | `shield`                     |
| Pronta para fechamento             | `flag`                       |
| Fechada · ação em execução         | `wrench`                     |
| Fechada · em verificação           | `scan-search`                |
| Concluída                          | `badge-check`                |

Na NC **cancelada**, a etapa é a de onde ela parou, com o ícone dela (`fluxo-app.md` §4, regra 2; Matthew, 2026-11-03): o badge Cancelada diz o estado, e a etapa diz até onde a NC chegou.

**Indicadores paralelos** são etiquetas pequenas: _Contenção em
andamento_ (`--info`), _Prazo vencido_ (`--perigo`), _Reaberta_
(`--alerta`).

### 4.3 Outros valores

| Enum                    | Valores → rótulo e tom                                                                                                                                   |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ResultadoVerificacao`  | `EFICAZ` → Eficaz (`--sucesso`) · `PARCIALMENTE_EFICAZ` → Parcialmente eficaz (`--alerta`) · `NAO_EFICAZ` → Não eficaz (`--perigo`)                      |
| `ClassificacaoNC`       | `MAIOR` → Maior (`--perigo`) · `MENOR` → Menor (`--alerta`)                                                                                              |
| `Disposicao`            | `ACEITO` → Aceito · `CORRIGIDO` → Corrigido · `ANULADO` → Anulado · `EM_ANALISE` → Em análise (todos `--neutro`: é informação, não alerta)               |
| `ClassificacaoHipotese` | `CAUSA_DIRETA` → Causa direta · `FATOR_CONTRIBUINTE` → Fator contribuinte · `SEM_RELACAO` → Sem relação                                                  |
| `OrigemNC`              | `AUDITORIA_INTERNA` → Auditoria interna · `AUDITORIA_EXTERNA` → Auditoria externa · `OPERACAO` → Operação · `RECLAMACAO_CLIENTE` → Reclamação de cliente |
| `Papel`                 | Visualizador · Editor · Aprovador · Gerente · Administrador                                                                                              |
| Prazo                   | Vencido → "Vencido há N dias" (`--perigo`) · até 7 dias → "Vence em N dias" (`--alerta`) · resto → a data, sem destaque                                  |

---

## 5. Componentes

Base = componente do shadcn/ui por trás. Os componentes do produto ficam
em `components/` (os do shadcn/ui, em `components/ui/`).

### 5.1 Do domínio

| Componente            | Base                                   | O que faz                                                                                                                                                                                                                                                         |
| --------------------- | -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `EstadoBadge`         | Badge                                  | Estado de qualquer item (§4.1)                                                                                                                                                                                                                                    |
| `EtapaNC`             | —                                      | Etapa + indicadores paralelos (§4.2)                                                                                                                                                                                                                              |
| `Prazo`               | Badge                                  | Data com o destaque de vencido/vencendo                                                                                                                                                                                                                           |
| `CabecalhoItem`       | Breadcrumb                             | Caminho de volta para a NC + código + título + estado                                                                                                                                                                                                             |
| `BarraDeAcoes`        | Button, DropdownMenu                   | Ações do estado atual (`fluxo-app.md` §7). Ação principal em destaque; secundárias ao lado; destrutivas (cancelar, excluir) num menu "Mais"                                                                                                                       |
| `BotaoBloqueado`      | Button + Popover                       | Botão desabilitado que, ao passar o mouse ou tocar, mostra **a lista do que falta** (princípio 3 do fluxo). Precisa funcionar no toque e no teclado, não só no mouse                                                                                              |
| `ChecklistFechamento` | —                                      | Requisitos da RN-21 com ✅/❌ e link para resolver                                                                                                                                                                                                                |
| `SecaoFilhos`         | Card, Table                            | Uma seção por tipo de filho na página da NC                                                                                                                                                                                                                       |
| `PainelAtribuicoes`   | Avatar, Command, Popover               | Colaboradores e aprovador; busca de pessoas para adicionar                                                                                                                                                                                                        |
| `DialogoMotivo`       | Dialog, Textarea                       | Confirmação que exige motivo (reprovar, cancelar, reabrir)                                                                                                                                                                                                        |
| `DialogoEfeito`       | AlertDialog                            | Confirmação que explica um efeito automático (concluir verificação, finalizar execução)                                                                                                                                                                           |
| `Feed`                | ScrollArea                             | Linha do tempo com eventos e comentários                                                                                                                                                                                                                          |
| `EditorComentario`    | Tiptap                                 | Texto com sugestão de `@pessoa` e `#item`                                                                                                                                                                                                                         |
| `AreaDeArrastar`      | react-dropzone                         | A área de arrastar anexos, só no computador: ícone, a frase da tela e o apoio com o que o sistema aceita (JPEG, PNG, WebP ou PDF, até 10 MB; TRD §8). No Figma, `Anexos/Área de arrastar`. No celular, o "+ Anexar" abre a câmera ou os arquivos (B2, 2026-10-26) |
| `CampoData`           | Input, Button                          | O campo de data com atalhos ao lado: Hoje e Ontem quando a data é passada (executada, verificada), Em 15 dias e Em 30 dias quando é futura (o prazo); o campo abre o calendário (B2, 2026-10-26)                                                                  |
| `EtapasA3`            | —                                      | A Investigação no celular: a entrada com o índice das 10 etapas (o estado de cada uma e o que falta nas que estão pela metade) e uma etapa por tela, com a barra de segmentos e o ponto na etapa atual (§7.5, decisão (i))                                        |
| `Anexos`              | react-dropzone                         | Lista de arquivos + área de envio, com tipo e tamanho validados antes de enviar                                                                                                                                                                                   |
| `IndiceA3`            | —                                      | Índice lateral da Investigação, com o preenchimento de cada etapa                                                                                                                                                                                                 |
| `ItemPendencia`       | Card                                   | Uma linha de "Minhas pendências"                                                                                                                                                                                                                                  |
| `ItensDaNC`           | Collapsible, ToggleGroup, DropdownMenu | Os itens filhos no Detalhe da NC: agrupados por tipo ou não, em lista ou cartões, ordenados por estado ou criação, com o medidor em segmentos (§7.3)                                                                                                              |
| `PainelAtividade`     | Sheet (sem véu, empurrando a página)   | O feed inteiro da NC à direita (com os eventos dos filhos, PRD Q25), com Tudo · Comentários · Histórico; ao abrir, a coluna lateral vira a faixa de resumo (§7.3). Aberto pelo atalho de um filho, vem filtrado por ele                                           |
| `AtalhoAtividade`     | Button                                 | O atalho da Atividade num filho: o ícone, "Atividade deste item" e quantos eventos há no feed da NC; abre o `PainelAtividade` filtrado pelo item. No Figma, `Atalho/Atividade deste item` (B3, item 14)                                                           |
| `Medidor`             | —                                      | O progresso em segmentos: um por item, os feitos preenchidos; contínuo acima de 10 (os itens, o checklist)                                                                                                                                                        |
| `FiltrosNC`           | Select, Popover, Calendar              | Filtros da lista de NCs, refletidos na URL (dá pra compartilhar um link filtrado)                                                                                                                                                                                 |

### 5.2 De estado de tela (`fluxo-app.md` §8)

| Componente                       | Base     | Uso                                                                                                                                                                                                                                                                                                                          |
| -------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `EstadoVazio`                    | —        | Ícone + frase + ação que resolve                                                                                                                                                                                                                                                                                             |
| `Esqueleto`                      | Skeleton | Forma da tela enquanto carrega, em `fundo/selecao`, com a pulsação suave do shadcn (parada com o "reduzir movimento"). O ASCII do ASCII Reveal foi testado e ficou de fora (decisão (t), 2026-10-29). Um por tipo de tela (C-8, 8.4): lista, detalhe (NC e filhos), a T-03 e o bloco dos relatórios, em `estado-da-tela.tsx` |
| `ErroComRetry`                   | Alert    | Mensagem + "Tentar de novo"                                                                                                                                                                                                                                                                                                  |
| `SemPermissao` / `NaoEncontrado` | —        | Página inteira com link de volta                                                                                                                                                                                                                                                                                             |

---

### 5.3 O inventário do Figma (B2, item 15)

Feito em 2026-10-27, pelo método da §2.2: cada peça dos wireframes num
cartão nas páginas **Átomos**, **Moléculas** e **Organismos** do Figma,
com o estado, as contagens, o item da B3 que a constrói e um exemplo.
Os estados: **Componente** (já é componente), **Virar componente** (se
repete em cópias soltas), **Duas versões** (a mesma coisa com cara
diferente: fica uma) e **Novo** (nasceu no item 14).

| Camada     | Componente                                                                                                                                                                                                                                     | Virar componente                                                                      | Duas versões ou mais                                                                        | Novo                             |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | -------------------------------- |
| Átomos     | **Todos prontos na B3** (itens 3 e 4, 2026-10-28): Botão, Campo, Estado (com a Situação), Etapa, Prazo, Ícone, Avatar, Tag, Contador, Indicador, Interruptor, Tecla, Pílula, Aba e Controle segmentado. As colunas ao lado são o retrato da B2 | Ícone (341), Avatar (285), Tag (101), Indicador (63), Contador (62), Interruptor (52) | Estado × Situação; Pílula (filtro × tipo); Aba (sublinhada × do item × controle segmentado) | Tecla                            |
| Moléculas  | Feed (dia, evento, comentário), Anexos                                                                                                                                                                                                         | Linha de pessoa (235), Opção (60), Campo de data (32), Cartão de NC do celular (25)   | Linha de pendência (o componente sem uso × as linhas da T-03)                               | Linha de resultado, Item de menu |
| Organismos | Doca, Barra do celular, Menu da pessoa, Abas do item                                                                                                                                                                                           | Bloco do título (37), Barra de ações fixa (36), Gaveta (7), Folha (5)                 | Recusa (T-09 × T-12); o Diálogo já ficou numa versão só (§8.2)                              | Menu "Mais", a busca             |

O "Item/Estado (antigo, não usar)" (sem uso) sai na B3. A lista e a
ordem do que construir estão no plano (B3, itens 3, 4 e 6 a 13).

## 6. Layout

### 6.1 Estrutura geral

**Computador** (decisão (e) da B2, 2026-10-22; Figma, página Decisões
(histórico), seção "Decisão (e)"; o componente `Shell/Doca`): uma **doca
flutuante embaixo, no centro**, e a tela inteira para o conteúdo, sem
menu lateral nem barra de topo. É a mesma ideia da barra flutuante do
celular.

```
┌──────────────────────────────────────────────────────────────┐
│ NC-2026-0042 · Vazamento na linha 3          [Enviar] [⋯]    │
│ ● Aberta  Em investigação                                    │
│                                                              │
│                     conteúdo da tela                         │
│                                                              │
│              (96 px livres no fim do conteúdo)               │
│  ╭────────────────────────────────────────────────────────╮  │
│  │ ⌕ Buscar │ Pendências ④  NCs  Relatórios │ Usuários  Setores │ ◯ ⌃ │
│  ╰────────────────────────────────────────────────────────╯  │
└──────────────────────────────────────────────────────────────┘
```

1. **A doca fica fixa no rodapé da janela**, centralizada, com ícone e
   rótulo em cada item; o item ativo com a pílula cinza; o contador das
   Pendências vira um selo (depende do `GET /pendencias`, que chega na
   C3). Os itens de administração vêm depois de uma divisória e só para
   quem tem o papel (`fluxo-app.md` §2.1).
2. **Toda tela deixa 96 px livres embaixo do conteúdo** (a altura da doca
   e a margem). Sem isso, a doca cobriria o fim das listas, o "Carregar
   mais" e o campo de comentário do feed, o risco apontado na decisão.
3. **Buscar é o primeiro item**, e o atalho **Ctrl K** abre a mesma
   busca: uma janela no centro, com os resultados em Itens, NCs e "Ir
   para". Procura pelo código e pelo texto (os filhos não têm título,
   §10.3). Depende do `GET /registros/busca`, planejado para a C4.
4. **A pessoa fica no fim da doca:** o avatar gerado pelo nome
   (`docs/marca.md`) com a seta. O **menu da pessoa abre para cima**: nome,
   setor e papel, **Minha conta** (decisão (l)), **Tela inicial**,
   **Atalhos de teclado** (abre a janela do ?, item 14 da B2), **Sair**,
   **Sair de todos os aparelhos** (`fluxo-app.md` §2.1) e, embaixo, a
   **assinatura da empresa**.
5. **Sem barra de topo:** o caminho de volta fica na linha do título,
   dentro da tela, e a ação da tela (Enviar, Salvar, Mais) fica no canto
   superior direito, sem nada por cima.
6. **Com outros módulos** (pendência no handoff): a doca cabe uns 8 itens
   na largura mínima do computador (1024 px). Quando passar disso, os
   módulos viram um item só, com um seletor, como no celular.

**A busca** (decisão (n) da B2, 2026-10-27; referências Mintlify,
ClickUp e o próprio Mobbin). Procura pelo código e pelo texto (o título
da NC, a descrição dos filhos), só nos itens publicados (RN-11).

- **No computador**, o Buscar da doca e o Ctrl K abrem uma janela de
  760 px no centro. **Antes de digitar**, duas colunas: os **Recentes**
  à esquerda (itens e buscas, guardados no navegador; é onde o ↑↓ anda)
  e, à direita, o **Procurar em** (os seis tipos: escolher um limita a
  busca) e o **Ir para** (Pendências e NCs, com o G P e o G N;
  Relatórios). **Com resultados**, uma lista só, em grupos (Itens, NCs),
  cada um com o código, o título ou o começo da descrição, o trecho que
  bateu embaixo e o estado; as **pílulas de tipo** com a contagem ficam
  embaixo do campo. O rodapé ensina as teclas (↑↓ mover, ↵ abrir, Esc
  fechar) e diz o total.
- **No celular**, a lupa da barra abre a busca em **tela cheia**: o
  campo com o ✕ e o Cancelar, as mesmas pílulas e a lista; antes de
  digitar, os recentes.
- **O vazio:** "Nada com “<busca>”. Procure pelo código (NC-2026-0042)
  ou por outra palavra."
- **Como ficou (C-8, 2026-12-06):** `JanelaDeBusca`
  (`components/shell/janela-de-busca.tsx`). O campo é um _combobox_ (as
  setas e o Enter ficam nele, pelo `aria-activedescendant`), e a busca
  espera 200 ms depois da última tecla. Os grupos são **NCs** e
  **Itens**, nessa ordem; cada linha traz o código, o tipo, o texto
  (`textoDoItem`, o mesmo do `#`) e o estado. **Sem o trecho que bateu**
  embaixo: a API não o devolve (fica para quando a busca for por
  relevância). Os **recentes são só itens** (os 6 últimos abertos pela
  busca, `lib/recentes.ts`, no navegador), não as buscas. O vazio ficou
  "Nada com “<busca>”. Tente parte do código (NC-2026-0042) ou outra
  palavra." O Ir para mostra os destinos do papel, menos os de
  administração.

As alternativas (o trilho estreito à esquerda, colado ou flutuante, e o
trilho com uma barra fina no topo) estão na mesma seção do Figma, como
registro; o componente do trilho ficou lá, como "não escolhido".

**Celular** (U2, decidida em 2026-10-22, B2; **revista na decisão (n)**,
2026-10-27: a lupa no lugar do ＋): barra superior com o título +
**barra flutuante** com três abas e a **lupa** ao lado. Exceção:
a T-03 não tem a barra superior; a saudação faz o papel do título
(decisão (j), §7.1):

```
┌────────────────────────┐
│ Minhas pendências      │
├────────────────────────┤
│                        │
│    conteúdo (1 coluna) │
│                        │
│ ╭──────────────────╮ ○ │
│ │ Pend.  NCs   Eu  │ ⌕ │
│ ╰──────────────────╯   │
└────────────────────────┘
```

1. **As abas:** Pendências · NCs · **Eu**. A barra é uma pílula
   flutuante, sem a faixa sólida no rodapé, acima da área do gesto do
   iPhone, com toque de 44 px no mínimo por aba e espaço embaixo da
   lista para o último item não ficar escondido.
2. **A lupa ao lado da barra**, na mesma linha, clara como a barra (é
   navegação, não a ação da tela): abre a busca em tela cheia (abaixo,
   "A busca"). Até a decisão (n), era o ＋ da Nova NC.
3. **A barra e a lupa só nas três telas raiz.** Nas telas internas (o
   Detalhe da NC, os filhos, a Nova NC) eles somem e fica a seta de
   voltar no topo; assim não brigam com a barra de ações fixa da Nova NC.
4. **Na tela Eu, a lupa sai e a barra cresce** até a largura toda (16 px
   de margem), com uma transição curta.
5. **A Nova NC fica na tela de NCs** (T-04), no topo à direita, com o
   rótulo ("＋ Nova NC"), só para `EDITOR` e `GERENTE`, como no
   computador (decisão (n), Matthew: "o botão de criação da NC fica na
   tela de NCs"). Com outros módulos, cada um cria na sua lista.
6. **A tela Eu** (T-13; no computador, **Minha conta**, aberta pelo menu da
   pessoa, decisão (l)) traz em cima a **foto** (o botão da câmera; Trocar e
   Remover, RN-53) e **Como chamar você** (o apelido e o pedido pendente,
   RN-52). Escolhida a imagem, a pessoa a **enquadra num círculo** (arrastar
   e o zoom, numa janela com Cancelar · Salvar a foto); o navegador manda o
   quadrado de 512 px (C-6, TRD §8.4). No celular, substitui o avatar e o menu ☰:
   perfil (nome, e-mail, papéis), **Conta** (Tela inicial e Tema: Sistema · Claro · Escuro, guardado no aparelho), **Gestão**
   (Relatórios para `GERENTE`; Usuários e Setores para `ADMIN`; só para
   quem tem o papel), **Sessão** (Sair, Sair de todos os aparelhos) e a
   assinatura da empresa embaixo. Relatórios e administração ganham
   versão de celular (`fluxo-app.md` §1, revisto em 2026-10-22).

**Com outros módulos** (pendência no handoff): a barra comporta até 5
abas, mas com a lupa ao lado (decisão (n); antes, o ＋) só cabem 3. O
plano: a aba NCs vira **Módulos** (ou o módulo atual, com seletor), as
Pendências passam a juntar todos os módulos e o Eu fica. Se for preciso
uma quarta aba, a lupa sobe para o topo da tela, à direita.

Os desenhos: Figma, página Decisões (histórico), seção "Decisão (a) ·
barra do celular (2026-10-22)" (as variantes A e B e a tela Eu). A
proposta de 2026-10-21 para o computador (sem barra de topo, o item ativo
com a pílula cinza) ficou confirmada pela decisão (e), acima, e o menu
lateral saiu.

**Os atalhos de teclado** (conjunto curto, pedido de Matthew, 2026-10-26;
só no computador). Além do Tab, Enter e Esc da acessibilidade (§9):

| Tecla                        | O que faz                                                                |
| ---------------------------- | ------------------------------------------------------------------------ |
| **Ctrl K**                   | Abre a busca (decisão (e))                                               |
| **?**                        | Abre a janela com a lista de atalhos                                     |
| **J** / **K**                | Desce / sobe a linha selecionada numa lista (as gavetas da T-03, a T-04) |
| **Enter**                    | Abre a linha selecionada                                                 |
| **Esc**                      | Fecha a janela, a folha ou o painel aberto                               |
| **G** e depois **P** / **N** | Vai para as Pendências / para as NCs                                     |

1. **Nenhum atalho age dentro de um campo de texto** (lá, as teclas
   escrevem).
2. **Os de uma tecla só (J, K, ?, G) podem ser desligados** num
   interruptor da janela dos atalhos, que abre pelo **?** e pelo
   "Atalhos de teclado" do menu da pessoa (assim quem desligou o ? ainda
   chega lá), como pede a WCAG 2.1.4; a escolha fica no navegador. O
   Ctrl K e o Esc continuam.
3. **Sem ação por tecla** (aprovar, editar, comentar): cada uma pediria a
   mesma checagem de permissão do botão, e fica fora do MVP (§11).
4. **A janela do ?** (desenhada no item 14 da B2, 2026-10-27) segue o
   padrão do diálogo (§8.2): os atalhos em três grupos (Ir para, Nas
   listas, Em qualquer tela), cada tecla numa caixinha (a **Tecla**, um
   átomo novo), o interruptor embaixo e o Fechar. O menu da pessoa ganhou
   o **Minha conta** e o **Atalhos de teclado**. Os atalhos entram na C8.
5. **Como ficou (C-8, 2026-12-06):** a regra das teclas é a função pura
   `lerTecla` (`lib/atalhos.ts`, com teste); o `ProvedorDoTeclado`
   (`components/shell/teclado.tsx`) ouve a janela inteira e trata uma
   janela aberta como um campo (lá, só o Esc dela age). O **J/K anda
   pelas linhas marcadas com `data-linha`** (as das gavetas da T-03 e as
   da T-04), pondo o foco no link da linha; o Enter é o do próprio link.
   O **Ctrl K vale também dentro de um campo** (o navegador não usa a
   combinação para escrever). O interruptor guarda a escolha em
   `qh.atalhos`, no navegador.

### 6.2 A personalidade: os gestos da casa

Decidido com Matthew em 2026-10-23, na revisão dos wireframes: o
Detalhe da NC no celular tinha personalidade, e as outras telas ficaram
sem graça. A diferença não era enfeite, eram **gestos**, e eles passam a
valer para o app todo. A personalidade vem de repetir poucos gestos com
hierarquia, não de decorar cada tela. Os gestos 1 a 4 são estrutura (a
revisão da B2 confere cada um); o 5 é acabamento (B3).

1. **O bloco do título, com hierarquia.** Toda página de item abre com um
   bloco que dá o "rosto" do item: o código, o título (ou o rótulo, nos
   filhos, §10.3), o estado e quem está envolvido. **A NC é a casa**, a
   que agrupa tudo. Desde a decisão (u) (2026-10-30), a NC e os
   **filhos** têm a **mesma capa plana** (o `CabecalhoItem`: o título
   sobre a cor dos cartões, o estado na caixinha cinza, um fio embaixo),
   sem luz e sem vidro; o que diz que a NC é a casa é o conteúdo (a etapa,
   os indicadores, os itens), e nos filhos o nome da NC em cima (o caminho
   de volta) diz a quem pertencem. A luz fica na porta (o login e a T-03,
   §7.1); as telas de trabalho não a usam. (Antes: a barra escura, depois
   a barra de vidro com a luz do Prism, decisão (s), 2026-10-29: "fomos
   perdendo a vibe minimalista", Matthew.) **Nos filhos** (decisão (h),
   2026-10-26), o título do bloco é o **tipo** ("Classificação"), não o
   rótulo, que repetia o primeiro campo da página e podia contradizê-lo
   antes do Salvar; o código fica na barra de cima. E o estado vem
   **embaixo** do título: na NC ele fica em cima, porque embaixo dela vem
   a etapa, que os filhos não têm. **O estado secundário** (o selo "Plano
   aprovado", o prazo, quem salvou ou enviou) vai numa **linha de
   indicadores** no estilo da etapa da NC (ícone e texto em cinza,
   separados por "·"), nunca em pílula; só o ícone do prazo vencido tem
   cor (Matthew, 2026-10-26, na Ação Corretiva).
2. **A frase de estado.** Toda tela raiz abre com uma frase que diz o que
   importa agora ("4 itens esperam por você · 1 vencido"; "38 abertas · 3
   com prazo vencido"), em vez de só o título.
3. **O número protagonista.** O número que importa aparece grande, ou
   num medidor em segmentos (um por item, §5.1), e com o contexto ao lado ("2 de 6 atendidos", "82% (18 de 22)", "há 9
   dias"), no estilo Número/Indicador e com dígitos tabulares (§3.2).
4. **O formulário com ritmo.** Os campos em grupos com nome ("O que
   aconteceu", "Onde", "Evidência"), o opcional marcado e o valor padrão
   visível (a Nova NC já vem com "Detectada em: hoje"), em vez de uma lista
   de campos com o mesmo peso.
5. **Movimento e voz.** O bloco do título que encolhe ao rolar, a
   busca da T-04 no celular que some ao rolar e volta ao subir (§7.2), as
   transições curtas e o tom dos textos (§10.1). Entra na B3, com a cor.

---

## 7. Wireframes das telas núcleo

Wireframes em texto: **posição e hierarquia**, não aparência. Viram
frames no Figma no G1. As seis primeiras são as telas núcleo; da 7.7 em
diante, as que completam o mapa (`fluxo-app.md` §2), escritas na B2.

### 7.1 T-03 Minhas pendências

A tela de chegada: é a primeira que abre para quem tem `EDITOR` ou
`APROVADOR` (`fluxo-app.md` §3), no computador e no celular, e por isso
precisa ser **convidativa**. Responde duas perguntas: _o que eu faço
primeiro_ (o cartão) e _como está o meu dia_ (as gavetas). Decisão (j) da
B2 (2026-10-26), a C2: o cartão da A (Asana) com o resumo da B (Deel),
virado gavetinhas a pedido de Matthew.

**A luz da porta** (decisão (u), 2026-10-30): a T-03 é a única tela do app
com luz, porque é a porta, logo depois do Prism do login. No canto
superior esquerdo, o **Brilho iridescente**, parado: manchas suaves na
ordem de um holograma (rosa, âmbar, verde, ciano, azul e violeta), que
somem antes do meio da tela; no escuro, somando como luz (modo _screen_,
60%), no claro, pastel (32%); no computador, a mesma peça maior. Por que o
canto esquerdo: a luz tem uma direção, é onde a leitura começa, e o
direito é das ações. O cartão **"O mais urgente"**, sob o brilho, fica
translúcido (o `fundo/card` a 55% no escuro e 70% no claro) e tem a
**borda que pega a luz**: o fio na cor do texto, só no canto de cima, sem
cor própria (`DESIGN.md` §2.5). Nos estados (Carregando, Erro, vazio) o
brilho continua; é o fundo da tela. Decorativo (`aria-hidden`), e parado
também com o "reduzir movimento" (não há o que parar).

**Computador:**

```
(FS)  Segunda, 26 de outubro                                    [Nova NC]
      Boa noite, Fulana
      4 coisas esperam por você. 1 está vencida.

┌──────────────────────────────────────────────────────────────────────────┐
│ [🔧]  O mais urgente · Executar ação  ⚠ Vencido há 2 dias · o prazo era 24/10 │
│       AC-2026-0003 · Trocar o fornecedor da junta de vedação da linha 3     │
│       📄 NC-2026-0042 · Vazamento na linha 3   (FS)(CR) Você e Ciclano Reis │
│                                               [Ver a NC] [Abrir a ação]     │
└──────────────────────────────────────────────────────────────────────────┘

Para você hoje                                           Suas NCs
┌───────────────────────────────────────────────┐       ┌────────────────────┐
│ ⚠ Vencidas                               1  ⌃ │       │ 📄 NC-2026-0042 · … │
│     AC-2026-0003 · Trocar o fornec…  ⚠ Vencido há 2 dias ›│  ▢ Em investigação │
│ ✓ Aprovar                                2  ⌃ │       │ 📄 NC-2026-0038 · … │
│     IV-2026-0007 · A junta resseca…   Enviada há 1 dia › │  ▢ Aguardando apro…│
│     NC-2026-0038 · Fechamento         Enviada há 3 dias ›│ Ver todas as suas NCs│
│ 👤+ Triagem                              1  ⌃ │       └────────────────────┘
│     NC-2026-0045 · Rótulo ilegível          [Assumir] │
│ ◯✓ Corrigir, Verificar e mais 3 tipos: em dia    │
└───────────────────────────────────────────────┘
```

**Celular:** a mesma ordem empilhada, sem a coluna Suas NCs, sem o avatar
e sem a barra de cima (a saudação faz o papel do título; a aba
Pendências ativa diz onde a pessoa está; é a única tela raiz sem ela). O
cartão leva o botão **Abrir a ação** na largura toda (44 px), e tudo
cabe numa tela.

1. **A saudação:** a data (dia da semana e do mês), "Bom dia / Boa tarde /
   Boa noite" pela hora no fuso de São Paulo, o primeiro nome (do
   `/auth/eu`) e a frase do dia: quantas coisas esperam e quantas estão
   vencidas.
2. **O mais urgente:** um cartão com a primeira pendência na ordem da
   rota (vencidos primeiro, `fluxo-app.md` T-03). No computador, com o
   ícone do tipo, a descrição inteira, a data do prazo, a NC e os
   responsáveis com avatar, e **Ver a NC** + **Abrir a ação**. É um
   **atalho**: o item continua na gaveta dele, senão a contagem da gaveta
   mentiria. Sem pendência, o cartão não aparece.
3. **Para você hoje, em gavetinhas:** uma gaveta por grupo, na ordem dos
   grupos abaixo, com o ícone, o nome, a contagem e o ⌄/⌃. O cabeçalho tem
   fundo `fundo/pagina` e 48 px; o conteúdo, 16 px acima e abaixo. **No
   celular, as gavetas começam fechadas** (um tipo só já vem aberto); **no
   computador, abertas**. Só aparecem os grupos com itens; os tipos que a
   pessoa pode ter e estão vazios viram uma linha **"em dia"** no fim,
   com o ✓ (a Triagem só entra nessa conta para quem tem `APROVADOR` ou
   `GERENTE`). Cada linha: o rótulo do item (§10.3), a NC ou o motivo
   (Corrigir mostra o último motivo da reprovação, L7), o prazo com ícone e
   texto (vencido em vermelho, vencendo em âmbar, F3) ou o "há quanto
   tempo", e o › (ou o **Assumir**, na Triagem).
4. **Suas NCs** (só no computador): até 5 NCs da visão Minhas da T-04
   (`GET /ncs?minhas`), com a etapa, e o link **Ver todas as suas NCs**.
5. **O vazio, em dois casos** (a `impeccable`): **em dia** ("Você está em
   dia" + "Quando alguém pedir sua aprovação ou um prazo chegar perto,
   aparece aqui.") e **primeiro dia** ("Aqui aparece o que espera por
   você" + os tipos em linguagem de gente). Os dois com o **Ver as NCs** e
   sem o selo na barra.

Grupos na ordem: **Vencidas** → Aprovar → Corrigir → Verificar → Executar
→ Enviar para fechamento → Triagem → Menções → Rascunhos. "Assumir" na
triagem define a própria pessoa como aprovadora (da NC ou do filho sem
aprovador), sem precisar abrir o item. Os ícones são do lucide (o
conjunto do shadcn): alerta, prancheta com ✓ (Aprovar), lápis (Corrigir),
lupa com ✓ (Verificar), chave (Executar), pessoa com + (Triagem), @
(Menções), relógio (vence em breve), círculo com ✓ (em dia).

Componentes (degrau 1 do shadcn): `Card`, `Button`, `Avatar` e o
`Accordion` (Radix: teclado e leitor de tela prontos, `type="multiple"`).

### 7.2 T-04 Lista de NCs

Decisão (f) da B2, 2026-10-23, a estreia da `/desenhar` (Figma, página
Decisões (histórico), seção "Decisão (f)"; as referências, o Qatalog e o
Jira Cloud, no `docs/identidade/referencias-interface.md`). Comparadas a
tabela plana com pílulas (a A, escolhida) e a lista agrupada por etapa,
com a folha de filtros (a B, que ficou como opção do computador). O quadro
(kanban) ficou de fora: arrastar o cartão muda a etapa, e aqui a etapa é
calculada (`fluxo-app.md` §4), ninguém a move.

**Revista em 2026-10-26** para o estilo das telas novas (T-03, T-08, T-09),
a pedido de Matthew ("ficou meio dissonante"); a estrutura da decisão (f)
continua.

**Computador:** a tabela plana, com o cabeçalho no fundo leve das gavetas.

```
Não Conformidades                                           [＋ Nova NC]
38 abertas · ⚠ 3 com prazo vencido
Todas 38   Minhas 9   Vencidas 3
(⌕ código ou título) (Estado ⌄) (Etapa ⌄) (Setor ⌄) (Mais filtros ⌄)      ≡ Agrupar: nenhum ⌄

 Código        Título                   Estado            Etapa                        Setor         Com quem  Detecção
 NC-2026-0045  Rótulo ilegível          (● Aberta)        🏷 Aguardando classificação   (Expedição)   (CR)      22/09/2026
 NC-2026-0042  Vazamento na linha 3     (● Aberta)        🔍 Em investigação            (Produção)    (FS)(CR)  15/09/2026
               ⚠ AC vencida há 2 dias
 NC-2026-0038  Atraso na calibração     (● Em aprovação)  🕒 Aguardando aprovação…      (Metrologia)  (FS)      02/09/2026
 Mostrando 6 de 38                                                                    ( Carregar mais )
```

**Celular:** um cartão por NC, em três linhas justas (12 px de respiro, 2 px
entre as linhas), todas na mesma margem.

```
┌────────────────────────────────┐
│ NC-2026-0042 · Produção (●Aberta)
│ Vazamento na linha 3           │
│ ⚠ AC vencida há 2 dias         │
│ 🔍 Em investigação     (FS)(CR) │
└────────────────────────────────┘
```

- **O estado** é a **caixinha cinza com o ponto na cor do estado** (Aberta,
  Em aprovação, Fechada), nos dois tamanhos.
- **A etapa** tem **um ícone por etapa** (etiqueta: classificação; lupa:
  investigação; escudo: contenção; bandeira: pronta para fechamento; relógio:
  aguardando aprovação; círculo com ✓: fechada). Sem barra de progresso: a
  etapa é a primeira regra que vale, não uma sequência (`fluxo-app.md` §4).
- **O prazo vencido** vem com o ⚠ vermelho e o texto, embaixo do título e na
  frase do topo.
- **Com quem:** os avatares dos responsáveis da NC (o traço Humana da marca).
- **Os filtros e a busca** são pílulas arredondadas; as visões ganham a
  contagem.

1. **A visão e o filtro têm caras diferentes.** As visões (Todas · Minhas
   · Vencidas) são abas no computador e um controle segmentado no
   celular; os filtros são pílulas com ⌄. Antes, no celular, eram pílulas
   iguais, e o "Filtros" parecia uma quarta visão.
2. **O filtro ativo mostra o valor e sai com um toque:** a pílula fica
   escura, com o valor e o ✕ ("Etapa: Em investigação ✕"). Vale também
   para os filtros que chegam prontos pelo link dos Relatórios (J12).
3. **No celular, a pílula abre uma folha** que sobe do rodapé, com as
   opções e a contagem de cada uma, o "Limpar" e o "Ver 20 NCs". A pílula
   tem 32 px de desenho e **44 px de área de toque** (§9); as mais usadas
   vêm primeiro (Etapa, Estado, Setor), porque as últimas ficam fora da
   tela, na rolagem para o lado.
4. **Agrupar por etapa, opcional e só no computador** ("Agrupar: nenhum"
   por padrão): para quem gerencia a fila, os grupos por etapa com a
   contagem ("Em investigação · 20"), e as fechadas recolhidas.
5. **A busca fica visível.** No celular, ela some ao rolar a lista para
   baixo e volta ao rolar para cima (o movimento é da B3, gesto 5, §6.2).
   Sem "puxar para revelar": num app web, o gesto briga com o atualizar do
   navegador, e o §7.3 já o reserva. Esta busca filtra só a lista; a lupa
   da barra abre a busca geral, e a **Nova NC** fica no topo da T-04
   (decisão (n), que tirou o ＋ da barra).
6. **O que a API ainda não dá:** a etapa, o setor e o prazo vencido (L5) e
   a busca por texto, na C1; e o **total e as contagens** (o "38 abertas",
   o "Mostrando 6 de 38", o "Ver 20 NCs", a contagem dos grupos): a lista
   devolve só a página e o cursor (`fluxo-app.md`, L10, na C1).

Paginação por "Carregar mais" (a API usa cursor, não páginas numeradas).

### 7.3 T-06 Detalhe da NC (computador)

Revisto em 2026-10-23 (decisão (g) da B2; Figma, página Decisões
(histórico), seção "Decisão (g)"; as referências, o Deel, o Linear, o
incident.io e o Jira, no `docs/identidade/referencias-interface.md`).

```
┌──────────────────────────────────────────────────────────────────────┐
│ █ NC-2026-0042 · Vazamento na linha 3     [Enviar p/ fech. ⓘ][Salvar][Mais ▾] █ │
│ █ ● Aberta  Em investigação · Contenção em andamento  (◐◐◐◐)         █ │
├───────────────────────────────────────────────┬──────────────────────┤
│ DADOS                                    [✎]  │ [💬 Atividade  ① ›]   │
│ Descrição, requisito, processo, setor, origem │ 1 comentário novo    │
│ Classificação  (Maior) CL-2026-0011           ├──────────────────────┤
│ Detectada em, cliente                         │ CHECKLIST            │
├───────────────────────────────────────────────┤ ▮▮▯▯▯▯ • 2 de 6       │
│ ITENS DA NC • 1 de 4 fechados ▮▯▯▯            │ ✓ Classificação      │
│                [⧉] [Ordenar ▾] [☰|▦] [+ Novo item ▾] │ ⧗ Investigação ›     │
│ › CLASSIFICAÇÃO 1 · fechada            + Nova │ ◉ Contenção ›        │
│ ⌄ CONTENÇÃO 1                          + Nova │ ◌ Riscos revisados › │
│   CT-2026-0019 · Isolar o lote 42…  ● Aberta  (CR) Ciclano Reis  25/09 │
│ ⌄ INVESTIGAÇÃO 1                       + Nova ├──────────────────────┤
│   IV-2026-0007 · A junta resseca…   ⧗ Em apr. (FS) Fulana Souza   —   │
│ ⌄ AÇÃO CORRETIVA 1 · nasce de uma investigação aberta │ ATRIBUIÇÕES │
│   AC-2026-0003 · Trocar o fornec…   ● Aberta  (FS) Fulana  ⚠ Vencido │
│ › VERIFICAÇÃO 0 · nasce sozinha ao finalizar uma ação │ (BL) Beltrana [Aprovadora] │
├───────────────────────────────────────────────┤ (FS) Fulana [Responsável] │
│ ENVIO PARA FECHAMENTO                         │ ANEXOS (3)  [+ Anexar]│
│ Riscos revisados · Mudanças no SGQ            │                      │
└───────────────────────────────────────────────┴──────────────────────┘
```

1. **A capa da NC** (decisão (u), 2026-10-30; o gesto 1 da casa, §6.2):
   o código e o título, o estado, a etapa e os indicadores, a fila dos
   envolvidos e as ações à direita, numa **capa plana**, igual à dos
   filhos: o `fundo/card`, a borda `borda/padrao` e os cantos em
   `raio/card`; o estado e os avatares em `fundo/selecao`. Sem luz e sem
   vidro: a NC é tela de trabalho, e a luz atrás dela disputava com a cor
   que diz o estado (o azul de Aberta e o violeta de Em aprovação ficavam
   dentro do brilho). **Antes** (a decisão (s), 2026-10-29): uma barra de
   vidro líquido com a luz do Prism refratada no canto esquerdo, parada ou
   em movimento pela Minha conta; saiu porque "fomos perdendo a vibe
   minimalista" (Matthew). O protótipo da (s), como histórico:
   https://claude.ai/artifact/E6KQoDA3W9KhUGnkqrFC8t.
2. **Os Dados** trazem a **classificação vigente** (a última aprovada,
   PRD Q19) como tag, mesmo repetida nos Itens: é o que mais diz sobre a
   NC. O ID fica em cinza ao lado da tag.
3. **Os Itens da NC num cartão só**, na ordem do processo
   (Classificação → Contenção → Investigação → Ação Corretiva →
   Verificação):
    - no cabeçalho, a contagem e o **medidor em segmentos** (um por item,
      os fechados preenchidos; acima de 10 itens, contínuo);
    - **Agrupar por tipo** (um botão de ícone, apertado quando ligado;
      ligado por padrão): os grupos **abrem e fecham**, com a contagem; o
      grupo todo fechado começa recolhido; o "+ Nova" fica no grupo, e o
      tipo que não pode ter um novo diz o porquê (RN-49). Desligado, a
      lista plana com o tipo como coluna;
    - **Ordenar** por estado (os abertos e vencidos primeiro) ou por
      criação;
    - **Lista ou Cartões**: na lista, as colunas alinhadas (o item com o
      ID em cinza, o estado, o responsável com o nome, o prazo); nos
      cartões, o ID pequeno e o estado com o avatar em cima, o título
      embaixo e o prazo quando existe. A escolha fica no navegador;
    - **o nome do responsável fica na lista** (o "de quem é" é das colunas
      mais lidas, e as iniciais sozinhas são ambíguas); só o avatar nos
      cartões, onde o espaço é pouco.
4. **O Envio para fechamento** (riscos revisados, mudanças no SGQ) vem
   **depois** dos Itens: é o último passo.
5. **A coluna lateral:** o botão **Atividade** em cima (cinza, com o que é
   novo: "1 comentário novo · 6 eventos" e o selo), o **checklist** com um
   ícone por estado (✓ atendido, ⧗ em aprovação, ◉ aberta, ◌ a preencher)
   e a seta nos pendentes, as **atribuições** uma pessoa por linha, com o
   avatar e a função como tag (a da aprovadora escura), e os **anexos**.
6. **O feed não fica na página:** o botão Atividade abre um **painel à
   direita, de 380 px, que empurra a página** (sem cobrir o conteúdo),
   com Tudo · Comentários · Histórico, o feed inteiro e o campo de
   comentário. **Com o painel aberto, a coluna lateral sempre se recolhe**
   numa faixa de resumo no topo do conteúdo (o checklist com o medidor, as
   pessoas com as tags, os anexos), de altura igual, cada parte abrindo o
   conteúdo inteiro; com ela aberta, a tabela de itens apertava
   (Matthew, 2026-10-23).
7. **O feed** (nos dois tamanhos): os **dias** como cabeçalho; os
   **eventos** numa linha do tempo, com um ícone por tipo e o código do
   item, e o **antes → depois** nas mudanças (a `Auditoria` guarda os
   dois); os **comentários** em cartão, com o avatar, a @menção em negrito
   e o **Responder** (só nos comentários: responder a um evento é
   comentar a NC). O botão do campo é "Comentar" (o "Enviar" é o nome do
   submeter, §10.2). **O feed é só da NC** (PRD Q25, 2026-10-26): ele
   junta os eventos de todos os filhos, e só se comenta aqui. O atalho
   "Atividade deste item" de um filho (§7.4) abre este feed filtrado por
   ele, com o filtro à vista (o código do filho, que se tira com um toque).

**No celular** (decisão (b) da B2, 2026-10-22; Figma, página Wireframes,
seção "Decisão (b) · Detalhe da NC no celular"): um bloco escuro com o
título no topo e a página em quatro abas.

```
┌──────────────────────────────┐
│ ←  NC-2026-0042            ⋯ │ ┐
│ [● Aberta]          (◐◐◐◐)   │ │
│ Vazamento na linha 3         │ │ bloco do título
│ ⌕ Em investigação ·          │ │
│   Contenção em andamento     │ ┘
│ Resumo  Detalhes  Itens (3)  Feed │
│──────────────────────────────│
│ conteúdo da aba              │
│                              │
│ [Enviar p/ fechamento ⓘ] [Salvar] │
└──────────────────────────────┘
```

1. **A barra do topo:** voltar, o código e o ⋯.
2. **O bloco do título** (o "título grande" do Fresha). **Desde a decisão
   (u)** (2026-10-30): a **barra do topo** (o voltar, o código e o ⋯) fica
   **branca e sólida** (`fundo/card`; Matthew, na (s): "mantém a barra
   branca nos celulares"), e o bloco do título embaixo dela é a **capa
   plana** da NC, a mesma dos filhos (`fundo/card` e um fio embaixo), com
   os cantos de baixo em `raio/folha`, sem luz. O respiro em volta do fio é
   igual dos dois lados: 16 px da última linha da capa até ele, e 16 dele
   até o texto das abas (4 px do corpo e os 12 da folga da própria aba,
   que guarda o alvo de 44 px). Na (s), o bloco era a barra de vidro, com a
   luz do Prism atrás. Antes, em
   `fundo/destaque`, token novo para a B3: no claro, o grafite
   (#1C1C1F); no escuro, um degrau **acima** da página e dos cartões
   (#1D1D21), porque a página já é quase preta. Dentro dele, de cima para
   baixo:
    - o **estado** na caixinha e, à direita, a **fila dos envolvidos**
      (o `Avatar` de 24 px lado a lado, a 4 px, sem sobrepor: sobreposto, ele
      escondia a primeira letra do vizinho; gerados pelo nome, `docs/marca.md`; o toque abre as
      atribuições em Detalhes; para o leitor de tela, "4 envolvidos:
      Beltrana (aprovadora), Fulana, Ciclano, Deltrano");
    - o **título grande e inteiro** (até 200 caracteres, `nc.schema.ts`),
      sem corte;
    - a **etapa** e, ao lado, os **indicadores** que valerem
      (`fluxo-app.md` §4); com os três, a linha pode quebrar.
3. **Ao rolar para baixo**, o bloco encolhe e o título vai para a barra
   em 1 linha; **ao voltar ao topo**, ele reaparece inteiro (o "título
   grande" do iOS). Sem gesto novo: puxar além do topo já é o "puxar para
   atualizar". Com movimento reduzido, a troca acontece sem animação.
4. **As abas** (abre no Resumo; a pendência de menção abre no Feed):
    - **Resumo:** a descrição em até 3 linhas, com "Ler mais"; o checklist
      de fechamento; a atividade recente (3 eventos, com "Ver tudo").
    - **Detalhes:** a descrição inteira; os dados; o envio para fechamento
      (riscos revisados e mudanças no SGQ, campos de texto); as
      atribuições, uma pessoa por linha, com o avatar e a função como
      tag (Aprovadora, Responsável); a classificação vigente como tag nos
      dados; os anexos.
    - **Itens (N):** o medidor e o "+ Novo item"; os grupos por tipo, que
      abrem e fecham, com a contagem e o "+ Nova"; os itens em cartões com
      fundo (o ID pequeno, o estado e o avatar em cima, o título, o prazo),
      sem divisórias, porque os cartões já separam.
    - **Feed:** completo, a mesma linha do tempo do computador (item 7,
      acima); o campo de comentário toma o lugar da barra de ações.
    - As **abas** são iguais na largura, a ativa em negrito com o traço
      grosso e a contagem dos itens numa pílula (o Deel; o componente
      `Shell/Abas do item`).
5. **A barra de ações** (`fluxo-app.md` §7) fica fixa no rodapé no
   Resumo, em Detalhes e em Itens.

As alternativas que ficaram de fora (as abas Resumo · Itens · Feed, a
página única no estilo do Linear e os cabeçalhos intermediários) estão na
mesma seção do Figma, como registro. A T-07 no celular **não** segue
este padrão: é uma página só, sem abas (decisão (h), §7.4).

### 7.4 T-07 Itens filhos: o padrão, e a Ação Corretiva

**O padrão dos cinco** (decisão (h) da B2, 2026-10-26; Figma, página
Decisões, seção "Decisão (h) · o celular dos filhos"; referências: o
Linear e o GitHub):

1. **O bloco do título claro** (§6.2, gesto 1): a NC em cima (o caminho
   de volta), o **tipo** como título, o estado e os envolvidos embaixo; o
   código na barra de cima. No computador, as ações à direita do bloco.
2. **No celular, tudo empilhado numa página só, sem abas:** o formulário
   do tipo, as atribuições (uma pessoa por linha, com as tags), os anexos
   e o atalho; a barra de ações fixa no rodapé. As abas como as da NC
   foram a variante A, recomendada pelo Claude e não escolhida (ficaram
   na seção da decisão).
3. **Sem feed próprio** (PRD Q25): no lugar, o atalho **"Atividade deste
   item · N eventos · no feed da NC"**, que abre o feed da NC filtrado por
   ele, **sem sair do filho** (Matthew, 2026-10-26): no computador, o
   painel Atividade da NC, empurrando a página; no celular, o mesmo painel
   como **folha que sobe**, com o filho escurecido atrás (a alça e o "×"
   fecham). O filtro aparece como a pílula "Só este item: CT-2026-0019 ×";
   o "×" mostra o feed inteiro da NC, o mesmo da página da NC. Um link
   "Feed da NC-2026-0042 ›" leva à NC de fato. Não há campo de comentário
   no filho: o campo do painel comenta na NC.
4. O formulário **sem cabeçalho** que repita o tipo (o título do bloco
   já diz).

**A Ação Corretiva** (revista em 2026-10-26, na B2):

```
NC-2026-0042 · Vazamento na linha 3 › AC-2026-0003
Ação Corretiva                 [ Finalizar execução ] [ Salvar ] [ Mais ▾ ]
● Aberta  ✓ Plano aprovado · ⚠ Vencido há 2 dias  (BL)(FS)(CR)

PLANO (aprovado · só leitura), em grade de duas colunas
  Descrição                       Instruções de verificação
  Prazo                           Investigação  IV-2026-0007 ›
EXECUÇÃO
  Executada em [dd/mm/aaaa] (Hoje) (Ontem)   ┌ área de arrastar ┐
  Prazo do plano: 19/10 · vencido há 2 dias  │ fotos ou PDF     │
  Para finalizar: a data e a evidência.      └──────────────────┘
  Evidência [ o que foi feito                                    ]
─── atribuições · anexos · Atividade deste item › ───
```

1. **Empilhado, em toda largura:** o Plano em cima, a Execução embaixo.
   Lado a lado, as duas colunas apertavam abaixo de 1440 e deixavam um
   vazio embaixo do Plano só de leitura. O Plano aprovado vira um
   **resumo em grade** (Descrição | Instruções; Prazo | Investigação), e a
   Execução usa **as mesmas duas colunas**: a data com a ajuda (o prazo do
   plano e o que falta para finalizar) à esquerda, a área de arrastar à
   direita, na altura da linha; a Evidência embaixo, na largura toda.
2. **O plano em edição** (antes da aprovação) usa a mesma grade, com os
   campos: Descrição | Instruções; o Prazo com os atalhos Em 15 dias e Em
   30 dias | a Investigação fixa ("o vínculo não muda", RN-49). A Execução
   aparece fechada ("abre depois que o plano for aprovado"), e o botão é
   **Enviar plano para aprovação**.
3. **Finalizar execução** abre um diálogo (no celular, uma folha):
   "A ação fecha, sem nova aprovação, e a Verificação nasce para a
   Beltrana Lima", com **"Verificar em quantos dias?"** e a data calculada
   embaixo (o `diasParaVerificar` da API).
4. **Em tela menor:** abaixo de 1440, a coluna lateral vira a **faixa de
   resumo no topo** (Atividade deste item · Atribuições · Anexos), a mesma
   da NC com a Atividade aberta (§7.3). A regra vale para todos os
   filhos: quem decide é a largura da coluna principal, não o aparelho.
5. **No celular:** o Plano com as instruções e a investigação; a
   Execução com o campo de data e a mesma ajuda; o prazo numa linha
   própria embaixo do estado.

**Dois estados do padrão** (B2, item 14, 2026-10-27): depois de uma
**reprovação**, o item volta para aberto com um aviso no topo, "Reprovada
pela <aprovador> em <data>", o motivo entre aspas e "Corrija e envie de
novo" (L7; some no próximo envio e continua no feed da NC). O item
**fechado** é só leitura: os blocos viram linhas de rótulo e valor (como
o "Sobre a NC"), a barra de ações some, o "+ Anexar" e o "+ Adicionar
responsável" também (RN-45, RN-47), e embaixo do título vai "Fechada em
<data> · aprovada pela <aprovador>"; Contenção, Classificação e
Investigação fechadas não reabrem: cria-se outra (RN-42).

### 7.5 T-07 Investigação A3 (computador e celular)

```
NC-2026-0042 › IV-2026-0007 · A junta resseca antes…      ● Aberta
[ Enviar para aprovação (bloqueado ⓘ) ]  [ Salvar ]  [ Mais ▾ ]
┌────────────────────┬───────────────────────────────────────────────┐
│ ÍNDICE A3          │ REAL PROBLEMA                                 │
│ ✓ Percepção inicial│ [ texto                                     ] │
│ ✓ Descrição        │                                               │
│ ✓ Real problema    │ ISHIKAWA                                      │
│ ◐ Ishikawa         │ Método · Máquina · Material · Mão de obra ... │
│ ○ Causa direta     │                                               │
│ ○ 5 Porquês        │ HIPÓTESES                        [+ Hipótese] │
│ ○ Causa raiz       │  #  Descrição            Ishikawa  Classific. │
│ ○ Contramedidas    │  1  Junta ressecada      2         Causa dir. │
│ ○ Check efetivid.  │  2  (incompleta)         —         —      ⚠   │
│                    │ ...                                           │
│ Ações vinculadas   │                                               │
│  (nenhuma) [+ AC]  │                                               │
└────────────────────┴───────────────────────────────────────────────┘
```

O índice fica fixo ao rolar. ✓ preenchida · ◐ parcial · ○ vazia.

**O computador com o desenho do celular** (B2, 2026-10-26, pedido de
Matthew: "tenta deixar o PC parecido com o celular"). As duas visões saem do
mesmo construtor, então são iguais por construção; muda só o que o estado
pede (quem preenche tem os campos, o "⋯", o "+ Causa" e o "+ Hipótese").

1. **O bloco claro** (com "Salva por…" ou "Enviada por…" na linha de
   indicadores) e, como a página não tem coluna lateral, a **faixa de
   resumo da T-06**: três cartões, a **Atividade deste item** com o mesmo
   desenho do atalho dos outros filhos (abre o painel Atividade da NC,
   empurrando a página, já filtrado por "Só este item"), as
   **Atribuições** (o avatar e a etiqueta da aprovadora, a pilha e a
   contagem dos responsáveis) e os **Anexos** (o clipe e a contagem). As
   duas últimas abrem com o "⌄" uma lista que cai da faixa: as pessoas com
   as etiquetas e o "+ Adicionar responsável"; os anexos com o "+ Anexar" e
   a **área de arrastar** (o componente `AreaDeArrastar`).
2. **Cada seção é um cartão com o título e a frase do que ela é**, as
   mesmas das etapas do celular; os campos sem o rótulo que repetiria o
   título.
3. **O Ishikawa em três colunas** (duas filas de três categorias, do mesmo
   tamanho por fila), com a anatomia da causa do celular (o número no
   círculo, a origem embaixo) e a legenda com os ícones.
4. **A tabela das hipóteses é a mesma nas duas visões:** o número, a
   hipótese com o como verificar, a causa no Ishikawa e a classificação
   (o ícone e o nome, ou "Falta classificar" em vermelho).
5. **A causa direta mostra de onde veio:** "◆ Da hipótese 2 · causa 2 ·
   Material" em cima do texto; sem hipótese de causa direta, a caixa
   "Nenhuma hipótese marcada…" com o atalho para as hipóteses.
6. **Os 5 porquês na linha do tempo do celular** (o real problema de
   ponto de partida, os porquês ligados por um fio; na leitura, terminando
   na causa raiz). Substitui os degraus da regra 2 abaixo.
7. **Contramedidas e check em cartões:** a contramedida com o código, o
   título e a linha do estado do plano, do prazo e do responsável. **O
   check é uma linha curta por contramedida** (Matthew, 2026-10-26: com
   várias, ele ficaria imenso): o código e o título, um **mini andamento**
   (três ícones ligados, com o passo atual escrito) e o "⌄"; aberta, ela
   mostra o completo num painel só, sem caixas esticadas: o como
   verificar, **quem vai verificar e quando** (o prazo sai do Finalizar
   execução) e o **andamento vertical** (Plano → Execução → Verificação),
   separados por uma divisória no computador e empilhados no celular. Os
   desenhos mostram duas ações (a AC-2026-0004, "medir a dureza no
   recebimento", ataca a outra metade da causa raiz), uma aberta e uma
   fechada.

**As duas visões** (decisão (c) da B2, 2026-10-22), as duas no Figma:

- **Quem preenche** (`ABERTO`, o desenho acima): o progresso no topo do
  índice ("5 de 10 etapas completas", com uma barra), as seções como
  campos editáveis, o "+ Hipótese", e o Enviar para aprovação bloqueado
  com a lista do que falta aberta embaixo dele (por exemplo, "Causa raiz:
  pelo menos 20 caracteres", "Hipótese 2: falta a classificação",
  "Plano da AC-2026-0003: ainda em aprovação"). No "Mais", o Cancelar
  (RN-50).
- **O aprovador** (`EM_APROVACAO`): tudo só para leitura, com Aprovar e
  Reprovar. **Sem "+ Nova ação corretiva"**: a ação só nasce ligada a uma
  investigação aberta (RN-49).

**Três regras das seções** (Matthew, 2026-10-22, valem nas duas visões):

1. **O Ishikawa é numerado.** Cada causa ganha um número, e é por ele que
   a hipótese se liga ao diagrama (o `numeroIshikawa` da hipótese é um
   número, não a categoria); a coluna da hipótese mostra "4 · Meio
   ambiente". Ao lado da causa, o símbolo da classificação da hipótese:
   ◆ causa direta, ◇ fator contribuinte, × sem relação; sem símbolo, a
   causa ainda não tem hipótese classificada. A legenda fica embaixo do
   diagrama, e o símbolo nunca vem sozinho: a tabela das hipóteses repete
   o texto, e o leitor de tela lê o nome. Losango e × para não confundir
   com o ✓ ◐ ○ do índice.
2. **Os 5 porquês em cadeia:** cada porquê ligado ao anterior por um fio,
   numa linha do tempo, do real problema até a causa raiz (2026-10-26: no
   lugar dos degraus, a mesma estrutura do celular nos dois tamanhos).
3. **O check de efetividade não se preenche:** ele resume, para cada
   contramedida, o código e o título da ação, as instruções de
   verificação do plano (`instrucoesVerificacao`) e o andamento ("a VE
   nasce ao finalizar a execução"; depois, a Verificação e o resultado).
   No índice, ele conta como completo quando toda contramedida tem as
   instruções.
4. **Toda hipótese diz como vai ser verificada** (Matthew, 2026-10-26):
   o campo **Como verificar** fica entre a causa no Ishikawa e a
   classificação, que é o resultado do teste. Sem ele, a hipótese está
   incompleta e trava o envio (PRD Q26, RN-24). O banco ainda não tem o
   campo (`fluxo-app.md` L13, na C2).
5. **A causa direta vem da hipótese marcada como causa direta**
   (Matthew, 2026-10-26): a seção traz a resposta da hipótese, pronta
   para confirmar ou ajustar a redação; com mais de uma, todas; com
   nenhuma, a seção não pede texto, diz "Nenhuma hipótese marcada como
   causa direta ainda" e leva às hipóteses. O envio exige ao menos uma
   hipótese marcada como causa direta (PRD Q26, RN-24).

**No celular** (decisão (i) da B2, 2026-10-26; Figma, página Decisões,
seção "Decisão (i) · a Investigação no celular", e a seção "Celular · 4c ·
Investigação"
da página Wireframes; referências: Cleo AI, Chime, Shopify e Public).
Matthew: "nem todos os trabalhadores aqui possuem computador". Revê o
princípio 4 do `fluxo-app.md` §1.

1. **Quem preenche: uma etapa por tela.** A entrada é o índice das 10
   etapas numa lista compacta (a variante B, como a Shopify), com o
   progresso ("5 de 10") num medidor em segmentos e o ✓ ◐ ◌ de cada
   etapa; só as etapas pela metade dizem o que falta ("Falta classificar
   a hipótese 2"). Embaixo, as atribuições, os anexos e o atalho da
   atividade; no rodapé, o Enviar para aprovação bloqueado.
2. **A tela da etapa** (como a Public): a seta para o índice, "IV-2026-0007
   · Etapa 4 de 10", a barra de segmentos (escuro é completa) com um
   ponto embaixo da etapa atual; o título, a frase do que a etapa é, um
   lembrete do que veio antes e o conteúdo; no rodapé, **Anterior** e
   **Salvar e próxima** (o salvar é sempre um botão, U4; sair com algo não
   salvo pergunta). A última, o Check de efetividade, só tem leitura e
   termina em "Voltar ao índice".
3. **As etapas com estrutura:** o **Ishikawa** com um mapa das seis
   categorias em blocos de duas colunas (do mesmo tamanho por fila) e um
   cartão por categoria, com as causas numeradas, o "⋯" e o "+ Causa"; as
   **Hipóteses** em cartões (o número, a causa no Ishikawa num seletor com
   a lista numerada, o Como verificar e a classificação em pílulas com os
   ícones); os **5 Porquês** numa linha do tempo, do real problema até o
   link para a causa raiz.
4. **A anatomia da causa:** o número num círculo, em negrito; o texto; e
   uma linha de origem embaixo, com o ícone da classificação e a
   hipótese ("◇ Fator contribuinte · hipótese 1", "Hipótese 2 · falta
   classificar", "Sem hipótese ainda"); no mapa, a versão curta ("◇
   hipótese 1"). Os três símbolos são ícones de 12 px, não caracteres (a
   Figtree não os tem, e cada um saía de um tamanho).
5. **O aprovador: uma página corrida de leitura**, com as etapas em
   cartões, o Ishikawa no mesmo mapa, as hipóteses com a verificação e a
   origem, os 5 porquês na linha do tempo terminando na causa raiz, e
   Reprovar e Aprovar no rodapé; um link leva à investigação inteira no
   computador. A variante A da entrada (os cartões, como a Cleo e a Chime)
   ficou na seção da decisão.
6. **Como ficou (C-7, 2026-12-07):** abaixo de 640 px e só para quem
   preenche (`EtapasNoCelular`, em `formulario-a3.tsx`). O índice é a
   lista das 10 etapas, com o ✓ ◐ ○ e o medidor em segmentos; as
   Anotações, quando existem, ficam embaixo do índice. **Sem o "o que
   falta"** por etapa no índice: a lista do que falta continua no Enviar
   para aprovação. O **Salvar e próxima** envia o formulário da página
   (o mesmo do Salvar) e já vai para a próxima; as etapas que não estão
   na tela continuam montadas, escondidas, e nada do que foi digitado se
   perde. **Sair com algo não salvo não pergunta** (como no resto da
   página). Quem só lê (o aprovador) recebe a página corrida de sempre,
   com o Aprovar e o Reprovar na barra.

### 7.6 T-05 Nova NC (celular)

Revista em 2026-10-23 (o gesto 4 da casa, §6.2): os campos em grupos com
nome, a regra como ajuda fixa e os responsáveis também no celular.

```
┌────────────────────────┐
│ ✕  Nova NC             │
├────────────────────────┤
│ O QUE ACONTECEU        │
│ Título                 │
│ [                    ] │
│ Pelo menos 5 caracteres│
│ Descrição              │
│ [                    ] │
│ Pelo menos 20 caract.  │
│ Detectada em  [hoje   ]│
│ Origem        [      ▾]│
│ ONDE                   │
│ Setor         [      ▾]│
│ Processo afetado  ...  │
│ Cliente (opcional)     │
│ O QUE FOI VIOLADO      │
│ Requisito violado ...  │
│ Responsáveis (você + …)│
│ [📷 Tirar foto/anexar] │
├────────────────────────┤
│ [Salvar rascunho][Publicar]│
└────────────────────────┘
```

"Detectada em" já vem com **hoje**. O botão de anexo abre a câmera no
celular. A regra do título (5 caracteres) e da descrição (20) é a do
`nc.schema.ts`, numa ajuda fixa embaixo do campo, nunca só no
placeholder. No computador, os mesmos três grupos, com os responsáveis e
os anexos na coluna da direita. Os responsáveis na criação ainda não
existem na rota (a C1: "NC criada com colaboradores").

### 7.7 T-01 Login

```
┌──────────────────────────────────────┐
│                                      │
│  QualityHub                          │
│                                      │
│  Entrar                              │
│                                      │
│  E-mail                              │
│  [                                 ] │
│  Senha                               │
│  [                             👁 ]  │
│  [ ] Manter conectado                │
│                                      │
│  [            Entrar              ]  │
│                                      │
│  Esqueceu a senha? Peça um novo      │
│  convite ao administrador.           │
│                                      │
│  ──────────────────────────────────  │
│  [logo da empresa, monocromático]    │
└──────────────────────────────────────┘
```

No computador, o cartão fica centralizado sobre o `--background`; no
celular, ocupa a largura toda. É a única tela com a marca no centro
(o logotipo provisório, `docs/marca.md`) e com a **assinatura** da
empresa embaixo (§1), como texto de apoio.

**O fundo** (decisão **(r)** da B3, 2026-10-29, que substitui a (o); o checklist da revisão, §0). Atrás do cartão,
na **tela inteira**, no computador e no celular (Matthew testou o tablet em pé: "ficou lindo"), o **Prism** do React Bits:
um prisma de luz em WebGL que gira em 3D devagar (`animationType="3drotate"`, `timeScale` 0,25), no **espectro
original** (sem os tons da marca), com a resolução em 0,4 (o efeito é difuso; mais baixo pesa menos) e, no claro, a
luz desenhada como tinta (`lightMode`). Os outros valores, os do exemplo do React Bits (`height` 4,1, `baseWidth` 6,7,
`scale` 3,6, `colorFrequency` 2,5, `glow` 1,3, `hoverStrength` 0,7, `inertia` 0,11). É decorativo (o canvas é
`aria-hidden`) e, com o "reduzir movimento", fica parado, sem a entrada nem o giro. **Sem WebGL2**, o fundo liso. O
protótipo descartável: https://claude.ai/artifact/WKunQ3US2x77UHBkYZcfKy. É a **exceção** ao "orbe girando como enfeite" do `docs/marca.md` (a regra continua
valendo no resto) e ao critério de licença da escada (MIT + Commons Clause: pode usar no produto, até pago, mas não
revender o componente); as duas, decisão de Matthew. O caminho até ele (o tecido e o prisma no Figma, que não mostra
shader) fica na seção da decisão. **Como ficou (C-8, 8.5, 2026-12-06):** `lib/prism.ts`, o porte do protótipo para
WebGL2 puro, sem o `ogl` do original (nenhuma dependência nova), só com os valores acima; para quando a aba some ou o
canvas sai da tela. Só no login e na definição de senha (a `TelaDeAcesso`): a capa da NC ficou plana na decisão (u).

**Antes, a (o)** (2026-10-28), **suspensa no mesmo dia** (Matthew): as telas
de acesso ficam sem fundo (o organismo e a faixa escondidos no Figma, não apagados; no celular, o conteúdo começa a 80 px
do topo, `espaco/10` além do padding da tela), e a **iridescência** (o tecido de holograma que ele trouxe do Threads,
como o _Iridescent Foil_ do dqnamo's kitchen) foi analisada na (r), junto com a (p), que a (s) substituiu. O que a (o) decidiu:
no computador, atrás do cartão, o **Estuary** do asciify (correntes de
letras em meio-tom que o cursor acende): Halftone, Hover Fluid, 0,4×,
célula de 9 px, opacidade de 20%, em grafite (`texto/principal`), o
organismo **Fundo do acesso** no Figma. É decorativo (`aria-hidden`), para
com o "reduzir movimento" (fica um quadro parado). No celular, onde o
formulário ocupa a tela, só uma **faixa no topo**, de 150 px, que se desfaz
antes do logo (a variante A, escolhida por Matthew; a B, o cartão sobre o
fundo, apertava os campos); o toque faz o papel do cursor. A cor dele espera a marca: a iridescência
é uma direção do símbolo (`docs/marca.md`). No código (C0): o pacote
`asciify-engine` (MIT, um mantenedor, dependências de GIF e vídeo; medir o
peso) ou o nosso, umas 100 linhas de canvas.

- **Erro de credencial:** uma mensagem só, no topo do formulário,
  "E-mail ou senha incorretos." (a API não diz qual dos dois errou).
- **Limite de tentativas** (5 por minuto, TRD §4.3): "Muitas tentativas.
  Espere um minuto e tente de novo."
- **Sem "esqueci minha senha"** no MVP (PRD §4.3): o caminho é o ADMIN
  gerar um novo convite (T-10), que também serve para redefinir.
- **Sessão expirada** (`fluxo-app.md` §8): volta para cá e, depois de
  entrar, para onde a pessoa estava.

### 7.8 T-02 Definir senha

```
┌──────────────────────────────────────┐
│  QualityHub                          │
│                                      │
│  Crie a sua senha                    │
│  Ela vale para entrar no sistema     │
│  daqui em diante.                    │
│                                      │
│  Nova senha                          │
│  [                             👁 ]  │
│  Mínimo de 12 caracteres             │
│  Repita a senha                      │
│  [                             👁 ]  │
│                                      │
│  [         Definir senha          ]  │
│                                      │
│  ──────────────────────────────────  │
│  [logo da empresa, monocromático]    │
└──────────────────────────────────────┘
```

Aberta pelo link do convite (`/definir-senha?token=…`, válido por 72 h).
A tela não mostra o nome nem o e-mail da pessoa (Matthew, 2026-10-21):
mostrar exigiria uma rota pública que lê o convite sem usá-lo, mais uma
porta sem login para proteger, e quem manda o link é o ADMIN, que já fala
com a pessoa.

- **Regra da senha:** 12 caracteres ou mais; o limite de 72 bytes só
  aparece se for atingido ("Senha longa demais"). "Repita a senha" é
  conferido só na tela.
- **Link vencido, já usado ou inválido:** uma mensagem só, "Este link
  não vale mais. Peça um novo convite ao administrador." (F5).
- **Sucesso:** vai para o Login, com o aviso "Senha definida. Entre com
  o seu e-mail."

### 7.9 T-07 Classificação

Desenhada **como fica depois da C2** (PRD Q22, pedido de Matthew em
2026-10-26): colaborador e aprovador excludentes por item, e a
Classificação **sem portão**.

```
← CL-2026-0011
NC-2026-0042 · Vazamento na linha 3 ›
Classificação              [ Concluir classificação ]  [ Salvar ]
● Aberta  (BL)

SOBRE A NC (só leitura)                              Abrir a NC ›
  Descrição · Requisito violado · Setor · Origem · Detectada em · Cliente
( ) Maior   Afeta o cliente, a segurança ou um requisito legal
( ) Menor   Desvio pontual, sem efeito no produto final
Justificativa
[ por que esta classificação                              ]
Mínimo de 20 caracteres
─── atribuições · anexos · Atividade deste item › ───
```

**Ler e depois classificar:** o cartão **Sobre a NC** vem antes do
formulário, com os dados da NC só para leitura (Matthew, 2026-10-26: a
tela do computador estava vazia, e quem classifica precisa ler a NC sem
sair da página). No celular, compacto: a descrição em 3 linhas e o "Ler
mais", como no Resumo da NC. Os dados vêm do `GET /nc/:id`.

**Quem conclui:** o **papel** decide, não a etiqueta. Só quem tem o papel
`APROVADOR` ou `GERENTE` cria, edita, publica e conclui (RN-20); para o
`EDITOR`, a tela é só leitura e a barra de ações some. Nas atribuições, a
pessoa que classifica aparece como **Responsável**: com a Q22, a
Classificação não tem aprovador. "Concluir classificação" leva direto a
`FECHADA`, como o Concluir da Verificação. **Não há Cancelar** (§7 do
fluxo): quando a classificação muda, cria-se outra. Por isso, aberta, ela
não tem o "Mais": nada iria nele.

**A conferir na C2** (PRD Q21): ao escolher **Menor**, entra uma seção
**Abrangência** (as NCs dos últimos 12 meses, para marcar as relacionadas,
e a justificativa específica na 3ª ocorrência). Ainda sem desenho: no
frame, uma nota.

### 7.10 T-07 Contenção

Revista em 2026-10-26 (B2, item 12).

```
NC-2026-0042 · Vazamento na linha 3 › CT-2026-0019
Contenção          [ Enviar para aprovação (bloqueado ⓘ) ] [ Salvar ] [ Mais ▾ ]
● Aberta  (BL)(CR)

SOBRE A NC (só leitura)                                  Abrir a NC ›
AÇÃO IMEDIATA
  Descrição [ o que foi feito para conter o problema ]  Mínimo de 20 caracteres
EXECUÇÃO   Preencha depois de executar: as duas são necessárias para enviar.
  Executada em [dd/mm/aaaa] (Hoje) (Ontem)
  Disposição   ( ) Aceito      Usado como está, com a liberação de quem pode autorizar
               ( ) Corrigido   Ajustado ou refeito até atender ao requisito
               ( ) Anulado     Descartado, cancelado ou recolhido
               ( ) Em análise  Separado, esperando a decisão
─── atribuições · anexos · Atividade deste item › ───
```

1. **Sobre a NC** antes da ação: quem contém precisa saber o que
   aconteceu (o mesmo cartão da Classificação, com a classificação
   vigente).
2. **A data** com o `CampoData` (Hoje · Ontem ao lado; o campo abre o
   calendário). **A disposição** em quatro cartões com a explicação, em
   duas colunas no computador e empilhados no celular. As explicações são
   uma proposta do Claude, a conferir com a analista (o PRD só diz que os
   termos são genéricos).
3. Publicada só com a descrição (mínimo de 20 caracteres); a data e a
   disposição vêm depois de executar. Sem elas, o "Enviar para aprovação"
   mostra a lista do que falta (J3). No "Mais", o Cancelar, para o
   aprovador ou o `GERENTE`.
4. **A Contenção nova (rascunho)**, nos dois tamanhos, vale de exemplo
   para os cinco tipos: "Rascunho" no lugar do código, o estado Rascunho,
   **Publicar** e Salvar, e o **Excluir rascunho** no "Mais". O aprovador da
   NC já aparece (RN-46), e o atalho da atividade não aparece: o filho só
   entra no feed da NC quando é publicado (RN-10).
5. **Fechada**, a tela mostra embaixo do cabeçalho: "Não resolveu? Crie
   uma nova contenção na NC" (RN-42: a contenção não se reabre). Ainda sem
   desenho (item 14 da B2, os estados).

### 7.11 T-07 Verificação

Revista em 2026-10-26 (B2, item 12).

```
NC-2026-0029 · Rebarba no flange › VE-2026-0001
Verificação                 [ Concluir verificação ] [ Salvar ] [ Mais ▾ ]
● Aberta  🕒 Vence em 5 dias  (BL)

SOBRE A AÇÃO AC-2026-0001 ›  (só leitura)
  Plano · Instruções de verificação · Evidência · Executada em
RESULTADO   ( ) Eficaz        ( ) Parcialmente eficaz      ( ) Não eficaz
            Nada mais acontece  Cria uma nova ação          Reabre a investigação
                                corretiva em rascunho       e a NC
  Conclusão     [ o que foi conferido e o que se viu ]
  Verificada em [dd/mm/aaaa] (Hoje) (Ontem)
─── atribuições · anexos · Atividade deste item › ───
```

1. **Sobre a ação** no lugar das instruções soltas: para verificar a
   eficácia, o que importa é a ação (o plano, as instruções, a evidência
   e quando foi executada); a NC continua no caminho de volta.
2. **O resultado em três colunas** no computador, com o efeito de cada
   um; no celular, empilhado. **A data** com o `CampoData`.
3. Nasce sozinha ao finalizar a execução da ação (J5), já aberta, nunca
   em rascunho. Desenhada **como fica depois da C2** (PRD Q22): a pessoa
   aparece só como **Responsável**; a Verificação não tem portão, e o
   aprovador nela não serve para nada. Hoje o backend a cria com o
   aprovador da ação como colaborador **e** aprovador
   (`acao-corretiva.service.ts:82-83`), o que a Q22 proíbe: na C2, ela
   nasce só com o colaborador (plano, linha da C2).
4. "Concluir verificação" é só do responsável com papel `APROVADOR` (§7
   do fluxo) e abre o `DialogoEfeito` com o efeito do resultado escolhido:

```
┌──────────────────────────────────────────────┐
│ Concluir como Não eficaz?                    │
│ A investigação IV-2026-0007 e a NC-2026-0042 │
│ serão reabertas.                             │
│                     [ Voltar ] [ Concluir ]  │
└──────────────────────────────────────────────┘
```

Eficaz: "Nada mais acontece." Parcialmente eficaz: "A ação não é criada
sozinha: os responsáveis recebem a pendência para criar outra ação em até
7 dias, pelo botão "Criar outra ação"." Depois de concluída, a página
mostra o aviso "Esta ação foi parcialmente eficaz. Falta criar outra ação
para completar a correção." com o botão; criada a ação, "A ação seguinte
já foi criada." e "Abrir a ação seguinte" (2026-12-05).

### 7.12 T-08 Relatórios

O painel da gestão e a **tela inicial do `GERENTE`** (`fluxo-app.md` §3).
Decisão (k) da B2 (2026-10-26), a C: a régua do Mercury, o "o que mudou"
do Linear e as colunas sem caixa do Mercury, com o tom do Investment
(`docs/identidade/referencias-interface.md`).

**Computador:**

```
Segunda, 26 de outubro
Boa noite, Beltrana
3 itens atrasados, o mais antigo há 9 dias · 38 NCs abertas

2025                                                                 2026
 mai jun jul ago set out [nov dez jan fev mar abr mai jun jul ago set out]
Últimos 12 meses · nov/25 a out/26

┌──────────────────────────────────────────────────────────────────────────┐
│ ∿ O que mudou nos últimos 12 meses                 Atualizado hoje, 21:00 │
│ ↗ Produção abriu 4 NCs a mais que no período anterior: são 14 das 38.     │
│ ✓ A eficácia das verificações subiu para 82% (eram 77%).                  │
│ ⚠ Uma ação a mais está atrasada: a AC-2026-0002, com Deltrano Alves, há 6 dias. │
└──────────────────────────────────────────────────────────────────────────┘

NCs abertas        ↗ │ Tempo médio até fechar ↗ │ Atrasadas            ↗ │ Eficácia             ↗
38                   │ 23 dias                  │ 3                      │ 82%
↑ 4 a mais que no    │ ↓ 4 dias a menos que no  │ ↑ 1 a mais que no      │ ↑ 5 pontos acima · 18 de 22
  período anterior   │   período anterior       │   período anterior     │ ███████████████▆▆▆▂
Por setor  Por origem│ Classificação Maior 26 d │ AC-2026-0003  ⚠ 2 dias │ ■ Eficaz 18 · 82%
Produção   14 · 37%  │ Classificação Menor 19 d │ AC-2026-0002  ⚠ 6 dias │ ■ Parcialmente eficaz 3 · 14%
▬▬▬▬▬▬▬▬▬▬▬▬        │  ╲╱╲__╱╲__  ── Maior     │ VE-2026-0002  ⚠ 9 dias │ ■ Não eficaz 1 · 5%
Expedição   9 · 24%  │  ┄┄┄┄┄┄┄┄  ┄┄ Menor      │                        │ Reincidência
...                  │                          │                        │ NCs reabertas 2 ›
```

1. **A régua do período** manda em tudo embaixo (decisão (u), 2026-10-30,
   pela barra da referência de Matthew, o _52W range_ de um app de
   mercado): o **trilho** são os últimos 24 meses (out/24 a out/26), o
   **período escolhido fica hachurado** (o hachurado quer dizer "o
   recorte", como na eficácia), e uma **marca com a dica** (nov/25) diz
   onde ele começa; embaixo, **as pontas** (out/24, "o começo do
   histórico"; out/26, "hoje"). Embaixo da régua, os **atalhos** (o
   `ToggleGroup`: Mês · 3M · 6M · 12M · Ano · Tudo no celular, com "3
   meses" por extenso no computador; o escolhido na pílula `fundo/selecao`)
   e a frase do período ("Últimos 12 meses · 38 NCs abertas no período").
   **Os atalhos escolhem, a régua mostra:** no celular a régua não se
   arrasta; no computador, arrastar a marca dá o **período livre** e
   desmarca os atalhos. "Tudo" hachura o trilho inteiro. A pílula tem 32
   px visíveis; no celular, a área de toque vai a 44 no código. (Antes:
   a régua dos meses, que se arrastava para os lados no celular.)
2. **O que mudou:** até 3 frases sobre o período, cada uma com ícone (o
   atraso com o ⚠ vermelho). A regra de qual mudança vale uma frase fica
   para a C7, com a analista.
3. **As 4 colunas sem caixa**, separadas por uma linha fina: o título com
   o **↗** (abre a lista de NCs daquele relatório, já filtrada, J12), o
   número grande, a comparação com o período anterior (seta e texto, nunca
   só cor), os rótulos sublinhados e a quebra. No celular, as colunas viram
   blocos empilhados, na mesma ordem.
4. **Os gráficos sem cor** (Grafite): barras finas para as NCs por setor ou
   por origem (com o número e a %), a linha do tempo médio com a
   classificação pelo traço (cheia: Maior; tracejada: Menor; com legenda),
   a eficácia numa **barra segmentada só**, com a legenda em %. As
   atrasadas não são gráfico: são uma lista com o prazo.

Os quatro relatórios da RF-19, nessa ordem. **Todo número leva à lista de
NCs já filtrada** (J12). Componentes: o `Tooltip` e o `Chart` do shadcn
(sobre o **Recharts**: biblioteca nova, entra no changelog com o código,
§1), as barras em HTML simples, e a régua, que é nossa (o trilho e a
hachura em CSS; os atalhos, o `toggle-group`; a marca do computador, o
`slider`). **A barra da eficácia** (decisão (u)) tem 16 px de altura e
separa os trechos por **textura**, não por tom: liso (Eficaz), hachurado
(Parcialmente eficaz) e só o contorno (Não eficaz), com a legenda igual.
Distingue sem cor, também para quem não enxerga cores.

**O PDF (C-5 5.5, 2026-12-07):** o **Baixar PDF** no topo da T-08 abre a
impressão do navegador, e o PDF sai dela. No papel: o nome do sistema e
"Relatórios" no lugar da saudação, a data, a frase do período (sem o trilho
e sem os atalhos), o "O que mudou" e as quatro colunas em duas, sempre no
claro. **Sem o logo da empresa** (decisão de Matthew, 2026-12-07).

### 7.13 T-09 Usuários (com a T-10 e a T-11)

Decisão (l) da B2 (2026-10-26): as três telas viram **uma**, a A (lista +
painel fixo), desenhada pelo Claude depois de duas buscas no Mobbin
recusadas. Só o `ADMIN`.

**Computador:**

```
Usuários       [＋ Novo usuário] │ (BL) Beltrana Lima ● Ativa     [Gerar novo convite] [Mais ▾]
24 ativos · 3 inativos           │      beltrana.lima@empresa.com.br · é o login, não muda
[🏷 2 pedidos de apelido   Ver]   │ ┌ 🏷 A Beltrana pediu para ser chamada de "Bel"  [Recusar] [Aprovar] ┐
[🔍 Nome ou e-mail          ]     │ Dados      [ Nome: Beltrana Lima ] [ Setor: Qualidade ▾ ]
(Todos) (Ativos) (Inativos)      │ 🛡 Papéis   Ligar ou desligar vale na hora. Desligar pede confirmação.
┌──────────────────────────────┐ │   Visualizador · Vê as NCs, sem editar                  ○
│(BL) Beltrana Lima  Pede: Bel │ │   Aprovador · Classifica, aprova e verifica            ●
│(CR) Ciclano Reis             │ │   ...
│(PN) Paulo Neves     ○ Inativo│ │ 🕒 Em andamento com ela: aprovadora de 3 itens
└──────────────────────────────┘ │   NC-2026-0042 · Vazamento na linha 3   ● Aberta   ›
Mostrando 20 de 27               │
```

1. **A lista** (400 px): a busca, as pílulas Todos · Ativos · Inativos, as
   pessoas com o avatar, o setor e os papéis; a escolhida com o fundo de
   seleção. O aviso dos **pedidos de apelido** fica no topo e filtra quem
   tem pedido (RN-52).
2. **O painel da pessoa** (a T-10): o cabeçalho (avatar, nome, situação,
   e-mail), **Gerar novo convite** e o **Mais** (Remover a foto, RN-53;
   Inativar ou Reativar); os **Dados** (nome e setor; ao editar, aparece a
   faixa "Você mudou… · Desfazer · Salvar"); os **Papéis** com
   **interruptor**, cada um com a frase do que faz (valem na hora; desligar
   pede confirmação); e **Em andamento com ela**, os itens de que a pessoa é
   aprovadora, que explicam a RN-43 antes de alguém tentar inativar.
3. **A recusa da RN-43** é uma lista do que fazer, no topo do painel:
   "Antes de inativar a Beltrana, troque o aprovador de 3 itens", os itens
   **dentro do aviso** com o **Trocar aprovador** (sem o papel de gerente,
   "Ver o item"), e o andamento "0 de 3 resolvidos". O vermelho fica só no
   aviso. As outras recusas (o último `ADMIN`, o setor desativado) usam o
   mesmo lugar.
4. **O Novo usuário** (a T-11) abre no mesmo painel: nome, e-mail ("é o
   login; depois não muda"), setor (só os ativos) e os papéis desligados
   ("escolha ao menos um"); **Cancelar · Criar e gerar convite**. Criada a
   pessoa, o painel mostra o **convite**: o link, **Copiar link** e o aviso
   de que ele aparece só agora.
5. **Os diálogos:** trocar de pessoa com edição não salva pergunta
   "Descartar as alterações?" (**Continuar editando · Descartar**); sair do
   convite sem copiar o link pergunta o mesmo, com o texto do link.

**Celular:** lista → a pessoa (o avatar grande, os papéis, os itens, e o
**Gerar novo convite** fixo no rodapé) → o Novo usuário → o convite
(**Pronto** no rodapé). O pedido de apelido aparece embaixo do nome, com
**Recusar** e **Aprovar** lado a lado.

### 7.14 T-10 Detalhe do usuário

Virou o painel da T-09 (§7.13, decisão (l)). O endereço
`/admin/usuarios/:id` continua e abre o painel da pessoa.

### 7.15 T-11 Novo usuário

Virou o painel da T-09 (§7.13, decisão (l)). O endereço
`/admin/usuarios/novo` continua e abre o Novo usuário no painel. Sem e-mail
no MVP: o ADMIN envia o link por fora (J11).

### 7.16 T-12 Setores

Decisão (m) da B2 (2026-10-27): a **lista + painel** da T-09 (§7.13).

```
Setores               [＋ Novo setor] │ [EX] Expedição [● Ativo]
8 ativos · 1 desativado               │      Criado em 12 mar. 2026 · 4 pessoas ativas, 1 inativa
Ativos 8   Desativados 1              │ Dados
──────────                            │  Nome [ Expedição                      ]
[DI] Diretoria                        │ Pessoas
     1 pessoa ativa                   │  (JD) Joana Dias · Editor           Ver pessoa ›
[EX] Expedição            ◀ escolhido │  …
     4 pessoas ativas · 1 inativa     │  Inativas · 1, ficam como histórico
[MA] Manutenção                       │  (PN) Paulo Neves · Editor  [Inativo] Ver pessoa ›
     2 pessoas ativas                 │ ⚠ Desativar o setor
…                                     │  Só desativa sem pessoas ativas: hoje são 4.
                                      │  [Desativar setor]
```

As abas Ativos e Desativados (as referências: Miro) no lugar do filtro;
o setor tem o ícone **quadrado** com as iniciais (a pessoa, redondo). O
painel é feito de blocos (Grok): **Dados**, com o nome (o único campo);
**Pessoas**, as ativas com o **Ver pessoa**, que abre a T-09 com ela
escolhida (o setor de uma pessoa muda no painel dela), e as inativas à
parte, porque são histórico e não contam para a RN-44; e **Desativar o
setor**, a zona de perigo, que diz antes quantas pessoas ativas impedem.
Desativar pede confirmação simples (§8.2). Com pessoas ativas, a recusa
da RN-44 abre no topo do painel, no molde da RN-43 (§7.13): "Antes de
desativar a Expedição, mude o setor de 4 pessoas", o "0 de 4
resolvidas" e o Ver pessoa em cada uma. No setor desativado, o Reativar
no lugar do Desativar, sem confirmação (é reversível). O **Novo setor**
abre o painel vazio, com o Criar setor e o Cancelar; o nome é único, e a
recusa sai embaixo do campo com o texto da API ("Já existe um setor com
este nome"; se ele está desativado, "reative-o em vez de criar outro").

**No celular:** a lista com as abas e a tela do setor, aberta pelo
toque no cartão, com os mesmos blocos e a recusa no topo.

A API para a C6 (B2, item 16): as contagens de pessoas ativas e
inativas no `GET /setores`, o filtro por setor no `GET /usuarios` e o
`criadoEm` na resposta.

**No celular** (T-08 a T-12, B2, 2026-10-22; Figma, seção "Gestão e
administração"): telas internas, abertas pela tela Eu (§6.1), com a seta
de voltar e sem a barra de abas. As tabelas viram listas de cartões; a
ação principal da tela (Novo usuário, Novo setor, Salvar, Criar e gerar
convite) vai para a barra fixa no rodapé; as ações de cada setor saem da
linha e abrem num toque no cartão. O convite gerado ganha o
**Compartilhar**, que abre o menu do celular (WhatsApp, Teams), além do
Copiar. Os Relatórios ficam numa coluna, com os 4 números em grade 2 × 2.
O diálogo do efeito da Verificação vira uma folha que sobe do rodapé,
com os botões empilhados.

---

## 8. Padrões de interação

### 8.1 Salvar

**Salvar é explícito** (botão), não automático (U4). Motivo técnico
que decide: **toda gravação gera uma linha de auditoria** (RN-07).
Salvamento automático a cada poucos segundos encheria a trilha de
auditoria com centenas de registros sem significado — justamente a
evidência que o auditor vai ler.

Para não perder trabalho:

- Sair da tela com alterações não salvas pede confirmação.
- O texto digitado fica guardado **no navegador** enquanto não é salvo,
  e é oferecido de volta se a página fechar por acidente (não vai para
  o servidor, então não gera auditoria).

### 8.2 Confirmações

| Ação                                                      | Confirmação                                                                                          |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| Salvar, publicar, submeter, aprovar, retirar da aprovação | **Nenhuma** — são reversíveis ou esperadas; confirmar tudo treina a pessoa a clicar "OK" sem ler     |
| Reprovar, cancelar, reabrir                               | `DialogoMotivo` — motivo obrigatório                                                                 |
| Excluir rascunho                                          | Confirmação simples ("Excluir o rascunho? Não dá pra desfazer.")                                     |
| Finalizar execução                                        | `DialogoEfeito` — pede os dias até a verificação e explica que a ação fecha e a verificação é criada |
| Concluir verificação                                      | `DialogoEfeito` — explica o efeito do resultado escolhido (`fluxo-app.md` J7)                        |
| Inativar usuário, revogar papel, desativar setor          | Confirmação simples                                                                                  |

**O menu "Mais"** (B2, item 14): guarda as ações do estado que não são o
caminho principal: Cancelar, Retirar da aprovação, Reabrir e Excluir
rascunho. No computador, um menu abaixo do botão, com uma linha de dica
embaixo de cada ação (o que ela faz e se pede motivo); as que abrem
diálogo terminam em "…". No celular, o ⋯ da barra superior abre uma
folha que sobe do rodapé, com os itens de 44 px e o Fechar.

**O diálogo, uma versão só** (pergunta de Matthew, 2026-10-27: havia
duas, a da T-07 com medidas soltas, borda e sombra, e a da T-09 com os
tokens). Valem cinco regras, para todo diálogo (o `DialogoMotivo`, o
`DialogoEfeito` e a confirmação simples):

1. A base é a da T-09: o fundo `fundo/card`, o raio `raio/card`, o espaço
   `espaco/4` entre as partes, o título no estilo `Título/Seção` e o
   texto no de apoio.
2. Uma largura só no computador, **480 px**, com ou sem campo.
3. **Sem borda e sem sombra**: o véu já separa o diálogo da tela. No
   celular, o diálogo é a folha que sobe do rodapé, com os botões
   empilhados.
4. O botão da ação usa `acao/destrutiva` (vermelho) **só no que não se
   desfaz**: Excluir rascunho, Descartar, Cancelar e o "Concluir como
   Não eficaz" (que reabre a investigação e a NC). Reprovar, Reabrir e
   Finalizar execução são reversíveis ou esperados: o botão é o
   primário (grafite). A cor nunca é o único sinal: o nome do botão diz
   a ação ("Cancelar a NC", nunca "OK"). É a exceção do `docs/marca.md`,
   e vale só no botão final: o gatilho no "Mais" e na barra fica cinza.
5. **O foco nunca começa no botão do que não se desfaz**: começa no
   **Voltar** na confirmação simples e no campo **Motivo** no
   `DialogoMotivo`; o Enter não confirma uma exclusão.

O componente (um só, com as variantes de conteúdo) é da B3 (item 15, o
inventário).

**O `DialogoMotivo`**: o título pergunta com o código ("Cancelar a
NC-2026-0042?"), uma frase diz o efeito, o campo **Motivo** (obrigatório,
até 5.000 caracteres, `motivo.schema.ts`) e os botões Voltar e o da
ação, com o nome dela ("Cancelar a NC", "Reprovar", "Reabrir a NC"). No
celular, vira folha, com os botões empilhados. O texto de cada um:
Cancelar, "Ela fica no histórico como cancelada e não pode ser
reaberta"; Reprovar, "Ela volta para aberta, para <quem preenche>
corrigir. O seu motivo aparece no topo do item até o próximo envio"
(L7); Reabrir, "Ela volta para aberta, e o motivo fica no feed".

### 8.3 Retorno ao usuário

- **Sucesso:** aviso rápido (Sonner) no canto — "Investigação submetida
  para aprovação". Some sozinho.
- **Erro de validação:** mensagem **ao lado do campo**, e o foco vai
  para o primeiro campo com erro.
- **Erro de regra de negócio** (ex.: a guarda de fechamento recusou):
  mensagem no topo do formulário, com o texto que o backend devolveu.
- **Erro de rede:** aviso persistente com "Tentar de novo"; o formulário
  mantém o que foi digitado.

### 8.4 Formatos

| Tipo                    | Formato                                                      |
| ----------------------- | ------------------------------------------------------------ |
| Data                    | `dd/mm/aaaa`                                                 |
| Data e hora             | `dd/mm/aaaa HH:mm` (24 h)                                    |
| Datas relativas no feed | "há 5 min", "ontem 14:02"; a data completa ao passar o mouse |
| Fuso                    | `America/Sao_Paulo`                                          |
| Números                 | Separador de milhar `.` e decimal `,`                        |

---

## 9. Acessibilidade

Critérios do G2 e do G5, aplicados a **toda** tela:

1. **Contraste** ≥ 4,5:1 para texto, ≥ 3:1 para ícones e bordas de campo.
   O campo tem a **borda inteira** de 1 px em `borda/controle` (#8A8A8F
   no claro, 3,44:1; #68686D no escuro, 3,35:1), o canto de 6 px e o foco
   num anel de 2 px afastado 2 px; no shadcn, o `--input` e o `--ring`
   (decisão (d) da B2, 2026-10-22). A borda clara do padrão do shadcn
   (#D4D4D8, 1,48:1) não passa.
2. **Nunca só cor** — badges com ícone + texto; prazos com texto
   ("Vencido há 2 dias"); campos com erro com mensagem, não só borda
   vermelha. Parte da equipe pode ter daltonismo, e o app pode ser
   impresso.
3. **Teclado** — tudo alcançável e operável com Tab/Enter/Esc; foco
   sempre visível (`--ring`). Os componentes Radix por trás do shadcn/ui
   já resolvem boa parte disso; o cuidado é não quebrar.
4. **Rótulos** — todo campo com `<label>` visível (não só placeholder);
   botões só com ícone têm nome acessível. Ícone sozinho (como o ↗ dos Relatórios) leva
   uma **dica** ao passar o mouse **e** no foco do teclado, com o mesmo texto
   do nome acessível (`Tooltip` do shadcn); no celular, onde não há mouse,
   o toque é a linha inteira (o título e o ícone), com 44 px (decisão (k)).
5. **Toque** — alvos ≥ 44 × 44 px no celular.
6. **Movimento** — animações curtas e funcionais; respeitar "reduzir
   movimento" do sistema operacional.
7. **`BotaoBloqueado`** — a lista do que falta precisa ser alcançável por
   teclado e leitor de tela, não só pelo mouse (botão desabilitado de
   verdade não recebe foco; usar `aria-disabled` em vez de `disabled`).

---

## 10. Textos da interface

### 10.1 Tom

- **Direto e em voz ativa:** "Preencha a causa raiz", não "A causa raiz
  deve ser preenchida".
- **Nunca mostrar enum, código de erro ou termo técnico:** "Em
  aprovação", não `EM_APROVACAO`; "Você não tem permissão para aprovar
  este item", não `403`.
- **Explicar o próximo passo** quando algo bloqueia: "Falta aprovar o
  plano da AC-2026-0003".
- **Tratamento por "você"**, sem formalidade excessiva.

### 10.2 Glossário (termo do sistema → termo na tela)

| Backend                      | Na tela                                                                                 | Observação                                                           |
| ---------------------------- | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Registro                     | Item                                                                                    | "Registro" é um detalhe técnico                                      |
| Publicar                     | **Publicar**                                                                            | Vira oficial e ganha código                                          |
| Submeter                     | **Enviar para aprovação** (U1)                                                          | Mais claro para quem não conhece o jargão                            |
| Submeter NC                  | **Enviar para fechamento** (U1)                                                         |                                                                      |
| Decidir (APROVADO/REPROVADO) | **Aprovar** / **Reprovar**                                                              |                                                                      |
| Concluir (Verificação)       | **Concluir verificação**                                                                |                                                                      |
| Finalizar execução           | **Finalizar execução**                                                                  |                                                                      |
| Colaborador                  | **Responsável** (U1)                                                                    | "Colaborador" também é como se chama funcionário no Brasil — ambíguo |
| Aprovador                    | **Aprovador**                                                                           |                                                                      |
| Não Conformidade             | **NC** em listas e títulos, "Não Conformidade" por extenso na primeira vez de cada tela |                                                                      |

### 10.3 Como um item aparece numa lista ou num cabeçalho

Só a NC tem título (`prisma/schema.prisma`): os cinco filhos não têm.
Regra (Matthew, 2026-10-21): **o código + o começo do texto principal do
tipo**, cortado com "…", e a NC no caminho de volta. Sem código (ainda em
rascunho), "Rascunho" no lugar dele.

| Tipo           | Ao lado do código              | Exemplo                                        |
| -------------- | ------------------------------ | ---------------------------------------------- |
| NC             | O título                       | `NC-2026-0042 · Vazamento na linha 3`          |
| Classificação  | O valor                        | `CL-2026-0011 · Maior`                         |
| Contenção      | O começo da descrição          | `CT-2026-0019 · Isolar o lote 42…`             |
| Investigação   | O começo do real problema      | `IV-2026-0007 · A junta resseca antes…`        |
| Ação Corretiva | O começo da descrição do plano | `AC-2026-0003 · Trocar o fornecedor da junta…` |
| Verificação    | A ação de origem               | `VE-2026-0002 · da AC-2026-0003`               |

O rótulo vale nas listas, no feed, nas pendências e no caminho de volta.
**No bloco do título do próprio filho, não**: lá o título é o tipo, e o
código fica na barra de cima (decisão (h), §6.2).

No front, o rótulo sai de **uma função só**: se os filhos ganharem título,
muda só ela. **Decidido em 2026-11-03 (Matthew): sem título no MVP,
revisável.** O teste da B4 confere se itens parecidos da mesma NC confundem;
se dois colegas hesitarem, o título **opcional** entra na C2 (antes da
produção), com o começo do texto quando ele estiver vazio.

---

## 11. Fora do MVP de UI

Personalização de colunas da lista · atalhos de teclado
além do conjunto curto (§6.1; as ações por tecla) · impressão formatada da NC (relatório para auditoria) ·
internacionalização (só pt-BR).

---

## 12. Decisões tomadas

Com Matthew, em 2026-09-24 (além das da §1).

| #      | Pergunta                            | Decisão                                                                                                                                                                                          |
| ------ | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **U1** | Textos dos botões e das atribuições | **"Enviar para aprovação"** e **"Responsável"** na tela; código e banco mantêm os nomes atuais → §10.2                                                                                           |
| **U2** | Navegação no celular                | **Barra flutuante** com Pendências, NCs e Eu, e a lupa (a busca) ao lado; a Nova NC no topo da T-04; a tela Eu no lugar do menu (revista em 2026-10-22, B2, e na decisão (n), 2026-10-27) → §6.1 |
| **U3** | Fonte                               | **Figtree** (B1, 2026-10-13); sempre servida pelo nosso servidor; `tabular-nums` nos números → §3.2                                                                                              |
| **U4** | Salvar                              | **Botão explícito** + cópia local no navegador → §8.1                                                                                                                                            |
| **U5** | Quem monta o Figma                  | **Claude cria os wireframes** (a partir da §7) no Figma de Matthew; **Matthew faz os mockups**                                                                                                   |

**Identidade visual:** definida na B1 (2026-10-20, `docs/marca.md`): o
Grafite, a Figtree, o logotipo provisório e a assinatura da empresa. A B3
passa os valores para a §3 e para o `DESIGN.md`, sem mudar os nomes dos
tokens.

---

## Histórico

| Data       | Mudança                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-09-24 | v1 — decisões iniciais e U1–U5                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| 2026-09-24 | v1.1 — revisão cruzada: wireframes com os termos do glossário (U1), prefixos reais dos códigos, aprovador no checklist, triagem inclui filhos                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| 2026-10-01 | v1.2 — etapa "Em plano de ação" removida; checklist da NC sem os planos, que passam para a investigação (PRD Q17)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 2026-10-21 | v1.3 — B2: os wireframes em texto que faltavam (§7.7 a §7.16): Login, Definir senha, Classificação, Contenção, Verificação, Relatórios e as quatro de administração                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| 2026-10-21 | v1.4 — coerência com a B1: o §1 sem as faces Dawn e Dusk como se valessem (estão suspensas), e o tema escuro sai da §11 (é do MVP desde 2026-10-13)                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| 2026-10-21 | v1.5 — o reativar setor no T-12 (a rota existe desde a A6; o wireframe dizia que não) e a decisão do T-02 sem o nome da pessoa                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| 2026-10-21 | v1.6 — como um item aparece (§10.3): os filhos não têm título, então o código + o começo do texto principal; os wireframes §7.1, §7.3, §7.4, §7.5, §7.9, §7.10 e §7.14 seguem a regra; o "Sair de todos os aparelhos" no menu da pessoa (§6.1)                                                                                                                                                                                                                                                                                                                                                                        |
| 2026-10-21 | v1.7 — B2: a proposta da barra inferior de três destinos e do avatar (muda a U2, a confirmar), o computador sem barra de topo e os grupos do menu em letra normal (§6.1)                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| 2026-10-22 | v1.8 — B2, decisão (a): a U2 revista (a barra flutuante Pendências · NCs · Eu, o ＋ ao lado, só nas telas raiz; a tela Eu com a Gestão; o ＋ cria a coisa principal da tela) e o plano para outros módulos (§6.1)                                                                                                                                                                                                                                                                                                                                                                                                     |
| 2026-10-22 | v1.9 — B2, decisão (b): o Detalhe da NC no celular (§7.3) em quatro abas (Resumo · Detalhes · Itens · Feed), com o bloco do título no estilo do Fresha (o estado e a pilha dos envolvidos em cima, a etapa embaixo, o título inteiro que encolhe ao rolar) e o token `fundo/destaque` para a B3                                                                                                                                                                                                                                                                                                                       |
| 2026-10-22 | v1.10 — B2, decisão (c): a Investigação nas duas visões (§7.5), quem preenche e o aprovador; o aprovador sem "+ Nova ação corretiva" (RN-49)                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| 2026-10-22 | v1.11 — a Investigação (§7.5): o Ishikawa numerado com o símbolo da classificação, os 5 porquês em cadeia e o check de efetividade como resumo das contramedidas                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 2026-10-22 | v1.12 — Relatórios e administração no celular (depois do §7.16) e o diálogo do efeito como folha                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 2026-10-22 | v1.13 — B2, decisão (e): a navegação do computador vira uma doca flutuante embaixo, no centro, com a busca (Ctrl K) e a pessoa no fim; 96 px livres embaixo do conteúdo; sem menu lateral nem barra de topo (§6.1)                                                                                                                                                                                                                                                                                                                                                                                                    |
| 2026-10-22 | v1.14 — B2, decisão (d): a borda dos campos (§9), a borda inteira em `borda/controle` e o anel de foco                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 2026-10-23 | v1.15 — O método do Design System (§2.2): o Atomic Design para organizar, os tokens em duas camadas (primitivos e semânticos), a base comum e as telas na ordem das fatias C, as cinco regras de governança e a ponte com o código; as páginas do Figma por camada (§2.1); a escada do componente (§1.1)                                                                                                                                                                                                                                                                                                              |
| 2026-10-23 | v1.16 — O token `marca/toque` reservado (§2.2, item 1), para a cor de uma empresa cliente, se o Andon virar SaaS                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 2026-10-23 | v1.17 — Os gestos da casa (§6.2): o bloco do título com hierarquia (escuro só na NC; claro nos filhos, com a NC em cima), a frase de estado, o número protagonista, o formulário com ritmo e, na B3, movimento e voz                                                                                                                                                                                                                                                                                                                                                                                                  |
| 2026-10-23 | v1.18 — Decisão (f) da B2: a T-04 (§7.2) com a tabela plana e as pílulas, as visões separadas dos filtros, o filtro ativo com o valor, a folha no celular, o agrupar por etapa opcional no computador, a busca visível que some ao rolar; o total e as contagens que a API ainda não dá                                                                                                                                                                                                                                                                                                                               |
| 2026-10-23 | v1.19 — Decisão (g) da B2: a T-06 do computador refeita (§7.3: o bloco escuro, a classificação nos Dados, os Itens da NC agrupados ou não, em lista ou cartões, o medidor em segmentos, o Envio depois dos Itens, a Atividade num painel que empurra a página e recolhe a lateral numa faixa, o feed em linha do tempo com o Responder); no celular, as abas do Deel, os Itens em grupos e cartões, as atribuições com tags; a T-05 em grupos com a ajuda fixa (§7.6); os componentes `ItensDaNC`, `PainelAtividade` e `Medidor` (§5.1)                                                                               |
| 2026-10-26 | v1.20 — Decisão (h) da B2: a T-07 no celular empilhada, sem abas (§7.4, o padrão dos cinco filhos); no bloco do filho, o tipo como título e o estado embaixo dele (§6.2, gesto 1); o feed só na NC, com os eventos dos filhos e o atalho "Atividade deste item" (§7.3, §7.4, §5.1; PRD Q25); a Classificação refeita como fica depois da C2 (§7.9: a Q22, sem portão, "Concluir classificação"; o cartão Sobre a NC antes do formulário)                                                                                                                                                                              |
| 2026-10-26 | v1.21 — B2, item 12 e decisão (i): a T-07 dos cinco tipos revista (§7.4 a Ação Corretiva empilhada, com o plano em grade, o plano em edição, o diálogo do Finalizar e a faixa abaixo de 1440; §7.10 a Contenção com o Sobre a NC, a data com atalhos, a disposição em cartões e o rascunho; §7.11 a Verificação com o Sobre a ação, depois da C2); a Investigação no celular, uma etapa por tela, e a leitura do aprovador (§7.5); o Como verificar das hipóteses e a causa direta vinda da hipótese (§7.5); a linha de indicadores (§6.2, gesto 1); os componentes `AreaDeArrastar`, `CampoData` e `EtapasA3` (§5.1) |
| 2026-10-26 | v1.22 — §7.5: a Investigação do computador com o desenho do celular (a faixa da T-06 e os três estados abertos, as seções em cartões, o Ishikawa em três colunas, a mesma tabela das hipóteses nas duas visões, a origem da causa direta, os porquês em linha do tempo, contramedidas e check em cartões com o andamento)                                                                                                                                                                                                                                                                                             |
| 2026-10-26 | v1.23 — §7.4: o atalho Atividade deste item abre o feed da NC sem sair do filho (no celular, uma folha), filtrado pelo item, com o × que mostra o feed inteiro; §7.5: o check em linhas curtas com o ⌄                                                                                                                                                                                                                                                                                                                                                                                                                |
| 2026-10-26 | v1.24 — §7.1: a T-03 Minhas pendências como tela de chegada (decisão (j) da B2, a C2): a saudação, o cartão do mais urgente, as gavetinhas do "Para você hoje" com o "em dia", Suas NCs no computador, o vazio em dois casos e os ícones do lucide; no celular, sem a barra de cima                                                                                                                                                                                                                                                                                                                                   |
| 2026-10-26 | v1.25 — §6.1: os atalhos de teclado, um conjunto curto (Ctrl K, ?, J/K, Enter, Esc, G+P/N), que não age em campo de texto e pode ser desligado (WCAG 2.1.4); §11: fora do MVP fica só o que passa disso                                                                                                                                                                                                                                                                                                                                                                                                               |
| 2026-10-26 | v1.26 — §7.12: a T-08 Relatórios (decisão (k) da B2, a C): a régua do período, o "o que mudou", as colunas sem caixa e os gráficos sem cor; §9: a dica do ícone sozinho, no mouse e no foco                                                                                                                                                                                                                                                                                                                                                                                                                           |
| 2026-10-26 | v1.27 — §7.13 a §7.15: a T-09, a T-10 e a T-11 numa tela só (lista + painel), a recusa da RN-43 como lista do que fazer e os pedidos de apelido; §6.1: a T-13 com a foto e o apelido, e o Minha conta no computador (decisão (l) da B2)                                                                                                                                                                                                                                                                                                                                                                               |
| 2026-10-26 | v1.28 — §7.2: a T-04 revista para o estilo das telas novas (o estado na caixinha cinza com o ponto colorido, um ícone por etapa, as pílulas, o ⚠ do prazo, a coluna Com quem e o cartão do celular em três linhas)                                                                                                                                                                                                                                                                                                                                                                                                    |
| 2026-10-27 | v1.29 — §7.16: a T-12 Setores pela decisão (m) da B2: a lista + painel da T-09, com as pessoas do setor, a zona de perigo e a recusa da RN-44 como lista do que fazer                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| 2026-10-27 | v1.30 — §8.2: o retirar da aprovação sem confirmação, o menu "Mais" (menu no computador, folha no celular) e o texto do `DialogoMotivo`; o diálogo numa versão só, com as quatro regras (B2, item 14)                                                                                                                                                                                                                                                                                                                                                                                                                 |
| 2026-10-27 | v1.31 — §3 e §8.2: o vermelho só no botão final do que não se desfaz (a exceção do `marca.md`; o reprovar sai) e a quinta regra do diálogo, o foco                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 2026-10-27 | v1.32 — §7.4: o filho reprovado (o último motivo no topo, L7) e o filho fechado, só leitura (B2, item 14)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 2026-10-27 | v1.33 — §6.1: a janela dos atalhos (o ?) desenhada, com o interruptor dos atalhos de uma tecla; o menu da pessoa com o Minha conta e o Atalhos de teclado (B2, item 14)                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 2026-10-27 | v1.34 — §6.1: a busca (decisão (n) da B2: no computador, a janela de duas colunas antes de digitar e a lista com as pílulas depois; no celular, a tela cheia) e a navegação do celular revista: a lupa no lugar do ＋, a Nova NC no topo da T-04                                                                                                                                                                                                                                                                                                                                                                      |
| 2026-10-27 | v1.35 — §5.3: o inventário do Figma (B2, item 15), nas páginas Átomos, Moléculas e Organismos                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| 2026-10-27 | v1.36 — revisão da fase B2: o menu da pessoa com o Minha conta e o Atalhos de teclado (§6.1), e os dois trechos que ainda falavam do ＋ da barra (§6.1, com outros módulos; §7.2, a busca da T-04)                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 2026-10-28 | v1.37 — §3.1.1: os primitivos (a escala do Grafite em 12 degraus e as cores dos estados), os semânticos como alias e a tabela de contraste (B3, item 1)                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 2026-10-28 | v1.38 — §2.2, regra 4: o caminho do script de valor solto (B3, item 2)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 2026-10-28 | v1.39 — §5.3: o Botão (Tipo × Estado, com o Destrutivo) e os quatro Campos (Estado: Padrão, Foco, Erro, Desabilitado) prontos (B3, item 3)                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| 2026-10-28 | v1.40 — §5.3: os átomos todos prontos (B3, item 4)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 2026-10-28 | v1.41 — §2.1: a arrumação das páginas de componentes (o inventário em cima, o quadro Componentes com um cartão por peça embaixo; a vitrine nunca cinza)                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 2026-10-28 | v1.42 — §2.2, regra 4: as três regras da retrospectiva da B3 (a variante por cópia conferida, o miolo que estica, a foto nos dois modos)                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| 2026-10-28 | v1.43 — §7.7: o fundo da T-01 e da T-02 (decisão (o): o Estuary em meio-tom, em grafite; no celular, a faixa do topo)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| 2026-10-28 | v1.44 — §2.2, regra 4: o `acabar.js` (B3, item 6)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 2026-10-28 | v1.45 — §7.3 e §7.4: a fila dos envolvidos com o `Avatar` lado a lado, sem sobrepor (B3, item 9)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 2026-10-28 | v1.46 — §2.2, regra 4: o `esqueleto.js` (o Carregando com a forma da tela, como a §5.2 já pedia; B3, item 10)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| 2026-10-28 | v1.47 — §7.7: a decisão (o), o fundo do login, suspensa; a iridescência para o fim da B3                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| 2026-10-29 | v1.48 — §7.7: a decisão (r), o fundo do login é o Prism do React Bits, na tela inteira, também no celular                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 2026-10-29 | v1.49 — §6.2 e §7.3: a decisão (s), a capa da NC sem a barra preta, com a luz do Prism no canto (parada ou em movimento, a escolha na Minha conta)                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 2026-10-29 | v1.50 — §6.2 e §7.3: a (s) revista, a capa numa barra de vidro líquido (refração, sombra interna sutil), com a luz no canto esquerdo                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 2026-10-29 | v1.51 — §5.2: a decisão (t), o `Esqueleto` em ASCII; a revelação só nas artes de pontos                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 2026-10-29 | v1.52 — §3.1: os tokens do vidro e da luz, sem o `fundo/destaque`; §6.2 e §7.3: no celular, a barra do topo branca e o bloco do título de vidro, com a luz atrás (B3, item 14)                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| 2026-10-29 | v1.53 — §2.2 e §5.2: o ASCII testado no Figma e animado, e deixado de lado; o `Esqueleto` volta ao cinza pulsando                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 2026-10-29 | v1.54 — §3.1: o contraste sobre o vidro (G2): texto só em `texto/principal`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| 2026-10-29 | v1.55 — §5.1: o `AtalhoAtividade`; §7.7: a (p) fechada pela (s) (B3, item 14)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| 2026-10-30 | v1.56 — a decisão (u), a luz no app: §3.1, os tokens do vidro saíram e a nota de contraste passou para a luz da T-03; §6.2 e §7.3, a capa plana da NC, igual à dos filhos; §7.1, a luz da porta (o Brilho iridescente) e a borda que pega a luz; §7.12, a régua como a barra da referência, com os atalhos embaixo, e a eficácia por textura                                                                                                                                                                                                                                                                          |
| 2026-11-03 | v1.57 — Tema: a escolha Sistema · Claro · Escuro na tela Eu (Conta), guardada no aparelho (Matthew, na B4)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| 2026-11-03 | v1.58 — §4.2: a NC cancelada mostra a etapa onde parou (Matthew, na B4)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 2026-11-03 | v1.59 — §10.3: os filhos sem título no MVP, revisável pelo teste da B4 (Matthew)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 2026-12-06 | v1.60 — §6.1: o enquadramento da foto num círculo (C-6)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 2026-12-06 | v1.61 — §6.1: a busca e os atalhos como ficaram (C-8, 8.1 e 8.2)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 2026-12-06 | v1.62 — §5.2 e §7.7: os esqueletos por tipo de tela e o Prism como ficaram (C-8, 8.4 e 8.5)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| 2026-12-07 | v1.63 — §7.5: a A3 no celular como ficou (C-7)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| 2026-12-07 | v1.64 — §7.12: o PDF dos relatórios, pela impressão, sem o logo da empresa (C-5 5.5)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
