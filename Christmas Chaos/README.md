# Christmas Chaos 4.1 · La estrella rota

**Francisco Martínez Berzal**  
1.º DAM · Lenguajes de Marcas y Sistemas de Gestión de Información

Ginger tiene una noche para reunir los cinco trozos de la estrella que guiaba el trineo. Cada guardián tiene tres formas y deja pistas antes de atacar.

## Actualización de Ginger

La tira de doce poses de Ginger-Carrera.zip se utiliza para la carrera normal, la carrera con disparo y el mapa. El arranque y el dash utilizan poses de la hoja de ocho fotogramas del mismo ZIP. La cadencia se ha adaptado al desplazamiento en el juego. El resto de acciones aprovecha las poses dibujadas que ya había en las hojas de salto, disparo y referencia. Algunas acciones, como el paso agachado, animan una pose con CSS. El GIF se ha usado como guía de movimiento.

## Cómo ejecutarlo

Extrae todo el ZIP y abre `index.html` con un navegador moderno. Mantén juntos los archivos y carpetas. El juego incluye los recursos y funciona sin conexión. Para editarlo, abre la carpeta completa en Visual Studio Code. También admite Live Server.

La página `galeria.html` permite revisar la referencia de Ginger, sus 22 estados y las poses utilizadas por cada uno. Se abre desde Animaciones en la portada del ZIP.

## Cómo se juega

1. Empieza por el tutorial. Sigue cada indicación hasta realizar un parry y lanzar el especial.
2. En Nueva aventura derrota a los cinco jefes en orden. Al ganar un acto se guarda el siguiente. Los duelos y retos opcionales se eligen en Mapa de duelos. Pulsa una ubicación y después Jugar.
3. Observa los avisos. Salta las amenazas bajas, agáchate bajo las altas y sal de las columnas antes del impacto. Si aparece una mira espera a que se fije y cambia de posición. El dash permite desplazarse rápidamente y sigue siendo vulnerable.
4. Si pierdes todas las vidas termina el intento. La barra de derrota muestra el progreso. Reintenta con R. Al ganar puedes guardar tu apodo en el navegador. La nota S requiere cero golpes, A uno, B dos o tres y C más de tres.

| Acción | Teclado | Mando estándar |
|---|---|---|
| Moverse | A y D o flechas | Stick o cruceta |
| Saltar | Espacio o W | A |
| Parry | Pulsa salto otra vez en el aire junto al caramelo rosa | A otra vez |
| Agacharse | S o ↓ | Abajo |
| Apuntar arriba o en diagonal | ↑ sola o con una dirección | Arriba o diagonal |
| Fijar la mira a la derecha | U | RT |
| Disparar | Mantén J | X |
| Dash | K o Mayús | B |
| Cambiar arma | I | RB |
| Elegir especial | O | LB |
| Usar especial con la barra llena | L | Y |
| Pausar | Esc | Start |

Los controles táctiles aparecen en dispositivos de puntero grueso. En móvil conviene usar orientación horizontal. En el trineo, sube y baja con ↑ y ↓. En Ajustes puedes cambiar música y efectos, reducir el movimiento y activar el contador de FPS.

## Equipo y retos

| Equipo | Obtención | Ventaja |
|---|---|---|
| Menta | Inicial | Disparo rápido de largo alcance |
| Canela | Recoge 7 de las 10 estrellas de la fábrica | Cinco perdigones de corto alcance |
| Cometa | Cruza los 12 troncos de Los puentes de hielo | Persigue al jefe a cambio de una cadencia menor |
| Azúcar | Inicial | Daña al jefe y despeja proyectiles en vuelo |
| Aurora | Gana el duelo aéreo | Despeja proyectiles y protege durante 3,2 segundos |

Rompe las jaulas de la fábrica con J y toca cada estrella liberada. Salta para disparar a las altas. En los puentes deja que Ginger aterrice y elimina al duende de enfrente antes de saltar. En vuelo cambia de altura en cuanto se fije la mira. El parry da impulso y carga 47 puntos de energía.

## Dificultad

| Nivel | Vidas | Velocidad | Espera | Daño | Puntos |
|---|---:|---:|---:|---:|---:|
| Fácil | 3 | 1,00 | 1,00 | 1,00 | ×1 |
| Normal | 2 | 1,22 | 0,79 | 0,90 | ×1,3 |
| Pesadilla | 2 | 1,35 | 0,68 | 0,80 | ×1,7 |

