# SETUP de Instalação do Ambiente de Desenvolvimento 

## Ferramentas utilizados: 

- Visual Studio Code
- Node.js
- npm
- Docker
- Git
- GitHub
- Windows Subsystem for Linux (WSL)
- Ubuntu

# Passos de Instalação

## 0. Verificação de softwares

Antes de fazer a instalação dos softwares, verifique se a máquina Windows já possui os itens instalados. Apesar de instalados, iremos instalá-los novamente no subsistema Linux.

Para isso, digite os seguintes comandos no PowerShell (eu usei o PS 7).

```powershell
node --version
npm --version
docker --version
git --version
wsl --version
```

Se algum desses comandos trouxer a mensagem `command not found` ou `não é reconhecido como comando`, fique tranquilo. O objetivo é verificar se eles estão - ou não - instalados na máquina Windows, para que você saiba caso exista algum conflito durante a instalação no ambiente Linux.

## 1. Instalação do WSL e do Ubuntu

Abra o PowerShell como Administrador e digite o comando:

```powershell
wsl --install -d Ubuntu
```

Este comando instalará o WSL (caso sua máquina não tenha) e instalará o Ubuntu como uma distribuição Linux. Quando a instalação finalizar, um prompt do Terminal do Ubuntu abre (numa nova janela ou na mesma) e ele pede duas coisas:

1. **Um nome de usuário:** Use letras minúsculas, sem espaços e nem acentos.
2. **Uma senha:** A senha do usuário que será solicitada toda vez que você usar o `sudo`.

### IMPORTANTE!

Após a finalização, é possível que o Terminal do WSL herde o diretório atual do PowerShell (geralmente aquele `C:\Users\<usuário>`). Isso é identificável quando vemos o caminho do Terminal dessa forma: `<usuário do Linux>@PC:/mnt/c/Users/<usuário do Windows>`.

Para ir para o seu diretório raiz no Linux, digite:

```bash
cd ~
```

Para confirmar aonde você está, digite:

```bash
pwd
```

Ao digitar, ele deve responder `home/<seu user>`

## 2. Atualize o Ubuntu

Para rodar a atualização dos pacotes do Linux, digite:

```bash
sudo apt update && sudo apt upgrade -y
```

O comando `update` lista todas as atualizações, enquanto o `upgrade` atualiza tudo que for possível. A flag `-y` é para que você não precise responder "yes" toda vez que um pacote for atualizado. Quando solicitado, digite a senha que você cadastrou no Linux.

## 3. nvm e Node.js no Ubuntu. 

Se você já tinha o Node instalado no Windows, no Linux ele não existe. Para verificar isso, digite no Terminal Linux:

```bash
node --version
```

Ele deve responder como `command not found`, o que é esperado.

Agora, vamos instalar o **nvm** para que possamos instalar o Node.

