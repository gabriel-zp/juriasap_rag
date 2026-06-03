# Sistema de Análise e Otimização de Petições Jurídicas com RAG

Documento explicativo para apresentação ao stakeholder do escritório.

## 1. Visão geral

O sistema é uma plataforma web para apoiar advogados na análise e melhoria de petições jurídicas. Ele recebe uma petição, compara seu conteúdo com decisões judiciais anteriores armazenadas na base do escritório e devolve um relatório com score de aderência decisória, riscos técnico-processuais, pontos fracos, fundamentos ausentes, sugestões de melhoria, trechos sugeridos e as decisões usadas como fonte.

A primeira versão será voltada para recuperação judicial e falência, mas a arquitetura foi pensada para futuramente aceitar outras áreas jurídicas e outras bases de decisões.

O sistema não promete vitória, deferimento ou aceitação da petição. A finalidade correta é apoiar a revisão técnica da peça com base em padrões documentados em decisões anteriores.

## 2. O problema que o sistema resolve

Em um escritório jurídico, especialmente em áreas de alta complexidade, é comum que decisões anteriores revelem padrões relevantes:

- quais argumentos costumam ser acolhidos;
- quais fundamentos costumam ser rejeitados;
- quais pedidos exigem maior detalhamento;
- quais riscos processuais aparecem com frequência;
- como determinado tribunal, órgão julgador ou julgador tratou temas semelhantes;
- quais documentos ou fatos costumam ser importantes para sustentar o pedido.

Hoje, esse conhecimento normalmente fica disperso em planilhas, decisões salvas, memória dos advogados e pesquisas manuais. O sistema transforma essa memória jurídica em uma base pesquisável e reutilizável.

## 3. O que é RAG, em linguagem simples

RAG significa "geração aumentada por recuperação". Na prática, isso quer dizer que a inteligência artificial não responde apenas com conhecimento genérico. Antes de gerar a análise, o sistema busca decisões reais e relevantes dentro da base do escritório.

O fluxo é:

1. o advogado envia uma petição;
2. o sistema entende o tema, os pedidos e os fundamentos;
3. o sistema procura decisões semelhantes na base interna;
4. somente as decisões mais relevantes são enviadas ao modelo de IA;
5. a IA compara a petição com essas decisões;
6. o advogado recebe uma análise fundamentada e revisável.

Portanto, a "memória" do sistema não fica dentro da IA. Ela fica no banco de dados e na base vetorial do escritório. A IA atua como leitora, comparadora e redatora auxiliar.

## 4. O que o sistema não é

É importante posicionar corretamente o produto.

O sistema não é:

- uma IA treinada especificamente em um juiz;
- uma ferramenta que prevê o resultado do processo;
- uma garantia de deferimento;
- um substituto da análise jurídica do advogado;
- um protocolo automático de petições;
- um sistema de coleta de processos em segredo de justiça.

O sistema é:

- uma ferramenta de inteligência jurídica baseada em decisões anteriores;
- um apoio à revisão técnica de petições;
- uma forma de organizar a base decisória do escritório;
- um mecanismo de busca jurídica semântica;
- um gerador de relatório com score, riscos, justificativas e fontes.

## 5. Principais usuários

### Advogado

É o usuário final principal. Ele sobe a petição, escolhe ou confirma a base a ser usada, inicia a análise e revisa o relatório.

O advogado poderá ver:

- score de aderência decisória;
- risco geral;
- riscos específicos;
- sugestões por seção da petição;
- trechos alternativos sugeridos;
- decisões usadas como fonte;
- justificativa de cada recomendação.

### Administrador do escritório

É o responsável pela gestão da base e dos usuários.

Ele poderá:

- criar bases de decisões;
- importar arquivos Excel ou CSV;
- acompanhar o processamento;
- visualizar erros de coleta;
- reprocessar casos;
- gerenciar usuários;
- consultar logs e permissões.

## 6. Como a base jurídica é formada

O sistema começa com uma base inicial, normalmente em Excel ou CSV. Esse arquivo pode conter números de processos, informações de petições, assuntos, julgadores, teor de decisões e outros campos.

O sistema preserva o arquivo original e cada linha importada. Isso é importante para auditoria e rastreabilidade: nada é descartado ou sobrescrito de forma destrutiva.

Depois da importação, um processamento assíncrono faz o enriquecimento da base:

