# PRD — Sistema de Análise e Otimização de Petições Jurídicas com RAG

## 1. Definição do Projeto

### 1.1 Nome provisório

**Legal Decision Intelligence Platform**

Nome interno sugerido para desenvolvimento:

```txt
juris-rag-platform
```

### 1.2 Descrição geral

O projeto consiste em um **sistema web para escritórios de advocacia** que permite analisar petições jurídicas e sugerir melhorias com base em decisões judiciais anteriores.

O sistema utilizará uma arquitetura de **RAG jurídico**. Isso significa que a IA não será treinada do zero com as decisões do escritório. Em vez disso, ela consultará uma base de decisões previamente importada, enriquecida, estruturada e vetorizada.

A IA generativa será usada para interpretar, comparar, gerar score, apontar riscos e sugerir melhorias. A memória jurídica do sistema estará no banco de dados e na base vetorial.

O objetivo principal é permitir que um advogado envie uma petição ao sistema e receba:

- score de aderência decisória;
- riscos técnico-processuais;
- pontos fracos da petição;
- fundamentos ausentes;
- sugestões de melhoria;
- trechos alternativos sugeridos;
- decisões similares usadas como base;
- justificativa para cada recomendação.

A primeira versão será voltada para **recuperação judicial e falência**, mas a arquitetura deve ser genérica o suficiente para permitir que outros escritórios, de outras áreas jurídicas, subam suas próprias bases futuramente.

---

## 2. Objetivo do Produto

### 2.1 Objetivo principal

Criar um sistema que ajude advogados a **melhorar petições jurídicas com base em padrões extraídos de decisões judiciais anteriores**, especialmente considerando:

- julgador;
- tribunal;
- classe processual;
- área jurídica;
- submatéria;
- fundamentos legais;
- teses acolhidas;
- teses rejeitadas;
- decisões favoráveis;
- decisões desfavoráveis;
- padrões de deferimento, indeferimento, não conhecimento ou provimento.

O produto não deve prometer que uma petição será aceita. O posicionamento correto é:

> Sistema de análise e otimização técnico-jurídica de petições com base em decisões anteriores, padrões de admissibilidade, jurisprudência e comportamento decisório documentado.

### 2.2 Objetivo do MVP

O MVP deve permitir que o escritório:

1. importe uma base inicial em Excel/CSV;
2. armazene os dados originais no banco;
3. pesquise processos por número em fontes públicas;
4. salve uma base enriquecida persistente;
5. gere embeddings dos dados relevantes;
6. armazene os vetores no Supabase pgvector;
7. permita upload de uma petição;
8. busque decisões similares;
9. envie o contexto relevante ao Claude;
10. gere score, riscos e sugestões para o advogado.

---

## 3. Princípio Central da Solução

O sistema **não deve ser tratado como uma IA treinada no juiz**.

O sistema deve ser tratado como:

> Um sistema RAG jurídico com base decisória enriquecida, busca híbrida relacional/vetorial e análise textual feita por LLM.

A IA generativa, neste projeto, será responsável por interpretar, comparar e sugerir. A memória jurídica do sistema estará no banco de dados e na base vetorial, não no modelo.

### 3.1 O que é RAG neste projeto

RAG significa que o sistema:

1. recebe uma petição;
2. entende o conteúdo da petição;
3. busca decisões relevantes na base interna;
4. monta um contexto com essas decisões;
5. envia o contexto para o Claude;
6. recebe uma análise fundamentada;
7. salva o resultado para revisão do advogado.

### 3.2 O que não será feito no MVP

O MVP não deve realizar fine-tuning nem treinamento de modelo próprio.

O fluxo correto é:

```txt
Base de decisões → banco relacional + banco vetorial → busca RAG → Claude → análise/sugestões
```

---

## 4. Como o Sistema Deve Funcionar

### 4.1 Fluxo conceitual completo

```txt
Excel inicial / número do processo / lote de processos
        ↓
Importação para base bruta
        ↓
Coleta/enriquecimento em portais judiciais
        ↓
Extração de dados completos das decisões
        ↓
Normalização jurídica estruturada
        ↓
Geração de chunks relevantes
        ↓
OpenAI Embeddings
        ↓
Supabase pgvector
        ↓
Upload de petição pelo advogado
        ↓
Extração e entendimento da petição
        ↓
Busca híbrida: SQL + vetorial
        ↓
Claude recebe petição + decisões similares
        ↓
Geração de score, riscos e sugestões
        ↓
Advogado revisa o resultado
```

### 4.2 Fluxo resumido para o usuário

1. Administrador sobe uma base Excel/CSV com processos e decisões.
2. Sistema importa a base original.
3. Worker busca informações adicionais nos tribunais usando o número do processo.
4. Worker salva decisões completas e metadados estruturados.
5. Worker gera embeddings e salva no Supabase pgvector.
6. Advogado sobe uma petição.
7. Sistema busca decisões parecidas.
8. Claude analisa a petição com base nessas decisões.
9. Advogado recebe score, riscos e sugestões.

---

## 5. Escopo do MVP

### 5.1 Dentro do escopo

O MVP deve conter:

