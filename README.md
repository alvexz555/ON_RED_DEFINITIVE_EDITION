# ON RED

**ON RED** é um jogo arcade de sobrevivência desenvolvido em HTML5, CSS e JavaScript puro, com renderização Canvas 2D.

## Executar

O projeto é estático. Sirva a raiz do repositório por HTTP/HTTPS ou publique no GitHub Pages. Abra `index.html` para iniciar o jogo.

## Estrutura

- `index.html`: interface principal e ordem de carregamento dos sistemas.
- `css/`: estilos da gameplay e dos menus.
- `js/`: motor do jogo, controles, física, colisões, vida, obstáculos, MERGE, Perfect Timing, Ping Pong, Boss, áudio e mundo responsivo.
- `assets/audio/music/`: trilhas de gameplay e Boss.
- `assets/audio/sfx/`: efeitos sonoros.
- `tests/`: testes automatizados dos sistemas.
- `.github/workflows/`: publicação no GitHub Pages e validações automatizadas.

```bash
node --test tests/*.test.js
```

A checagem de sintaxe dos módulos principais também é executada pelo GitHub Actions.

## Versão atual: 3.0

A versão 3.0 marca a terceira grande atualização do ON RED. O jogo reúne atualmente três fases:

- **Fase 1 — ON RED:** sobrevivência arcade e confronto com o Boss.
- **Fase 2 — Sobrecarga:** nova etapa de sobrevivência, com serras e confronto com a Serra Gigante.
- **Fase 3 — Sucção:** etapa final da campanha, com lasers, zonas de sucção e teletransporte.

O menu oferece o **Modo Clássico**, com progressão contínua, e partidas de **Fase Única** para treinar cada etapa separadamente. Também inclui recordes, cutscenes e encerramento da campanha.

A versão 3.0 representa a terceira atualização de grande porte do projeto.

## Áudio

Os arquivos de áudio utilizados pelo jogo estão em `assets/audio/`. O mapeamento dos arquivos e seus eventos fica em `js/audio.js`.
