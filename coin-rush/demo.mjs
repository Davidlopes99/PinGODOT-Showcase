const params = new URLSearchParams(location.search);
const locale = params.get('lang') === 'pt' ? 'pt' : 'en';
const customTimeout = Number(params.get('timeout'));
const LOAD_TIMEOUT_MS = Number.isFinite(customTimeout) && customTimeout > 0 ? customTimeout : 60_000;

const COPY = {
  en: {
    skip: 'Skip to main content',
    explorer: 'Trace explorer',
    research: 'Research & architecture',
    context: 'PIBIC/CNPq · UFF · SBGames 2026',
    guide: 'Move with WASD, the arrow keys or the touch controls. Dash with Space or Shift. Collect a coin and inspect the session in the Manager below.',
    previewGame: 'Top viewport: original Coin Rush gameplay',
    previewManager: 'Bottom panel: live PinGODOT Manager graph & JSON export',
    launchTitle: 'Start the real Godot 4.6 Web runtime',
    launchDesc: 'The game and PinGODOT Manager run locally in your browser inside one Godot WebAssembly runtime. Nothing is simulated: gameplay actions generate real provenance vertices, edges, and downloadable JSON.',
    launchMeta: 'On-demand download: ~9.8 MB compressed (~36 MiB WebAssembly engine). Cached automatically after the first load. Requires WebGL 2 and WebAssembly.',
    launchBtn: 'Launch Coin Rush',
    explorerAlt: 'Explore trace without WebGL',
    fallbackTitle: 'WebGL 2 or WebAssembly is not available in this browser',
    fallbackDesc: 'The live Coin Rush runtime uses Godot 4.6 Web export, which requires WebGL 2 and WebAssembly. You can inspect real exported gameplay graphs immediately in the Trace Explorer without WebGL.',
    fallbackMissingBoth: 'Missing browser features: WebGL 2 and WebAssembly. Open the Trace Explorer below to inspect real exported Coin Rush graphs without WebGL.',
    fallbackMissingWebgl: 'Missing browser feature: WebGL 2. Open the Trace Explorer below to inspect real exported Coin Rush graphs without WebGL.',
    fallbackMissingWasm: 'Missing browser feature: WebAssembly. Open the Trace Explorer below to inspect real exported Coin Rush graphs without WebGL.',
    fallbackCta: 'Open Trace Explorer (no WebGL required)',
    retryCheck: 'Check browser support again',
    loading: 'Loading Godot 4.6 runtime…',
    loadingProgress: (pct, curMb, totMb) => `Downloading Godot 4.6 engine… ${curMb} / ${totMb} MiB (${pct}%)`,
    loadingInit: 'Initializing WebAssembly & WebGL 2…',
    retryBtn: 'Try again',
    timeoutError: 'Loading Godot timed out. Check your connection or browser WebGL 2 support, then try again or open the Trace Explorer.',
    runtimeError: (detail) => `Could not start Godot: ${detail}`,
    iframeError: 'Failed to load the Godot runtime frame. Please try again or use the Trace Explorer.',
    toolbarNote: 'Godot 4.6 active · Top: Coin Rush · Bottom: PinGODOT Manager',
    fullscreen: 'Full screen',
    exitFullscreen: 'Exit full screen',
    reload: 'Reload runtime',
    technical: 'About the demonstration & research',
    details: 'The game and the Manager share one Godot runtime: Coin Rush runs in the upper SubViewport and PinGODOT Manager occupies the lower panel. The graph stays available after victory or defeat. Starting a new round or resetting capture clears the session. The desktop editor provides the Inspector and source instrumentation tools.',
    researchLine: 'Developed during PIBIC/CNPq undergraduate research at Universidade Federal Fluminense (UFF, 2024–2025) under Prof. Troy Costa Kohwalter. First-author paper at SBGames 2026: PinGA: Semi-Automated Provenance Instrumentation for Digital Games (DOI 10.5753/sbgames.2026.25552).',
    authorshipLine: 'Original GDScript provenance core and PinGODOT Manager were contributed via PR gems-uff/ping#6. The Web SubViewport separation, touch controls, on-demand launcher, and WebGL 2 fallback in this showcase were built with AI assistance, preserving the original game, JSON format, and licenses.',
    paperDoi: 'SBGames 2026 paper (DOI)',
    paperSbc: 'SBC OpenLib',
    prLink: 'Merged PR (gems-uff/ping#6)',
    team: 'Institutional project and team',
    ping: 'PinG license',
    godot: 'Godot license',
    notices: 'Third-party notices',
    frameTitle: 'Coin Rush and PinGODOT Manager',
    navLabel: 'Project navigation',
  },
  pt: {
    skip: 'Ir para o conteúdo principal',
    explorer: 'Explorador de grafos',
    research: 'Pesquisa e arquitetura',
    context: 'PIBIC/CNPq · UFF · SBGames 2026',
    guide: 'Mova-se com WASD, setas ou toque. Use Espaço ou Shift para o dash. Colete uma moeda e inspecione a sessão no Manager abaixo.',
    previewGame: 'Janela superior: jogo Coin Rush original',
    previewManager: 'Painel inferior: PinGODOT Manager ao vivo e exportação JSON',
    launchTitle: 'Iniciar o runtime real Godot 4.6 no navegador',
    launchDesc: 'O jogo e o PinGODOT Manager executam localmente no navegador em um único runtime WebAssembly do Godot. Nada é simulado: as ações da partida geram vértices, arestas e JSON real para download.',
    launchMeta: 'Download sob demanda: ~9,8 MB comprimidos (~36 MiB de motor WebAssembly). Fica em cache após o primeiro carregamento. Requer WebGL 2 e WebAssembly.',
    launchBtn: 'Iniciar Coin Rush',
    explorerAlt: 'Explorar traço sem WebGL',
    fallbackTitle: 'WebGL 2 ou WebAssembly não está disponível neste navegador',
    fallbackDesc: 'O runtime ao vivo do Coin Rush utiliza exportação Web do Godot 4.6, que exige WebGL 2 e WebAssembly. Você pode inspecionar grafos reais exportados imediatamente no Explorador de Grafos sem WebGL.',
    fallbackMissingBoth: 'Recursos ausentes no navegador: WebGL 2 e WebAssembly. Abra o Explorador de Grafos abaixo para inspecionar traços reais sem WebGL.',
    fallbackMissingWebgl: 'Recurso ausente no navegador: WebGL 2. Abra o Explorador de Grafos abaixo para inspecionar traços reais sem WebGL.',
    fallbackMissingWasm: 'Recurso ausente no navegador: WebAssembly. Abra o Explorador de Grafos abaixo para inspecionar traços reais sem WebGL.',
    fallbackCta: 'Abrir Explorador de Grafos (sem WebGL)',
    retryCheck: 'Verificar compatibilidade novamente',
    loading: 'Carregando motor Godot 4.6…',
    loadingProgress: (pct, curMb, totMb) => `Baixando motor Godot 4.6… ${curMb} / ${totMb} MiB (${pct}%)`,
    loadingInit: 'Inicializando WebAssembly e WebGL 2…',
    retryBtn: 'Tentar novamente',
    timeoutError: 'O carregamento do Godot excedeu o tempo limite. Verifique sua conexão ou suporte a WebGL 2, tente novamente ou abra o Explorador de Grafos.',
    runtimeError: (detail) => `Não foi possível iniciar o Godot: ${detail}`,
    iframeError: 'Falha ao carregar o frame do motor Godot. Tente novamente ou utilize o Explorador de Grafos.',
    toolbarNote: 'Godot 4.6 ativo · Superior: Coin Rush · Inferior: PinGODOT Manager',
    fullscreen: 'Tela cheia',
    exitFullscreen: 'Sair da tela cheia',
    reload: 'Recarregar jogo',
    technical: 'Sobre a demonstração e a pesquisa',
    details: 'O jogo e o Manager compartilham uma execução do Godot: o Coin Rush roda no SubViewport superior e o PinGODOT Manager ocupa o painel inferior. O grafo continua disponível após vitória ou derrota. Uma nova rodada ou o reinício da coleta limpa a sessão. O Inspector e a instrumentação de scripts ficam no editor desktop.',
    researchLine: 'Desenvolvido durante bolsa de iniciação científica PIBIC/CNPq na Universidade Federal Fluminense (UFF, 2024–2025) sob orientação do Prof. Troy Costa Kohwalter. Artigo como primeiro autor no SBGames 2026: PinGA: Semi-Automated Provenance Instrumentation for Digital Games (DOI 10.5753/sbgames.2026.25552).',
    authorshipLine: 'O núcleo GDScript de proveniência e o PinGODOT Manager originais foram incorporados via PR gems-uff/ping#6. A separação Web em SubViewport, os controles por toque, o carregamento sob demanda e a contingência WebGL 2 deste showcase receberam apoio de IA, preservando o jogo original, o formato JSON e as licenças.',
    paperDoi: 'Artigo SBGames 2026 (DOI)',
    paperSbc: 'SBC OpenLib',
    prLink: 'PR incorporado (gems-uff/ping#6)',
    team: 'Projeto institucional e equipe',
    ping: 'Licença do PinG',
    godot: 'Licença do Godot',
    notices: 'Créditos de terceiros',
    frameTitle: 'Coin Rush e PinGODOT Manager',
    navLabel: 'Navegação do projeto',
  },
};