- autenticação de usuários;
- estrutura multiusuário;
- estrutura preparada para multi-tenant;
- upload de bases Excel/CSV;
- armazenamento da base original;
- visualização dos dados importados;
- criação de jobs de processamento;
- worker externo para processamento assíncrono;
- enriquecimento de processos por número;
- conectores iniciais para tribunais prioritários;
- normalização dos dados;
- geração de embeddings com OpenAI;
- armazenamento vetorial com Supabase pgvector;
- upload de petições;
- extração de texto de PDF/DOCX;
- análise da petição com Claude;
- busca de decisões similares;
- geração de score;
- geração de relatório de riscos;
- geração de sugestões por seção da petição;
- exibição das fontes usadas;
- salvamento do resultado no banco.

### 5.2 Fora do escopo do MVP

Não implementar inicialmente:

- reescrita automática completa da petição com substituição integral do documento;
- envio automático da petição;
- integração com PJe, e-SAJ, Projudi ou sistemas internos de protocolo;
- assinatura digital;
- treinamento/fine-tuning de modelo próprio;
- OCR avançado em documentos escaneados, salvo se indispensável;
- marketplace para outros escritórios;
- cobrança SaaS;
- painel financeiro;
- automações jurídicas avançadas;
- crawling massivo sem controle;
- coleta de processos em segredo de justiça.

---

## 6. Usuários

### 6.1 Usuário principal — Advogado

O advogado será o usuário final principal.

Ele deve conseguir:

- subir uma petição;
- informar ou confirmar dados do processo;
- escolher a base a ser usada;
- iniciar análise;
- visualizar score;
- visualizar riscos;
- visualizar sugestões;
- consultar decisões usadas como fonte;
- copiar trechos sugeridos;
- revisar manualmente a petição.

### 6.2 Usuário administrador

O administrador do escritório deve conseguir:

- criar bases;
- subir Excel/CSV;
- acompanhar processamento;
- visualizar processos importados;
- visualizar erros de coleta;
- reprocessar processos;
- gerenciar usuários;
- controlar permissões;
- consultar logs.

### 6.3 Futuro — multi-tenant comercial

A arquitetura deve considerar que futuramente existirão vários escritórios usando o produto.

Cada escritório deve ter isolamento total de dados.

---

## 7. Conceitos do Sistema

### 7.1 Base original importada

Representa a cópia fiel do Excel/CSV enviado pelo usuário.

Essa base não deve ser alterada destrutivamente.

Ela serve como staging.

Exemplo de campos:

```txt
numero_processo
classe
nr_peticao
peticao
assunto_principal
assunto_complementar
oj
ministro_ou_juiz
teor_decisao
tipo_despacho
tipo_decisao
documento_decisao
data_recebimento
data_publicacao_decisao
```

### 7.2 Base enriquecida

Representa os processos e decisões após coleta, limpeza, normalização e extração jurídica.

Ela deve ser persistente.

Essa é a base usada para consulta, análise e RAG.

### 7.3 Base vetorial

Representa os chunks vetorizados das decisões.

Ela não substitui o banco relacional.

Ela serve para busca semântica.

### 7.4 Embeddings

Embeddings são vetores numéricos que representam semanticamente um texto.

No sistema:

```txt
Texto jurídico → modelo de embedding → vetor numérico → Supabase pgvector
```

Eles servem para encontrar decisões semanticamente parecidas com uma petição, mesmo quando os textos usam palavras diferentes.

---

## 8. Arquitetura Técnica

### 8.1 Stack recomendada

#### Frontend

```txt
Next.js
TypeScript
TailwindCSS
shadcn/ui
Vercel
```

#### Backend leve

```txt
Next.js Route Handlers
Vercel Functions
Supabase SDK
```

#### Banco de dados

```txt
Supabase Postgres
Supabase pgvector
Supabase Row Level Security
```

#### Autenticação

```txt
Supabase Auth
```

#### Storage

```txt
Supabase Storage
```

#### Fila de jobs

```txt
Supabase Queues
```

Futuramente, se necessário:

```txt
BullMQ + Redis
```

#### Worker

```txt
Node.js
TypeScript
Playwright
Supabase SDK
Anthropic SDK
OpenAI SDK
PDF/DOCX parsers
```

#### IA

```txt
Claude / Anthropic para análise e remodelação
OpenAI Embeddings para geração de vetores
```

#### Deploy

```txt
Frontend/API leve: Vercel
Worker: Railway, Render, Fly.io, Cloud Run ou AWS ECS/Fargate
Banco/Storage/Auth: Supabase
```

---

## 9. Responsabilidade de Cada Parte

### 9.1 Vercel

A Vercel deve hospedar:

- frontend;
- páginas protegidas;
- dashboard;
- rotas API rápidas;
- criação de jobs;
- consulta de status;
- listagens;
- ações administrativas simples.

A Vercel **não deve** executar:

- scraping pesado;
- processamento de mil processos;
- Playwright;
- extração pesada de PDFs;
- análise longa de petições;
- geração massiva de embeddings.

### 9.2 Supabase

O Supabase deve ser usado para:

- autenticação;
- banco relacional;
- storage de arquivos;
- fila de jobs;
- pgvector;
- RLS;
- logs;
- controle de organizações;
- armazenamento das análises.

### 9.3 Worker

O worker deve executar tarefas assíncronas e pesadas:

- leitura de Excel;
- coleta processual;
- consulta a portais judiciais;
- download de documentos;
- parsing de PDF/DOCX;
- limpeza de HTML;
- normalização;
- extração estruturada com Claude;
- geração de embeddings com OpenAI;
- gravação no pgvector;
- análise de petição;
- geração de score;
- geração de sugestões.

### 9.4 Claude

Claude será usado para:

