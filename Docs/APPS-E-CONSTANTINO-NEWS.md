# Infraestrutura, Utilitários e Constantino News — FullTime Apps (`fulltime-apps`)

**Classe:** `FullTimeAppsServer extends FullTimeServer`  
**Documentação Central do Núcleo:** `../fulltime-core/Docs/`

---

## 1. Escopo Arquitetural

O **FullTime Apps** reúne as ferramentas operacionais de frente de caixa, mídia, comunicação em tempo real e publicação editorial, utilizando o prefixo de log `fulltime-apps-<PORT>.log` e inicializando tabelas editoriais via *hook* `onInitDatabase`.

### Rotas e Utilitários Registrados (`registerRoutes`)
* `/pdv` e API PDV (`routes/pdv.js`, `routes/pdv-api.js`): Frente de caixa operacional.
* `/news` (`routes/news.js`): Sistema editorial **Constantino News** (tabelas `edicoes` e `materias`).
* `/markdown-editor` (`routes/markdown-editor.js`): Editor e visualizador Markdown integrado.
* `/jsonreader5` (`routes/jsonreader5.js`): Leitor e inspetor estruturado de arquivos JSON.
* `/remover-fundo` (`routes/remover-fundo.js`): Processamento e remoção de fundo de imagens.
* `/video-chat` (`routes/video-chat.js`): Comunicação de áudio/vídeo em tempo real (WebRTC).
* `/apresentador` (`routes/apresentador.js`): Modo de apresentação de slides/conteúdo.
* `/conversor-webm-mp4` (`routes/conversor-webm-mp4.js`): Transcodificação de mídia WebM para MP4.
* `/retaguarda`: Link protegido por permissão `retaguarda` na barra `nav-sistema.ejs`.

---

## 2. Especificidade Editorial: Constantino News

O módulo **Constantino News** (`views/news/constantinoNews.ejs`) obedece a todos os padrões de autenticação, permissões e partials estruturais (`head.ejs`, `nav-sistema.ejs`, `scripts.ejs`, `FTDomBus`), mas possui uma **identidade visual editorial exclusiva**:

* **Paleta de Papel Jornalístico:** Sobrescreve localmente as variáveis visuais para simular papel creme impresso (`--cream: #F7F3EC`, `--ink: #1C1917`, `--rule: #D6CFC2`) e tipografia serifada editorial (`Playfair Display` e `Source Serif 4`), independentemente do tema Bootstrap escuro/claro selecionado no restante do sistema.
* **Proteção da Barra de Navegação:** As regras CSS do jornal isolam explicitamente `nav.navbar` para que o cabeçalho global do ecossistema mantenha sua aparência e legibilidade padrão.
* **Formatação para Impressão (`@media print`):** Oculta automaticamente botões de edição, formulários e barras de navegação ao imprimir ou exportar a edição em PDF, preservando apenas o layout diagramado em colunas do jornal.
