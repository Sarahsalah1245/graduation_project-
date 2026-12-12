# AI worker (M11 part 2, conflict 3; IMP-32): advisory image-quality checks only. It never reaches the
# Storage zone or the databases; the document service sends it the bytes after the ClamAV scan (PRO-15).
FROM python:3.12.16-slim
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1 PIP_DISABLE_PIP_VERSION_CHECK=1
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-deps -r requirements.txt
COPY app ./app
COPY tests ./tests
RUN useradd --uid 10001 --no-create-home --shell /usr/sbin/nologin aiworker
USER 10001
EXPOSE 8000
HEALTHCHECK --interval=10s --timeout=3s --retries=5 CMD ["python", "-c", "import urllib.request,sys; sys.exit(0 if urllib.request.urlopen('http://127.0.0.1:8000/health', timeout=2).status == 200 else 1)"]
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--no-server-header", "--log-level", "warning"]
