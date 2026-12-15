FROM python:3.12-slim
RUN pip install --no-cache-dir aiohttp==3.14.5
WORKDIR /app
COPY app.py /app/app.py
ENV PYTHONUNBUFFERED=1
CMD ["python", "/app/app.py"]
