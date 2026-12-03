# O serviço de backup (D1, TRD §10.3). Parte da mesma imagem do banco: o pg_dump precisa ter a versão principal maior
# ou igual à do servidor. Se o serviço postgres do compose mudar de versão, esta linha muda junto
FROM postgres:17-alpine

# O rclone fala com qualquer destino (S3, Backblaze B2, SFTP...) e cifra antes de enviar (crypt). O supercronic agenda
# sem precisar de root (o crond do busybox precisa). As versões ficam no log do build
RUN apk add --no-cache rclone supercronic && rclone version | head -1 && supercronic -version

# Tempos de espera curtos: um destino fora do ar falha em minutos, não em 15 (o aviso de falha sai antes)
ENV RCLONE_CONTIMEOUT=30s \
    RCLONE_TIMEOUT=2m \
    RCLONE_RETRIES=2 \
    RCLONE_LOW_LEVEL_RETRIES=3 \
    RCLONE_CONFIG=/dev/null \
    TZ=America/Sao_Paulo

COPY comum.sh backup.sh testar-restauracao.sh restaurar.sh criar-canario.sh iniciar.sh /usr/local/bin/
COPY crontab /etc/qualityhub/crontab
RUN chmod +x /usr/local/bin/*.sh

# Nunca como root: o usuário postgres da própria imagem basta para o dump, o Postgres temporário do teste e o rclone
USER postgres

# O agendamento (no horário de Brasília) e o log no docker compose logs backup
CMD ["iniciar.sh"]
