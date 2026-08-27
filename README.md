# Posicionar — Emulação e Fixação de Geolocalização no Navegador

Ferramenta em Node.js utilizando **Playwright** e **Chrome DevTools Protocol (CDP)** para inicializar instâncias do Google Chrome/Chromium com **coordenadas de geolocalização injetadas e fixadas**, permissões de localização pré-concedidas e suporte a perfis persistentes de sessão.

---

## 🛠️ Stack Tecnológica

| Componente | Tecnologia | Finalidade |
| :--- | :--- | :--- |
| **Runtime** | Node.js (>= 18) | Execução do script e manipulação de arquivos de configuração |
| **Engine de Automação** | Playwright (`^1.47.0`) | Driver de comunicação e orquestração do navegador |
| **Protocolo de Baixo Nível** | Chrome DevTools Protocol (CDP) | Emulação de coordenadas (`Emulation.setGeolocationOverride`) e controle de permissões |
| **Navegador Alvo** | Google Chrome / Chromium | Renderização da aplicação web com perfil isolado |
| **Configuração** | JSON (`config.json`) | Parametrização desacoplada de URL, coordenadas e navegador |
| **Automação de Ambiente** | PowerShell (`setup.ps1`) | Setup automatizado de dependências e inicialização rápida |

---

## 🏗️ Arquitetura do Sistema

O `posicionar` desacopla a camada de configuração da lógica de automação. Ao ser iniciado, o script lê o arquivo `config.json`, instancia um contexto persistente no Chrome e comunica-se com o CDP para sobrepor os provedores nativos de localização do sistema operacional.

### Diagrama de Camadas

```mermaid
graph TD
    subgraph Configuração
        CFG[config.json] --> SCRIPT[posicionar.js]
        ENV[Variáveis de Ambiente / CLI] --> SCRIPT
    end

    subgraph Orquestração Playwright
        SCRIPT --> PW[Playwright Chromium Driver]
        PW --> CTX[launchPersistentContext]
    end

    subgraph Chrome DevTools Protocol
        CTX --> CDP_GEO[CDP: Emulation.setGeolocationOverride]
        CTX --> CDP_PERM[CDP: Browser.grantPermissions]
    end

    subgraph Runtime do Navegador
        CDP_GEO --> ENGINE[Google Chrome / Chromium]
        CDP_PERM --> ENGINE
        PROFILE[(Perfil Persistente / Cache / Cookies)] <--> ENGINE
        ENGINE --> DOM[Página Web / DOM]
        DOM --> NAV_GEO[navigator.geolocation.getCurrentPosition]
    end
```

### Fluxo de Execução

```mermaid
sequenceDiagram
    autonumber
    actor Dev as Usuário / Terminal
    participant Script as posicionar.js
    participant Config as config.json
    participant Playwright as Playwright Engine
    participant Chrome as Google Chrome (CDP)
    participant WebApp as Aplicação Web

    Dev->>Script: npm start ou npm run verificar
    Script->>Config: Carrega URL, Coordenadas e Opções de Navegador
    Script->>Playwright: Inicializa contexto persistente com channel 'chrome'
    Playwright->>Chrome: Lança processo Chrome com flags de isolamento
    Playwright->>Chrome: Aplica Emulation.setGeolocationOverride(lat, lng, acc)
    Playwright->>Chrome: Concede permissão de 'geolocation' globalmente
    Chrome->>WebApp: Navega para a URL configurada
    alt Flag --verificar ativa
        Script->>WebApp: Executa navigator.geolocation.getCurrentPosition()
        WebApp-->>Script: Retorna coordenadas efetivas interceptadas
        Script-->>Dev: Exibe log de validação no console
    end
    Dev->>Chrome: Interação manual do usuário
    Dev->>Chrome: Fecha a janela do navegador
    Chrome-->>Script: Emite evento context.close
    Script-->>Dev: Encerra execução
```

---

## ⚙️ Estrutura de Arquivos

```
Alterar localização/
├── config.json          # Parametrização principal (URL, coordenadas e navegador)
├── config.example.json  # Exemplo de teste apontando para busca de localização no Google
├── posicionar.js        # Script de orquestração via Playwright / CDP
├── package.json         # Manifesto Node.js e scripts de execução
├── setup.ps1            # Script de inicialização e automação no Windows
└── README.md            # Documentação técnica do projeto
```

---

## 📋 Configuração (`config.json` e `config.example.json`)

Toda a parametrização do script é realizada no arquivo [`config.json`](/config.json) (ou em qualquer outro arquivo passado via `--config`):

