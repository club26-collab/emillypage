# emilly.naildesigner · vitrine digital

Site responsivo para apresentar o trabalho da Emily e encaminhar pedidos de horário ao WhatsApp.

## Abrir o site

Requer Node.js 18 ou superior. Na pasta do projeto, execute: node server.mjs

Depois acesse http://localhost:4173.

## Ajustes antes de publicar

- config.mjs: nome, Instagram, WhatsApp, localização, dias e horários de atendimento, duração e preço dos serviços.
- As quatro fotos ficam em fotosserviços/.
- Os preços são exemplos iniciais, pois a tabela real não veio na referência. Atualize-os antes de divulgar o site.
- O agendamento usa um bloqueio temporário de 30 minutos enquanto a cliente pede confirmação pelo WhatsApp. O horário só está confirmado depois da resposta da Emily.

O servidor grava os pedidos em data/pedidos.json e compartilha os bloqueios entre clientes que acessarem a mesma instalação. Para manter a agenda compartilhada na internet, publique junto o servidor Node.js em uma hospedagem que mantenha os dados persistentes. Se abrir o HTML sem o servidor, a página funciona em modo de prévia e os bloqueios ficam apenas no navegador atual.
