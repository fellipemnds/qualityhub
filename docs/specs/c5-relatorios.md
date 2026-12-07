# C-5: os relatórios completos (T-08)

Escrita por Claude em 2026-12-05, antes do código, pelas decisões de Matthew no `plano-nivel-c.md` (C-5). Fontes:
PRD RF-19, `esquema-backend.md` §6.6, `ui-ux.md` §7.12, `fluxo-app.md` (T-08) e o código (`modulos/relatorio/`, só as
rotas da B5: `ncs-abertas` e `atrasados`). As escolhas de significado do §2 (as NCs abertas no período,
as atrasadas sem comparação, as causas-raiz recorrentes fora) foram **confirmadas por Matthew em 2026-12-05**; a regra
do §3 muda com a analista.

## 1. O período

- **`?de=&ate=`**, dias de calendário (`AAAA-MM-DD`), as duas pontas incluídas, no fuso de São Paulo
  (`hojeEmSaoPaulo`). Sem eles, os **últimos 12 meses** até hoje (o atalho 12M da régua).
- **O período anterior** tem o mesmo número de dias e termina na véspera do `de`. A resposta traz os dois.
- **Tudo:** o `de` é o dia da primeira NC detectada (`GET /relatorios/inicio`, ou o campo `inicioDoHistorico` em toda
  resposta; fica a segunda, que evita uma rota a mais).
- `de` depois do `ate`: 400. Período maior que 10 anos: 400 (o teto evita a consulta sem fim).

## 2. Os quatro relatórios

| Relatório                  | O que conta no período                                                                                                                                                 | A comparação                         |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| (1) NCs abertas            | As NCs **detectadas** no período (`detectadoEm`), publicadas e não canceladas, por setor e por origem                                                                  | O total do anterior                  |
| (2) Tempo médio até fechar | As NCs **fechadas** no período (a data da aprovação do fechamento): a média de dias de `detectadoEm` até ela, no total e por classificação (Maior, Menor), e mês a mês | A média do anterior                  |
| (3) Atrasadas              | **Hoje**, como já é: as ações e as verificações com o prazo vencido. O período não muda a lista                                                                        | Nenhuma: não há histórico de atrasos |
| (4) Eficácia               | As verificações **concluídas** no período (`verificadoEm`), por resultado, com a % de eficazes; as NCs **reabertas** no período                                        | A % e as reabertas do anterior       |

- **Por que (1) muda de sentido:** hoje a rota conta as NCs abertas **agora**. A T-08 mostra "38 NCs abertas no
  período" e "Produção abriu 4 a mais que no período anterior": é quantas **foram abertas** no recorte. A NC aberta
  agora continua na lista de NCs (o filtro Estado).
- **As causas-raiz que se repetem** (RF-19, item 4) ficam fora desta fase: a `causaRaiz` é texto
  livre, e comparar texto daria falso positivo e falso negativo. Volta quando houver uma lista de causas.
- **Cada número traz o filtro da lista de NCs** (J12) que o reproduz, quando a lista tem o filtro. O que a lista ainda
  não filtra (fechadas no período, por exemplo) fica sem o ↗.

## 3. O "O que mudou" (5.2)

Até 3 frases, no front, a partir das respostas (sem rota nova), nesta ordem:

1. **Atrasadas:** havendo alguma, sempre uma frase, com o ⚠ vermelho.
2. **NCs abertas:** se o total mudou mais de 20% em relação ao anterior, com pelo menos 3 de diferença.
3. **O setor ou a origem que mais cresceu** em relação ao anterior, se cresceu pelo menos 3.

A regra entra no PRD (RF-19) antes do código, e a função pura que a aplica tem teste.

## 4. As tarefas, na ordem

1. **5.1a** O período: o schema da consulta, a função pura do período anterior (com teste da virada do mês, do ano
   bissexto e do fuso), e o `ncs-abertas` com o período e o anterior.
2. **5.1b** `GET /relatorios/tempo-fechamento` e `GET /relatorios/eficacia` (novas), com o período.
3. **5.2** O "O que mudou": a regra no PRD e a função pura.
4. **5.3** A tela: a régua (os atalhos; o arrastar fica para depois), as quatro colunas, a linha do tempo médio
   (Recharts, carregado só ali) e a barra da eficácia por textura.
5. **5.4** O ↗ e os números levam à lista filtrada.
6. **5.5** O PDF, por último, quando o logo em vetor chegar. Feito em 2026-12-07 sem o logo da empresa (decisão de Matthew): a impressão do navegador, com o CSS de impressão.

Cada uma com a `/verificar`, conferida a 375, 1024 e 1440 px (a regra 9 do `DESIGN.md`).
