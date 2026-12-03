#!/bin/sh
# Agenda o backup e o teste de restauração e fica rodando (o serviço backup do compose)
set -eu
cat > /etc/crontabs/root <<'CRON'
# Todo dia às 3h (Brasília): o backup
0 3 * * * backup.sh > /proc/1/fd/1 2>&1
# Toda segunda às 4h: o teste de restauração do último backup
0 4 * * 1 testar-restauracao.sh > /proc/1/fd/1 2>&1
CRON
echo "$(date '+%F %T %Z') [backup] agendado: backup todo dia às 3h, teste de restauração toda segunda às 4h"
exec crond -f -l 8