const dict = COPY[locale];
const runtime = document.getElementById('runtime');
const launchPanel = document.getElementById('launch-panel');
const fallbackPanel = document.getElementById('fallback-panel');
const fallbackReason = document.getElementById('fallback-reason');
const loadingBar = document.getElementById('loading');
const loadingText = document.getElementById('loading-text');
const loadingPercent = document.getElementById('loading-percent');
const loadProgress = document.getElementById('load-progress');
const errorPanel = document.getElementById('error-panel');
const errorMessage = document.getElementById('error-message');
const toolbar = document.getElementById('runtime-toolbar');
const frameSlot = document.getElementById('frame-slot');
const launchBtn = document.getElementById('launch-game');
const retryCheckBtn = document.getElementById('retry-check');
const retryGameBtn = document.getElementById('retry-game');
const fullscreenBtn = document.getElementById('fullscreen-btn');
const reloadBtn = document.getElementById('reload-btn');

let activeFrame = null;
let stallTimer = null;
let loadAttempt = 0;

function applyLocale() {
  document.documentElement.lang = locale === 'pt' ? 'pt-BR' : 'en';
  for (const el of document.querySelectorAll('[data-copy]')) {
    const val = dict[el.dataset.copy];
    if (typeof val === 'string') el.textContent = val;
  }
  const selector = document.getElementById('language');
  if (locale === 'pt') {
    selector.href = '?lang=en';
    selector.hreflang = 'en';
    selector.lang = 'en';
    selector.textContent = 'English';
  } else {
    selector.href = '?lang=pt';
    selector.hreflang = 'pt-BR';
    selector.lang = 'pt-BR';
    selector.textContent = 'Português';
  }
  document.querySelector('nav')?.setAttribute('aria-label', dict.navLabel);
  const langSuffix = locale === 'pt' ? '?lang=pt' : '?lang=en';
  document.getElementById('home-link').href = `../${langSuffix}`;
  document.getElementById('explorer-nav').href = `../${langSuffix}#explorer`;
  document.getElementById('research-nav').href = `../${langSuffix}#research`;
  document.getElementById('explorer-alt').href = `../${langSuffix}#explorer`;
  document.getElementById('fallback-explorer').href = `../${langSuffix}#explorer`;
  document.getElementById('error-explorer').href = `../${langSuffix}#explorer`;
}

