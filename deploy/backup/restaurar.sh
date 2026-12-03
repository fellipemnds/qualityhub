#!/bin/sh
# Restaura um backup (D1). Por padrão, num banco NOVO ao lado do de produção, que o app não usa: para conferir ou
# recuperar um dado. Substituir a produção só com Matthew (changelog, "Entrega à Nortetel"):
#   docker compose run --rm backup restaurar.sh                      o último diário, num banco novo
#   docker compose run --rm backup restaurar.sh diario/2026-12-05    uma pasta escolhida, num banco novo
#   docker compose stop app
#   docker compose run --rm backup restaurar.sh <pasta> --substituir-producao
# Os anexos ainda não existem (entram na C5): por enquanto, só o banco é restaurado.
set -u
NOME_DO_SCRIPT=restaurar
. comum.sh

PASTA=""
SUBSTITUIR=0
for argumento in "$@"; do
    case "$argumento" in
        --substituir-producao) SUBSTITUIR=1 ;;
        *) PASTA="$argumento" ;;
    esac
done

parar() {
    log "PAROU: $*"
    exit 1
}

conferir_canario || parar "$(motivo_canario $?)"
[ -n "$PASTA" ] || PASTA=$(ultimo_completo diario) || parar "nenhum backup completo em diario/"
W=$(mktemp -d)
trap 'rm -rf "$W"' EXIT
r copy "${DESTINO}${PASTA}" "$W" || parar "não baixou $PASTA"
[ -f "$W/manifesto.txt" ] || parar "$PASTA está incompleta (sem o manifesto.txt)"
(cd "$W" && sha256sum -c -s sha256.txt) || parar "os arquivos não conferem com o sha256.txt"
log "backup: $PASTA ($(grep '^data=' "$W/manifesto.txt" | cut -d= -f2))"

if [ "$SUBSTITUIR" = 0 ]; then
    NOVO="restaurado_$(date +%Y%m%d%H%M)"
    psql -h "$PGHOST" -U "$PGUSER" -d postgres -qc "create database $NOVO" || parar "create database $NOVO"
    pg_restore -h "$PGHOST" -U "$PGUSER" -d "$NOVO" --no-owner --no-privileges --exit-on-error --single-transaction \
        "$W/banco.dump" || parar "pg_restore"
    log "OK: restaurado no banco $NOVO (o app continua usando o $PGDATABASE, sem mudança)."
    log "Para apagar depois: docker compose exec postgres dropdb -U $PGUSER $NOVO"
    exit 0
fi

# Substituir a produção: o app parado, a confirmação digitada e um backup de segurança antes. "Parado" é o contêiner
# fora da rede: o nome app só some do DNS interno com o contêiner parado. Perguntar ao /api/saude não basta (nos
# primeiros segundos, rodando as migrations, o app ainda não responde, e a trava deixava passar: ensaio de 03/12), e
# contar conexões ao banco também não, porque o app fecha as ociosas depois de alguns segundos
if getent hosts app > /dev/null 2>&1; then
    parar "o app ainda está ligado (ou subindo). Antes: docker compose stop app"
fi
OUTROS=$(psql -h "$PGHOST" -U "$PGUSER" -d postgres -Atc \
    "select count(*) from pg_stat_activity where datname = '$PGDATABASE' and pid <> pg_backend_pid()") ||
    parar "não conseguiu conferir as conexões ao banco"
[ "$OUTROS" = 0 ] || parar "ainda há $OUTROS conexões ao banco $PGDATABASE. Pare o que estiver usando o banco"
printf '%s' "Isto APAGA o banco de produção e põe no lugar o backup $PASTA. Digite RESTAURAR para seguir: "
read -r resposta
[ "$resposta" = RESTAURAR ] || parar "nada foi feito"
log "antes de substituir: um backup de segurança do banco atual (manual/)"
backup.sh agora || parar "o backup de segurança falhou; nada foi substituído"
pg_restore -h "$PGHOST" -U "$PGUSER" -d "$PGDATABASE" --clean --if-exists --no-owner --no-privileges \
    --exit-on-error --single-transaction "$W/banco.dump" || parar "pg_restore (a transação desfez tudo: o banco ficou como estava)"
log "OK: a produção agora é o backup $PASTA. Suba o app: docker compose start app"
