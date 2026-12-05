# Guia de operação — o QualityHub na Nortetel

Para quem cuida do sistema no dia a dia: a pessoa ADMIN indicada pelo supervisor e Matthew. Diz **o que fazer
quando algo acontece**. Os comandos do servidor estão no `SETUP.md` §14; aqui eles só são citados, e quem não tem
acesso ao servidor chama Matthew.

## 1. Quem faz o quê

| Situação                                        | Quem resolve                                  | Precisa do servidor? |
| ----------------------------------------------- | --------------------------------------------- | -------------------- |
| Pessoa nova, papel novo, senha esquecida, setor | O ADMIN, pela tela Usuários ou Setores        | Não                  |
| Uma NC parada porque falta o aprovador          | Um APROVADOR ou GERENTE, pelas Pendências     | Não                  |
| O site fora do ar, o aviso do backup, um deploy | Matthew                                       | Sim                  |
| Voltar o banco para um backup                   | **Só Matthew**, ou alguém com ele ao telefone | Sim                  |

## 2. Pelo sistema (o ADMIN)

- **Pessoa nova:** Usuários → **Novo usuário** → nome, e-mail, setor e papéis → o sistema mostra o **link de
  convite** (vale 72 horas, uma vez só). Envie o link à pessoa pelo canal de sempre (WhatsApp, Teams); o sistema
  não manda e-mail.
- **Esqueceu a senha ou o convite venceu:** Usuários → a pessoa → **Gerar novo convite**. O anterior deixa de
  valer. A pessoa define uma senha nova pelo link, que vale 24 horas para quem já tinha senha (72 para quem nunca
  entrou).
- **"Muitas tentativas" no login:** depois de 5 tentativas erradas em um minuto, o login espera. Aguarde um minuto
  e tente com calma; se a senha se perdeu, o item acima.
- **Alguém saiu da empresa:** Usuários → a pessoa → **Inativar**. Se ela for aprovadora de itens abertos, o sistema
  recusa e lista os itens: um GERENTE troca o aprovador de cada um (no painel de Atribuições do item) e você tenta
  de novo. Nada é apagado: o histórico continua com o nome dela.
- **Papel novo ou tirado:** Usuários → a pessoa → os papéis. Vale na próxima ação dela, sem sair e entrar.
- **Setor:** Setores → criar, renomear, desativar ou reativar. Setor com pessoas ativas não desativa.

## 3. Pelo sistema (quem aprova)

- **A NC sem aprovador** aparece em **Triagem** nas Pendências de todo APROVADOR e GERENTE. Um deles abre e define o
  aprovador; os itens criados depois herdam o mesmo.
- **O aprovador vai sair de férias:** um GERENTE troca o aprovador dos itens dele, item a item, no painel de
  Atribuições.

## 4. Quando algo dá errado

| O que se vê                                                  | O que fazer                                                                                                                          |
| ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| O site não abre para ninguém                                 | Conferir de outro aparelho, no 4G. Se continuar, avisar Matthew; o monitor do site já deve ter mandado o e-mail                      |
| O site abre, mas uma tela diz "Não deu para abrir esta tela" | **Tentar de novo**. Se repetir para todo mundo, avisar Matthew com o endereço da página                                              |
| "Algo deu errado no servidor"                                | Avisar Matthew com o relato (§5). O que foi digitado continua na tela: copie o texto antes de fechar                                 |
| Uma ação recusada com a lista do que falta                   | Não é erro: a lista diz o que preencher ou quem precisa agir antes                                                                   |
| O e-mail do healthchecks.io: o **backup** não rodou          | Matthew confere no mesmo dia (`SETUP.md` §14.5 e §14.9). Enquanto não volta, uma falha do servidor perde o feito desde o último      |
| O e-mail do monitor: o **site** caiu                         | Matthew: `docker compose ps` e os logs (`SETUP.md` §14.9); quase sempre volta com `docker compose restart`                           |
| Alguém cancelou ou mudou algo por engano                     | O item publicado não se apaga: cancelado, continua consultável. O rascunho excluído some. O valor antigo, Matthew busca no histórico |

**Nunca**, no servidor: `docker compose down -v` (apaga o banco) e apagar a pasta `deploy/front`.

## 5. Como relatar um problema

Para Matthew, no formato do `docs/teste-manual.md` §4: o que esperava, o que aconteceu, os passos, a conta e o papel,
o aparelho e o navegador, o endereço da página e uma captura de tela. Sem a captura, ao menos o código da NC.

## 6. A rotina

- **Todo dia:** nada. O backup roda às 3h sozinho, e o teste de restauração toda segunda.
- **Toda semana:** o ADMIN olha a Triagem (NC esquecida sem aprovador) e se há convite pendente de gente nova.
- **Antes de cada atualização:** Matthew avisa a equipe, faz o backup manual e atualiza fora do horário de uso
  (`SETUP.md` §14.7).
- **O que o sistema ainda não faz:** `docs/conhecido-nao-resolvido.md`.
