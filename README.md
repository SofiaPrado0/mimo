# Mimo

Agenda financeira pessoal em [React Native e Expo](frontend/README.md), com [API .NET 10 e PostgreSQL](backend/README.md). Cada pessoa tem seu próprio saldo, cartões, lançamentos, metas e tema. O seletor de usuários continua sem senha. Use o app em um ambiente privado.

## Usar com PostgreSQL

Faça um backup antes de atualizar um banco existente. A [migração](backend/database/001_usuarios.sql) aceita um banco vazio ou o esquema anterior em português com `mimo.perfis` e `mimo.familias`. Preserve a cópia para recuperar os nomes dos antigos grupos, que serão removidos. O passo a passo para Windows está no [guia da API](backend/README.md).

1. Configure `ConnectionStrings__Mimo` no terminal da API.
2. Na raiz do projeto, execute os comandos abaixo.

```powershell
dotnet run --project backend/src/Mimo.Api -- --migrar
dotnet run --project backend/src/Mimo.Api
```

3. Em outro terminal, ainda na raiz, conecte o Expo à API.

```powershell
cd frontend
npm ci
$env:EXPO_PUBLIC_API_URL = "http://localhost:5237"
npm run web
```

Sem `EXPO_PUBLIC_API_URL`, o Mimo usa apenas o armazenamento local do aparelho e permite explorar os exemplos. Se já houver registros locais, escolha **Importar do aparelho** na tela de criação de usuário para copiá-los ao PostgreSQL.

## Conferir os valores

- **Início → Ver saldos** mostra quanto há em cada conta hoje e permite ajustar os saldos iniciais.
- **+ → Entrada** registra dinheiro recebido. **Saída** registra um gasto. Escolha a conta e, se quiser, indique Pix ou dinheiro.
- **+ → Transferir** registra uma movimentação entre duas contas do mesmo usuário. Ela aparece uma vez no extrato e afeta os dois saldos.
- **Extrato → lápis** permite corrigir ou excluir qualquer lançamento. A exclusão pede confirmação.
- **Resultado do mês** considera as entradas e saídas do mês escolhido. O **saldo de hoje** inclui os valores iniciais e todo o histórico até hoje.