La espera se aplica al temporizador entre secuencias. Una secuencia pendiente se termina antes de iniciar la siguiente. En Pesadilla se combinan columnas y barridos y aparece Medianoche al vaciar la primera barra del jefe. La fábrica y el tutorial conservan tres vidas.

El guardado usa localStorage. Cuando el navegador permite acceder al mismo almacenamiento de la versión 3, Clásica pasa a Fácil y Caótica a Normal. Los récords de Tranquila se identifican como históricos y las partidas de esa modalidad continúan en Fácil. Cambiar de navegador, dirección o archivo local puede separar las partidas. Los dos formatos de entrega pueden guardar progresos independientes.

## Organización y CSS

- `index.html` contiene las pantallas, los botones, el escenario y los marcadores.
- `style.css` organiza la portada, los paneles y la adaptación de pantalla mediante Grid y Flexbox.
- `ginger.css` asigna a cada estado una hoja WebP y una animación por pasos.
- `stage.css` controla el telón, los planos del escenario, la nieve, el mapa, el HUD, los impactos, las secuencias de jefes y el epílogo. Las animaciones de Ginger se completan con movimientos CSS y efectos de disparo.
- `js/game.js` resuelve la entrada, las colisiones, el audio Web Audio, los ataques y la puntuación. Divide los intervalos largos en pasos de hasta 1/120 s.
- `js/view.js` sincroniza los nodos HTML con la partida. CSS reproduce las animaciones y las transiciones.
- `js/extra.js` gestiona el mapa, los logros, los desbloqueos y las pruebas opcionales.
- `js/start.js` precarga los recursos. La carpeta `assets` contiene los WebP.

## Uso de IA

Francisco Martínez Berzal aportó el proyecto base, las imágenes de partida, los requisitos, las ideas de combate y las indicaciones de revisión. ChatGPT con Codex realizó la implementación de esta edición. Generó la referencia y nuevas ilustraciones con IA, programó poses vectoriales de Ginger para la versión 4.0 y preparó hojas WebP. En la edición 4.1 las sustituyó por los dibujos de la versión 3, la referencia ilustrada y los recursos de carrera que aportó Francisco. Adaptó las imágenes originales, trasladó la presentación a HTML y CSS, escribió y modificó JavaScript, compuso motivos musicales sintetizados y preparó este README y las pruebas. Las secuencias de ataque combinan dibujos reutilizados, cambios de fotograma y transformaciones CSS. Las formas avanzadas usan ilustraciones nuevas animadas por CSS. Los efectos de sonido se sintetizan en el navegador. La inspiración es el cine de animación clásico y los juegos de duelos. No se incluyen recursos de Cuphead.

## Verificación y límites

Las pruebas son opcionales. Con Node.js disponible, ejecuta `node pruebas/probar.cjs` desde la carpeta del proyecto. No se necesitan paquetes adicionales. El simulador sustituye el navegador por objetos de prueba y usa entradas sintéticas.

- Se encontró una ruta sin recibir daño para cada una de 215 combinaciones aisladas de jefe, fase, ataque y dificultad. Las pruebas parten de posiciones definidas. No cubren todas las posibles entradas a cada ataque.
- Se completaron los 15 duelos con Canela y Aurora habilitadas, permitiendo varios intentos. También se completaron el tutorial, la fábrica, los puentes y las tres dificultades de vuelo.
- Se comprobaron la pausa, la vulnerabilidad del dash, la diferencia de alcance, el avance de campaña y el acceso al epílogo.
- Queda pendiente comprobar en un navegador real el aspecto final, los FPS, la sincronización sonora y los controles en hardware físico. El contador de Ajustes permite medir los FPS durante la partida.

## Fases y mensajes de commit

| Fase | Cómo probarla | Mensaje |
|---|---|---|
| 1 | Abre la galería y juega el duelo de la aldea | `feat: anima a Ginger y al Barón en HTML y CSS` |
| 2 | Agota la primera barra en Pesadilla | `feat: transforma los cinco jefes y añade Pesadilla y Medianoche` |
| 3 | Completa el tutorial y entra en los dos retos del mapa | `feat: incorpora mapa, parry, tutorial, plataformas y trineo` |
| 4 | Activa el contador de FPS, juega en modo reducido y ejecuta las pruebas opcionales | `docs: documenta la entrega y añade pruebas reproducibles` |
