const path = require('path');
/* =========================================================
  ARQUIVO: server.js - FULLTIME APPS (OOP via FullTimeServer)
  Autor: Felipe Rodrigues - FullTime Technology (2026)
========================================================= */

const fs = require('fs');
const coreIrmaoPath = path.resolve(__dirname, '..', 'fulltime-core');
const { FullTimeServer } = fs.existsSync(coreIrmaoPath)
  ? require(coreIrmaoPath)
  : require('fulltime-core');
const { registerNewsRoutes } = require('./routes/news');
const { registerMarkdownEditorRoutes } = require('./routes/markdown-editor');
const { CREATE_TABLE_EDICOES_SQL, CREATE_TABLE_MATERIAS_SQL } = require('./private/js/news-schema');

class FullTimeAppsServer extends FullTimeServer {
  constructor() {
    super({
      appName: 'FullTime Apps',
      logPrefix: 'fulltime-apps',
      rootDir: __dirname
    });
  }

  async onInitDatabase(conn) {
    await conn.query(CREATE_TABLE_EDICOES_SQL);
    await conn.query(CREATE_TABLE_MATERIAS_SQL);
  }

  registerRoutes(app) {
    const { dbConfig, DB_NAME, exigirAutenticacao } = this.shared;

    app.use('/pdv', require('./routes/pdv'));
    app.use('/', require('./routes/pdv-api'));
    registerNewsRoutes(app, { mysql: this.mysql, dbConfig, DB_NAME, exigirAutenticacao });
    registerMarkdownEditorRoutes(app, { exigirAutenticacao, projectDir: __dirname });
    app.use('/jsonreader5', require('./routes/jsonreader5'));
    app.use('/remover-fundo', require('./routes/remover-fundo'));
    app.use('/video-chat', require('./routes/video-chat'));
    app.use('/apresentador', require('./routes/apresentador'));
    app.use('/conversor-webm-mp4', require('./routes/conversor-webm-mp4'));
  }
}

const server = new FullTimeAppsServer();
server.start().catch((err) => {
  server.logger.fatal({ err }, 'Falha crítica ao iniciar o FullTime Apps.');
  process.exitCode = 1;
});
