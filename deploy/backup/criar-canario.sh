#!/bin/sh
# Um passo só, na instalação (D1): grava no destino o arquivo-canário, cifrado com a senha do .env.backup. Daí em diante,
# todo backup confere que consegue lê-lo antes de começar: é como se sabe que a senha não mudou.
#   docker compose run --rm backup criar-canario.sh
set -u
NOME_DO_SCRIPT=canario
. comum.sh

conferir_canario
case $? in
    0)
        log "o canário já existe e confere com a senha atual: nada a fazer"
        exit 0
        ;;
    2)
        log "PAROU: $(motivo_canario 2)"
        exit 1
        ;;
esac
if [ -n "$(r lsf "$DESTINO" 2> /dev/null)" ] || rclone lsf "$DESTINO" 2>&1 | grep -q 'undecryptable'; then
    log "PAROU: o destino já tem backups, mas o canário não abre com esta senha. A senha mudou? Não grave um novo:"
    log "os backups antigos só abrem com a senha antiga (veja o guia no SETUP.md)"
    exit 1
fi
printf '%s' "$TEXTO_CANARIO" | r rcat "${DESTINO}${CANARIO}" || {
    log "PAROU: não conseguiu gravar no destino (confira o destino no .env.backup)"
    exit 1
}
conferir_canario || {
    log "PAROU: gravou, mas não conseguiu ler de volta"
    exit 1
}
log "OK: canário gravado e conferido. Guarde a senha e o sal (em texto) nos dois lugares combinados"
