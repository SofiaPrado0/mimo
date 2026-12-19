# Mimo · Frontend

Aplicativo de gestão financeira pessoal em React Native, Expo SDK 58 e TypeScript. O app mantém uma cópia local e, quando conectado, sincroniza perfis e dados financeiros com a API ASP.NET Core. As categorias são carregadas da API e usam uma cópia local se ela estiver indisponível.

## Rodar o projeto

Use o Node.js 24 LTS atualizado e o npm. O arquivo `.nvmrc` seleciona a versão 24 em ambientes com nvm.

1. Inicie a API em um terminal, seguindo as instruções de [backend](../backend/README.md).
2. Em outro terminal, abra a pasta `mimo/frontend`, onde fica o `package.json`.
3. Execute os comandos abaixo no terminal. Com o backend ativo no mesmo computador, o app conecta e sincroniza automaticamente.

```sh
npm ci
npm start
```

No celular, use o Expo Go compatível com o SDK 58. Mantenha o computador e o aparelho na mesma rede. Leia o QR Code pelo Expo Go no Android ou pela Câmera no iPhone. Se a versão do Expo Go instalada não aceitar o SDK 58, confira a compatibilidade em [expo.dev/go](https://expo.dev/go) ou execute `npm run web` para testar no navegador.

O Expo CLI também aceita `a` para Android, `i` para o simulador do iOS no macOS e `w` para a web. Por padrão, o app busca a API em `http://localhost:5050`. Para outra URL, defina `EXPO_PUBLIC_API_URL` antes de iniciar o Expo. No celular físico, `localhost` aponta para o próprio celular; o acesso pela rede local requer configurar a URL e HTTPS no ambiente de desenvolvimento.

## Primeiro passeio

1. Escolha um tema e toque em **Explorar com exemplos**. O perfil Exemplo traz dois cartões e lançamentos do mês atual e do anterior. O saldo inicial do mês é **R$ 2.840,50**.
2. Em **Modo economia**, selecione **10%** e informe **300** nas contas que faltam. Com os exemplos, sobram **R$ 2.020,50** no mês após a meta. Em **Essa compra cabe?**, teste um valor sem criar uma despesa.
3. Toque em **+** para registrar uma saída. Marque **Conta prevista na meta** quando pagar uma conta já incluída na previsão. O valor reservado diminui à medida que os pagamentos são registrados.
4. Em **Cartões**, escolha entre 18 estampas, classifique cada cartão como débito ou crédito e configure fechamento e vencimento para crédito. A fatura mostra as compras pelo mês de vencimento. Use apenas apelidos; o app não solicita número, validade ou código de segurança.
5. Ao registrar uma despesa em cartão de crédito, escolha a quantidade de parcelas para criar uma compra parcelada. As parcelas são mensais e sem juros; editar ou excluir a compra atualiza ou remove o grupo inteiro.
6. Toque no mês para consultar um dia ou outro período. Abra **Resumo** e toque em uma categoria para conferir seus lançamentos no extrato.
7. Use a inicial no topo para criar um perfil vazio ou trocar de pessoa. A paleta troca o tema e permite restaurar os exemplos ou zerar o perfil ativo, após confirmação.

## Onde alterar

| Caminho | Conteúdo |
| --- | --- |
| `App.tsx` e `index.ts` | Inicialização, fontes e escolha do perfil ativo |
| `src/navigation` | Abas, cabeçalho, navegação e janelas |
| `src/features` | Início, cartões, extrato, resumo, calendário, economia, perfis e personalização |
| `src/components` | Controles de formulário, botões, ícones, tipografia e componentes compartilhados |
| `src/domain` | Modelos, regras financeiras, filtros, datas e alterações de cada perfil |
| `src/data/mockLedger.ts` | Cartões e lançamentos fictícios |
| `src/data/familyStorage.ts` | Leitura e gravação com AsyncStorage |
| `src/state` | Estado dos perfis, da tela atual e da data local |
| `src/theme` | Cores, fontes e associação dos temas às imagens |
| `assets` | Marca, cartões, categorias, personagens, adesivos e fontes locais |
| `tests` | Testes das regras financeiras e dos perfis |

Para ver alterações nos dados de exemplo, abra a paleta e selecione **Restaurar exemplo** em um perfil de teste. Isso substitui os cartões, as metas e os lançamentos desse perfil.

## Personalização no Figma

Importe [kit-mimo.svg](assets/design/kit-mimo.svg) no Figma. O kit contém a marca, os personagens, as capas, os cartões, as categorias e o cofrinho. Também pode ser salvo pelo menu da paleta.

O app usa as imagens em `assets/themes`, `assets/cards` e `assets/categories`. Para trocar uma arte, exporte a nova versão em PNG com as proporções da original e substitua o arquivo correspondente. Alterar o SVG no Figma não atualiza os PNGs automaticamente. As fontes Fredoka e Nunito e suas licenças estão em `assets/fonts`.

## Dados e limites

- Os perfis locais compartilham o aparelho. Qualquer pessoa com acesso ao app pode alternar entre eles. O armazenamento usa AsyncStorage sem criptografia. Use dados fictícios.
- Os dados ficam na instalação do app ou no navegador em uso e também são enviados à API quando o aparelho está conectado. Ao conectar, os dados locais são enviados e os dados remotos são carregados; alterações feitas sem conexão são enviadas na próxima sincronização. A sessão expira após 30 minutos ou quando a API reinicia.
- Os valores são inteiros em centavos. Datas usam o calendário local e as metas são identificadas pelo mês e pelo perfil.
- A primeira migration SQL habilita a configuração de cartões e as compras parceladas; cartões preexistentes começam como débito e podem ser reclassificados em **Cartões**. Faturas exibem valores e vencimentos, sem registrar pagamento nesta etapa.
- O saldo do início considera os lançamentos do mês selecionado. A sugestão de economia do mês atual só conta entradas recebidas até hoje e já desconta as saídas registradas, a meta e as contas restantes. O valor livre no início do dia é dividido pelos dias restantes, incluindo hoje. As compras do dia reduzem a sugestão. O app não movimenta dinheiro.
- A conexão local automática só funciona em desenvolvimento no mesmo computador; para celular físico, configure rede e HTTPS.

## Verificar e formatar

| Comando | Resultado |
| --- | --- |
| `npm run check` | Executa TypeScript, ESLint e testes |
| `npm test` | Executa os testes de domínio com o executor do Node |
| `npm run format` | Formata o código com Prettier |
| `npx expo-doctor` | Confere a configuração e as bibliotecas do Expo |
| `npx expo export --platform all` | Gera os pacotes JavaScript e assets na pasta `dist` |

Os pacotes gerados por `expo export` são para distribuição do código e das imagens. A geração de um instalador Android ou iOS exige uma compilação nativa separada.
