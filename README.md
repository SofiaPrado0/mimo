# Mimo

- [Frontend](frontend/README.md) — aplicativo React Native com Expo e TypeScript.
- [Backend](backend/README.md) — API em C# com ASP.NET Core e suporte a PostgreSQL.

Para rodar o app na web, abra um terminal na raiz do projeto.

```sh
cd frontend
npm ci
npm run web
```

Para iniciar a API, abra outro terminal na raiz com o SDK .NET 10 instalado.

```sh
cd backend
dotnet run --project src/Mimo.Api
```

O aplicativo continua usando dados locais. A API pode iniciar sem um banco configurado.