export function detectRuntimeSupport() {
  const hasWasm = typeof WebAssembly === 'object' && typeof WebAssembly.instantiate === 'function';
  let hasWebgl2 = false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    hasWebgl2 = Boolean(gl);
    gl?.getExtension?.('WEBGL_lose_context')?.loseContext?.();
  } catch {
    hasWebgl2 = false;
  }
  return { hasWasm, hasWebgl2 };
}

function clearStallTimer() {
  if (stallTimer) {
    clearTimeout(stallTimer);
    stallTimer = null;
  }
}

function showError(message) {
  clearStallTimer();
  loadingBar.hidden = true;
  toolbar.hidden = true;
  errorMessage.textContent = message;
  errorPanel.hidden = false;
  runtime.dataset.state = 'error';
  retryGameBtn.focus();
}

function showFallback(support) {
  launchPanel.hidden = true;
  loadingBar.hidden = true;
  errorPanel.hidden = true;
  toolbar.hidden = true;
  frameSlot.replaceChildren();
  activeFrame = null;
  if (!support.hasWebgl2 && !support.hasWasm) {
    fallbackReason.textContent = dict.fallbackMissingBoth;
  } else if (!support.hasWebgl2) {
    fallbackReason.textContent = dict.fallbackMissingWebgl;
  } else {
    fallbackReason.textContent = dict.fallbackMissingWasm;
  }
  fallbackPanel.hidden = false;
  runtime.dataset.state = 'fallback';
}

