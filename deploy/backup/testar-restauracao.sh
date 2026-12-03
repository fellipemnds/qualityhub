#!/bin/sh
# O teste de restauração (D1, TRD §10.3: "backup nunca restaurado não é backup"). Baixa o último backup completo (ou a
# pasta em $1, ex.: diario/2026-12-05), restaura num Postgres temporário dentro deste contêiner e compara as contagens
# com as da hora do backup. Não toca no banco de produção. O cron roda toda segunda; à mão:
#   docker compose run --rm backup testar-restauracao.sh
set -u
NOME_DO_SCRIPT=teste
. comum.sh
PING="${BACKUP_TESTE_PING_URL:-}"

resultado() {
    log "$1"
    if [ "$1" = OK ]; then
        avisar "$PING" ""
        exit 0
    fi
    avisar "$PING" /fail
    exit 1
}

avisar "$PING" /start
conferir_canario || resultado "FALHOU: $(motivo_canario $?)"
PASTA="${1:-}"
[ -n "$PASTA" ] || PASTA=$(ultimo_completo diario) || resultado "FALHOU: nenhum backup completo em diario/"
log "testando $PASTA"

W=$(mktemp -d)
chown postgres "$W"
trap 'gosu postgres pg_ctl -D "$W/pg" -m immediate stop > /dev/null 2>&1; rm -rf "$W"' EXIT

r copy "${DESTINO}${PASTA}" "$W/b" || resultado "FALHOU: não baixou $PASTA"
[ -f "$W/b/manifesto.txt" ] || resultado "FALHOU: $PASTA está incompleta (sem o manifesto.txt)"
(cd "$W/b" && sha256sum -c -s sha256.txt) || resultado "FALHOU: os arquivos não conferem com o sha256.txt"
if [ -f "$W/b/anexos.tar" ]; then
    tar -tf "$W/b/anexos.tar" > /dev/null || resultado "FALHOU: o tar dos anexos não abre"
    log "anexos: $(tar -tf "$W/b/anexos.tar" | grep -vc '/$') arquivos"
fi

# Um Postgres só para o teste, sem rede (só pelo socket na pasta temporária)
gosu postgres initdb -D "$W/pg" -U postgres -A trust --no-locale > /dev/null || resultado "FALHOU: initdb"
gosu postgres pg_ctl -D "$W/pg" -o "-c listen_addresses='' -k $W" -w start > /dev/null ||
    resultado "FALHOU: o Postgres temporário não subiu"
TEMP="-h $W -U postgres"
# shellcheck disable=SC2086
psql $TEMP -d postgres -qc 'create database restaurado' || resultado "FALHOU: create database"
# shellcheck disable=SC2086
pg_restore $TEMP -d restaurado --no-owner --no-privileges --exit-on-error --single-transaction "$W/b/banco.dump" ||
    resultado "FALHOU: pg_restore"

contagens "$TEMP -d restaurado" > "$W/contagens.txt" || resultado "FALHOU: não contou o banco restaurado"
diff "$W/b/contagens.txt" "$W/contagens.txt" || resultado "FALHOU: as contagens não batem com as da hora do backup"
log "contagens iguais às da hora do backup: $(wc -l < "$W/contagens.txt") tabelas"
resultado OK
