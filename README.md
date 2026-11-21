==========================================================================
JANELA CERTA
Janelas de pulverização e necessidade de irrigação para produtores rurais
==========================================================================

Aplicação web full stack em JavaScript (Node.js + Express + EJS), com
arquitetura MVC, que cruza a previsão do tempo da Open-Meteo com regras de
boas práticas para dizer ao produtor QUANDO pulverizar e QUANTO irrigar.


--------------------------------------------------------------------------
1. O PROBLEMA
--------------------------------------------------------------------------
Pulverizar defensivo com vento forte, calor excessivo, umidade baixa ou
chuva logo depois desperdiça produto, contamina áreas vizinhas e reduz a
eficácia da aplicação. Na irrigação, é comum regar "no olho", sem saber
quanta água a cultura perdeu de fato.

O Janela Certa resolve isso assim: o produtor cadastra suas roças marcando
a localização no mapa e informa a cultura e a fase. Com a previsão do tempo
daquele ponto exato, o sistema:
  a) indica as melhores janelas de horário para pulverizar nos próximos
     7 dias;
  b) estima quantos milímetros (e litros) de água a cultura precisa por dia,
     pela evapotranspiração;
  c) envia um alerta diário por e-mail com o resumo do dia seguinte.


--------------------------------------------------------------------------
2. FUNCIONALIDADES
--------------------------------------------------------------------------
- Cadastro, login e logout de produtores (senha com hash bcrypt, sessão
  guardada no banco).
- CRUD de roças: nome, cultura, fase, área, horas sem chuva exigidas pelo
  produto e localização marcada no mapa (clique, "usar minha localização"
  ou digitando as coordenadas; o marcador pode ser arrastado).
- Cada produtor só vê e altera as próprias roças. A checagem é feita no
  servidor: digitar o id de outra roça na URL devolve 404.
- Painel da roça:
    * cards com a condição agora, a próxima janela ideal e a irrigação de
      hoje;
    * gráfico hora a hora dos próximos 3 dias (vento, rajada e umidade),
      com o fundo de cada hora colorido pela classificação; o tooltip
      mostra os motivos;
    * as três melhores janelas e a lista das horas descartadas nas próximas
      24 h, com o motivo de cada uma;
    * tabela de 7 dias com ET0, ETc, chuva, necessidade em mm e em L/ha.
- Dashboard com o resumo de todas as roças.
- Alerta diário por e-mail no horário escolhido pelo produtor, com
  registro de envio para nunca mandar duas vezes no mesmo dia.
- Botão "Enviar alerta de teste agora" no perfil.
- Modo simulado: roda sem internet, com uma previsão de exemplo.


--------------------------------------------------------------------------
3. TECNOLOGIAS
--------------------------------------------------------------------------
Back-end:   Node.js (20+), Express 5, EJS
Banco:      Sequelize (SQLite em desenvolvimento, PostgreSQL em produção)
Sessão:     express-session + connect-session-sequelize
Segurança:  helmet (com Content-Security-Policy), csrf-sync (token CSRF),
            express-rate-limit, bcryptjs
Agendador:  node-cron
E-mail:     nodemailer (SMTP)
Front-end:  JavaScript puro, Leaflet + OpenStreetMap, Chart.js 4.6.1
            (CDN com versão fixa e verificação de integridade SRI)
Testes:     Jest


--------------------------------------------------------------------------
4. ARQUITETURA (MVC)
--------------------------------------------------------------------------
- Models (src/models): estrutura dos dados e validações (Produtor, Roca,
  LogAlerta).
- Views (src/views): templates EJS; só exibem o que recebem.
- Controllers (src/controllers): recebem a requisição, chamam models e
  services e escolhem a view ou o redirecionamento.
- Services (src/services): regras de negócio e integrações. As regras de
  pulverização e irrigação são FUNÇÕES PURAS (recebem dados e devolvem
  resultado, sem banco nem API), por isso são fáceis de testar.
- routes.js: liga cada URL a um método de controller, sem lógica.

Árvore de pastas:

