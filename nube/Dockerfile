# Construir desde la raíz del repositorio: docker build -f nube/Dockerfile -t cocuyo-nube .
# nube/modelo.gguf es el GGUF del tutor (sha256 e42106c2…edec); git lo ignora.
FROM --platform=linux/arm64 public.ecr.aws/amazonlinux/amazonlinux:2023 AS build
RUN dnf install -y git cmake gcc-c++ make && dnf clean all
RUN git clone --depth 1 --branch b13156 https://github.com/ggml-org/llama.cpp /src
RUN cmake -S /src -B /b -DGGML_NATIVE=OFF -DGGML_CPU_ARM_ARCH=armv8.2-a+dotprod+fp16 -DLLAMA_CURL=OFF -DBUILD_SHARED_LIBS=OFF -DLLAMA_BUILD_TESTS=OFF -DCMAKE_BUILD_TYPE=Release \
 && cmake --build /b --target llama-server -j 4

FROM public.ecr.aws/lambda/python:3.13-arm64
COPY --from=build /b/bin/llama-server /opt/llama-server
COPY --from=build /usr/lib64/libgomp.so.1 /opt/lib/libgomp.so.1
COPY public/prompt/tutor_system.md nube/modelo.gguf nube/handler.py ${LAMBDA_TASK_ROOT}/
CMD ["handler.handler"]
