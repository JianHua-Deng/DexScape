
# First build, compile Typescript into Javascript
FROM public.ecr.aws/lambda/nodejs:22 as builder
WORKDIR /usr/app
COPY package.json /src/clean-up.ts ./
RUN npm install
RUN npm run build

# Second build
FROM public.ecr.aws/lambda/nodejs:22
WORKDIR ${LAMBDA_TASK_ROOT}
COPY --from=builder /usr/app/* ./
CMD ["clean-up.handler"]

