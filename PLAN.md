# Plan de Implementación MVP - Forest Fighter (Web / Phaser 3)

## 1. Stack y Reglas Técnicas
- **Motor y lenguaje:** Vite + TypeScript + Phaser 3 (canvas 2D, vista cenital top-down, cámara fija).
- **Resolución base:** 1280x720 o 1920x1080 escalable (`Phaser.Scale.FIT`), arena lógica de **22x14 unidades** (ej. 1 unidad = 64 px -> 1408x896 o proporcional al viewport).
- **Arte sin assets externos:** Todo generado por código usando `Phaser.GameObjects.Graphics` / `generateTexture()` (círculos, rectángulos, arcos de ataque y colores definidos en el spec).
- **Arquitectura modular en `src/`:**
  - `src/config/`: `gameConfig.ts`, `playerStats.ts`, `enemiesData.ts`, `relicsData.ts`, `biomesData.ts` (todos los valores numéricos de balance centralizados aquí, nunca hardcodeados en la lógica).
  - `src/entities/`: `Player.ts`, `EnemyBase.ts`, `ChaserEnemy.ts`, `GhostEnemy.ts`, `BossGuardian.ts`.
  - `src/systems/`: `WaveManager.ts`, `RelicManager.ts`, `BiomeManager.ts`, `SaveSystem.ts` (`localStorage` para `HighScore` y `HighWave`).
  - `src/scenes/`: `BootScene.ts`, `MainMenuScene.ts`, `ArenaScene.ts`, `HUDScene.ts`, `RelicChoiceScene.ts`, `PauseScene.ts`, `GameOverScene.ts`.
- **Reglas de calidad:**
  - Desacoplar sistemas mediante eventos (`this.events` de Phaser o un `EventEmitter` tipado).
  - No alojar objetos pesados dentro de `update()`; reutilizar grupos/pools de Phaser cuando aplique.
  - No implementar elementos del backlog (biomas Hielo y Desierto, jefes 2-4, los otros 6 enemigos, selector de dificultad, Top 5, audio complejo).

---

## 2. Balance y Mecánicas del MVP (tomados del GDD y Spec)
- **Jugador (Kaelen):**
  - HP máx: `100` | Velocidad: `5.5 u/s` | Invulnerabilidad post-daño: `0.4 s` (parpadeo rojo).
  - **Movimiento:** 8 direcciones (`WASD` / Flechas) dentro de los muros de la arena `22x14`.
  - **Ataque ligero (`J`):** arco frontal `110°`, alcance `1.6 u`, daño `25`, cooldown `0.28 s`, knockback leve, arco visual `0.1 s`.
  - **Ataque pesado (`K`):** arco `220°`, alcance `2.2 u`, daño `55`, cooldown `0.85 s`, windup `0.12 s` no cancelable, knockback fuerte, hit-stop `0.03 s`.
  - **Dash (`Espacio`):** velocidad `14 u/s`, duración `0.18 s`, cooldown `1.2 s`, `i-frames` `0.15 s` (bloquea ataques durante `0.18 s`).
- **Enemigos:**
  - **Acechador de Raíces (Físico):** HP `40`, vel `3.2 u/s`, daño `10`, `100 pts`, se detiene `0.3 s` antes de golpear.
  - **Espectro del Bosque (Fantasma):** HP `30`, vel `3.8 u/s`, daño `12`, `250 pts`, zigzag a `< 3 u`, knockback reducido `50%`, ignora fango.
  - **Guardián Ancestral (Jefe):** HP `450` (Bioma 1) / `650` (Bioma 2), vel `3.0 u/s`, daño `22-30`, `1500 pts`, inmune a knockback. Fase 1: embestida (`0.8 s` telegrafía) y pisotón radial (`2.5 u`, `1.0 s` telegrafía). Fase 2 (`<= 50% HP`, una vez): `-25%` cooldowns e invoca 3 Acechadores.
- **Oleadas, Comodín, Reliquias y Biomas:**
  - Cantidad regular: `floor(4 + 1.8 * w)` | Escalado HP: `1 + 0.08 * (w - 1)`. Desde oleada 2, ~30% son Espectros (mínimo 1).
  - **Oleada múltiplo de 3 (`3, 6, 9...`):** aparece Comodín de Salud (`+35%` HP máx., o `+150 pts` si HP = 100%; desaparece al terminar la oleada).
  - **Oleada múltiplo de 5 (`5, 10, 15...`):** Jefe + 3 Acechadores. Al vencer al jefe: limpia enemigos restantes, abre selección de **1 de 3 reliquias en 10 s** (clic o `1/2/3`, aleatoria si se acaba el tiempo) y cambia de bioma (`bossesDefeated % 2`).
  - **4 Reliquias acumulables:** Colmillo de Raíz (`+15%` daño), Botas de Ciénaga (`+12%` vel. y fango reduce `17.5%` en vez de `35%`), Corazón de Escarcha (`-15%` CD dash), Amuleto de Duna (`+20` HP máx. y cura `20`).
  - **2 Biomas:** Bosque Encantado (neutro) y Pantano Tóxico (anillo de fango en bordes con `-35%` velocidad).

---

## 3. Hitos de Ejecución

### Hito 1 — Fundación, arena y combate del jugador
- Configurar Phaser 3 en `src/main.ts`, texturas procedurales en `BootScene`, arena `22x14` con muros, movimiento 8 direcciones, dash con `i-frames`, ataques `J` y `K` con arcos visuales, hit-stop y prueba con `Acechador de Raíces` (más tecla debug para spawnear 10 y validar separación).
- **Criterios de aceptación:** Movimiento contenido en `22x14`; `J/K` respetan arco, alcance, daño y cooldown; dash con `i-frames`; knockback visible; 60 FPS estables con 10 enemigos sin apilarse.

### Hito 2 — Bucle de oleadas, comodín, UI base y récord
- Implementar FSM completa de enemigos (Spawn, Chase con separación, Telegraph, Attack, Recover), `Espectro del Bosque`, `WaveManager` con 8 puntos perimetrales, comodín cada 3 oleadas, puntuación, `SaveSystem` (`localStorage`), `MainMenuScene`, `HUDScene`, `PauseScene` (`Esc`/`P`) y `GameOverScene`.
- **Criterios de aceptación:** Oleadas 1-4 generan `5, 7, 9, 11` enemigos; oleada 3 incluye comodín (`+35%` HP o `+150 pts`); Game Over guarda récord; Reintentar limpia todo el estado sin residuos.

### Hito 3 — Jefe, reliquias bajo presión y cambio de bioma
- Implementar `BossGuardian` (2 fases), `RelicChoiceScene` (3 cartas, timer de 10 s con fallback aleatorio, teclas `1/2/3` o clic), `RelicManager` y `BiomeManager` alternando Bosque Encantado y Pantano Tóxico (con zona de fango y reubicación del jugador al centro).
- **Criterios de aceptación:** Oleada 5 spawnea jefe + 3 esbirros; al `<= 50%` HP invoca 3 esbirros una vez; al morir abre elección de reliquias y aplica efecto; transiciona al Pantano con fango activo; permite llegar a oleada 11+.

### Hito 4 — Cierre, balance y entrega web
- Ajustar valores en `src/config/`, limpiar logs de debug, actualizar `DECISIONS.md`, `BACKLOG.md` y `README.md`, y verificar `npm run build` sin errores de TypeScript.
- **Criterios de aceptación:** Partida completa de Título a Game Over pasando por comodín, jefe, reliquia y cambio de bioma con persistencia de récord y build de producción limpia.