- interpretar decisões;
- extrair campos jurídicos estruturados;
- entender a petição;
- comparar petição com decisões similares;
- gerar score;
- apontar riscos;
- sugerir melhorias;
- remodelar trechos específicos.

### 9.5 OpenAI Embeddings

OpenAI será usado apenas para:

- transformar texto em vetor;
- gerar embeddings das decisões;
- gerar embeddings das petições ou resumos das petições.

A OpenAI não deve acessar o banco diretamente.

Fluxo:

```txt
Texto → OpenAI Embeddings → Vetor → Supabase pgvector
```

---

## 10. Modelo de Dados

### 10.1 `organizations`

Representa escritórios/clientes.

```sql
organizations (
  id uuid primary key,
  name text not null,
  created_at timestamptz default now()
)
```

### 10.2 `organization_members`

Usuários e vínculo com organizações.

```sql
organization_members (
  id uuid primary key,
  organization_id uuid not null,
  user_id uuid not null,
  role text not null,
  created_at timestamptz default now()
)
```

Roles sugeridas:

```txt
admin
lawyer
viewer
```

### 10.3 `imported_batches`

Representa uma base importada.

```sql
imported_batches (
  id uuid primary key,
  organization_id uuid not null,
  file_name text not null,
  file_url text,
  status text not null,
  total_rows int default 0,
  processed_rows int default 0,
  failed_rows int default 0,
  created_by uuid,
  created_at timestamptz default now()
)
```

Status possíveis:

```txt
uploaded
parsing
parsed
processing
completed
failed
partially_failed
```

### 10.4 `imported_rows`

Representa cada linha do Excel original.

```sql
imported_rows (
  id uuid primary key,
  organization_id uuid not null,
  batch_id uuid not null,
  row_number int not null,
  raw_data jsonb not null,
  numero_processo text,
  classe text,
  nr_peticao text,
  peticao text,
  assunto_principal text,
  assunto_complementar text,
  julgador_original text,
  teor_decisao_original text,
  tipo_despacho_original text,
  tipo_decisao_original text,
  documento_decisao_original text,
  status text not null,
  error_message text,
  created_at timestamptz default now()
)
```

### 10.5 `legal_cases`

Representa um processo.

```sql
legal_cases (
  id uuid primary key,
  organization_id uuid not null,
  imported_row_id uuid,
  numero_processo text not null,
  tribunal text,
  area_juridica text,
  classe_processual text,
  assunto_principal text,
  assunto_normalizado text,
  partes_resumidas text,
  julgador_principal text,
  orgao_julgador text,
  segredo_justica boolean default false,
  fonte_principal text,
  status_coleta text not null,
  ultima_atualizacao timestamptz,
  created_at timestamptz default now()
)
```

### 10.6 `legal_decisions`

Representa uma decisão dentro de um processo.

```sql
legal_decisions (
  id uuid primary key,
  organization_id uuid not null,
  case_id uuid not null,
  numero_processo text not null,
  tribunal text,
  julgador text,
  orgao_julgador text,
  data_decisao date,
  tipo_decisao text,
  resultado_original text,
  resultado_normalizado text,
  area_juridica text,
  submateria text,
  fase_processual text,
  texto_completo_decisao text,
  resumo_tecnico text,
  argumento_central text,
  tese_acolhida text,
  tese_rejeitada text,
  fundamentos_legais jsonb,
  sumulas_citadas jsonb,
  jurisprudencia_citada jsonb,
  palavras_chave jsonb,
  fatores_favoraveis jsonb,
  fatores_desfavoraveis jsonb,
  score_confianca_extracao numeric,
  fonte_url text,
  storage_path text,
  hash_documento text,
  created_at timestamptz default now()
)
```

### 10.7 `decision_chunks`

Representa trechos relevantes para busca vetorial.

```sql
decision_chunks (
  id uuid primary key,
  organization_id uuid not null,
  decision_id uuid not null,
  case_id uuid not null,
  chunk_type text not null,
  content text not null,
  metadata jsonb,
  embedding vector(1536),
  embedding_model text not null,
  created_at timestamptz default now()
)
```

`embedding vector(1536)` assume o uso de `text-embedding-3-small`.

Tipos de chunk:

```txt
summary
argumento_central
tese_acolhida
tese_rejeitada
fatores_favoraveis
fatores_desfavoraveis
fundamentos
full_text_chunk
```

### 10.8 `petitions`

Representa petições enviadas para análise.

```sql
petitions (
  id uuid primary key,
  organization_id uuid not null,
  uploaded_by uuid not null,
  file_name text,
  file_url text,
  raw_text text,
  extracted_text text,
  area_juridica_detectada text,
  classe_detectada text,
  julgador_informado text,
  tribunal_informado text,
  status text not null,
  created_at timestamptz default now()
)
```

### 10.9 `petition_analyses`

Representa uma análise feita sobre uma petição.

```sql
petition_analyses (
  id uuid primary key,
  organization_id uuid not null,
  petition_id uuid not null,
  status text not null,
  score_aderencia int,
  risco_geral text,
  resumo_executivo text,
  modelo_llm text,
  embedding_model text,
  started_at timestamptz,
  completed_at timestamptz,
  error_message text,
  created_at timestamptz default now()
)
```

### 10.10 `analysis_recommendations`

Sugestões geradas para a petição.

```sql
analysis_recommendations (
  id uuid primary key,
  organization_id uuid not null,
  analysis_id uuid not null,
  secao_peticao text,
  tipo_recomendacao text,
  prioridade text,
  risco_detectado text,
  texto_original text,
  texto_sugerido text,
  justificativa text,
  created_at timestamptz default now()
)
```