```json
{
  "url": "https://www.google.com/search?q=minha+localiza%C3%A7%C3%A3o",
  "geolocation": {
    "latitude": -23.561684,
    "longitude": -46.655981,
    "accuracy": 5.0
  },
  "browser": {
    "channel": "chrome",
    "headless": false,
    "locale": "pt-BR",
    "timezoneId": "America/Sao_Paulo",
    "profileDir": ".posicionar-demo-profile"
  }
}
```

### Especificação dos Parâmetros

| Propriedade | Tipo | Padrão | Descrição |
| :--- | :--- | :--- | :--- |
| `url` | `string` | *Obrigatório* | URL de destino que será aberta automaticamente no navegador. |
| `geolocation.latitude` | `number` | *Obrigatório* | Latitude decimal geográfica (formato WGS84, ex.: `-23.561684`). |
| `geolocation.longitude` | `number` | *Obrigatório* | Longitude decimal geográfica (formato WGS84, ex.: `-46.655981`). |
| `geolocation.accuracy` | `number` | `1.0` | Precisão simulada em metros. |
| `browser.channel` | `string` | `"chrome"` | Canal do navegador (`"chrome"` utiliza a instalação local; omita para Chromium do Playwright). |
| `browser.headless` | `boolean` | `false` | Executa o navegador com interface gráfica (`false`) ou em background (`true`). |
| `browser.locale` | `string` | `"pt-BR"` | Locale para headers `Accept-Language` e internacionalização. |
| `browser.timezoneId` | `string` | `"America/Sao_Paulo"` | Fuso horário emulado no motor JavaScript V8. |
| `browser.profileDir` | `string` | `".posicionar-chrome-profile"` | Pasta onde a sessão, cookies e cache serão persistidos (relativo ao `HOMEDIR` ou absoluto). |

---

## 🚀 Como Executar

### 1. Inicialização Automatizada (PowerShell)

Para instalar dependências automaticamente e abrir o navegador com validação:

```powershell
powershell -ExecutionPolicy Bypass -File .\setup.ps1
```

### 2. Execução Manual via npm

1. **Instalar Dependências** (evitando download do Chromium de ~300 MB):
   ```powershell
   $env:PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD = '1'
   npm install
   ```

2. **Iniciar com a Configuração Padrão (`config.json`)**:
   ```powershell
   npm start
   ```

3. **Iniciar com Verificação de Coordenadas no Console**:
   ```powershell
   npm run verificar
   ```

4. **Executar Demonstração / Prova de Conceito no Google**:
   ```powershell
   npm run example
   # ou manualmente:
   node posicionar.js --config config.example.json --verificar
   ```

---

## 🔍 Entendimento Técnico: CDP Override vs. Geolocalização por IP

```mermaid
graph LR
    subgraph W3C Geolocation API
        JS[navigator.geolocation.getCurrentPosition] --> CDP[CDP Override]
        CDP -->|Interceptado| COORD[Coordenadas Fixadas no config.json]
    end

    subgraph Resolução por Rede
        REQ[Requisições HTTP / TCP] --> ISP[Provedor de Internet]
        ISP --> GEOIP[Base GeoIP Backend / BGP]
        GEOIP --> REAL_IP[IP Público Real]
    end
```

- **W3C Geolocation API (`navigator.geolocation`)**: O Playwright utiliza a instrução de baixo nível `Emulation.setGeolocationOverride` diretamente no Chrome DevTools Protocol. Qualquer solicitação de GPS ou localização realizada pela aplicação via JavaScript receberá os valores definidos em `config.json`.
- **Geolocalização Baseada em IP**: Caso o backend de um site realize consultas de localização via tabelas GeoIP a partir do endereço IP público da conexão de rede, essa informação continuará refletindo o provedor de internet real, a menos que uma VPN ou proxy regional seja configurado na camada de transporte.

---

## ❓ Resolução de Problemas (Troubleshooting)

| Sintoma | Causa Raiz | Solução |
| :--- | :--- | :--- |
| `Chromium distribution 'chrome' is not found` | Google Chrome não instalado no caminho padrão do Windows. | Instale o Chrome ou instale o Chromium do Playwright com `npx playwright install chromium` e ajuste `"channel": ""` no `config.json`. |
| O site solicita permissão de localização. | Permissão revogada anteriormente no perfil persistente. | Remova a pasta de perfil (ex.: `~/.posicionar-chrome-profile`) e reinicie o script. |
| Alterações no `config.json` não surtiram efeito. | O script foi executado antes de salvar o arquivo ou há sintaxe JSON inválida. | Valide a formatação do JSON no [`config.json`](/config.json). |
