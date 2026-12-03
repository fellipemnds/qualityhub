#!/bin/sh
# O que os scripts de backup dividem. Carregado com: . comum.sh

# Os backups ficam no remote cifrado (o crypt do deploy/.env.backup), nunca direto no destino
DESTINO="cripto:"

# O arquivo-canário: o rclone não dá erro com a senha errada (a lista sai vazia e o "cat" sai vazio, com sucesso).
# Ler este arquivo e comparar o texto é a prova de que a senha é a mesma dos backups que já estão lá
CANARIO="CHAVE-OK.txt"
TEXTO_CANARIO="QualityHub: a senha do backup confere."

log() { echo "$(date '+%F %T %Z') [$NOME_DO_SCRIPT] $*"; }

# Toda chamada ao rclone com um teto de tempo, além dos tempos de espera do Dockerfile
r() { timeout 1800 rclone "$@"; }

# Pinga o monitor externo (healthchecks.io ou parecido), se configurado. $1 = URL; $2 = "", "/start" ou "/fail"
avisar() {
    [ -n "${1:-}" ] || return 0
    wget -q -T 15 -O /dev/null "$1$2" || log "aviso: o monitor externo não respondeu (${2:-sucesso})"
}

# 0: o canário abre e confere. 1: não abre (a senha mudou, ou ele nunca foi criado). 2: o destino não respondeu.
# O rclone sai com 3 ou 4 quando não acha o arquivo (com outra senha, o nome cifrado não bate) e com outros códigos
# quando é a rede ou o destino
conferir_canario() {
    conteudo=$(r cat "${DESTINO}${CANARIO}" 2> /dev/null)
    case $? in
        0) [ "$conteudo" = "$TEXTO_CANARIO" ] ;;
        3 | 4) return 1 ;;
        *) return 2 ;;
    esac
}

# A mensagem de cada resultado do conferir_canario
motivo_canario() {
    if [ "$1" = 2 ]; then
        echo "não alcançou o destino do backup (fora do ar, sem rede, ou a chave de acesso do .env.backup não vale)"
    else
        echo "a senha do backup não abre o $CANARIO no destino: a senha mudou, ou o criar-canario.sh nunca rodou. Os backups antigos só abrem com a senha antiga: não grave um canário novo, veja o guia (SETUP.md)"
    fi
}

# Linhas de cada tabela, uma por linha ("tabela N"). $1 = argumentos de conexão do psql
contagens() {
    # shellcheck disable=SC2086
    psql $1 -At -F' ' -c "select format('%s %s', c.relname, (xpath('/row/c/text()', query_to_xml(format('select count(*) as c from %I.%I', n.nspname, c.relname), false, true, '')))[1]::text) from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' order by 1"
}

# A pasta do backup completo mais recente (com o manifesto.txt, o último arquivo enviado). $1 = diario, semanal ou manual
ultimo_completo() {
    for d in $(r lsf --dirs-only "${DESTINO}$1/" | sort -r); do
        if r lsf "${DESTINO}$1/$d" | grep -qx manifesto.txt; then
            echo "$1/${d%/}"
            return 0
        fi
    done
    return 1
}