### 10.11 `analysis_sources`

Decisões usadas na análise.

```sql
analysis_sources (
  id uuid primary key,
  organization_id uuid not null,
  analysis_id uuid not null,
  decision_id uuid not null,
  chunk_id uuid,
  similarity_score numeric,
  motivo_relevancia text,
  tipo_fonte text,
  created_at timestamptz default now()
)
```

### 10.12 `collection_jobs`

Jobs de coleta ou processamento.

```sql
collection_jobs (
  id uuid primary key,
  organization_id uuid not null,
  job_type text not null,
  status text not null,
  payload jsonb not null,
  attempts int default 0,
  max_attempts int default 3,
  error_message text,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz default now()
)
```

Tipos de job:

```txt
parse_excel
collect_case
collect_decisions
extract_decision_fields
generate_decision_embeddings
analyze_petition
generate_petition_embedding
```

---

## 11. Workflow de Importação da Base

### 11.1 Upload do Excel

Fluxo:

```txt
Usuário admin acessa /bases/new
        ↓
Faz upload do Excel/CSV
        ↓
Frontend envia para Vercel Function
        ↓
Function valida usuário e organização
        ↓
Arquivo é salvo no Supabase Storage
        ↓
Registro é criado em imported_batches
        ↓
Job parse_excel é criado
        ↓
Worker processa o arquivo
```

### 11.2 Parsing do Excel

O worker deve:

1. baixar o arquivo do Storage;
2. ler as linhas;
3. mapear colunas conhecidas;
4. salvar cada linha em `imported_rows`;
5. criar ou atualizar registros em `legal_cases`;
6. criar jobs de enriquecimento para cada processo.

### 11.3 Regras

- O Excel original deve permanecer salvo.
- Cada linha deve guardar `raw_data`.
- Erros por linha não devem travar o lote inteiro.
- O usuário deve ver quantas linhas foram processadas, ignoradas ou deram erro.

---

## 12. Workflow de Enriquecimento Processual

### 12.1 Entrada

Cada job de enriquecimento recebe:

```json
{
  "organization_id": "...",
  "imported_row_id": "...",
  "numero_processo": "...",
  "tribunal_hint": "STJ | TJPR | TJSP | desconhecido"
}
```

### 12.2 Identificação do tribunal

O sistema deve tentar identificar o tribunal por:

1. campo do Excel;
2. padrão do número do processo;
3. dados já existentes;
4. seleção manual do admin, se necessário.

### 12.3 Conectores

Criar arquitetura por conectores:

```txt
CourtConnector
 ├── STJConnector
 ├── TJPRConnector
 ├── TJSPConnector
 ├── TJRJConnector
 ├── TJRSConnector
 └── FutureCourtConnector
```

Cada conector deve implementar:

```ts
interface CourtConnector {
  searchCaseByNumber(caseNumber: string): Promise<CourtCaseResult>;
  getMovements(caseNumber: string): Promise<CourtMovement[]>;
  getDecisions(caseNumber: string): Promise<CourtDecision[]>;
  downloadDocument(documentUrl: string): Promise<DownloadedDocument>;
}
```

### 12.4 Dados a coletar

Quando disponível:

```txt
número do processo
tribunal
classe
assunto
partes
julgador
órgão julgador
movimentações
decisões
datas
documentos públicos
links de origem
texto integral
```

### 12.5 Regras de coleta

O sistema deve:

- não coletar processos em segredo de justiça;
- respeitar limites de requisições;
- registrar fonte e data de coleta;
- registrar erros;
- permitir retry;
- evitar duplicidade;
- salvar HTML/PDF bruto quando possível;
- salvar texto extraído.

---

## 13. Workflow de Normalização Jurídica

### 13.1 Objetivo

Transformar decisões longas e heterogêneas em dados estruturados persistentes.

### 13.2 Entrada

```txt
texto completo da decisão
metadados do processo
dados originais do Excel
```

### 13.3 Saída esperada

Registro em `legal_decisions` contendo:

```txt
resultado_normalizado
area_juridica
submateria
fase_processual
argumento_central
tese_acolhida
tese_rejeitada
fundamentos_legais
sumulas_citadas
jurisprudencia_citada
palavras_chave
fatores_favoraveis
fatores_desfavoraveis
score_confianca_extracao
```

### 13.4 Uso do Claude

Claude deve receber o texto da decisão e retornar JSON estruturado.

Exemplo de saída:

```json
{
  "area_juridica": "Recuperação Judicial e Falência",
  "submateria": "Consolidação substancial",
  "resultado_normalizado": "deferimento_parcial",
  "fase_processual": "deferimento do processamento",
  "argumento_central": "O grupo econômico apresentou integração patrimonial e operacional suficiente para justificar consolidação substancial em cognição sumária.",
  "tese_acolhida": "Consolidação processual e substancial em cognição sumária.",
  "tese_rejeitada": "Declaração abstrata de essencialidade de todos os ativos.",
  "fundamentos_legais": ["art. 47 da Lei 11.101/2005", "art. 69-G da Lei 11.101/2005", "art. 69-J da Lei 11.101/2005"],
  "sumulas_citadas": [],
  "jurisprudencia_citada": [],
  "palavras_chave": ["recuperação judicial", "grupo econômico", "consolidação substancial", "garantias cruzadas"],
  "fatores_favoraveis": ["integração patrimonial", "garantias cruzadas", "estrutura operacional compartilhada"],
  "fatores_desfavoraveis": ["pedido genérico de essencialidade de ativos"],
  "confianca_extracao": 0.86
}
```

