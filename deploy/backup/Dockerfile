# O serviço de backup (D1, TRD §10.3). Parte da mesma imagem do banco: o pg_dump precisa ter a versão principal maior
# ou igual à do servidor. Se o serviço postgres do compose mudar de versão, esta linha muda junto
FROM postgres:17-alpine

# O rclone fala com qualquer destino (S3, Backblaze B2, SFTP...) e cifra antes de enviar (crypt). A versão fica no log
RUN apk add --no-cache rclone && rclone version | head -1

# Tempos de espera curtos: um destino fora do ar falha em minutos, não em 15 (o aviso de falha sai antes)
ENV RCLONE_CONTIMEOUT=30s \
    RCLONE_TIMEOUT=2m \
    RCLONE_RETRIES=2 \
    RCLONE_LOW_LEVEL_RETRIES=3 \
    RCLONE_CONFIG=/dev/null \
    TZ=America/Sao_Paulo

COPY comum.sh backup.sh testar-restauracao.sh restaurar.sh criar-canario.sh iniciar.sh /usr/local/bin/
RUN chmod +x /usr/local/bin/*.sh

# O agendamento (cron, no horário de Brasília) e o log no docker compose logs backup
CMD ["iniciar.sh"]
