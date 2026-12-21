# Mimo · Frontend

Aplicativo de gestão financeira pessoal em React Native, Expo SDK 58 e TypeScript. O app pode gravar no PostgreSQL pela API do Mimo ou funcionar no modo local com AsyncStorage. As telas usam componentes nativos e os mesmos temas do protótipo.

## Rodar o projeto

Use o Node.js 24 LTS atualizado e o npm. O arquivo `.nvmrc` seleciona a versão 24 em ambientes com nvm.

1. Abra a pasta `mimo/frontend`, onde fica o `package.json`.
2. Execute os comandos abaixo no terminal.

```sh
npm ci
npm start
```

No celular, use o Expo Go compatível com o SDK 58. Mantenha o computador e o aparelho na mesma rede. Leia o QR Code pelo Expo Go no Android ou pela Câmera no iPhone. Se a versão do Expo Go instalada não aceitar o SDK 58, confira a compatibilidade em [expo.dev/go](https://expo.dev/go) ou execute `npm run web` para testar no navegador.

O Expo CLI também aceita `a` para Android, `i` para o simulador do iOS no macOS e `w` para a web. Sem `EXPO_PUBLIC_API_URL`, o modo local é ativado. Para usar PostgreSQL, siga o [guia da API](../backend/README.md) e configure essa variável antes de iniciar o Expo.

## Primeiro passeio

1. Escolha um tema e toque em **Explorar com exemplos**. O perfil Exemplo traz dois cartões e lançamentos do mês atual e do anterior. O resultado do mês é **R$ 2.840,50**. O saldo de hoje inclui o mês anterior e soma **R$ 5.649,70**. Os exemplos estão disponíveis apenas no modo local.
2. Em **Modo economia**, selecione **10%** e informe **300** nas contas que faltam. Com os exemplos, sobram **R$ 2.020,50** no mês após a meta. Em **Essa compra cabe?**, teste um valor sem criar uma despesa.
3. Toque em **+** para registrar uma saída. Marque **Conta prevista na meta** quando pagar uma conta já incluída na previsão. O valor reservado diminui à medida que os pagamentos são registrados.
4. Em **Cartões**, escolha entre 18 estampas. Use apenas apelidos. O app não solicita número, validade ou código de segurança.
5. Toque no mês para consultar um dia ou outro período. Abra **Resumo** e toque em uma categoria para conferir seus lançamentos no extrato.
6. Use a inicial no topo para criar um perfil vazio ou trocar de pessoa. A paleta troca o tema. No modo local, também permite restaurar os exemplos ou zerar o perfil ativo após confirmação.

## Usar dados existentes

O modo local lê o formato antigo automaticamente e mantém a chave original. Com a API configurada, o seletor exibe os usuários do PostgreSQL. Na tela de criação de perfil, escolha **Importar do aparelho** e confirme para copiar um único usuário ao banco. Se a tela inicial já mostrar um usuário, abra a inicial no topo e escolha **Criar outro perfil** para chegar à importação.

O processo mantém a cópia local intacta e ignora IDs já presentes no banco. Se dois nomes forem iguais, diferencie os apelidos antes de importar. As duas cópias ficam independentes. Uma falha de conexão mantém o formulário aberto. Se houver dúvida sobre uma gravação, selecione o mesmo usuário novamente e confira o extrato.

## Onde alterar

| Caminho | Conteúdo |
| --- | --- |
| `App.tsx` e `index.ts` | Inicialização, fontes e escolha do perfil ativo |
| `src/navigation` | Abas, cabeçalho, navegação e janelas |
| `src/features` | Início, cartões, extrato, resumo, calendário, economia, perfis e personalização |
| `src/components` | Controles de formulário, botões, ícones, tipografia e componentes compartilhados |
| `src/domain` | Modelos, regras financeiras, filtros, datas e alterações de cada perfil |
| `src/data/mockLedger.ts` | Cartões e lançamentos fictícios |
| `src/data/userStorage.ts` e `legacy.ts` | Persistência local e migração dos perfis antigos |
| `src/data/userApi.ts` e `apiCodec.ts` | Requisições à API e correspondência dos códigos do catálogo |
| `src/state` | Estado dos perfis, da tela atual e da data local |
| `src/theme` | Cores, fontes e associação dos temas às imagens |
| `assets` | Marca, cartões, categorias, personagens, adesivos e fontes locais |
| `tests` | Testes das regras financeiras e dos perfis |

Para ver alterações nos dados de exemplo, abra a paleta e selecione **Restaurar exemplo** em um perfil de teste. Isso substitui os cartões, as metas e os lançamentos desse perfil.

## Personalização no Figma

Importe [kit-mimo.svg](assets/design/kit-mimo.svg) no Figma. O kit contém a marca, os personagens, as capas, os cartões, as categorias e o cofrinho. Também pode ser salvo pelo menu da paleta.

O app usa as imagens em `assets/themes`, `assets/cards` e `assets/categories`. Para trocar uma arte, exporte a nova versão em PNG com as proporções da original e substitua o arquivo correspondente. Alterar o SVG no Figma não atualiza os PNGs automaticamente. As fontes Fredoka, Nunito e DM Serif Display e suas licenças estão em `assets/fonts`.

### Talitah Sampaio

Selecione **Talitah Sampaio** na criação do perfil ou em **Personalizar**. A foto com fundo transparente veio do material enviado para o projeto. Em [assets/themes/talitah](assets/themes/talitah), o retrato fica separado da estampa, da renda e dos outros elementos da agenda.

Se o app usa a API, atualize o catálogo com `dotnet run --project backend/src/Mimo.Api -- --migrar` na raiz do repositório, com a conexão configurada conforme o [guia da API](../backend/README.md). No modo local, a escolha do tema já fica salva no aparelho.

## Dados e limites

- Os perfis locais compartilham o aparelho. Qualquer pessoa com acesso ao app pode alternar entre eles. O armazenamento usa AsyncStorage sem criptografia. Use dados fictícios.
- No modo local, os dados ficam na instalação do app ou no navegador em uso. Limpar o armazenamento pode apagar os perfis. Não há sincronização entre dispositivos nem importação automática do protótipo HTML.
- Os valores são inteiros em centavos. Datas usam o calendário local e as metas são identificadas pelo mês e pelo perfil.
- O saldo de hoje inclui os saldos iniciais e o histórico de todas as contas até hoje. O resultado mensal considera o mês selecionado. Transferências não alteram os totais de entradas ou saídas. A sugestão de economia do mês atual só conta entradas recebidas até hoje e já desconta as saídas registradas, a meta e as contas restantes. O valor livre no início do dia é dividido pelos dias restantes, incluindo hoje. As compras do dia reduzem a sugestão. O app não movimenta dinheiro.
- O modo conectado aguarda a confirmação da API antes de atualizar o extrato. O seletor de usuário não exige senha. Restrinja o acesso à API a pessoas de confiança.

## Verificar e formatar

| Comando | Resultado |
| --- | --- |
| `npm run check` | Executa TypeScript, ESLint e testes |
| `npm test` | Executa os testes de domínio com o executor do Node |
| `npm run format` | Formata o código com Prettier |
| `npx expo-doctor` | Confere a configuração e as bibliotecas do Expo |
| `npx expo export --platform all` | Gera os pacotes JavaScript e assets na pasta `dist` |

Os pacotes gerados por `expo export` são para distribuição do código e das imagens. A geração de um instalador Android ou iOS exige uma compilação nativa separada.