function showLauncher() {
  fallbackPanel.hidden = true;
  errorPanel.hidden = true;
  loadingBar.hidden = true;
  toolbar.hidden = true;
  launchPanel.hidden = false;
  runtime.dataset.state = 'idle';
}

function mountGame() {
  const support = detectRuntimeSupport();
  if (!support.hasWebgl2 || !support.hasWasm) {
    showFallback(support);
    return;
  }
  clearStallTimer();
  loadAttempt += 1;
  launchPanel.hidden = true;
  fallbackPanel.hidden = true;
  errorPanel.hidden = true;
  toolbar.hidden = true;
  delete runtime.dataset.view;
  loadingText.textContent = dict.loading;
  loadingPercent.textContent = '0%';
  loadProgress.value = 0;
  loadProgress.max = 100;
  loadingBar.hidden = false;
  runtime.dataset.state = 'loading';

  const frame = document.createElement('iframe');
  frame.className = 'game-frame';
  frame.title = dict.frameTitle;
  frame.allow = 'autoplay; fullscreen';
  frame.allowFullscreen = true;
  frame.addEventListener('error', () => {
    if (frame !== activeFrame) return;
    showError(dict.iframeError);
  });

  frameSlot.replaceChildren(frame);
  activeFrame = frame;
  // Keep version stable so browser HTTP cache hits on subsequent loads; append retry only on explicit retry.
  const cacheBust = loadAttempt > 1 ? `&retry=${loadAttempt}` : '';
  frame.src = `game/index.html?lang=${locale}&v=3${cacheBust}`;

  stallTimer = setTimeout(() => {
    if (frame !== activeFrame || runtime.dataset.state === 'ready') return;
    showError(dict.timeoutError);
  }, LOAD_TIMEOUT_MS);
}

window.addEventListener('message', (event) => {
  if (event.origin !== location.origin || !activeFrame || event.source !== activeFrame.contentWindow) return;

  if (event.data === 'coin-rush-ready') {
    clearStallTimer();
    loadProgress.value = 100;
    loadingPercent.textContent = '100%';
    loadingBar.hidden = true;
    errorPanel.hidden = true;
    toolbar.hidden = false;
    runtime.dataset.state = 'ready';
    return;
  }

  if (event.data && typeof event.data === 'object') {
    if (event.data.coinRushProgress) {
      const { current, total } = event.data.coinRushProgress;
      if (total > 0 && current >= 0) {
        const pct = Math.min(100, Math.round((current / total) * 100));
        loadProgress.value = pct;
        loadingPercent.textContent = `${pct}%`;
        if (pct >= 100) {
          loadingText.textContent = dict.loadingInit;
        } else {
          const curMb = (current / (1024 * 1024)).toFixed(1);
          const totMb = (total / (1024 * 1024)).toFixed(1);
          loadingText.textContent = dict.loadingProgress(pct, curMb, totMb);
        }
      }
      return;
    }

    if (typeof event.data.coinRushError === 'string') {
      showError(dict.runtimeError(event.data.coinRushError));
      return;
    }

    if (['settings', 'graph', 'statistics'].includes(event.data.coinRushView)) {
      runtime.dataset.view = event.data.coinRushView;
    }
  }
});

launchBtn.addEventListener('click', () => mountGame());
retryGameBtn.addEventListener('click', () => mountGame());
reloadBtn.addEventListener('click', () => mountGame());
retryCheckBtn.addEventListener('click', () => {
  const support = detectRuntimeSupport();
  if (support.hasWebgl2 && support.hasWasm) {
    showLauncher();
    launchBtn.focus();
  } else {
    showFallback(support);
  }
});

fullscreenBtn.addEventListener('click', async () => {
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else if (runtime.requestFullscreen) {
      await runtime.requestFullscreen();
    } else if (activeFrame?.requestFullscreen) {
      await activeFrame.requestFullscreen();
    }
  } catch {
    // Browser declined fullscreen (e.g. restricted context); keep normal layout.
  }
});

document.addEventListener('fullscreenchange', () => {
  fullscreenBtn.textContent = document.fullscreenElement ? dict.exitFullscreen : dict.fullscreen;
});

applyLocale();
const initialSupport = detectRuntimeSupport();
if (!initialSupport.hasWebgl2 || !initialSupport.hasWasm) {
  showFallback(initialSupport);
} else {
  showLauncher();
}
