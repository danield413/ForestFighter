# Forest Fighter

Juego de acción 2D hecho con **TypeScript**, **Vite** y **Phaser 3**. El jugador supera cuatro biomas, derrota oleadas de enemigos, elige reliquias y acumula puntos.

## Requisitos

- Node.js 20 o superior
- npm 10 o superior

## Instalación y ejecución

Desde la raíz del repositorio:

```bash
npm install
npm run dev
```

Abre la URL que muestra Vite en la terminal, normalmente `http://localhost:5173`.

El código del juego está en `ejemplo-juego/`. Si se trabaja desde esa carpeta, los comandos equivalentes son:

```bash
cd ejemplo-juego
npm install
npm run dev
```

## Comandos disponibles

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Inicia el servidor de desarrollo. |
| `npm run build` | Comprueba TypeScript y genera la versión de producción en `ejemplo-juego/dist/`. |
| `npm run preview` | Sirve localmente el resultado de producción. |

## Controles

| Acción | Tecla |
| --- | --- |
| Moverse | `WASD` o flechas |
| Ataque ligero | `J` |
| Ataque pesado | `K` |
| Dash | `Espacio` |
| Pausar | `Esc` |
| Reiniciar después de caer | `R` |
| Spawn de depuración | `T` |

Al derrotar un jefe se elige una reliquia con clic, o con `1`, `2` o `3`. Si no se elige durante 10 segundos, se asigna una opción al azar.

## Biomas

1. Bosque Encantado
2. Pantano Tóxico
3. Bosque Congelado
4. Desierto de Arena

Cada bioma tiene su fondo, enemigos y jefe. La música reutiliza las dos pistas disponibles de manera alternada en los biomas posteriores.

## Dificultades

Normal y Difícil aumentan el número de enemigos, su velocidad, vida, alcance de ataque y la vida de los jefes. También incrementan ligeramente el tiempo de recuperación entre ataques del jugador.

| Dificultad | Multiplicador de puntos |
| --- | ---: |
| Fácil | ×0.8 |
| Normal | ×1.0 |
| Difícil | ×1.5 |

## Puntuación

- Enemigo estándar: 100 puntos base.
- Fantasma o espectro: 250 puntos base.
- Jefe de bioma: 1.500 puntos base.
- Comodín de salud con vida completa: 150 puntos.

Los puntos se multiplican según la dificultad seleccionada y se mantienen al avanzar de bioma.

## Reliquias

Las reliquias se acumulan durante la partida. El HUD superior derecho muestra sus iconos; una reliquia obtenida brilla en neón.

| Reliquia | Efecto |
| --- | --- |
| Colmillo de Raíz | +15% de daño en ataques `J` y `K`. |
| Botas de Ciénaga | +12% de velocidad y menor penalización de fango. |
| Corazón de Escarcha | −15% de enfriamiento del dash. |
| Amuleto de Duna | +20 HP máximo y cura 20 HP al obtenerse. |

## Estructura

```text
ejemplo-juego/
├── src/
│   ├── audio/       # Efectos procedurales ZzFX
│   ├── config/      # Estadísticas, oleadas, reliquias y dificultad
│   ├── entities/    # Jugador, enemigos y jefes
│   ├── images/      # Fondos y sprites
│   ├── music/       # Música de inicio y biomas
│   ├── scenes/      # Pantalla de inicio, carga y arena
│   ├── systems/     # Combate, entrada y oleadas
│   └── ui/          # HUD, pausa y selección de reliquias
└── package.json
```

## Notas

- `node_modules/` y `dist/` no se versionan; se regeneran con `npm install` y `npm run build`.
- Los sonidos de combate se generan en el navegador con un helper compatible con ZzFX, por lo que no requieren archivos de audio adicionales.
