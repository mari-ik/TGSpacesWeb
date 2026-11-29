FROM python:3.13-alpine
WORKDIR /app
RUN addgroup -g 10001 prototype && adduser -D -u 10001 -G prototype prototype && mkdir /app/data && chown 10001:10001 /app/data
COPY server.py bot.py static_files.py ./
COPY web ./web
USER 10001:10001
ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s CMD python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8080/healthz',timeout=2)"
CMD ["python", "server.py"]