> BAIXE O NVM SOMENTE DE FONTES SEGURAS. PARA ISSO, USE A [PÁGINA DO GITHUB DO NVM](https://github.com/nvm-sh/nvm)

Na página do nvm, vá no README, procure por "Installing and Updating" e procure por um comando parecido com esse:

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.7/install.sh | bash
```

Execute-o para instalar o nvm no Linux.

### IMPORTANTE: 

Durante a instalação, o script faz uma verificação rodando `npm list -g` para ver se você tem pacotes instalados globalmente que poderiam conflitar. É possível que ele mostre um erro pois encontrou o npm que está instalado no Windows. Isso acontece pois o WSL junta o PATH do Windows com o PATH do Linux. Não se preocupe caso esse erro apareça, pois instalaremos o Node direto no Linux para evitar esse conflito.

Depois de ter instalado o nvm, recarregue o Terminal usando o seguinte comando:

```bash
source ~/.bashrc
```

Em seguida, verifique se foi instalado usando:

```bash
nvm --version
```

Se responder com a versão, isso significa que está pronto. Agora vamos instalar o Node:

```bash
nvm install --lts
```

Ele vai instalar a versão LTS mais recente. Depois de instalado, rode esses dois comandos para verificar de onde o comando está vindo:

```bash
which node
which npm
```

O correto é que ele venha do Linux. Caso ele mostre `/mnt/c/...` e não `/home/<seu usuário>/.nvm`, isso significa que ele ainda está pegando o do Windows.

## 4. Git no Linux

Provavelmente o Git já vem com o Ubuntu, mas para confirmar, digite no Terminal Linux:

```bash
git --version
```

Caso não esteja instalado, instale usando o seguinte comando:

```bash
sudo apt install git -y
```

## 5. Docker

O Docker Desktop precisa estar instalado no Windows. Para isso, abra uma nova instância do PowerShell como Administrador e execute:

```powershell
winget install -e --id Docker.DockerDesktop
```

Reinicie o computador caso necessário. Em seguida, faça o login.

Em seguida, abra novamente o Terminal do Linux, e digite:

```bash
docker --version
```

Se der erro, é necessário ajustar a integração no Docker Desktop:

1. Abra o Docker Desktop.
2. Clique em "Configurações" (ícone de engrenagem).
3. Procure por "Resources", e em seguida, procure a aba "WSL Integration".
4. Caso a opção "Enable integration with my default WSL distro" esteja desabilitada, habilite-a. Em seguida, ative o Toggle do Ubuntu.
5. Clique em Apply & Restart.

Encerre o Docker Desktop no ícone da Barra de Tarefas e encerre o Terminal do Ubuntu. Depois, abra o Terminal e abra o Docker Desktop novamente.

Digite o comando para verificar se está funcionando:

```bash
docker ps
```

### IMPORTANTE!

É possível que dê este erro:

```
permission denied while trying to connect to the docker API at unix:///var/run/docker.sock"
```

Caso isso aconteça, é porque o usuário do Linux não possui a permissão para falar com o serviço do Docker. Para corrigir isso:

Verifique se o Docker está nos grupos do seu usuário com o comando:

```bash
groups
```

Provavelmente `docker` não vai aparecer. Para corrigir, digite o comando:

```bash
sudo usermod -aG docker $USER
```

> O "-a" é crítico, pois sem ele, -G substitui todos os grupos, incluindo o SUDO. DOR DE CABEÇA! 

O grupo só entra numa sessão nova. Para isso, encerre o WSL. Abra o PowerShell, e digite:

```powershell
wsl --shutdown
```
ou

```powershell
wsl --terminate Ubuntu
```

Ambos os comandos encerram o WSL, e nos dois casos, o Docker Desktop é derrubado junto, pois ele também roda sobre o WSL. Para corrigir, encerre-o na Barra de Tarefas e abra o Ubuntu antes de iniciá-lo novamente.

Quando reabrir o Ubuntu e o Docker, e ele estiver com o status _"Engine running"_, digite:

```bash
groups
```

Verifique se `docker` está lá. Em seguida, digite:

```bash
docker ps
```

Deve aparecer só o cabeçalho das colunas. Se apareceu, isso significa que funcionou.

## 6. Instalar o VS Code e o VS Code Server

Antes de executar este passo, garanta que o VS Code está instalado na máquina. Para isso, abra o PowerShell e instale via WinGet:

```powershell
winget install Microsoft.VisualStudioCode
```

Quando finalizar, volte ao terminal Linux e digite:

```bash
code .
```

Caso o VS Code não esteja instalado, ele vai instalar, e em seguida, o Visual Studio abrirá no Windows se conectando ao WSL Ubuntu.

## 7. Pasta do Projeto

Para criar a pasta que vai abrigar os projetos, primeiro, garanta que você está na pasta raiz:

```bash
pwd
```

Ao digitar, ele deve responder `home/<seu user>`. Caso você não esteja na pasta raiz, digite o seguinte comando:

```bash
cd ~
```

E confirme novamente com `pwd`.

Agora, para criar a pasta, digite o seguinte comando:

```bash
mkdir -p ~/projects/
```

E entre na pasta:

```bash
cd ~/projects
```

## 8. Configurando o Git

Primeiro, configure seu nome e e-mail do Git através dos seguintes comandos:

```bash
git config --global user.name "<seu nome>"
git config --global user.email "<seu email>"
```

Use o mesmo e-mail do GitHub para que o GitHub consiga associar seu perfil nos commits. Confira depois:

```bash
git config --global --list
```

## 9. Gerando e cadastrando chave SSH no GitHub

Para facilitar a comunicação com o GitHub, vamos gerar uma chave SSH para garantir que o Git se comunique com o GitHub sem interrupções.

No terminal do Ubuntu, digite:

```bash
ssh-keygen -t ed25519 -C "<seu email>"
```

Ele vai te perguntar aonde salvar. Dê Enter para aceitar o local padrão. Em seguida, ele pede para gerar uma passphrase e confirmá-la.

Esse comando vai criar dois arquivos id_ed25519 (chave privada local do Git) e id_ed25519.pub (chave pública que você entrega ao GitHub).

Agora, copie a chave pública imprimindo ela no Terminal:

```bash
cat ~/.ssh/id_ed25519.pub
```

Em seguida, cadastre-a no GitHub:

1. No GitHub, vá em _Settings → SSH and GPG Keys_.
2. Clique em _New SSH key_
3. Digite um nome que identifique a máquina.
4. Em "Key Type", escolha _Authentication Key_
5. Cole a chave que você copiou do Terminal no campo _Key_.
6. Clique em _Add SSH key_.

Agora, vamos testar. Digite no Terminal do Linux:

```bash
ssh -T git@github.com
```

Se der certo, ele vai gerar uma key fingerprint, uma randomart, e como é a primeira conexão, ele vai perguntar se você confia no host.

Para garantir que você está conectando corretamente no servidor do GitHub, vá no site do [GitHub Docs](https://docs.github.com/) e, no campo de busca, digite "Key fingerprint". Usamos o algoritmo "ed25519" para gerar a key, então onde mostra "ed25519", verifique a fingerprint e compare com a do Terminal. Se forem iguais, digite **yes**.

Se aparecer `Hi <seu user>!`, significa que a chave está funcionando.

### IMPORTANTE!

Para evitar que toda vez o Git solicite a passphrase, digite esses comandos no Terminal:

```bash
eval "$(ssh-agent -s)"
ssh-add ~/.ssh/id_ed25519
```

## 10. Clonando o projeto do GitHub

Para clonar o projeto do GitHub, abra a [página do projeto](https://github.com/fellipemnds/qualityhub), procure o botão "Code", clique em "SSH" e copie o endereço do repositório.

Em seguida, no Terminal do Linux, digite o comando para clonar:

```bash
git clone <endereço>
```

Em seguida, entre na pasta:

```bash
cd <projeto>
```

Confira se o histórico veio e se os arquivos estão lá com os seguintes comandos:

```bash
git log --oneline
ls -la
```

Com tudo isso confirmado, digite no Terminal:

```bash
code .
```

Se tudo estiver certo, o VS Code irá abrir a pasta do projeto.

## 11. Digitando a senha só uma vez com ssh-agent

Para que você não precise digitar a senha toda vez que executa um commit, vamos configurar o "ssh-agent". Com ele, você só precisará digitar a senha na primeira requisição SSH com o servidor do GitHub em cada sessão do Ubuntu.

Primeiro, vamos criar o arquivo de configuração do SSH. Digite no Terminal:

```bash
code ~/.ssh/config
```

Quando o arquivo abrir no VS Code, cole o seguinte código:

```
Host github.com
    AddKeysToAgent yes
    IdentityFile ~/.ssh/id_ed25519
```

Em seguida, salve o arquivo e ajuste a permissão no Terminal:

```bash
chmod 600 ~/.ssh/config
```

O 600 significa que só o dono pode ler e escrever, mais ninguém — como proteção.

Em seguida, vamos editar o `.bashrc`. Digite no Terminal:

```bash
code ~/.bashrc
```

No fim do arquivo, coloque:

```bash
if [ -z "$SSH_AUTH_SOCK" ]; then
    eval "$(ssh-agent -s)" > /dev/null
fi
```
Essa condição verifica se já existe um agente ativo. Sem ela, cada aba nova do terminal iniciaria um agente novo, e a chave carregada em um deles não valeria nos outros.

Salve o arquivo, volte ao Terminal e recarregue-o com o comando:

```bash
source ~/.bashrc
```

Em seguida, teste duas vezes com o comando:

```bash
ssh -T git@github.com
```

É esperado que na primeira vez, peça a passphrase. Em seguida, rode o comando de novo e verifique que ele não pede mais a senha.

Durante o uso comum, geralmente o primeiro push, pull ou clone do dia pede a passphrase e os seguintes não pedem mais. Isso ajuda no fluxo de desenvolvimento.

---

**Se você chegou até aqui, você terá configurado tudo corretamente! PARABÉNS!**

---

## 12. Trabalhando em dois computadores (trabalho × casa)

O Git leva o código de um computador para o outro, mas **nem tudo que o projeto precisa está no Git**. Esta seção diz o que falta e como deixar as duas máquinas iguais.

### O que viaja pelo Git e o que não viaja

| O quê                                       | Vai pelo Git?                                | Como deixar igual                                                                                                                           |
| ------------------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Código, documentos, migrations, `.vscode/`  | Sim                                          | `git pull`                                                                                                                                  |
| `node_modules` (dependências)               | Não                                          | `npm run preparar`                                                                                                                          |
| Cliente gerado do Prisma (`src/generated/`) | Não                                          | `npm run preparar`                                                                                                                          |
| Estrutura do banco de desenvolvimento       | Não (o banco mora no Docker de cada máquina) | `npm run preparar` aplica as migrations que faltam                                                                                          |
| Usuários de teste no banco                  | Não                                          | `testes/setup-usuarios-teste.sql` (passo 12.1.7)                                                                                            |
| `.env` (segredos)                           | **Nunca**                                    | Cada máquina tem o seu; as **chaves** precisam ser as mesmas do `.env.example`                                                              |
| Extensões do VS Code                        | Só a recomendação do Biome                   | Instalar a lista do **12.4** (uma vez por máquina)                                                                                          |
| Chave SSH, login do `gh`                    | Não                                          | Uma vez por máquina                                                                                                                         |
| Memória e conversa do Claude Code           | Não                                          | O Claude de cada máquina lê o `CLAUDE.md` e o **`handoff.md`** (estado da sessão) — por isso o `handoff.md` precisa estar sempre atualizado |

O `npm run preparar` faz três coisas, nesta ordem: `npm ci` (instala exatamente as versões do `package-lock.json`), `prisma generate` (gera o cliente do Prisma) e `prisma migrate deploy` (aplica no banco as migrations que ainda não foram aplicadas). Pode rodar quantas vezes quiser: se nada mudou, ele só confere. Leva cerca de 1 minuto.

### 12.1 Voltando a um computador parado há muito tempo

Use na primeira vez que abrir o projeto num computador depois de dias ou semanas sem mexer nele.

**1.** Abra o Docker Desktop e espere o status **"Engine running"**. Depois abra o Ubuntu e entre na pasta do projeto.

**2.** Veja se ficou alguma coisa sem commit da última vez:

```bash
git status
```

Se aparecer algum arquivo modificado, **não apague nada**: abra o Claude Code e peça ajuda (ele pode guardar essas mudanças com `git stash` antes de continuar).

**3.** Atualize a `main`:

```bash
git switch main
```
```bash
git pull
```

**4.** Confira as ferramentas. O Node precisa ser o 24 e o Docker precisa responder:

```bash
node -v
```
```bash
docker ps
```

Se o `docker ps` não listar o `qualityhub_db`, suba o banco:

```bash
docker compose up -d
```

**5.** Confira se o `.env` tem as mesmas chaves do `.env.example` (o comando só compara os **nomes**, nunca mostra os valores):

```bash
diff <(grep -oE '^[A-Z_]+' .env | sort) <(grep -oE '^[A-Z_]+' .env.example | sort) && echo "chaves iguais"
```

Se aparecer alguma chave faltando, copie a linha do `.env.example` para o `.env` e preencha o valor.

**6.** Prepare a máquina:

```bash
npm run preparar
```

Depois de semanas parado, é normal ele aplicar várias migrations de uma vez. Se o passo das migrations **der erro** (o banco dessa máquina ficou diferente do esperado), o banco de desenvolvimento pode ser recriado do zero — ele só tem dados de teste:

```bash
npx prisma migrate reset
```

Ele pede confirmação, apaga o banco de desenvolvimento e recria com todas as migrations.

**7.** Se o banco foi recriado (ou está vazio), recarregue os usuários de teste:

```bash
docker exec -i qualityhub_db psql -U qualityhub -d qualityhub < testes/setup-usuarios-teste.sql
```

**8.** Confirme que está tudo certo — os dois comandos precisam terminar sem erro:

```bash
npm run typecheck
```
```bash
npm run lint
```

**9.** Abra o VS Code (`code .`). Se ele sugerir instalar a extensão **Biome**, aceite. Se o Prettier estiver instalado nessa máquina, desinstale-o (ele brigaria com o Biome na formatação).

**10.** Se houver uma fase em andamento, vá para a branch dela (veja o próximo item, "Ao chegar").

### 12.2 Trocando de computador no dia a dia

**Ao sair** de um computador:

1. Diga ao Claude Code: **"vou trocar de computador"**. Ele vai:
    - conferir que o código compila e passa no lint (`npm run typecheck` e `npm run lint`);
    - atualizar o **`handoff.md`** com onde paramos, o que falhou e o próximo passo;
    - propor o commit na branch da fase (e pedir sua aprovação, como sempre).
2. Envie a branch para o GitHub:

```bash
git push
```

**Ao chegar** no outro computador:

1. Abra o Docker Desktop.
2. Busque as novidades e vá para a branch da fase (troque `<branch>` pelo nome, ex.: `fase/a1-testes`):

```bash
git fetch
```
```bash
git switch <branch>
```
```bash
git pull
```

3. Prepare a máquina (sempre — é o que garante dependências, cliente do Prisma e banco em dia):

```bash
npm run preparar
```

4. Abra o Claude Code na pasta do projeto e diga: **"continuar de onde parei"**. Ele lê o `handoff.md` e retoma pelo "Próximo passo".

### 12.3 Regras para não ter problema

- **Push ao sair, pull ao chegar.** Mexer na mesma branch nos dois computadores sem sincronizar gera conflito.
- **Nunca commitar o `.env`.** Ele tem segredos; o `.gitignore` já o protege.
- **A `main` é protegida:** mudanças entram só por Pull Request. O trabalho acontece sempre numa branch de fase.
- **Nunca rodar `npm audit fix --force`:** a "correção" rebaixa o Prisma para a versão 6 e quebra o projeto (veja `docs/trd.md` §13).

### 12.4 Extensões do VS Code

Levantadas no computador do trabalho em 2026-09-30. O VS Code instala extensões em **dois lugares**: no **Windows** (a interface) e no **WSL** (onde o projeto roda). A maioria precisa estar no WSL.

**Só no Windows** — instale pela aba Extensões do VS Code, **fora** do WSL:

| Extensão                               | Para quê                                          |
| -------------------------------------- | ------------------------------------------------- |
| `ms-vscode-remote.remote-wsl` (WSL)    | Abrir o projeto dentro do Ubuntu. **Obrigatória** |
| `ms-ceintl.vscode-language-pack-pt-br` | VS Code em português                              |

**No WSL** — com o projeto aberto no VS Code (canto inferior esquerdo mostrando "WSL: Ubuntu"), rode no terminal do VS Code:

```bash
for ext in biomejs.biome prisma.prisma usernamehw.errorlens ms-azuretools.vscode-containers github.vscode-github-actions github.vscode-pull-request-github eamodio.gitlens anthropic.claude-code miguelsolorio.symbols; do code --install-extension "$ext"; done
```

| Extensão                            | Para quê                                                                                    |
| ----------------------------------- | ------------------------------------------------------------------------------------------- |
| `biomejs.biome`                     | Formatação e lint ao salvar (o `.vscode/settings.json` já aponta para ele). **Obrigatória** |
| `prisma.prisma`                     | Destaque e formatação do `schema.prisma`                                                    |
| `usernamehw.errorlens`              | Mostra o erro do TypeScript/Biome na própria linha                                          |
| `ms-azuretools.vscode-containers`   | Ver e controlar o contêiner do banco (substitui a antiga extensão Docker)                   |
| `github.vscode-github-actions`      | Ver o CI sem sair do editor                                                                 |
| `github.vscode-pull-request-github` | Ver e revisar Pull Requests                                                                 |
| `eamodio.gitlens`                   | Histórico do Git linha a linha                                                              |
| `anthropic.claude-code`             | Claude Code dentro do VS Code                                                               |
| `miguelsolorio.symbols`             | Ícones dos arquivos (gosto pessoal)                                                         |

**Não precisa instalar em casa:**

| Extensão                                              | Por quê                                                                                                                                                   |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `esbenp.prettier-vscode` (Prettier)                   | O projeto usa o Biome; o Prettier está marcado como indesejado (`.vscode/extensions.json`). No trabalho ele ainda está no lado Windows — pode desinstalar |
| `humao.rest-client` (REST Client)                     | Servia aos `.http`, aposentados na A2                                                                                                                     |
| `ritwickdey.liveserver` (Live Server)                 | Não é usada no projeto (o frontend terá o servidor do Vite)                                                                                               |
| `ms-azuretools.vscode-docker`                         | Substituída pela `vscode-containers`                                                                                                                      |
| `ms-vscode-remote.remote-containers` (Dev Containers) | O projeto não usa dev containers                                                                                                                          |

**Conferir:** no terminal do WSL, `code --list-extensions` deve mostrar as 9 da lista do WSL.

**Versões das ferramentas no trabalho** (2026-09-30), para comparar: Ubuntu 26.04.1 LTS · nvm 0.40.7 · Node 24.20.0 · npm 12.0.2 · Git 2.53.0 · Docker 29.8.0 · Docker Compose 5.5.1 · gh 2.101.0 · Claude Code 2.1.280. O que precisa bater é o **Node 24** (o `npm run preparar` cuida das dependências do projeto); as outras podem estar em versões próximas.

**Claude Code e plugins (no WSL)** — levantados em casa em 2026-10-15. O CLI vem do instalador oficial e mora em `~/.local/bin`, que precisa estar no `PATH` do `~/.bashrc`:

```bash
curl -fsSL https://claude.ai/install.sh | bash
```

Os plugins ligados no `.claude/settings.json` do projeto vêm destas marketplaces (cada uma é o repositório do GitHub cujo `.claude-plugin/marketplace.json` tem o nome da esquerda):

| Plugin                                    | Marketplace (GitHub)            |
| ----------------------------------------- | ------------------------------- |
| `agent-skills@addy-agent-skills`          | `addyosmani/agent-skills`       |
| `taste-skill@taste-skill`                 | `Leonxlnx/taste-skill`          |
| `understand-anything@understand-anything` | `Egonex-AI/Understand-Anything` |
| `ponytail@ponytail`                       | `DietrichGebert/ponytail`       |

O `frontend-slides` e o `diagram-design` saíram em 2026-10-28 (nunca usados; os artifacts e o FigJam fazem o mesmo). Num PC que ainda os tenha: `claude plugin uninstall -s project <plugin>`, depois `-s user`, e `claude plugin marketplace remove <marketplace>`.

Para cada linha: `claude plugin marketplace add <marketplace>` e depois `claude plugin install <plugin>`. O Ponytail precisa também do `~/.config/ponytail/config.json` com `{ "defaultMode": "lite" }` (regra no `CLAUDE.md`). O `/retomar` confere se algum faltou.

**Skills avulsas** (fora dos plugins; a `/desenhar` usa as cinco de design, e a `teach` é do estudo, `CLAUDE.md`). Ficam em `~/.claude/skills/`, uma pasta por skill, copiadas dos repositórios abaixo (em casa, em 2026-10-26: `emilkowalski/skills` em `2d22863`, `pbakaus/impeccable` em `414603b`; em 2026-10-28: `mattpocock/skills` em `59db609`):

| Skill                                                           | Repositório (GitHub)              | Pasta no repositório         |
| --------------------------------------------------------------- | --------------------------------- | ---------------------------- |
| `apple-design`, `mobile-native`, `emil-design-eng`, `prototype` | `emilkowalski/skills` (MIT)       | `skills/<nome>/`             |
| `impeccable`                                                    | `pbakaus/impeccable` (Apache-2.0) | `.claude/skills/impeccable/` |
| `teach`                                                         | `mattpocock/skills` (MIT)         | `skills/productivity/teach/` |

Para instalar: `git clone --depth 1` do repositório numa pasta temporária, ler o `SKILL.md` e copiar a pasta para `~/.claude/skills/`. Valem a partir da próxima sessão do Claude Code. Na nuvem (§13) não estão.

**Antigravity CLI (`agy`), o plano B** (desde 2026-10-30, nos dois PCs): quando o limite semanal do Claude acaba, o agente do Google pela assinatura Gemini Pro de Matthew. **Nunca o OpenCode com o login do Google** (há relatos de contas bloqueadas). Instalar: baixar o `https://antigravity.google/cli/install.sh` para um arquivo, ler e rodar com `bash` (vai para `~/.local/bin/agy`, confere o SHA-512, sem `sudo`; repositório oficial `google-antigravity/antigravity-cli`). O login é no primeiro `agy`, pelo navegador. As regras do projeto chegam pelo `AGENTS.md` da raiz, que inclui o `CLAUDE.md`. As travas ficam em `~/.gemini/antigravity-cli/settings.json`, fora do Git: as mesmas nos dois PCs (`sudo`, `--force`, `git reset --hard`, push na `main`, o `.env`), conforme `antigravity.google/docs/permissions?tab=cli`.

### 12.5 Foto do ambiente: comparando os dois PCs

Um script tira uma "foto" do ambiente desta máquina e a guarda no Git, em `docs/ambiente/`: versões do Ubuntu, nvm, Node (e o padrão do nvm), npm, Git, Docker, gh e Claude Code; nome e e-mail do Git; conta e escopos do `gh`; se o `.env` tem todas as chaves do `.env.example` (só os **nomes**, nunca os valores); se o banco está no ar e com as migrations em dia; e as extensões do VS Code nos dois lados (WSL e Windows).

```bash
npm run ambiente -- trabalho
```
```bash
npm run ambiente -- casa
```
```bash
npm run ambiente -- comparar
```

- Rode o da **máquina em que você está** (`trabalho` ou `casa`). Leva uns 10 segundos.
- O **`comparar`** mostra as linhas diferentes: `-` é do trabalho, `+` é de casa. O `hostname` sempre difere (é o nome de cada PC); o resto, idealmente, não.
- **O que mudou nesta máquina** desde a última foto aparece no `git diff docs/ambiente/<máquina>.txt`.
- A foto **não tem data nem hora** de propósito (senão toda comparação acusaria diferença); a data fica no commit.

O Claude Code roda isso sozinho ao trocar de computador (regra no `CLAUDE.md`) e registra as diferenças no `handoff.md`.

## 13. Sessão na nuvem (Claude Code na web, pelo iPad)

Um **terceiro lugar** de trabalho, além dos dois PCs: o Claude Code roda num computador da nuvem, com uma cópia do repositório, e Matthew acompanha pelo app ou pelo navegador (iPad, celular). Usado pela primeira vez em 2026-10-09 (revisões da A6 e o B28).

### O que é e o que não é

- O computador da nuvem é **descartável**: quando a sessão acaba, ele é apagado. O que sobrevive é só o que foi **commitado e enviado** (`git push`) para o GitHub — a mesma regra dos dois PCs (§12), com uma diferença: lá a pasta continua no disco, aqui não.
- Não tem `.env`, nvm, VS Code nem o banco de desenvolvimento. Os **testes não precisam** de nenhum deles: o Testcontainers sobe o Postgres de teste, e o `setup-ambiente.ts` põe a `DATABASE_URL` e o `JWT_SECRET` de teste. O `npm run dev` precisaria do `.env`, e não é para a nuvem.
- O Claude não tem o `gh` autenticado; fala com o GitHub (PR, CI, logs) pelas ferramentas próprias da sessão. O `git push` funciona, na branch de trabalho, com a mesma regra do `CLAUDE.md` ("Ambiente").

### Quando vale a pena

- **Sim:** revisões (de item ou de fase), documentos, investigar um CI vermelho, consertos pequenos que seguem um padrão que Matthew já escreveu, e o que der para adiantar longe do PC.
- **Não:** item 🧑 que ensina conceito novo. Digitar código no iPad é ruim, e o combinado é Matthew escrever esses itens (`CLAUDE.md`, "Itens 🧑"). Se for preciso, Matthew guia e o Claude digita, um passo por vez.

### Preparar o ambiente (o Claude faz, no começo da sessão)

O computador vem com o Node 22 e com o Docker **desligado**. O projeto pede o **Node 24** (o mesmo dos PCs, §12.4) e o Docker ligado (Testcontainers):

```bash
# Node 24.23.0 e npm 12.2.3 (os do PC do trabalho), na frente do Node 22 no PATH (o ~/.local/bin vem antes)
curl -fsSL https://nodejs.org/dist/v24.23.0/node-v24.23.0-linux-x64.tar.xz | tar -xJ -C /opt
mkdir -p "$HOME/.local/bin" && ln -sf /opt/node-v24.23.0-linux-x64/bin/{node,npm,npx} "$HOME/.local/bin/"
npm install -g npm@12.2.3 && ln -sf /opt/node-v24.23.0-linux-x64/bin/{npm,npx} "$HOME/.local/bin/"
# Docker: o programa já vem instalado, só precisa ser ligado
(dockerd > /tmp/dockerd.log 2>&1 &)
# Conferir: v24.23.0 e o Docker respondendo
node -v && docker info > /dev/null && echo DOCKER_OK
# O projeto: dependências e o client do Prisma (sem migrate: não há banco de desenvolvimento)
npm ci && npx --no-install prisma generate && npm ci --prefix web
```

**Os plugins do Claude Code** (os 4 do §12.4): a nuvem nasce sem eles. O `.claude/settings.json` do projeto já diz de onde vêm (`extraKnownMarketplaces`, desde 2026-10-21), mas sem a confirmação de uma pessoa o CLI não cadastra as marketplaces sozinho; o `claude plugin marketplace add` direto funciona (instalados assim em 2026-10-21):

```bash
for par in "addyosmani/agent-skills agent-skills@addy-agent-skills" \
           "DietrichGebert/ponytail ponytail@ponytail" \
           "Leonxlnx/taste-skill taste-skill@taste-skill" \
           "Egonex-AI/Understand-Anything understand-anything@understand-anything"; do
  set -- $par; claude plugin marketplace add "$1" && claude plugin install "$2"
done
mkdir -p ~/.config/ponytail && echo '{ "defaultMode": "lite" }' > ~/.config/ponytail/config.json
```

Instalados no meio da sessão, provavelmente só valem na próxima. Por isso o lugar deles é o script de configuração do ambiente (abaixo), junto do Node.

**Para não repetir a cada sessão:** as duas primeiras linhas (o Node) e o bloco dos plugins podem ir para o **script de configuração do ambiente** (no app: o menu do ambiente na barra de título da sessão → Edit), que roda no começo de toda sessão nova. O `dockerd` e o `npm ci` o Claude roda na sessão.

**O Docker pode cair sozinho** entre uma rodada e outra (aconteceu em 2026-10-09: a suíte seguinte falhou com `Could not find a working container runtime strategy`). Antes de cada suíte, `docker info`; se falhar, ligar o `dockerd` de novo.

Com o ambiente pronto, vale tudo do §4 do `CONSTRAINTS.md` e da `/verificar`, igual aos PCs: a suíte inteira rodou aqui pela primeira vez em 2026-10-09 (os mesmos 472 testes do trabalho). Desde 2026-12-04, o Node e o npm são os mesmos do PC do trabalho (24.23.0 e 12.2.3), e o script de configuração do ambiente "QualityHub on Cloud" já os instala, com o `npm ci --prefix web`. Quando o PC atualizar, atualizar aqui e no script também.

**O Docker Hub responde 429** (limite de downloads anônimos, o endereço da nuvem é compartilhado; 2026-12-04). A mesma imagem oficial vem do espelho do Google: `docker pull mirror.gcr.io/library/postgres:17-alpine && docker tag mirror.gcr.io/library/postgres:17-alpine postgres:17-alpine` (serve para o `docker compose up -d` e para o Testcontainers).

**Ver o front na nuvem:** Matthew não alcança o servidor daqui. O banco de desenvolvimento sobe pelo `docker compose up -d`, com um `.env` copiado do `.env.example` (um `JWT_SECRET` gerado), o `prisma migrate deploy` e os usuários do `testes/setup-usuarios-teste.sql` (`docker exec -i qualityhub_db psql -U qualityhub -d qualityhub < testes/setup-usuarios-teste.sql`; a senha de todos é `SenhaDeTeste123!`); depois, o `npm run dev` e o `npm run dev --prefix web`, e o Claude percorre as telas pelo Playwright e manda as capturas (o checkpoint da sexta, 2026-12-04). O cookie da sessão é `Secure`: as chamadas da API no roteiro vão pelo `fetch` da própria página, não pelo `page.request`.

### No fim da sessão e na volta ao PC

- No fim: o `handoff.md` atualizado (como no `/encerrar`, sem a foto do ambiente: a nuvem não é um PC e não entra no `docs/ambiente/`), commit e push.
- No PC: o `/retomar` de sempre (`git pull` e `npm run preparar`).

### E o VS Code no navegador?

- O **github.dev** (no GitHub, abrir o repositório e apertar `.`, ou trocar `github.com` por `github.dev` no endereço) abre o VS Code no navegador, também no iPad: dá para **ler o código, ver o diff do PR e editar** com commit direto, mas **não tem terminal**: nada roda (nem lint, nem testes). Bom para revisar o que o Claude fez na nuvem.
- Rodar código no navegador seria o **GitHub Codespaces**, que é outro produto (um computador da nuvem do GitHub, com cota mensal), e não está configurado no projeto.

## 14. Operação em produção (a VPS da Nortetel)

O passo a passo do deploy, na ordem. **Todo comando roda dentro da pasta `deploy/`, na VPS**, salvo quando o passo diz
outra coisa. Provado no ensaio do PC em 2026-12-03 (T01 da entrega): as duas imagens, a subida, o primeiro ADMIN, o
canário, o backup, o teste de restauração e a restauração da produção. O que **só a VPS prova** está marcado com 🌐.

### 14.1 Uma vez, antes de tudo

1. **A VPS:** Ubuntu 24.04, acesso por SSH **com chave** (sem senha). Firewall só com 22, 80 e 443:

    ```bash
    sudo ufw allow OpenSSH && sudo ufw allow 80/tcp && sudo ufw allow 443/tcp && sudo ufw enable
    ```

2. **O Docker Engine e o plugin do Compose**, pelo guia oficial do Docker para Ubuntu (o pacote `docker-ce` e o
   `docker-compose-plugin`), e o usuário no grupo `docker`. Node **não** precisa: o front compila num contêiner.
3. 🌐 **O DNS:** um registro **A** do subdomínio apontando para o IP da VPS, **sem AAAA** (changelog, "Entrega à
   Nortetel"). Conferir antes de subir: `getent hosts <o subdomínio>` mostra o IP da VPS.
4. **O código:** `git clone` do repositório na pasta de casa. Com o repositório privado, uma _deploy key_ só de
   leitura (GitHub → Settings → Deploy keys).
5. 🌐 **O destino do backup** (Oracle Cloud Always Free, região de origem **São Paulo**, escolhida no cadastro; changelog,
   "O backup"): um _bucket_ privado e uma _Customer Secret Key_ (a chave S3) do usuário do backup. O endpoint do
   `.env.backup` é `https://<namespace>.compat.objectstorage.sa-saopaulo-1.oraclecloud.com`, e o `REMOTE` é
   `destino:<nome do bucket>/qualityhub`.
6. 🌐 **Os avisos**, todos gratuitos e por e-mail, para Matthew e para a pessoa indicada pelo supervisor:
    - no healthchecks.io, dois _checks_: o backup diário (prazo de 1 dia, tolerância de 2 h) e o teste semanal (prazo
      de 7 dias). As duas URLs vão no `.env.backup`;
    - um monitor do site (UptimeRobot ou parecido) chamando `https://<o subdomínio>/api/saude` a cada 5 minutos. Sem
      ele, ninguém fica sabendo que o sistema caiu: o Docker não reinicia um app `unhealthy` (TRD §10.4).

### 14.2 Os dois `.env`

```bash
cp .env.example .env && chmod 600 .env
cp .env.backup.example .env.backup && chmod 600 .env.backup
```

- No `.env`: o `DOMINIO` (sem `https://`), o `EMAIL_AVISOS` e as duas senhas, cada uma com `openssl rand -hex 32`.
- No `.env.backup`: o destino (o bloco S3) e a senha e o sal da cifragem, também com `openssl rand -hex 32`, **ofuscados**
  (o comando está no próprio arquivo). **Antes de ofuscar**, guarde os dois em texto: no gerenciador de senhas de
  Matthew e impressos no envelope lacrado com o supervisor. Sem eles, nenhum backup abre.

### 14.3 A primeira subida

1. O front, compilado num contêiner do Node (vai para `deploy/front`). Rodar **na raiz do repositório**:

    ```bash
    docker run --rm --user "$(id -u):$(id -g)" -e HOME=/tmp -v "$PWD":/app -w /app/web node:24.23.0-bookworm-slim sh -c "npm ci && npm run build"
    ```

    ⚠️ **Nunca apague a pasta `deploy/front`** (o build só esvazia o conteúdo). Apagada, o Caddy fica preso à pasta
    velha e responde 404; o conserto é recriar o contêiner dele (`docker compose rm -s caddy` e `docker compose up -d`).

2. As imagens e a subida (as migrations rodam sozinhas, na subida do app):

    ```bash
    docker compose build
    docker compose up -d
    ```

3. Conferir: os quatro serviços de pé, o app `healthy`, a API e o front:

    ```bash
    docker compose ps
    curl -s https://<o subdomínio>/api/saude
    ```

    Esperado: `{"status":"ok"}`. 🌐 O certificado sai sozinho no primeiro acesso (o Caddy pede ao Let's Encrypt pela
    porta 80); se não sair, `docker compose logs caddy` diz o porquê (quase sempre o DNS ou a porta fechada).

### 14.4 O primeiro ADMIN

O `npm run criar-admin` do PC usa o `tsx`, que não está na imagem. Na VPS:

```bash
docker compose exec app node dist/criar-admin.js
```

Ele pergunta o nome, o e-mail e o setor, pede a confirmação e mostra o link para definir a senha (vale 72 h, uma vez
só). O primeiro ADMIN é Matthew; pelo sistema, ele convida como ADMIN a pessoa que o supervisor indicar.

### 14.5 O backup, antes de ter dado de verdade

```bash
docker compose exec backup criar-canario.sh
docker compose exec backup backup.sh agora
docker compose exec backup testar-restauracao.sh
```

Os três terminam em `OK`. Depois, o backup roda sozinho às 3h, e o teste de restauração toda segunda.

🌐 **O alarme provocado** (prova que o aviso chega): um backup diário com o destino errado, só neste comando:

```bash
docker compose exec -e RCLONE_CONFIG_DESTINO_ENDPOINT=https://invalido.example backup backup.sh
```

Ele falha, e em minutos chega o e-mail do healthchecks.io. Depois, um `docker compose exec backup backup.sh` normal
deixa o _check_ verde de novo.

### 14.6 🌐 O teste a frio

De **outro aparelho, fora da rede da Nortetel** (o celular no 4G): abrir o endereço, conferir o cadeado (certificado
válido), entrar com o ADMIN e sair. É o que a equipe vai ver na segunda.

### 14.7 Atualizar (um deploy novo)

```bash
docker compose exec backup backup.sh agora
git pull
```

Depois, o front (o comando do §14.3, passo 1, na raiz) e:

```bash
docker compose up -d --build
docker compose ps
```

O backup **antes** do `git pull` é o caminho de volta, se a versão nova tiver migration (§14.8).

### 14.8 Voltar atrás

- **A versão nova não trouxe migration:** voltar o código e subir de novo.

    ```bash
    git log --oneline -5
    git checkout <o commit anterior>
    docker compose up -d --build
    ```

- **Trouxe migration** (as migrations não se desfazem): voltar o código **e** o banco, pelo backup feito antes do
  deploy. **Só Matthew, ou alguém com ele ao telefone.**

    ```bash
    docker compose stop app
    docker compose run --rm --user root -v anexos:/anexos-destino backup restaurar.sh manual/<a pasta de antes do deploy> --substituir-producao
    git checkout <o commit anterior>
    docker compose up -d --build
    ```

    O `restaurar.sh` recusa com o app ligado **ou subindo** (B38), pede que se digite `RESTAURAR` e faz um backup de
    segurança antes de substituir. Os anexos voltam junto, antes do banco, por cima da pasta deles (nenhum arquivo é
    apagado); o `--user root -v anexos:/anexos-destino` é o que deixa a pasta gravável, e sem ele o script para antes de
    mexer em qualquer coisa. Para só conferir um backup, sem tocar na produção:
    `docker compose run --rm backup restaurar.sh` (restaura num banco novo, ao lado).

### 14.9 O dia a dia

- **Os logs:** `docker compose logs app --tail 100` (ou `backup`, `caddy`).
- **Reiniciar tudo:** `docker compose restart`. Os dados ficam nos volumes; o `docker compose down` também os guarda,
  mas **`down -v` apaga o banco**: nunca.

### 14.10 Plano B: o ensaio no PC

Sem VPS, o mesmo caminho roda no PC com `DOMINIO=localhost` (o Caddy usa um certificado próprio, e o navegador avisa;
o `curl` precisa do `-k`). Duas diferenças:

- **O nome do projeto:** o banco de desenvolvimento já usa o projeto `qualityhub` no Docker, o mesmo nome fixo do
  `compose.yaml`. No PC, todo comando leva `-p qualityhub-ensaio` (`docker compose -p qualityhub-ensaio up -d`), senão
  os dois se misturam.
- **O destino do backup:** sem um destino de verdade, o `.env.backup` do ensaio usa `RCLONE_CONFIG_DESTINO_TYPE=local`,
  que guarda **dentro** do contêiner do backup. Por isso, no ensaio, a restauração roda pelo `exec` (o contêiner que
  existe), e não pelo `run --rm` (um contêiner novo, que não enxerga aquela pasta). Com anexos no backup, o
  `--substituir-producao` pelo `exec` para nos anexos (a pasta só se monta gravável no `run`): para ensaiá-lo, o destino
  local vai num volume montado no serviço backup, como no ensaio de 04/12 na nuvem.
