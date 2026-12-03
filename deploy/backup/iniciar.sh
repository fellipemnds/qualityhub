#!/bin/sh
# O serviço backup do compose: agenda o backup e o teste de restauração e fica rodando. O supercronic roda sem root e
# manda a saída de cada execução para o docker compose logs backup
set -eu
echo "$(date '+%F %T %Z') [backup] agendado: backup todo dia às 3h, teste de restauração toda segunda às 4h"
exec supercronic -passthrough-logs /etc/qualityhub/crontab