1. lê as linhas do Excel/CSV;
2. identifica os processos;
3. busca informações adicionais em fontes públicas, quando possível;
4. salva decisões completas;
5. extrai campos jurídicos estruturados;
6. divide o conteúdo em trechos relevantes;
7. transforma esses trechos em vetores numéricos;
8. armazena tudo de forma pesquisável.

## 7. O que são embeddings e por que eles importam

Embeddings são representações numéricas de texto. Eles permitem que o sistema encontre decisões parecidas mesmo quando os textos usam palavras diferentes.

Exemplo simples:

- uma petição fala em "bem essencial para a atividade empresarial";
- uma decisão fala em "ativo indispensável à continuidade da operação";
- mesmo com palavras diferentes, o sistema consegue perceber proximidade semântica.

Essa busca semântica é armazenada no Supabase pgvector, que funciona como uma base vetorial integrada ao banco de dados.

## 8. Como a análise da petição funciona

Quando o advogado envia uma petição, o sistema executa uma sequência controlada:

1. recebe o arquivo PDF, DOCX ou texto;
2. extrai o texto da petição;
3. identifica área jurídica, submatéria, pedido principal, fundamentos legais e julgador, quando informado;
4. gera um resumo técnico da petição;
5. transforma esse resumo em embedding;
6. busca decisões similares na base do escritório;
7. aplica filtros objetivos, como tribunal, julgador, classe processual e área jurídica;
8. monta um conjunto limitado de fontes relevantes;
9. envia ao Claude apenas a petição e as decisões selecionadas;
10. recebe a análise estruturada;
11. salva score, riscos, sugestões e fontes usadas.

O ponto central é que a IA não recebe a base inteira. Ela recebe somente o contexto relevante, selecionado pelo sistema.

## 9. Busca híbrida: filtros jurídicos + semântica

A busca do sistema combina dois tipos de pesquisa.

Primeiro, usa filtros objetivos:

- escritório/organização;
- tribunal;
- julgador;
- órgão julgador;
- área jurídica;
- classe processual;
- assunto;
- submatéria;
- resultado da decisão.

Depois, usa busca vetorial para encontrar textos semanticamente semelhantes.

Essa combinação evita que a análise dependa apenas de palavras-chave ou apenas de IA. O sistema cruza critérios jurídicos objetivos com similaridade textual.

## 10. O que acontece se não houver decisões suficientes

Nem sempre a base terá decisões suficientes de um mesmo julgador ou do mesmo tema. Nesses casos, o sistema deve usar fallback e informar isso com clareza.

A ordem recomendada é:

1. decisões do mesmo julgador;
2. decisões do mesmo órgão julgador;
3. decisões do mesmo tribunal;
4. decisões da mesma classe processual;
5. decisões da mesma área jurídica;
6. decisões da mesma submatéria;
7. padrões gerais da base.

O relatório deve avisar quando a análise foi feita com base em fontes mais amplas. Isso evita conclusões excessivamente fortes.

## 11. Resultado entregue ao advogado

O relatório final deve conter:

### Resumo executivo

Explicação curta sobre a qualidade geral da petição, principais pontos de atenção e leitura geral do risco.

### Score de Aderência Decisória

Nota de 0 a 100. Essa nota mede o quanto a petição se aproxima de padrões observados em decisões anteriores. Ela não é chance de vitória.

O score considera:

- aderência à matéria;
- aderência ao julgador, se houver dados;
- semelhança com decisões favoráveis;
- semelhança com decisões desfavoráveis;
- presença de fundamentos legais relevantes;
- clareza dos pedidos;
- estrutura argumentativa;
- documentação mencionada;
- ausência ou presença de riscos processuais.

### Riscos técnico-processuais

Lista de riscos detectados, com nível de gravidade, explicação, trecho relacionado e decisões que fundamentam a observação.

### Sugestões por seção

O sistema aponta em qual parte da petição está o problema e propõe melhoria. Exemplo:

- seção analisada;
- problema detectado;
- sugestão de reforço;
- trecho sugerido;
- justificativa;
- fonte usada.

### Fontes usadas

O relatório mostra quais decisões sustentaram a análise, incluindo processo, tribunal, julgador, resultado, submatéria, grau de similaridade e motivo da relevância.

## 12. Limites e cuidados jurídicos