janela-certa/
├── server.js                 configura o Express e sobe o servidor
├── routes.js                 todas as rotas
├── .env.example              modelo das variáveis de ambiente
├── package.json              scripts: start, dev, seed, test
├── README.txt
├── src/
│   ├── config/
│   │   ├── banco.js          conexão Sequelize (SQLite ou PostgreSQL)
│   │   ├── sessao.js         sessão guardada no banco
│   │   ├── criterios.js      limites de vento, temperatura, umidade, chuva
│   │   └── culturas.js       coeficientes de cultura (Kc) da FAO-56
│   ├── controllers/          home, login, cadastro, roca, painel, perfil
│   ├── models/               Produtor, Roca, LogAlerta e relacionamentos
│   ├── services/
│   │   ├── openMeteoService.js       chamada à API, cache e modo simulado
│   │   ├── pulverizacaoService.js    classificação das horas e janelas
│   │   ├── irrigacaoService.js       ETc e necessidade de irrigação
│   │   ├── previsaoRocaService.js    junta previsão + regras por roça
│   │   ├── alertaService.js          monta e envia o alerta diário
│   │   ├── emailService.js           nodemailer (SMTP ou console)
│   │   └── tempoUtil.js              datas e horários no fuso da roça
│   ├── jobs/alertaDiario.js  agendamento com node-cron
│   ├── middlewares/          autenticação, CSRF, flash, variáveis globais,
│   │                         erros
│   ├── views/                partials/, index, login, cadastro, rocas/,
│   │                         painel, perfil, sobre, 404, erro
│   ├── seeds/seed.js         cria as tabelas e a conta de demonstração
│   └── fixtures/             previsão de exemplo da Open-Meteo
├── tests/                    testes Jest das regras de decisão
└── public/
    ├── css/estilo.css
    ├── img/icone.svg
    └── js/                   comum.js, mapa.js, graficos.js


--------------------------------------------------------------------------
5. COMO AS REGRAS FUNCIONAM
--------------------------------------------------------------------------
5.1 Pulverização (cada hora da previsão)

Cada hora recebe IDEAL, ATENÇÃO ou IMPRÓPRIA. A classe final é a PIOR
entre os critérios, e o sistema guarda os motivos.

  Vento        ideal de 3 a 10 km/h
               ATENÇÃO abaixo de 3 km/h (risco de inversão térmica e
               deriva) ou entre 10 e 15 km/h
               IMPRÓPRIA acima de 15 km/h ou rajada acima de 20 km/h
  Temperatura  ideal até 30 °C; IMPRÓPRIA acima disso
  Umidade      ideal a partir de 55%; ATENÇÃO de 50% a 55%;
               IMPRÓPRIA abaixo de 50%
  Chuva        IMPRÓPRIA se chover na hora ou nas N horas seguintes, ou se
               a probabilidade nesse período passar de 40%.
               N é configurado em cada roça (padrão 4 h, conforme a bula
               do produto).

Horas IDEAIS seguidas formam uma janela. Janelas de 1 hora só são
descartadas. As "melhores janelas" são as três mais longas dos próximos
7 dias.

Dados ausentes: vento, temperatura, umidade ou chuva nulos deixam a hora em
ATENÇÃO (o sistema não confirma como ideal algo que não sabe). A
probabilidade de chuva nula é ignorada, porque a Open-Meteo nem sempre a
fornece.

Todos os limites ficam em src/config/criterios.js. Mudar um valor ali muda
a classificação em todo o sistema, sem mexer em outro arquivo.

IMPORTANTE: esses limites são referências gerais de boas práticas de
aplicação, e não regras oficiais de cada produto.

5.2 Irrigação (cada dia)

  ETc (mm/dia)     = ET0 da Open-Meteo x Kc da cultura na fase
  Chuva efetiva    = chuva prevista x 0,8 (fator configurável)
  Necessidade (mm) = ETc - chuva efetiva (se der negativo, é zero)
  Litros por ha    = necessidade x 10.000  (1 mm = 10.000 L/ha)

