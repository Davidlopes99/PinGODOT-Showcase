const locale = new URLSearchParams(location.search).get('lang') === 'pt' ? 'pt' : 'en';
const frame = document.querySelector('.game-frame');
if (locale === 'pt') {
  document.documentElement.lang = 'pt-BR';
  const copy = {
    explorer: 'Explorador de grafos',
    guide: 'Mova-se com WASD, setas ou toque. Use Espaço ou Shift para o dash. Colete uma moeda e inspecione a sessão no Manager abaixo.',
    loading: 'Carregando o Godot. Na primeira visita, o navegador precisa baixar o motor do jogo.',
    technical: 'Sobre a demonstração',
    details: 'O jogo e o Manager compartilham uma execução do Godot. O grafo continua disponível após a partida. Uma nova rodada ou o reinício da coleta limpa a sessão. O Inspector e a instrumentação de scripts ficam no editor desktop.',
    requirements: 'Requer WebGL 2 e WebAssembly. Em telas pequenas, use o modo paisagem ou a tela cheia para facilitar o controle do jogo.',
    team: 'Projeto institucional e equipe',
    ping: 'Licença do PinG',
    godot: 'Licença do Godot',
    notices: 'Créditos de terceiros',
  };
  for (const element of document.querySelectorAll('[data-copy]')) {
    element.textContent = copy[element.dataset.copy];
  }
  const selector = document.querySelector('#language');
  selector.href = '?lang=en';
  selector.hreflang = 'en';
  selector.lang = 'en';
  selector.textContent = 'English';
  frame.title = 'Coin Rush e PinGODOT Manager';
  document.querySelector('nav').setAttribute('aria-label', 'Navegação do projeto');
}

window.addEventListener('message', (event) => {
  if (event.origin !== location.origin || event.source !== frame.contentWindow) return;
  if (event.data === 'coin-rush-ready') {
    document.querySelector('#loading').hidden = true;
  }
  if (['settings', 'graph', 'statistics'].includes(event.data?.coinRushView)) {
    frame.parentElement.dataset.view = event.data.coinRushView;
  }
});

frame.src = `game/index.html?lang=${locale}&v=2`;
