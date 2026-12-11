FROM python:3.12-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg libportaudio2 libsndfile1 ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY --chmod=0644 render.py runner.py ./
RUN useradd --create-home studio && install -d -m 0700 -o studio -g studio /data
USER studio
VOLUME /data
ENTRYPOINT ["python","runner.py"]
