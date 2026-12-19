# Mimo · Backend

API em C# com ASP.NET Core e Npgsql. A API pode iniciar sem PostgreSQL configurado; nesse caso, os endpoints que consultam o banco retornam `503 Service Unavailable`.

Os endpoints privados exigem token Bearer. No desenvolvimento local, o app obtém uma sessão automaticamente por `POST /api/auth/local`; essa rota só funciona em `Development` e para conexões loopback. As sessões ficam na memória do processo, expiram em 30 minutos e são invalidadas ao reiniciar a API. Esse mecanismo é apenas para uso local e não substitui autenticação adequada para implantação.

## Requisitos

- .NET 10 SDK
- PostgreSQL com o schema `mimo` e a tabela `categorias` (`id`, `nome`, `tipo` e `ordem`)

## Configurar a conexão local

Na pasta `backend`, inicialize User Secrets e configure a connection string. Substitua `SUA_SENHA` pela senha local do PostgreSQL; não a coloque em arquivos versionados.

```sh
dotnet user-secrets init --project src\Mimo.Api
dotnet user-secrets set "ConnectionStrings:Mimo" "Host=localhost;Port=5432;Database=mimo_novo;Username=postgres;Password=SUA_SENHA" --project src\Mimo.Api
```

Altere `Database` para o nome do banco restaurado. Em ambientes de implantação, forneça a configuração pela variável de ambiente `ConnectionStrings__Mimo`.

## Executar

Na pasta `backend`, inicie a API:

```powershell
dotnet run --project src\Mimo.Api -- --urls http://localhost:5050
```

Abra o app no mesmo computador; ele conecta e sincroniza automaticamente. Não é necessário copiar código. `GET /api/categorias` e `GET /api/temas` são públicos; as demais rotas exigem token. Para Expo Go em aparelho físico, é necessária configuração separada de rede e HTTPS.

## Endpoints disponíveis

Os endpoints privados de dados financeiros recebem `perfilId` para selecionar um perfil pertencente à família vinculada. Valores monetários são inteiros em centavos. Para períodos, use `mes` no formato `AAAA-MM`.

Quando a connection string está configurada, a API aplica no início as migrations SQL embutidas em `src\Database\Migrations`, em ordem alfabética, e registra cada execução em `mimo.schema_migrations`. A migration inicial é incremental: ela pressupõe o schema `mimo` já restaurado e classifica cartões existentes como débito. Não é necessário rodar um comando separado de migration.

| Método | Endpoint | Uso |
| --- | --- | --- |
| GET | `/api/perfis` | Lista os perfis |
| POST | `/api/perfis` | Cria perfil com `nome` e `temaId`; `id` é opcional |
| PUT | `/api/perfis/{id}` | Altera o nome do perfil |
| GET | `/api/temas` | Lista os temas |
| PUT | `/api/perfis/{id}/tema` | Altera o tema com `{ "temaId": "hello_kitty" }` |
| GET | `/api/categorias` | Lista as categorias do banco |
| GET | `/api/cartoes?perfilId={id}` | Lista cartões do perfil |
| POST | `/api/cartoes` | Cria cartão com `perfilId`, `nome`, `estampaId`, `tipoCartao` e, para crédito, `diaFechamento` e `diaVencimento` |
| PUT | `/api/cartoes/{id}?perfilId={id}` | Atualiza cartão e configuração da fatura |
| DELETE | `/api/cartoes/{id}?perfilId={id}` | Exclui cartão e mantém os lançamentos sem vínculo |
| GET | `/api/cartoes/{id}/faturas?perfilId={id}&mes=AAAA-MM` | Consulta os lançamentos e o total da fatura com vencimento no mês |
| GET | `/api/lancamentos?perfilId={id}&mes=AAAA-MM` | Lista lançamentos; `mes` é opcional |
| POST | `/api/lancamentos` | Cria lançamento com data, descrição, valor, categoria e pagamento |
| PUT | `/api/lancamentos/{id}?perfilId={id}` | Atualiza lançamento; `perfilId` também deve vir no corpo |
| DELETE | `/api/lancamentos/{id}?perfilId={id}` | Exclui lançamento do perfil |
| POST | `/api/compras-parceladas` | Cria uma compra de crédito e gera suas parcelas mensais |
| PUT | `/api/compras-parceladas/{id}?perfilId={id}` | Atualiza a compra e todas as parcelas |
| DELETE | `/api/compras-parceladas/{id}?perfilId={id}` | Exclui a compra e todas as parcelas |
| GET | `/api/resumo?perfilId={id}&mes=AAAA-MM` | Soma entradas, saídas e valores por categoria |
| GET | `/api/economia?perfilId={id}&mes=AAAA-MM` | Consulta meta e orçamento calculado |
| GET | `/api/economia/metas?perfilId={id}` | Lista metas de todos os meses |
| POST | `/api/economia` | Cria ou atualiza a meta mensal |
| DELETE | `/api/economia?perfilId={id}&mes=AAAA-MM` | Exclui a meta do mês |
| POST | `/api/economia/simular` | Simula compra sem gravar alterações |

O primeiro perfil criado durante uma sessão cria, se necessário, a família vinculada com o nome `Mimo`.

Exemplo de criação de perfil:

```json
{
  "nome": "Meu perfil",
  "temaId": "hello_kitty"
}
```

O `temaId` deve corresponder a um ID retornado por `GET /api/temas`.

Cartões de crédito precisam de fechamento e vencimento entre os dias 1 e 28. As compras parceladas aceitam de 2 a 120 parcelas sem juros; valores não divisíveis igualmente distribuem os centavos restantes nas primeiras parcelas. Editar ou excluir uma parcela individual de uma compra parcelada é bloqueado: use as rotas do grupo para alterar a compra inteira.

Exemplo de lançamento (o ID de categoria vem de `GET /api/categorias`):

```json
{
  "perfilId": "ID_DO_PERFIL",
  "data": "2026-12-18",
  "descricao": "Almoço",
  "valorCentavos": 3500,
  "categoriaId": "alimentacao",
  "pagamentoId": "pix"
}
```

## Testes

```sh
dotnet test Mimo.slnx
```
