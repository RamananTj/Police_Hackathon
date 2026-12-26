FROM mcr.microsoft.com/dotnet/sdk:10.0 AS api
WORKDIR /src
COPY backend/ backend/
RUN dotnet publish backend/PrecinctPulse.API -c Release -o /out

FROM docker.io/library/node:22-alpine AS web
WORKDIR /web
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=api /out/ ./
COPY --from=web /web/dist/ ./wwwroot/
USER app
EXPOSE 8080
ENTRYPOINT ["dotnet","PrecinctPulse.API.dll"]