### 13.5 Regra importante

Essa extração não é uma “ficha dinâmica”.

Ela deve ser salva no banco.

A IA não deve precisar refazer essa extração toda vez que uma petição for analisada.

---

## 14. Workflow de Vetorização

### 14.1 Objetivo

Permitir busca semântica entre petições e decisões.

### 14.2 Modelo de embedding

Usar inicialmente:

```txt
OpenAI text-embedding-3-small
```

Dimensão:

```txt
1536
```

### 14.3 O que vetorizar

Não vetorizar apenas o texto bruto completo.

Criar chunks úteis, por exemplo:

#### Chunk de tese acolhida

```txt
Área: Recuperação Judicial e Falência
Submatéria: Consolidação substancial
Resultado: deferimento parcial
Julgador: Pedro Ivo Lins Moreira
Tese acolhida: Consolidação processual e substancial em cognição sumária...
Fatores favoráveis: garantias cruzadas, integração operacional, controle comum...
```

#### Chunk de fatores desfavoráveis

```txt
Área: Recuperação Judicial e Falência
Submatéria: Plano de recuperação judicial
Resultado: convolação em falência
Fatores desfavoráveis: descumprimento do PRJ, créditos trabalhistas não pagos, ilegalidades reiteradas...
```

### 14.4 Fluxo

```txt
legal_decisions
      ↓
gerar decision_chunks
      ↓
enviar content para OpenAI Embeddings
      ↓
receber vetor
      ↓
salvar em decision_chunks.embedding
```

### 14.5 Regra crítica

O mesmo modelo de embedding deve ser usado para:

- decisões antigas;
- novas decisões;
- petições analisadas.

Se o modelo mudar, a base vetorial deve ser reprocessada.

---

## 15. Workflow de Análise de Petição

### 15.1 Upload da petição

O advogado deve poder enviar:

```txt
PDF
DOCX
texto colado
```

### 15.2 Fluxo

```txt
Advogado faz upload
        ↓
Vercel Function cria registro em petitions
        ↓
Arquivo é salvo no Storage
        ↓
Job analyze_petition é criado
        ↓
Worker processa a petição
```

### 15.3 Worker: etapas da análise

O worker deve:

1. extrair texto da petição;
2. dividir em seções;
3. identificar área jurídica;
4. identificar tipo de pedido;
5. identificar fundamentos legais;
6. identificar julgador, se informado;
7. gerar resumo técnico da petição;
8. gerar embedding da petição;
9. buscar decisões similares;
10. montar contexto RAG;
11. enviar ao Claude;
12. receber análise estruturada;
13. salvar score, riscos e sugestões.

---

## 16. Busca Híbrida

### 16.1 Busca relacional

Antes da busca vetorial, aplicar filtros objetivos quando existirem:

```txt
organization_id
julgador
tribunal
área jurídica
classe processual
assunto
resultado_normalizado
submatéria
```

### 16.2 Busca vetorial

Usar o embedding da petição para buscar em `decision_chunks`.

Critérios:

```txt
similarity_score
mesma organização
mesma área, se detectada
mesmo julgador, se disponível
mesma submatéria, se disponível
```

### 16.3 Fallback

Se não houver decisões suficientes do mesmo julgador:

1. buscar mesmo órgão julgador;
2. buscar mesmo tribunal;
3. buscar mesma classe processual;
4. buscar mesma área jurídica;
5. buscar mesma submatéria;
6. buscar padrões gerais da base.

O sistema deve informar ao usuário quando usou fallback.

Exemplo:

```txt
Não foram encontradas decisões suficientes deste julgador.
A análise foi baseada em decisões correlatas da mesma área jurídica e submatéria.
```

---

## 17. Contexto Enviado ao Claude

Claude não deve receber a base inteira.

O worker deve montar um contexto controlado.

### 17.1 Estrutura do contexto

```txt
1. Resumo técnico da petição
2. Trechos relevantes da petição
3. Metadados informados pelo advogado
4. Decisões similares favoráveis
5. Decisões similares desfavoráveis
6. Padrões do julgador, se houver
7. Instruções de saída
```

### 17.2 Instrução principal ao Claude

Claude deve:

- não inventar decisões;
- não inventar jurisprudência;
- não alegar que existe padrão sem base suficiente;
- indicar incerteza quando houver poucos dados;
- gerar sugestões revisáveis pelo advogado;
- não prometer deferimento;
- não afirmar probabilidade real de vitória;
- trabalhar com “aderência decisória” e “risco técnico-processual”.

---

## 18. Score

### 18.1 Nome recomendado

Usar:

```txt
Score de Aderência Decisória
```

Evitar:

```txt
chance de deferimento
probabilidade de ganhar
probabilidade de aceitação
```

### 18.2 Escala

```txt
0 a 100
```

### 18.3 Componentes do score

O score deve considerar:

```txt
aderência à matéria
aderência ao julgador
semelhança com decisões favoráveis
semelhança com decisões desfavoráveis
presença de fundamentos legais relevantes
ausência de riscos processuais conhecidos
clareza dos pedidos
força da documentação mencionada
adequação da estrutura argumentativa
```

### 18.4 Saída esperada

