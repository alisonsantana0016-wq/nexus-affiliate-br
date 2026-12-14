# NEXUS Commerce para Windows

O aplicativo usa Windows Forms e Microsoft Edge WebView2 em Windows x64. A janela abre o painel local na porta 4387. Se o serviço estiver parado, o aplicativo tenta iniciar o Node.js instalado em Program Files. A agenda funciona enquanto o serviço estiver ativo e o computador estiver ligado e conectado.

## Compilar

Com as dependências do projeto instaladas, feche a janela do aplicativo e execute `./desktop/build.ps1` na raiz do repositório em PowerShell. O script usa o compilador do .NET Framework e verifica as assinaturas dos componentes WebView2 da Microsoft. É necessário ter o runtime WebView2 instalado.

Abra `work/windows/NEXUS Commerce.exe` ou crie um atalho para esse arquivo. Mantenha a pasta no projeto. O executável depende das bibliotecas vizinhas, do servidor Node e dos arquivos da interface. Fechar a janela deixa o serviço em execução.

## Dados

O painel usa o catálogo do serviço local. O perfil WebView2 fica separado do navegador. Não publique a pasta work. Guarde o backup JSON em local privado. A vitrine em docs/vitrine apresenta somente os dados públicos das ofertas.
