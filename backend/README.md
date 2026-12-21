# Mimo · API e banco

A API usa ASP.NET Core, .NET 10 e Npgsql. Use PostgreSQL 15 ou superior com banco UTF-8. Os comandos abaixo partem da raiz do repositório no PowerShell.

## 1. Preparar o banco

No pgAdmin, selecione o banco do Mimo e faça um **Backup** no formato **Custom**. Confira o banco e a estrutura no **Query Tool** antes de aplicar a atualização.

```sql
SELECT current_database() AS banco,
       to_regclass('mimo.perfis') AS anterior,
       to_regclass('mimo.usuarios') AS atual,
       to_regclass('mimo.lancamentos') AS lancamentos;
```

O [script completo](database/001_usuarios.sql) funciona em banco vazio e na última versão em português do Mimo com `familias` e `perfis`. Ele converte os perfis em usuários, remove a tabela de famílias e o vínculo de grupo e mantém os IDs, lançamentos, cartões, metas e temas. A conta sem cartão e as contas dos cartões antigos começam com saldo inicial zero. O histórico já compõe o saldo.

Feche o app durante a migração. Se houver nomes de perfil repetidos entre famílias, diferencie os apelidos antes de migrar. A operação usa uma transação e interrompe a atualização se detectar tabelas em inglês misturadas às brasileiras. Reaplicar o script no esquema atualizado preserva os registros existentes.

## 2. Configurar e migrar

No PowerShell, ajuste o nome do banco e o usuário. Use o proprietário do esquema para migrar. A senha é solicitada no terminal e fica apenas na sessão. O exemplo usa `mimo`. Se a sua base se chama `mimo_novo`, altere o nome na string.

```powershell
$credencial = Get-Credential -UserName postgres -Message "Informe a senha do PostgreSQL"
$senha = $credencial.GetNetworkCredential().Password.Replace('"', '""')
$env:ConnectionStrings__Mimo = 'Host=localhost;Port=5432;Database=mimo;Username=postgres;Password="' + $senha + '"'
dotnet run --project backend/src/Mimo.Api -- --migrar
```

O comando `--migrar` executa o SQL inteiro e encerra. Se preferir usar o **pgAdmin**, abra `backend/database/001_usuarios.sql` pelo botão de pasta no Query Tool do banco correto, desmarque qualquer seleção e execute o arquivo inteiro com **F5**. Se houver erro dentro da transação, execute `ROLLBACK;` antes de tentar novamente. Basta escolher um dos métodos.

Confira os saldos no pgAdmin ou DBeaver.

```sql
SELECT u.nome, c.nome AS cartao, s.saldo_inicial_centavos / 100.0 AS inicial,
       s.saldo_centavos / 100.0 AS saldo_atual
FROM mimo.saldos_contas s
JOIN mimo.usuarios u ON u.id = s.id_usuario
LEFT JOIN mimo.cartoes c ON c.id_usuario = s.id_usuario AND c.id = s.id_cartao
ORDER BY u.nome, c.nome;

SELECT id_usuario, saldo_centavos / 100.0 AS saldo_total
FROM mimo.saldos_usuarios;
```

## 3. Ligar a API e o app

No mesmo terminal que recebeu `ConnectionStrings__Mimo`, execute o comando abaixo. Para uso diário, prefira uma credencial própria da API com acesso a dados e sem permissão para alterar a estrutura.

```powershell
dotnet run --project backend/src/Mimo.Api
```

O endereço padrão é `http://localhost:5237`. O app web pode acessar a API a partir de `http://localhost:8081` ou `http://127.0.0.1:8081`. Em outro terminal, na raiz, execute o seguinte.

```powershell
cd frontend
npm ci
$env:EXPO_PUBLIC_API_URL = "http://localhost:5237"
npm run web
```

Para manter a configuração do Expo, salve apenas `EXPO_PUBLIC_API_URL=http://localhost:5237` em `frontend/.env.local` e reinicie o Expo. A senha do PostgreSQL pertence somente ao servidor. Variáveis com prefixo `EXPO_PUBLIC_` são públicas no aplicativo.

No celular físico, `localhost` aponta para o próprio celular. Em uma rede privada confiável, use o IP local do computador nos dois comandos abaixo. Inicie a API no terminal com a conexão e o Expo no outro.

```powershell
dotnet run --project backend/src/Mimo.Api --no-launch-profile --urls http://192.168.1.10:5237
```