```json
{
  "score_aderencia": 76,
  "risco_geral": "médio",
  "justificativa_score": "A petição apresenta boa aderência temática, mas possui risco relevante por pedido genérico de essencialidade de ativos.",
  "principais_riscos": [
    {
      "risco": "Pedido genérico de essencialidade",
      "nivel": "alto",
      "justificativa": "Decisões similares rejeitaram declarações abstratas de essencialidade sem individualização dos bens."
    }
  ]
}
```

---

## 19. Resultado da Análise

A tela final deve mostrar:

### 19.1 Resumo executivo

```txt
Resumo da análise em linguagem clara para o advogado.
```

### 19.2 Score

```txt
Score de Aderência Decisória: 76/100
Risco geral: Médio
```

### 19.3 Riscos

Cada risco deve ter:

```txt
nome do risco
nível
explicação
trecho relacionado
decisões-base
```

### 19.4 Sugestões por seção

Exemplo:

```txt
Seção: Da Consolidação Substancial

Problema:
A petição menciona integração operacional, mas não detalha garantias cruzadas e confusão patrimonial.

Sugestão:
Reforçar a demonstração de controle comum, garantias cruzadas, compartilhamento de estrutura e fluxo financeiro intragrupo.

Trecho sugerido:
[texto sugerido pelo Claude]
```

### 19.5 Fontes usadas

Mostrar decisões utilizadas:

```txt
processo
tribunal
julgador
resultado
submatéria
similarity_score
motivo da relevância
```

---

## 20. APIs do Sistema

### 20.1 Bases

```txt
POST /api/bases/upload
GET /api/bases
GET /api/bases/:id
GET /api/bases/:id/status
POST /api/bases/:id/process
```

### 20.2 Processos

```txt
GET /api/cases
GET /api/cases/:id
POST /api/cases/:id/reprocess
```

### 20.3 Decisões

```txt
GET /api/decisions
GET /api/decisions/:id
POST /api/decisions/:id/generate-embeddings
```

### 20.4 Petições

```txt
POST /api/petitions/upload
GET /api/petitions
GET /api/petitions/:id
POST /api/petitions/:id/analyze
```

### 20.5 Análises

```txt
GET /api/analyses/:id
GET /api/analyses/:id/sources
GET /api/analyses/:id/recommendations
```

### 20.6 Jobs

```txt
GET /api/jobs/:id/status
POST /api/jobs/:id/retry
```

---

## 21. Segurança e LGPD

### 21.1 Requisitos obrigatórios

O sistema deve:

- isolar dados por organização;
- usar `organization_id` em tabelas sensíveis;
- ativar RLS no Supabase;
- registrar logs de acesso;
- registrar origem dos documentos coletados;
- impedir acesso cruzado entre escritórios;
- armazenar arquivos em buckets privados;
- gerar URLs assinadas quando necessário;
- não coletar processos em segredo de justiça;
- permitir exclusão lógica de documentos;
- permitir auditoria de análises.

### 21.2 Dados sensíveis

Petições, decisões e documentos processuais podem conter dados pessoais e estratégicos.

O sistema deve tratar todo documento como confidencial.

### 21.3 Logs

Registrar:

```txt
usuário
organização
ação
recurso acessado
timestamp
IP, se disponível
resultado da ação
```

---

## 22. Requisitos Não Funcionais

### 22.1 Performance

- Upload de Excel deve responder rapidamente.
- Processamento de lote deve ser assíncrono.
- Usuário deve acompanhar progresso.
- Busca vetorial deve retornar em poucos segundos para bases pequenas/médias.

### 22.2 Escalabilidade

- Worker deve poder escalar horizontalmente.
- Jobs devem ser idempotentes.
- Sistema deve permitir reprocessamento.
- Conectores de tribunais devem ser independentes.

### 22.3 Observabilidade

Implementar:

```txt
logs estruturados
status de jobs
contagem de erros
painel de falhas
Sentry ou equivalente
```

### 22.4 Manutenibilidade

- Código em TypeScript.
- Tipos compartilhados entre frontend e worker quando possível.
- Separar domínio jurídico, infraestrutura e UI.
- Conectores de tribunais em módulos isolados.
- Prompts versionados.

---

## 23. Critérios de Aceite do MVP

O MVP será considerado funcional quando:

1. um admin conseguir criar uma base;
2. um admin conseguir subir um Excel;
3. o sistema salvar as linhas originais;
4. o sistema criar registros de processos;
5. o worker conseguir processar ao menos parte dos processos;
6. o sistema conseguir salvar decisões enriquecidas;
7. o sistema conseguir gerar embeddings;
8. a busca vetorial retornar decisões similares;
9. um advogado conseguir subir uma petição;
10. o worker conseguir analisar a petição;
11. Claude conseguir gerar score, riscos e sugestões;
12. a interface mostrar o relatório final;
13. o relatório mostrar quais decisões foram usadas;
14. os dados de uma organização não vazarem para outra.

---

## 24. Ordem de Desenvolvimento Recomendada

### Fase 0 — Setup do projeto

Objetivo: preparar fundação técnica.

Tarefas:

1. criar monorepo ou estrutura com `web` e `worker`;
2. configurar Next.js com TypeScript;
3. configurar TailwindCSS;
4. configurar shadcn/ui;
5. configurar Supabase;
6. configurar variáveis de ambiente;
7. configurar ESLint/Prettier;
8. configurar deploy inicial na Vercel;
9. criar projeto do worker;
10. configurar deploy inicial do worker.

Estrutura sugerida:

