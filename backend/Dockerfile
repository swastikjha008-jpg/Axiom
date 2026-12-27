FROM python:3.12-slim
WORKDIR /srv
RUN pip install --no-cache-dir uv
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev
COPY app app
# containers are public-facing: require API keys
ENV APP_ENV=production AUTH_MODE=apikey
CMD ["sh","-c","uv run --no-sync uvicorn app.main:create_app --factory --host 0.0.0.0 --port ${PORT:-8000}"]
