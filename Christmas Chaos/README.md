# Christmas Chaos — La estrella rota
Videojuego arcade navideño original de acción 2D con cinco jefes y ataques por fases. No requiere instalar dependencias. 
## Ejecutar
Abre `dist/index.html` con un navegador moderno o sirve la carpeta `dist` con Live Server en VS Code. Para GitHub Pages, publica el contenido de dist desde la rama elegida. El juego es autónomo.
## Controles
A/D o flechas: mover; espacio: saltar; J: disparar (mantener); K/Shift: dash; L: especial; S/flecha abajo: agacharse; Esc: pausa. También admite mando y controles táctiles.
## Estructura
- dist/index.html: pantallas y controles
- dist/style.css: estilo, menús y adaptación a pantallas
- dist/game.js: motor Canvas 2D, físicas, ataques, audio Web Audio, renderizado y puntuaciones
- dist/assets/: ilustraciones originales generadas para este proyecto
## Créditos
Ilustraciones originales generadas con IA; código, diseño y música procedural creados para el proyecto. Inspiración general: animación teatral antigua y juegos arcade. No contiene archivos de otros videojuegos.
## Datos
La clasificación y ajustes se guardan mediante localStorage, exclusivamente en el navegador. No hay servidor de puntuación compartida.
El prólogo avanza solo o con Espacio. Esc lo salta. En el Taller de estrellas, pulsa Espacio sobre el oro tres veces de cinco. Usa I para el rayo polar una vez por combate. Continuar retoma el acto guardado en el mismo navegador.
