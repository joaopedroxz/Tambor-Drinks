# Tambor Drinks — Sistema de Gestão

Protótipo inicial da aplicação web responsiva.

## Requisitos
- Node.js 20 ou superior
- npm
- Projeto Supabase (para habilitar autenticação e persistência)

## Executar localmente
```bash
npm install
npm run dev
```
Abra o endereço local exibido pelo Vite.

## Configurar Supabase
1. Crie um projeto no Supabase.
2. Copie `.env.example` para `.env.local`.
3. Preencha `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
4. Revise `supabase/schema.sql` antes de executar no SQL Editor do Supabase.

Nunca coloque a `service_role` key no frontend. Use somente a chave pública anon/publishable.

## Estado atual
- Interface responsiva inicial.
- Navegação entre módulos.
- Dashboard com dados demonstrativos (não são dados reais do Tambor Drinks).
- Estrutura inicial do cliente Supabase.
- Esquema SQL inicial com isolamento por negócio via RLS.
- Conversão de unidade de compra para unidade-base (ex.: caixa de 12 = 12 unidades).
- Estrutura de compras e itens com fator de conversão histórico.

## Próximas entregas
1. Implementar RPC transacional para recebimento de compras e atualização do saldo.
2. Implementar autenticação e convite de usuários.
3. Implementar cadastro de produtos e movimentações reais.
4. Implementar PDV e finalização transacional de vendas.
5. Implementar caixa, pagamentos e financeiro.
6. Substituir indicadores demonstrativos por consultas reais.
7. Revisar permissões e realizar testes antes de produção.