```txt
/apps
  /web
  /worker
/packages
  /shared
  /database
  /prompts
```

### Fase 1 — Frontend base

Objetivo: construir a navegação e telas principais sem lógica pesada.

Telas:

```txt
/login
/dashboard
/bases
/bases/new
/bases/:id
/cases
/cases/:id
/petitions
/petitions/new
/analyses/:id
/settings/users
```

Componentes:

```txt
Sidebar
Topbar
DataTable
UploadCard
StatusBadge
ProgressBar
EmptyState
LoadingState
ErrorState
```

### Fase 2 — Auth e multi-tenant

Objetivo: garantir que usuários pertençam a organizações.

Tarefas:

1. implementar Supabase Auth;
2. criar tabela `organizations`;
3. criar tabela `organization_members`;
4. implementar RLS;
5. criar middleware de autenticação;
6. proteger rotas;
7. carregar organização ativa;
8. criar papéis `admin`, `lawyer`, `viewer`.

### Fase 3 — Banco de dados inicial

Objetivo: criar schema base.

Criar tabelas:

```txt
organizations
organization_members
imported_batches
imported_rows
legal_cases
legal_decisions
decision_chunks
petitions
petition_analyses
analysis_recommendations
analysis_sources
collection_jobs
audit_logs
```

Também ativar:

```sql
create extension if not exists vector;
```

### Fase 4 — Upload de Excel

Objetivo: permitir que o admin suba uma base.

Tarefas:

1. tela `/bases/new`;
2. upload para Supabase Storage;
3. criação de `imported_batches`;
4. criação de job `parse_excel`;
5. tela de status da base.

Neste ponto, ainda não precisa enriquecer processos.

### Fase 5 — Worker básico e fila

Objetivo: processar jobs assíncronos.

Tarefas:

1. conectar worker ao Supabase;
2. consumir jobs pendentes;
3. implementar retry;
4. implementar logs;
5. implementar job `parse_excel`;
6. salvar linhas em `imported_rows`;
7. criar registros iniciais em `legal_cases`.

### Fase 6 — Visualização da base importada

Objetivo: permitir auditoria da importação.

Telas:

```txt
/bases/:id
/cases
/cases/:id
```

Mostrar:

```txt
total de linhas
linhas processadas
erros
processos encontrados
status de coleta
```

### Fase 7 — Coleta processual inicial

Objetivo: criar primeiros conectores.

Começar por:

```txt
STJ
TJPR
```

Depois:

```txt
TJSP
TJRJ
TJRS
```

Tarefas:

1. definir interface `CourtConnector`;
2. implementar `STJConnector`;
3. implementar `TJPRConnector`;
4. criar job `collect_case`;
5. salvar dados coletados em `legal_cases`;
6. salvar decisões em `legal_decisions`;
7. salvar documentos no Storage;
8. registrar erros.

### Fase 8 — Normalização com Claude

Objetivo: transformar decisão completa em campos jurídicos estruturados.

Tarefas:

1. criar prompt versionado;
2. criar schema JSON;
3. chamar Claude no worker;
4. validar saída;
5. salvar em `legal_decisions`;
6. marcar `score_confianca_extracao`.

Nunca salvar apenas texto livre sem estrutura.

### Fase 9 — Geração de chunks

Objetivo: preparar conteúdo para embeddings.

Tarefas:

1. criar função `buildDecisionChunks(decision)`;
2. gerar chunks por tipo;
3. salvar em `decision_chunks`;
4. evitar chunks grandes demais;
5. manter metadados úteis.

### Fase 10 — Embeddings com OpenAI

Objetivo: vetorizar chunks.

Tarefas:

1. configurar OpenAI SDK;
2. usar `text-embedding-3-small`;
3. gerar embedding para cada chunk;
4. salvar vetor em `decision_chunks.embedding`;
5. criar função SQL de busca vetorial;
6. testar busca com textos manuais.

### Fase 11 — Busca vetorial

Objetivo: retornar decisões similares.

Criar função RPC no Supabase:

```sql
match_decision_chunks(
  query_embedding vector(1536),
  organization_id_input uuid,
  match_count int
)
```

A função deve retornar:

```txt
chunk_id
decision_id
case_id
content
metadata
similarity_score
```

### Fase 12 — Upload de petição

Objetivo: permitir que advogado envie petição.

Tarefas:

1. tela `/petitions/new`;
2. upload PDF/DOCX/texto;
3. salvar em `petitions`;
4. criar job `analyze_petition`;
5. mostrar status da análise.

### Fase 13 — Extração de texto da petição

Objetivo: obter texto utilizável.

Tarefas:

1. extrair texto de PDF;
2. extrair texto de DOCX;
3. salvar `extracted_text`;
4. identificar seções básicas;
5. tratar erros de arquivo.

### Fase 14 — Entendimento inicial da petição

Objetivo: Claude extrai metadados da petição.

Saída esperada:

```json
{
  "area_juridica": "...",
  "submateria": "...",
  "tipo_peticao": "...",
  "pedido_principal": "...",
  "fundamentos_legais": [],
  "julgador_identificado": "...",
  "tribunal_identificado": "...",
  "resumo_tecnico": "..."
}
```

### Fase 15 — RAG da petição

Objetivo: buscar contexto relevante.

Tarefas:

1. gerar embedding do resumo da petição;
2. aplicar filtros SQL;
3. buscar chunks similares;
4. montar top decisões favoráveis;
5. montar top decisões desfavoráveis;
6. aplicar fallback se não houver julgador;
7. salvar fontes em `analysis_sources`.

