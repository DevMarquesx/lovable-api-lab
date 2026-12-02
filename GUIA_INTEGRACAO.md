# Guia de integração — Rede Saber 60+ API

Este guia é destinado ao projeto web separado que consome a API hospedada neste projeto.

## 1. Endereços e publicação

- Produção: `https://lovable-api-lab.lovable.app`
- Pré-visualização: `https://id-preview--06a5d540-d156-49d6-95d8-44daae7e1913.lovable.app`
- Prefixo das rotas do portal: `/api/public/rede-saber`

Use a pré-visualização para testar alterações ainda não publicadas. Para disponibilizar uma alteração na URL de produção, publique este projeto no Lovable. A visibilidade do site precisa permitir o acesso externo desejado.

Todas as rotas abaixo respondem com JSON. O CORS permite chamadas de outro domínio.

## 2. Autenticação

### Cadastro

```http
POST /api/public/rede-saber/auth/registrar
Content-Type: application/json
```

```json
{
  "email": "maria@exemplo.com",
  "senha": "SenhaForte123*",
  "nome": "Maria de Nazaré",
  "telefone": "(91) 98888-0000",
  "papel": "idoso"
}
```

Papéis permitidos no autocadastro: `idoso`, `familiar`, `profissional_cras` e `escola`. Para `escola`, envie também `co_entidade` com o código INEP. Se a confirmação de e-mail estiver ativa, será necessário confirmá-la antes do login.

### Login

```http
POST /api/public/rede-saber/auth/login
Content-Type: application/json
```

```json
{
  "email": "maria@exemplo.com",
  "senha": "SenhaForte123*"
}
```

A resposta contém `access_token`, `refresh_token`, `token_type`, `expires_in`, `user` e `papeis`. Envie o token em toda rota protegida:

```http
Authorization: Bearer SEU_ACCESS_TOKEN
Content-Type: application/json
```

Renove a sessão com `POST /auth/refresh` e o corpo `{ "refresh_token": "..." }`. Consulte a conta atual com `GET /auth/eu`.

## 3. Perfil do idoso

### Cadastro

```http
POST /api/public/rede-saber/cadastros/idosos
Authorization: Bearer SEU_ACCESS_TOKEN
```

```json
{
  "cpf": "529.982.247-25",
  "nome": "Sebastião da Silva",
  "data_nascimento": "1958-04-12",
  "municipio_codigo": "1501402",
  "saberes": ["Histórias amazônicas", "Artesanato com miriti"],
  "horarios": ["manha", "tarde"],
  "distancia_max_km": 15
}
```

A API valida o CPF e exige idade de pelo menos 60 anos. `municipio_codigo` é o código IBGE de sete dígitos. Os horários aceitos são `manha`, `tarde` e `noite`.

### Carregar o perfil da pessoa logada

```http
GET /api/public/rede-saber/idosos/meu-perfil
Authorization: Bearer SEU_ACCESS_TOKEN
```

Não é necessário informar o ID. A resposta contém o cadastro vinculado ao usuário logado, sem o hash do CPF. Se ainda não houver cadastro, retorna `404` com o código `PERFIL_NAO_ENCONTRADO`.

## 4. Pedidos iniciados pelo idoso

```http
POST /api/public/rede-saber/pedidos-idoso
Authorization: Bearer SEU_ACCESS_TOKEN
Content-Type: application/json
```

```json
{
  "co_entidade": "15038513",
  "tema": "Histórias da Amazônia",
  "periodo": "tarde"
}
```

O `idoso_id` é opcional para o próprio idoso: quando omitido, a API usa o perfil da pessoa logada. Um profissional do CRAS ou administrador pode informar `idoso_id` para criar em nome de outra pessoa.

A resposta `201` inclui `id`, `idoso_id`, `origem: "idoso"`, `status: "pendente"`, `co_entidade`, `tema`, `periodo` e as datas de criação e atualização. O pedido precisa ser aprovado pela coordenação antes do pareamento.

## 5. Históricos persistidos no servidor

Todas estas rotas exigem login e retornam arrays JSON, ordenados do registro mais recente ao mais antigo. Não é necessário duplicar os registros no armazenamento local do navegador.