O relatório deve ser sempre revisado por advogado. O sistema pode sugerir melhorias, mas a decisão final sobre estratégia, redação e protocolo continua sendo humana.

Também é necessário evitar termos como:

- chance de ganhar;
- probabilidade de deferimento;
- garantia de aceitação.

Os termos recomendados são:

- score de aderência decisória;
- risco técnico-processual;
- similaridade com decisões anteriores;
- padrões decisórios documentados;
- análise assistida por IA.

## 13. Segurança, confidencialidade e LGPD

Petições e decisões podem conter dados pessoais, dados sensíveis e informações estratégicas. Por isso, o sistema deve tratar todos os documentos como confidenciais.

Requisitos centrais:

- isolamento de dados por escritório;
- uso de organização em todas as tabelas sensíveis;
- Row Level Security no Supabase;
- storage privado;
- URLs assinadas para acesso a arquivos;
- logs de acesso e auditoria;
- controle de permissões por usuário;
- não coletar processos em segredo de justiça;
- rastrear origem dos documentos;
- permitir auditoria das análises.

## 14. Arquitetura técnica em linguagem executiva

O sistema será dividido em partes com responsabilidades claras.

### Interface web

Feita em Next.js, hospedada na Vercel. É onde o usuário acessa o sistema, faz login, sobe bases, envia petições e visualiza relatórios.

### Supabase

Responsável por autenticação, banco de dados, armazenamento de arquivos, filas de processamento, logs e busca vetorial com pgvector.

### Worker

É o motor de processamento pesado. Ele roda fora da Vercel para executar tarefas demoradas, como leitura de Excel, coleta de decisões, extração de texto, geração de embeddings e análise de petições.

### OpenAI Embeddings

Usado para transformar textos jurídicos em vetores numéricos pesquisáveis.

### Claude

Usado para interpretar decisões, comparar a petição com fontes selecionadas, gerar score, apontar riscos e sugerir melhorias.

## 15. Por que existe um worker separado

A Vercel é adequada para telas e respostas rápidas. Porém, tarefas como processar mil processos, baixar documentos, extrair texto de PDF, consultar portais judiciais e gerar embeddings podem demorar.

Por isso, o sistema cria jobs em fila. O usuário não precisa ficar esperando uma operação longa na tela. O worker consome esses jobs em segundo plano e atualiza o status.

Essa separação melhora estabilidade, escalabilidade e controle de erros.

## 16. Escopo do MVP

O MVP deve permitir:

- autenticação;
- upload de Excel/CSV;
- preservação da base original;
- processamento assíncrono;
- enriquecimento inicial de processos;
- armazenamento de decisões;
- geração de embeddings;
- upload de petições;
- extração de texto de PDF/DOCX;
- busca de decisões similares;
- análise com Claude;
- relatório com score, riscos, sugestões e fontes;
- isolamento de dados por escritório.

Ficam fora do MVP:

- protocolo automático;
- assinatura digital;
- integração direta com PJe, e-SAJ ou Projudi;
- fine-tuning de modelo próprio;
- reescrita integral automática da petição;
- OCR avançado, salvo necessidade crítica;
- marketplace;
- cobrança SaaS;
- coleta de processos em segredo de justiça.

## 17. Critérios para considerar o MVP funcional

O MVP estará funcional quando:

1. o administrador conseguir importar uma base;
2. o sistema salvar linhas originais e dados enriquecidos;
3. o worker processar ao menos parte dos processos;
4. as decisões forem estruturadas e vetorizadas;
5. a busca retornar decisões similares;
6. o advogado conseguir enviar uma petição;
7. o sistema gerar análise com score, riscos e sugestões;
8. o relatório mostrar as fontes usadas;
9. os dados de um escritório não ficarem acessíveis a outro.

## 18. Mensagem final para o stakeholder

O sistema funciona como uma camada de inteligência sobre a memória jurídica do escritório. Ele organiza decisões anteriores, encontra padrões relevantes e apoia a revisão de petições com base em fontes documentadas.

Seu valor não está em substituir o advogado, mas em reduzir trabalho repetitivo, aumentar consistência, revelar riscos e tornar a experiência acumulada do escritório mais acessível para toda a equipe.

O advogado continua responsável pela estratégia jurídica. O sistema entrega contexto, comparação, alerta e sugestão.