Os Kc vêm da Tabela 12 da FAO-56. A tabela traz Kc inicial, intermediário
e final; para a fase de desenvolvimento usamos a média entre o inicial e o
intermediário.

  Cultura    Inicial  Desenv.  Intermed.  Final   Linha usada na FAO-56
  Mandioca   0,30     0,55     0,80       0,30    Cassava, year 1
  Milho      0,30     0,75     1,20       0,35    Maize, field (grain)
  Feijão     0,40     0,78     1,15       0,35    Beans, dry
  Laranja    0,70     0,68     0,65       0,70    Citrus, no ground
                                                  cover, 70% canopy
  Banana     0,50     0,80     1,10       1,00    Banana, 1st year
  Maracujá   não consta na Tabela 12 da FAO-56

O maracujá não tem coeficiente na FAO-56. Em vez de inventar um valor, o
sistema mostra a previsão de chuva e de ET0 e avisa que não estima a
irrigação dessa cultura.


--------------------------------------------------------------------------
6. COMO RODAR LOCALMENTE
--------------------------------------------------------------------------
Pré-requisito: Node.js 20 ou superior.

  1) npm install
  2) cp .env.example .env
     (no Windows: copy .env.example .env)
  3) Abra o .env e troque o SESSION_SECRET por um texto longo e aleatório:
     node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  4) npm run seed
  5) npm run dev
  6) Acesse http://localhost:3000

Conta de demonstração criada pelo seed (pode ser mudada no .env):
  e-mail: demo@janelacerta.dev
  senha:  demonstracao123

Por padrão o .env vem com USAR_DADOS_SIMULADOS=true: o app funciona sem
internet, com uma previsão de exemplo cujas datas são ajustadas para
começar no dia de hoje. Como todas as roças usam o mesmo arquivo de
exemplo, elas mostram o mesmo tempo nesse modo. Para usar a previsão real,
mude para USAR_DADOS_SIMULADOS=false.

O banco SQLite fica em dados/janela-certa.sqlite (fora do Git). Para
recomeçar do zero, apague a pasta dados/ e rode o seed de novo.


--------------------------------------------------------------------------
7. TESTES
--------------------------------------------------------------------------
  npm test

Os testes (pasta tests/) cobrem as regras de decisão: cada limite dos
critérios (valores exatamente na borda), chuva dentro e fora das N horas,
agrupamento de janelas, valores null vindos da API, cálculo de ETc, chuva
efetiva maior que a ETc, e cultura ou fase inexistente.


--------------------------------------------------------------------------
8. VARIÁVEIS DE AMBIENTE (.env)
--------------------------------------------------------------------------
  PORT                  porta do servidor (padrão 3000)
  NODE_ENV              development ou production
  DATABASE_URL          URL do PostgreSQL; vazio = SQLite local
  SESSION_SECRET        segredo do cookie de sessão (obrigatório)
  SMTP_HOST             servidor SMTP; vazio = e-mails aparecem no console
  SMTP_PORT             porta do SMTP (587 ou 465)
  SMTP_USUARIO          usuário do SMTP
  SMTP_SENHA            senha do SMTP
  EMAIL_REMETENTE       remetente dos alertas
  ALERTAS_ATIVOS        true liga o job de alertas; false desliga
  FUSO_HORARIO          fuso do job e do horário escolhido (America/Bahia)
  USAR_DADOS_SIMULADOS  true usa a previsão de exemplo; false usa a API
  DEMO_EMAIL            e-mail da conta de demonstração do seed
  DEMO_SENHA            senha da conta de demonstração do seed

Para testar o envio de e-mail sem um provedor real, crie uma conta
gratuita em https://ethereal.email e use o SMTP que ela gerar. Os e-mails
ficam visíveis na caixa do Ethereal e não chegam a ninguém.


