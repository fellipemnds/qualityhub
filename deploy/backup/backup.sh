#!/bin/sh
# O backup (D1, TRD §10.3): o banco (pg_dump) e os anexos, cifrados e enviados para fora da VPS.
#   backup.sh         o diário (o cron, às 3h): diario/AAAA-MM-DD, guarda 7; aos domingos, também semanal/ (guarda 4)
#   backup.sh agora   um backup na hora (antes de um deploy, por exemplo): manual/AAAA-MM-DDTHHMM, guarda 5
# Um backup só conta como completo quando o manifesto.txt chega, o último arquivo enviado. Uma falha não apaga nada.
set -u
NOME_DO_SCRIPT=backup
. comum.sh

if [ "${1:-}" = agora ]; then
    PASTA="manual/$(date +%Y-%m-%dT%H%M)"
    PING=""
else
    PASTA="diario/$(date +%F)"
    PING="${BACKUP_PING_URL:-}"
fi
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
INICIO=$(date +%s)

# Ao falhar: o aviso primeiro (o monitor externo manda o e-mail na hora), e nada é apagado
falhar() {
    log "FALHOU: $*"
    avisar "$PING" /fail
    exit 1
}

# Guarda as $2 pastas completas mais recentes de $1 e apaga as mais antigas. Uma pasta incompleta de outro dia (um
# envio que caiu no meio) também sai; a de agora, não
manter() {
    # Sem a pasta ainda (o primeiro domingo), o rclone só avisa e sai com sucesso: o aviso não vai para o log
    pastas=$(r lsf --dirs-only "${DESTINO}$1/" 2> /dev/null | sort -r) || return 1
    n=0
    for d in $pastas; do
        if r lsf "${DESTINO}$1/$d" | grep -qx manifesto.txt; then
            n=$((n + 1))
            [ "$n" -le "$2" ] && continue
        elif [ "$1/${d%/}" = "$PASTA" ]; then
            continue
        fi
        log "rotação: apagando $1/${d%/}"
        r purge "${DESTINO}$1/$d" || return 1
    done
}

avisar "$PING" /start
log "início: $PASTA"

conferir_canario || falhar "$(motivo_canario $?)"

# O banco. As contagens antes e depois: se alguém gravou durante o dump, ele é refeito uma vez
CONEXAO="-h $PGHOST -U $PGUSER -d $PGDATABASE"
for tentativa in 1 2; do
    contagens "$CONEXAO" > "$TMP/contagens.txt" || falhar "não leu as contagens do banco"
    # shellcheck disable=SC2086
    pg_dump -Fc $CONEXAO -f "$TMP/banco.dump" || falhar "pg_dump"
    contagens "$CONEXAO" > "$TMP/contagens-depois.txt" || falhar "não leu as contagens do banco"
    cmp -s "$TMP/contagens.txt" "$TMP/contagens-depois.txt" && break
    [ "$tentativa" = 2 ] && log "aviso: o banco mudou durante o dump duas vezes; o teste de restauração pode acusar diferença"
done
rm -f "$TMP/contagens-depois.txt"
pg_restore --list "$TMP/banco.dump" > /dev/null || falhar "o dump gerado não abre"

# Os anexos, depois do banco: um anexo que chegue no meio vira órfão (a limpeza resolve), e não um registro sem arquivo
if [ -d /anexos ]; then
    tar -cf "$TMP/anexos.tar" -C /anexos . || falhar "tar dos anexos"
else
    log "sem a pasta /anexos: só o banco"
fi
(cd "$TMP" && sha256sum banco.dump contagens.txt $([ -f anexos.tar ] && echo anexos.tar) > sha256.txt) || falhar "sha256"

# O envio. Refazer o mesmo dia tira o manifesto antes, para a pasta contar como incompleta enquanto o envio não acaba
r deletefile "${DESTINO}${PASTA}/manifesto.txt" > /dev/null 2>&1
r copy "$TMP" "${DESTINO}${PASTA}" || falhar "envio para o destino"

# A prova de que chegou inteiro: baixa de volta, decifra e confere cada arquivo pelo hash
mkdir "$TMP/volta"
r copy "${DESTINO}${PASTA}" "$TMP/volta" || falhar "não baixou de volta para conferir"
(cd "$TMP/volta" && sha256sum -c -s "$TMP/sha256.txt") || falhar "o que está no destino não confere com o que foi enviado"

{
    echo "pasta=$PASTA"
    echo "data=$(date '+%F %T %Z')"
    echo "pg_dump=$(pg_dump --version)"
    echo "rclone=$(rclone version | head -1)"
} > "$TMP/manifesto.txt"
r copyto "$TMP/manifesto.txt" "${DESTINO}${PASTA}/manifesto.txt" || falhar "manifesto"

if [ -n "$PING" ] && { [ "$(date +%u)" = 7 ] || [ "${BACKUP_FORCAR_SEMANAL:-}" = 1 ]; }; then
    r copy "${DESTINO}${PASTA}" "${DESTINO}semanal/$(date +%F)" || falhar "cópia semanal"
fi

if [ -z "$PING" ]; then
    manter manual 5 || falhar "rotação dos manuais"
else
    manter diario 7 || falhar "rotação diária"
    manter semanal 4 || falhar "rotação semanal"
fi

TAMANHO=$(du -ch "$TMP"/banco.dump "$TMP"/anexos.tar 2> /dev/null | tail -1 | cut -f1)
log "OK: $PASTA, $TAMANHO, $(($(date +%s) - INICIO)) s"
avisar "$PING" ""