### Fase 16 — Análise final com Claude

Objetivo: gerar relatório.

Claude deve retornar:

```json
{
  "score_aderencia": 76,
  "risco_geral": "medio",
  "resumo_executivo": "...",
  "principais_riscos": [],
  "sugestoes": [],
  "trechos_sugeridos": [],
  "observacoes": []
}
```

Salvar em:

```txt
petition_analyses
analysis_recommendations
analysis_sources
```

### Fase 17 — Tela de resultado

Objetivo: advogado visualizar a análise.

Tela `/analyses/:id` deve mostrar:

```txt
status
score
risco geral
resumo executivo
riscos
sugestões por seção
trechos sugeridos
decisões usadas
fallback utilizado
```

### Fase 18 — Revisão e exportação simples

Objetivo: tornar o resultado útil para o advogado.

Implementar:

```txt
copiar trecho sugerido
baixar relatório em PDF futuramente
baixar relatório em DOCX futuramente
marcar sugestão como aceita/rejeitada futuramente
```

Para MVP, copiar trechos já é suficiente.

### Fase 19 — Hardening

Objetivo: preparar para uso real.

Tarefas:

1. revisar RLS;
2. revisar storage privado;
3. adicionar logs;
4. adicionar rate limits;
5. adicionar tratamento de erros;
6. adicionar testes de unidade;
7. adicionar testes de integração;
8. validar prompts;
9. validar qualidade da busca vetorial;
10. revisar termos jurídicos e disclaimers.

---

## 25. Regras para Agentes de IA de Desenvolvimento

Qualquer agente que leia este PRD deve seguir estas regras:

### 25.1 Não implementar lógica pesada na Vercel

Scraping, parsing pesado, embeddings em lote e análise completa devem ficar no worker.

### 25.2 Não criar “IA treinada”

O projeto é RAG.

Não implementar fine-tuning no MVP.

### 25.3 Não descartar dados brutos

Sempre preservar:

```txt
Excel original
linha original
HTML/PDF coletado
texto completo extraído
fonte da coleta
data da coleta
```

### 25.4 Não depender de análise dinâmica para dados estruturais

A extração de decisões deve ser persistida no banco.

A IA não deve reextrair tudo a cada análise de petição.

### 25.5 Sempre usar `organization_id`

Todas as tabelas sensíveis devem conter `organization_id`.

Toda query deve respeitar organização.

### 25.6 Usar JSON estruturado com Claude

Sempre que o resultado for salvo no banco, exigir saída estruturada.

Não depender de texto livre para campos importantes.

### 25.7 Não prometer resultado jurídico

A interface deve evitar:

```txt
chance de ganhar
probabilidade de deferimento
garantia de aceitação
```

Usar:

```txt
score de aderência decisória
risco técnico-processual
similaridade com decisões anteriores
```

---

## 26. Riscos Técnicos

### 26.1 Scraping instável

Portais judiciais mudam HTML, têm captcha ou limitam acesso.

Mitigação:

```txt
conectores isolados
logs de erro
fallback manual
reprocessamento
preferência por fontes oficiais/API quando possível
```

### 26.2 Dados insuficientes por julgador

Nem sempre haverá decisões suficientes de um juiz.

Mitigação:

```txt
fallback por órgão, tribunal, classe, área e submatéria
mensagem clara de incerteza
```

### 26.3 Alucinação da IA

Claude pode gerar inferências fortes demais.

Mitigação:

```txt
contexto controlado
saída estruturada
fontes obrigatórias
proibição de inventar jurisprudência
disclaimer
```

### 26.4 Qualidade da busca vetorial

Embeddings podem retornar decisões pouco relevantes.

Mitigação:

```txt
busca híbrida
metadados fortes
reranking futuro
avaliação manual com casos reais
```

---

## 27. Versão 2 Futuramente

Após validar o MVP:

- reescrita completa da petição;
- diff entre petição original e sugerida;
- exportação DOCX;
- classificação automática de documentos anexos;
- painel de performance por julgador;
- base pública de jurisprudência;
- conexão com APIs oficiais;
- reranking;
- avaliação humana das sugestões;
- histórico de melhoria de petições;
- modelos de prompts por área jurídica;
- multi-tenant comercial completo;
- cobrança por escritório;
- automações de tarefas jurídicas.

---

## 28. Resumo Executivo Final

O produto deve ser construído como uma plataforma web jurídica baseada em RAG.

A base inicial vem de arquivos Excel/CSV e lotes de decisões.

Esses dados são salvos primeiro em uma base bruta.

Depois, o sistema enriquece cada processo pesquisando fontes judiciais públicas.

As decisões completas são normalizadas, estruturadas e salvas em banco.

Partes relevantes dessas decisões são convertidas em embeddings com OpenAI e armazenadas no Supabase pgvector.

Quando o advogado envia uma petição, o sistema gera um embedding da petição, encontra decisões similares e envia o contexto relevante para Claude.

Claude gera score, riscos e sugestões de melhoria.

O advogado revisa tudo antes de aplicar qualquer alteração.

Arquitetura final do MVP:

```txt
Next.js + Vercel
        ↓
Supabase Auth/Postgres/Storage/Queues/pgvector
        ↓
Worker Node.js/TypeScript
        ↓
OpenAI Embeddings
        ↓
Claude / Anthropic
        ↓
Relatório jurídico para o advogado
```