### Pedidos

```http
GET /api/public/rede-saber/pedidos
Authorization: Bearer SEU_ACCESS_TOKEN
```

O idoso recebe os próprios pedidos; a escola recebe os pedidos da escola à qual está vinculada; coordenação e administração têm acesso de gestão. O caminho antigo `GET /pedidos-escola` continua funcionando e retorna a mesma coleção.

### Pareamentos

```http
GET /api/public/rede-saber/pareamentos
Authorization: Bearer SEU_ACCESS_TOKEN
```

Para consultar um pedido específico:

```http
GET /api/public/rede-saber/pareamentos?pedido_id=UUID_DO_PEDIDO
```

Cada item contém `pedido_id`, `idoso_id`, `chance_continuidade`, `distancia_km`, `status` e `motivo_decisao`.

### Encontros e agenda

```http
GET /api/public/rede-saber/encontros
Authorization: Bearer SEU_ACCESS_TOKEN
```

Cada item contém `pareamento_id`, `crianca_id`, `data`, `local` e `created_at`. As regras de acesso retornam somente os encontros relacionados ao usuário.

### Paginação das listagens

As listagens aceitam `limit` e `offset`:

```http
GET /api/public/rede-saber/pedidos?limit=50&offset=0
```

`limit` varia de 1 a 100 e tem padrão 50; `offset` começa em 0. Como a resposta é um array, uma página com menos itens que `limit` indica o fim dos resultados.

## 6. Busca de escolas por distância

Esta rota é pública e não exige token:

```http
GET /api/public/escolas?lat=-1.4558&lon=-48.4902&raio_km=15
```

- `lat` e `lon` devem ser enviados juntos.
- `raio_km` é opcional, tem padrão 15 e máximo 200.
- Os resultados incluem `distancia_km` e são ordenados da escola mais próxima à mais distante.
- Escolas sem coordenadas não entram nesse recorte.
- O campo `precisao` informa se a coordenada é `exata_osm` ou `aproximada_municipio`. Apresente essa ressalva quando a coordenada for aproximada.

A busca pode ser combinada com `uf`, `codigo_municipio`, `q`, `limit` e `offset`. Para atravessar divisas municipais, não envie `codigo_municipio`.

Exemplo de item:

```json
{
  "co_entidade": "15038513",
  "nome": "COLEGIO SANTA ROSA",
  "codigo_municipio": "1501402",
  "municipio": "Belém",
  "uf": "PA",
  "eh_publica": false,
  "lat": -1.45978,
  "lon": -48.49106,
  "precisao": "exata_osm",
  "distancia_km": 0.45
}
```

## 7. Rotas públicas de catálogo

| Método | Caminho | Uso |
|---|---|---|
| GET | `/api/public/rede-saber/health` | Verificar disponibilidade |
| GET | `/api/public/observatorio/municipios` | Municípios do Norte e indicadores 60+ |
| GET | `/api/public/observatorio/municipios/{codigo}` | Um município pelo código IBGE |
| GET | `/api/public/observatorio/estados` | GeoJSON dos estados do Norte |
| GET | `/api/public/escolas?codigo_municipio=1501402` | Escolas por município |

## 8. Fluxo recomendado no projeto web

1. Faça login e renove o token quando necessário.
2. Carregue `GET /idosos/meu-perfil`; se retornar 404, apresente o cadastro.
3. Use a busca geográfica ou o catálogo de escolas para selecionar `co_entidade`.
4. Crie o pedido com `POST /pedidos-idoso`.
5. Ao abrir ou recarregar a página, consulte `GET /pedidos`, `GET /pareamentos` e `GET /encontros`.
6. Use o armazenamento local apenas como cache opcional, nunca como fonte principal do histórico.

## 9. Erros

Os erros seguem este formato:

```json
{
  "codigo": "DADOS_INVALIDOS",
  "motivo": "Descrição legível do problema."
}
```

Códigos HTTP frequentes: `400` para operação não concluída, `401` para token ausente ou inválido, `403` para acesso ou proteção não atendida, `404` para registro não encontrado, `409` para duplicidade e `422` para dados ou regras de negócio inválidos.
