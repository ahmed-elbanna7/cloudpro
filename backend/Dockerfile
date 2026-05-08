# Build stage
FROM mcr.microsoft.com/dotnet/sdk:10.0-preview AS build
WORKDIR /src

COPY TaskManager.API/TaskManager.API.csproj TaskManager.API/
RUN dotnet restore TaskManager.API/TaskManager.API.csproj

COPY TaskManager.API/ TaskManager.API/
WORKDIR /src/TaskManager.API
RUN dotnet publish -c Release -o /app/publish

# Runtime stage
FROM mcr.microsoft.com/dotnet/aspnet:10.0-preview AS runtime
WORKDIR /app

COPY --from=build /app/publish .

ENV ASPNETCORE_URLS=http://+:5000
ENV ASPNETCORE_ENVIRONMENT=Production

EXPOSE 5000

ENTRYPOINT ["dotnet", "TaskManager.API.dll"]