--------------------------------------------------------------------------
9. COMO PUBLICAR
--------------------------------------------------------------------------
Sugestão: Render (ou Railway) para o app e Neon para o PostgreSQL.

  1) Crie um banco gratuito no Neon (https://neon.tech) e copie a
     connection string.
  2) No Render, crie um "Web Service" a partir do repositório do GitHub.
       Build command: npm install
       Start command: npm start
  3) Configure as variáveis de ambiente no painel do Render:
       NODE_ENV=production
       DATABASE_URL=(connection string do Neon)
       SESSION_SECRET=(texto longo e aleatório)
       USAR_DADOS_SIMULADOS=false
       ALERTAS_ATIVOS=true
       FUSO_HORARIO=America/Bahia
       SMTP_... (dados do seu provedor de e-mail)
  4) Depois do primeiro deploy, rode o seed uma vez pelo Shell do Render
     (npm run seed) se quiser a conta de demonstração.

Observação sobre o cron: serviços gratuitos que "dormem" quando ficam sem
acesso (como o plano free do Render) também pausam o node-cron. Nesse
caso, o alerta pode atrasar ou não sair. O LogAlerta impede envio
duplicado, mas não garante o envio com o servidor dormindo. Para alertas
confiáveis, use um plano que não hiberne ou um agendador externo que
acesse o app de hora em hora.


--------------------------------------------------------------------------
10. DECISÕES TÉCNICAS
--------------------------------------------------------------------------
- A Open-Meteo é chamada pelo servidor, nunca pelo navegador. Isso permite
  cache (1 hora por coordenada arredondada em ~1 km), tratamento de erro
  num só lugar e reaproveitar os dados no e-mail.
- As regras ficam em funções puras nos services, separadas do Express e do
  banco. É isso que permite testá-las com Jest sem subir servidor.
- Sequelize permite usar SQLite no desenvolvimento (zero instalação) e
  PostgreSQL em produção, mudando só a DATABASE_URL. Hospedagens gratuitas
  apagam o disco a cada deploy, então o banco de produção precisa ser
  externo.
- O índice único (produtorId + data) no LogAlerta garante, no próprio
  banco, um alerta por produtor por dia, mesmo se o servidor reiniciar.
- O e-mail HTML usa estilos inline porque os clientes de e-mail ignoram
  CSS externo. As páginas do site não têm nenhum estilo inline.
- Mensagens flash com um middleware próprio (src/middlewares/flash.js) no
  lugar do pacote connect-flash, que não é atualizado desde 2013.
- A classificação nunca depende só de cor: todo selo tem texto e símbolo
  (✓, !, ✕), pensando em daltônicos e em telas sob sol forte.


--------------------------------------------------------------------------
11. FONTES
--------------------------------------------------------------------------
- Previsão do tempo: Open-Meteo, https://open-meteo.com (licença CC BY
  4.0; uso não comercial sem chave de API).
- Coeficientes de cultura: Allen, R. G.; Pereira, L. S.; Raes, D.;
  Smith, M. Crop evapotranspiration: guidelines for computing crop water
  requirements. FAO Irrigation and Drainage Paper 56. Roma: FAO, 1998.
  https://www.fao.org/4/x0490e/x0490e0b.htm
- Mapa: © colaboradores do OpenStreetMap,
  https://www.openstreetmap.org/copyright


--------------------------------------------------------------------------
12. AVISO
--------------------------------------------------------------------------
As janelas de pulverização e a irrigação são ESTIMATIVAS DE REFERÊNCIA.
Elas não substituem a bula do produto nem a orientação de um engenheiro
agrônomo.


--------------------------------------------------------------------------
13. MELHORIAS FUTURAS
--------------------------------------------------------------------------
- Delta T (diferença entre temperatura de bulbo seco e úmido), critério
  usado por muitos agrônomos no lugar da umidade relativa.
- Cadastro de produtos com a carência de chuva de cada um.
- Histórico de aplicações por roça (caderno de campo).
- Balanço hídrico do solo, considerando a água já armazenada.
- Kc de maracujá e outras culturas a partir de literatura nacional
  (Embrapa), com a fonte citada.
- Notificações por WhatsApp ou push.
- Testes de integração das rotas com supertest.


--------------------------------------------------------------------------
AUTOR
--------------------------------------------------------------------------
Erick Fabrício Souza dos Santos
