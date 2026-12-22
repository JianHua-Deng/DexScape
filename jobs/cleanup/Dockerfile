FROM public.ecr.aws/lambda/nodejs:22 AS builder
WORKDIR /build
COPY package*.json ./
RUN npm ci
COPY src ./src
COPY tsconfig.json ./
RUN npm run build

FROM public.ecr.aws/lambda/nodejs:22
COPY --from=builder /build/dist/clean-up.js ${LAMBDA_TASK_ROOT}/clean-up.js
CMD ["clean-up.handler"]
