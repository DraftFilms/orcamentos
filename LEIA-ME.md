# Draft Orçamentos: guia de instalação

O app funciona de dois jeitos:
- **Só neste aparelho:** abra o app sem fazer a Parte 1. O histórico fica salvo no navegador do celular.
- **Compartilhado (você e a Janaína):** faça a Parte 1. A lista de orçamentos e a tabela de preços ficam iguais nos dois celulares.

## Parte 1. Banco de dados (já feito)
As tabelas e o `config.js` já estão prontos para o seu projeto do Supabase. Falta só:
1. No Supabase: **Authentication > Users > Add user > Create new user**. Crie 2 usuários (você e a Janaína), com e-mail e senha, marcando **Auto Confirm User**.
2. **Authentication > Sign In / Providers**: desligue **Allow new users to sign up**.

## Parte 2. Colocar o app no ar (GitHub Pages, grátis)
1. Em github.com, clique em **New repository**. Nome `orcamentos`, marque **Public** e crie.
2. Clique em **uploading an existing file**. Arraste **todos os arquivos desta pasta** (incluindo a pasta `icons`). Clique em **Commit changes**.
3. Menu **Settings > Pages**. Em *Branch* escolha `main` e a pasta `/ (root)`. Clique em **Save**.
4. Em cerca de 1 minuto o endereço aparece: `https://SEU-USUARIO.github.io/orcamentos/`.

Observação: o repositório público mostra os arquivos, mas a chave `anon` é feita para ficar visível. Quem protege os dados é o login (passo 4 e 5 da Parte 1). Por isso é importante desligar o cadastro aberto.

Alternativa sem GitHub: em app.netlify.com/drop, arraste a pasta inteira e ele gera o endereço.

## Parte 3. Instalar no celular
- **iPhone (Safari):** abra o endereço > botão Compartilhar > **Adicionar à Tela de Início**.
- **Android (Chrome):** abra o endereço > menu ⋮ > **Instalar app** / **Adicionar à tela inicial**.
Entre com o e-mail e a senha criados. O login fica salvo.

## Como editar os valores
- **Aba Tabela:** nome, Mín, Médio, Máx e o **Preço** de cada serviço. Dá para adicionar e excluir serviços.
- **Aba Equipamentos:** preço por diária de cada equipamento, e valores padrão (diária do operador, assistente, margem, imposto, sinal, telefone e nome na proposta).
- Mudanças valem para os **próximos** orçamentos e aparecem no outro celular. Orçamentos já salvos mantêm o valor que tinham.
- Dentro do orçamento, o valor de cada serviço também pode ser ajustado na hora, na aba Calcular.

## Dúvidas comuns
- **Sem internet:** o app abre e salva no aparelho. Quando voltar a conexão, ele sincroniza sozinho.
- **Atualizou os arquivos no GitHub e nada mudou:** feche o app por completo e abra de novo (duas vezes, se precisar).
- **Baixar PDF no iPhone:** o PDF abre numa nova tela. Use Compartilhar > Salvar em Arquivos, ou mande direto pelo WhatsApp.
