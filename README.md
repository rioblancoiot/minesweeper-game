# 💣 Minesweeper - Buscaminas Clásico

Un juego completo de Minesweeper (Buscaminas) implementado con HTML, CSS y JavaScript moderno (ES6+). Diseñado para ser desplegado en Vercel y completamente accesible.

## 🎮 Características

### Niveles de Dificultad
- **Principiante**: 9×9 con 10 minas
- **Intermedio**: 16×16 con 40 minas  
- **Experto**: 16×30 con 99 minas

### Funcionalidades Principales
- ✅ Tablero configurable con 3 dificultades
- ✅ Sistema de descubrimiento de celdas con números indicando minas adyacentes
- ✅ Mecanismo de bandera (click derecho / tecla F) para marcar minas sospechosas
- ✅ Contador de tiempo (formato MM:SS) y contador de minas restantes
- ✅ Cara sonriente 😊 que reinicia el juego al hacer clic
- ✅ Detección de victoria 🎉 y derrota 💀 con modales animados
- ✅ Primera jugada segura (nunca hay mina en el primer clic)
- ✅ Revelado automático de celdas vacías adyacentes (flood fill)

### Accesibilidad (a11y)
- ✅ Navegación completa por teclado (flechas, Enter, Espacio, F)
- ✅ ARIA labels y roles semánticos
- ✅ Soporte para lectores de pantalla
- ✅ Modo alto contraste
- ✅ Preferencia de movimiento reducido
- ✅ Focus visible en todos los elementos interactivos

### Diseño y UX
- ✅ Totalmente responsivo (móvil, tablet, desktop)
- ✅ Animaciones suaves (rebote, pulso, shake)
- ✅ Tema oscuro/claro automático (prefers-color-scheme)
- ✅ Gradiente animado en el fondo
- ✅ Colores distintivos para cada número (1-8)

### Técnico
- ✅ JavaScript ES6+ con módulos (ES Modules)
- ✅ Arquitectura orientada a objetos (clase `MinesweeperGame`)
- ✅ Código limpio, modular y mantenible
- ✅ Sin dependencias externas
- ✅ Preparado para despliegue en Vercel
- ✅ `package.json` con scripts de desarrollo

## 🚀 Despliegue en Vercel

### Opción 1: Vercel CLI
```bash
# Instalar Vercel CLI
npm i -g vercel

# Desplegar
cd minesweeper-game
vercel
```

### Opción 2: GitHub + Vercel Dashboard
1. Sube este repositorio a GitHub
2. Ve a [vercel.com](https://vercel.com) e importa el repositorio
3. Vercel detecta automáticamente que es un sitio estático
4. ¡Despliega! No se necesita configuración adicional

### Opción 3: `vercel.json` (incluido)
El archivo `vercel.json` ya está configurado para servir archivos estáticos correctamente.

## 🛠 Desarrollo Local

```bash
# Clonar e instalar dependencias de desarrollo
cd minesweeper-game
npm install

# Servidor de desarrollo (puerto 4173)
npm run preview

# Linting
npm run lint

# Formateo de código
npm run format
```

## 📁 Estructura del Proyecto

```
minesweeper-game/
├── index.html          # HTML principal con estructura semántica
├── style.css           # Estilos completos (responsive, a11y, temas)
├── game.js             # Lógica del juego (ES Module)
├── package.json        # Configuración npm y scripts
├── vercel.json         # Configuración para Vercel
└── README.md           # Este archivo
```

## 🎯 Controles

| Acción | Mouse | Teclado |
|--------|-------|---------|
| Revelar celda | Click izquierdo | Enter / Espacio |
| Poner/Quitar bandera | Click derecho | F / Tecla Menú |
| Navegar | - | Flechas ↑↓←→ |
| Nuevo juego | Click en 😊 | Enter/Espacio en 😊 |

## 🏗 Arquitectura del Código

### Clase Principal: `MinesweeperGame`

```javascript
// Estado del juego
this.difficulty = 'beginner';
this.config = DIFFICULTIES[this.difficulty];
this.board = [];           // Matriz de celdas
this.gameState = 'playing';
this.timer = 0;
this.minesRemaining = 10;
this.firstClick = true;

// Métodos principales
newGame()           // Inicializa tablero y UI
placeMines(exclude) // Coloca minas evitando primer clic
revealCell(r, c)    // Flood fill recursivo
checkWin()          // Detecta victoria
gameOver() / gameWon() // Maneja fin de partida
```

### Estado de Celdas
```javascript
const CELL_STATES = {
    HIDDEN: 'hidden',     // Oculta
    REVEALED: 'revealed', // Revelada
    FLAGGED: 'flagged'    // Con bandera
};
```

## 🌐 Compatibilidad

| Navegador | Versión Mínima |
|-----------|----------------|
| Chrome    | 61+            |
| Firefox   | 60+            |
| Safari    | 11+            |
| Edge      | 79+            |

Requiere soporte para:
- ES Modules (`<script type="module">`)
- CSS Custom Properties
- CSS Grid
- `classList`, `dataset`, `fetch`

## 📝 Licencia

MIT License - Libre para uso personal y comercial.

## 🤝 Contribuciones

¡PRs bienvenidos! Algunas ideas:
- [ ] Modo "bandera segura" (click medio o Shift+click)
- [ ] Mejor puntuación localStorage
- [ ] Temas personalizables
- [ ] Estadísticas de partidas
- [ ] Modo "sin adivinight/Día toggle manual

---

**Hecho con ❤️ usando HTML, CSS y JavaScript vanilla**