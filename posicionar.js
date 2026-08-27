// posicionar.js
// Inicia o navegador Chromium/Chrome com geolocalizacao FIXADA via CDP
// utilizando exclusivamente as configuracoes fornecidas em config.json.

const { chromium } = require('playwright');
const path = require('path');
const os = require('os');
const fs = require('fs');

// Carrega configuracoes do arquivo config.json ou de arquivo customizado via --config
const configArgIndex = process.argv.indexOf('--config');
const configFileName =
  configArgIndex !== -1 && process.argv[configArgIndex + 1]
    ? process.argv[configArgIndex + 1]
    : 'config.json';
const configPath = path.isAbsolute(configFileName)
  ? configFileName
  : path.join(__dirname, configFileName);

if (!fs.existsSync(configPath)) {
  console.error(`\n✗ Erro: Arquivo de configuracao "${configFileName}" nao encontrado.`);
  console.error('  Copie o template de exemplo para criar seu arquivo de configuracao:');
  console.error('    cp config.example.json config.json\n');
  process.exit(1);
}

let rawConfig = {};
try {
  const raw = fs.readFileSync(configPath, 'utf8');
  rawConfig = JSON.parse(raw);
  console.log(`✓ Arquivo de configuracao carregado: ${path.basename(configPath)}`);
} catch (err) {
  console.error(`\n✗ Erro ao processar o arquivo "${configFileName}": ${err.message}\n`);
  process.exit(1);
}

// Validacao estrita de campos obrigatorios (evita defaults hardcoded no codigo-fonte)
if (!rawConfig.url) {
  console.error(`\n✗ Erro: O campo "url" e obrigatorio no arquivo ${configFileName}.\n`);
  process.exit(1);
}

if (
  !rawConfig.geolocation ||
  typeof rawConfig.geolocation.latitude !== 'number' ||
  typeof rawConfig.geolocation.longitude !== 'number'
) {
  console.error(
    `\n✗ Erro: O objeto "geolocation" contendo "latitude" e "longitude" numericos e obrigatorio em ${configFileName}.\n`
  );
  process.exit(1);
}

const config = {
  url: rawConfig.url,
  geolocation: {
    latitude: rawConfig.geolocation.latitude,
    longitude: rawConfig.geolocation.longitude,
    accuracy: typeof rawConfig.geolocation.accuracy === 'number' ? rawConfig.geolocation.accuracy : 1.0,
  },
  browser: {
    channel: rawConfig.browser?.channel || 'chrome',
    headless: rawConfig.browser?.headless ?? false,
    locale: rawConfig.browser?.locale || 'pt-BR',
    timezoneId: rawConfig.browser?.timezoneId || 'America/Sao_Paulo',
    profileDir: rawConfig.browser?.profileDir || '.posicionar-chrome-profile',
  },
};

// Perfil persistente => mantem sessao e cookies entre execucoes
const profileFolder = config.browser.profileDir;
const userDataDir =
  process.env.POSICIONAR_PROFILE ||
  (path.isAbsolute(profileFolder) ? profileFolder : path.join(os.homedir(), profileFolder));

(async () => {
  const context = await chromium.launchPersistentContext(userDataDir, {
    channel: config.browser.channel,
    headless: config.browser.headless,
    viewport: null, // Janela real do SO, sem viewport restrito
    ignoreDefaultArgs: ['--no-sandbox'],
    args: [
      '--start-maximized',
      '--test-type',
      '--disable-blink-features=AutomationControlled',
    ],
    locale: config.browser.locale,
    timezoneId: config.browser.timezoneId,
    geolocation: {
      latitude: config.geolocation.latitude,
      longitude: config.geolocation.longitude,
      accuracy: config.geolocation.accuracy,
    },
    permissions: ['geolocation'],
  });

  // Concede a permissao de geolocalizacao globalmente (cobre redirecionamentos e iframes)
  await context.grantPermissions(['geolocation']);

  const page = context.pages()[0] || (await context.newPage());
  await page.goto(config.url, { waitUntil: 'domcontentloaded' });

  console.log(`\n✓ Navegador aberto em: ${config.url}`);
  console.log(
    `✓ Geolocalizacao fixada: ${config.geolocation.latitude}, ${config.geolocation.longitude} (±${config.geolocation.accuracy} m)`
  );
  console.log(`✓ Diretorio do perfil: ${userDataDir}`);

  // Verificacao opcional via CLI
  if (process.argv.includes('--verificar')) {
    try {
      const pos = await page.evaluate(
        () =>
          new Promise((res, rej) => {
            navigator.geolocation.getCurrentPosition(
              (p) =>
                res({
                  lat: p.coords.latitude,
                  lng: p.coords.longitude,
                  acc: p.coords.accuracy,
                }),
              (e) => rej(new Error(e.message)),
              { timeout: 5000, enableHighAccuracy: true }
            );
          })
      );
      console.log('✓ Verificacao navigator.geolocation →', pos);
    } catch (e) {
      console.warn('⚠ Nao foi possivel verificar a geolocalizacao:', e.message);
    }
  }

  console.log('\n  Feche a janela do navegador para encerrar o script.\n');
  await new Promise((resolve) => context.on('close', resolve));
})().catch((err) => {
  console.error('✗ Falha ao inicializar o navegador:', err.message);
  process.exit(1);
});