```powershell
cd frontend
$env:EXPO_PUBLIC_API_URL = "http://192.168.1.10:5237"
npm start
```

A seleção de usuário continua sem senha. Qualquer pessoa com acesso à API pode consultar ou alterar qualquer usuário. Mantenha a porta restrita aos dispositivos de confiança. A comunicação HTTP local não é criptografada. Antes de expor o serviço, implemente autenticação, autorização por usuário e HTTPS.

## Estrutura e regras

| Objeto no esquema `mimo` | Papel |
| --- | --- |
| `usuarios` | Nome, tema e versão para evitar gravações concorrentes sobre dados antigos |
| `contas` | Saldo inicial em centavos, uma conta `sem_cartao` por usuário e uma por cartão |
| `cartoes` | Apelido e estampa, sem dados bancários |
| `lancamentos` | Uma linha por entrada, saída ou transferência. A chave combina usuário e ID |
| `metas_economia` | Uma meta por usuário e mês, com reserva para contas previstas |
| `categorias`, `temas` e `estampas_cartao` | Catálogos compartilhados |
| `movimentos` | Uma parcela com sinal para cada conta afetada pelo lançamento |
| `saldos_contas` e `saldos_usuarios` | Saldo inicial mais movimentos até a data atual, por conta e no total |
| `extrato` e `resumo_mensal` | Histórico e resultado de cada mês |
| `gastos_mensais_por_categoria` e `gastos_mensais_por_cartao` | Apenas saídas |
| `orcamento` e `simular_compra` | Cálculos do modo economia |

Os valores são inteiros em centavos. Os saldos atuais são calculados a partir dos registros persistidos. A edição e a exclusão de um lançamento alteram as contas envolvidas na mesma transação. Lançamentos futuros entram no resultado do mês escolhido e só afetam o saldo atual quando chega sua data. Mantenha o fuso horário do PostgreSQL alinhado ao do aparelho.

Em uma transferência, `id_conta` é a origem e `id_conta_destino` é o destino. As chaves estrangeiras incluem `id_usuario`. Ambas as contas devem existir, pertencer à mesma pessoa e ser diferentes. A transferência gera dois movimentos opostos, sem categoria e sem efeito no orçamento. É possível registrar saldo negativo. O app avisa quando a origem de uma transferência ficará negativa. A remoção de cartão exige saldo inicial zero e nenhuma transferência vinculada. Entradas e saídas desse cartão passam para a conta sem cartão após confirmação, mantendo o saldo total.

## Contrato HTTP

| Recurso | Métodos |
| --- | --- |
| `/usuarios` | GET lista ID, apelido e tema. POST cria ou importa um usuário inteiro em uma transação |
| `/usuarios/{usuario}` | GET devolve dados, saldos e versão. PUT altera nome, tema e saldo inicial sem cartão |
| `/usuarios/{usuario}/cartoes` | POST cria um cartão e sua conta |
| `/usuarios/{usuario}/cartoes/{id}` | PUT edita. DELETE remove o cartão e preserva as entradas e saídas |
| `/usuarios/{usuario}/lancamentos` | POST cria uma entrada, saída ou transferência |
| `/usuarios/{usuario}/lancamentos/{id}` | PUT corrige um lançamento existente. DELETE exclui |
| `/usuarios/{usuario}/metas/{AAAA-MM}` | PUT grava a meta. DELETE a desativa e preserva os lançamentos |

A API usa JSON com os campos em português e datas `AAAA-MM-DD`. Para alterar um usuário existente ou seus dados, envie o número de `versao` retornado pela leitura no cabeçalho `If-Match` entre aspas. Uma gravação bem-sucedida devolve o usuário atualizado. Uma versão antiga retorna HTTP 412. Reabra o usuário antes de editar novamente.

## Testes

Use uma base **separada** e vazia, por exemplo `mimo_testes`. Configure `ConnectionStrings__Mimo` para essa base no terminal de testes e execute os comandos abaixo. Os testes usam o PostgreSQL real, criam usuários temporários com IDs exclusivos e removem esses usuários ao terminar. Sem `MIMO_TEST_CONNECTION`, os testes de integração ficam marcados como ignorados.

```powershell
dotnet run --project backend/src/Mimo.Api -- --migrar
$env:MIMO_TEST_CONNECTION = $env:ConnectionStrings__Mimo
dotnet test backend/Mimo.slnx
```
