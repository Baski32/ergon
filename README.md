# Ergon

> *ἔργον* (érgon): «la obra», lo que uno construye con su trabajo.

**Ergon** es mi app personal de hábitos y metas, con estética de la antigua Grecia y Roma. La estoy programando yo mismo, paso a paso, mientras aprendo desarrollo web.

🔗 **Pruébala:** https://baski32.github.io/ergon/

## Qué hace

- **Hábitos** diarios, de días concretos (por ejemplo, L-X-V), de unas veces por semana (por ejemplo, 3 veces, con la racha en semanas) o por cantidad (por ejemplo, al menos 10.000 pasos o como mucho 300 minutos), con rachas que respetan los días de descanso y la llama de Prometeo.
- **Iconos clásicos** en SVG para cada hábito (corona de olivo, pergamino, ánfora, lira, búho, rama de olivo, luna, dracma, pluma y tintero, columna). Se eligen solos por el nombre del hábito y se pueden cambiar a mano.
- **Crear hábitos y metas** con una ventana sencilla: el nombre, cómo se cumple (marcarlo, con una cantidad o templanza), cada cuánto y, en las metas, sus pasos. El icono se elige solo por el nombre.
- **Prometheus**, el laboratorio: la única pestaña futurista (oscura, con luz de holograma y el fuego de Prometeo). Enseña las estadísticas: cómo va el día en un anillo, días perfectos y constancia de los últimos 30 días comparados con los 30 anteriores, la mejor racha viva, el peso, el sueño y los entrenos de la semana, la constancia semana a semana, la semana tipo (qué días cuestan más), la línea del peso, las horas de sueño de cada noche, los últimos entrenos, el progreso de cada ejercicio del gimnasio y cada disciplina con su racha y su récord. Cada gráfica enseña su dato al tocarla y tiene sus datos también en una tabla.
- **Sueño**: llega solo, sin apuntarlo a mano, desde la app **Salud** del iPhone con un atajo (el rato en cama que apunta el iPhone o lo dormido de verdad que mide un reloj). Sale por la mañana en Hoy y en Prometheus, con las horas calculadas aunque pase la medianoche, y una noche mal medida se puede borrar.
- **Entrenos**: día, tipo (gimnasio, correr, caminar…), minutos, intensidad del 1 al 10 y una nota. En los de gimnasio, cada ejercicio con sus series (repeticiones × kilos), con sugerencias de los ejercicios ya usados y «Copiar el último entreno». Pueden marcar a la vez el hábito del deporte, y al marcar ese hábito en Hoy, Ergon pregunta si apuntar el entreno.
- **Resumen para Claude**: en Archivo, un botón copia mis datos en texto (hábitos con sus cifras, metas, peso, sueño, entrenos y progreso en el gimnasio) para pegarlos en un chat con Claude y pedirle consejo. Se puede ver antes de copiarlo.
- **Perfil** opcional (nombre, edad, altura y peso con su historial).
- **Corregir los 7 días anteriores**: con las flechas de encima de la lista (o tocando un día de la semana) se marca lo que se olvidó o se corrige lo que se marcó mal, y la racha, la semana y el mosaico se recalculan.
- **Editar hábitos** sin perder la racha: las reglas antiguas se guardan con fecha y los días pasados se siguen juzgando con ellas.
- **Constancia** de los últimos 30 días de cada hábito y **comodín** opcional: un día libre por semana que no rompe la racha.
- **Templanza**: hábitos para dejar algo. Cuentan los días sin hacerlo, con la mejor racha y el total, para que una recaída no borre lo conseguido.
- **Semana** con el símbolo y el color del dios de cada día (☽ ♂ ☿ ♃ ♀ ♄ ☉).
- **Mosaico del mes** sobre pergamino: cada día es una tesela que se colorea según los hábitos cumplidos, y en oro los días perfectos.
- **Metas** divididas en pasos, con barra de progreso, vinculadas a un hábito y editables.
- **Laureles**: las metas cumplidas reciben su corona de laurel y la fecha de la victoria.
- **Cita del día** de filósofos clásicos (Marco Aurelio, Séneca, Epicteto, Aristóteles…), con la obra de la que procede.
- **Copia de seguridad** para descargar y restaurar los datos, con aviso si hace una semana o más de la última.
- **Empezar de cero**: borrar todos los datos (antes ofrece la copia), también de la nube y de los demás dispositivos, sin perder la cuenta ni los ajustes.
- **Cuenta y sincronización** (opcional): al entrar con email y contraseña, los datos se guardan también en la nube y son los mismos en el móvil y en el ordenador. Sin conexión, los cambios esperan y se suben al volver.
- **Recordatorios** en el móvil aunque la app esté cerrada: uno fijo para los hábitos sin marcar (solo si queda alguno) y los que quieras crear, cada uno con su texto, su hora y sus días.
- **Pestañas** con navegación inferior pensada para el móvil y barra lateral en el ordenador.
- **Avisos propios** con el estilo de la app, en lugar de los del navegador.
- **Instalable en el móvil** como una app (PWA) y funciona sin conexión.

Sin cuenta, los datos se guardan solo en el navegador de cada dispositivo. Con cuenta, también en la nube, donde cada usuario solo puede ver los suyos.

## Tecnología

- HTML, CSS y JavaScript, sin librerías.
- `localStorage` para guardar los datos.
- [Supabase](https://supabase.com) para la cuenta y la nube, con `fetch` y sin librerías: base de datos Postgres con seguridad por filas (RLS).
- Recordatorios con Web Push (claves VAPID): una *Edge Function* de Supabase en Deno decide y envía los avisos, y `pg_cron` la llama cada 5 minutos. El SQL y la función están en la carpeta `supabase/`.
- El sueño de la app Salud llega con un atajo de la app Atajos del iPhone (Ergon, como web, no puede leer Salud): lo recibe otra *Edge Function*, `salud`, con un código propio del que solo se guarda la huella (SHA-256), y lo guarda en la tabla de los datos como cualquier otro cambio.
- Dibujos en SVG (laurel, llama, iconos) y animaciones con CSS.
- Gráficas hechas a mano, sin librerías: columnas y barras con HTML y CSS, y la línea del peso con un SVG que se estira (`preserveAspectRatio="none"` y `vector-effect: non-scaling-stroke`).
- Ventanas con el elemento `<dialog>` y avisos con promesas (`async` / `await`).
- PWA: `manifest.json` y un *service worker* para instalarla y usarla sin conexión.
- Publicada con GitHub Pages.
- Fuentes: Cinzel y EB Garamond; en Prometheus, las del sistema.

## Hoja de ruta

- [x] Tracker de hábitos
- [x] Metas
- [x] Publicación en internet y pestañas
- [x] Instalable en el móvil (PWA)
- [x] Tipos de hábito: días concretos, cantidad y templanza
- [x] Tipos de hábito: X veces por semana
- [x] Iconos clásicos para cada hábito
- [x] Editar hábitos y metas
- [x] Constancia de 30 días, comodín semanal y aviso de copia
- [x] Conversación con Méntor para crear hábitos (sin IA)
- [x] Crear metas con Méntor y avisos propios
- [x] Bienvenida y perfil
- [x] Rituales de mañana y noche y revisión semanal
- [x] Diseño de escritorio
- [x] Sincronización entre dispositivos
- [x] Recordatorios en el móvil
- [x] Hablar con Méntor (Μέντωρ) con la IA de Claude
- [x] Méntor conoce mis hábitos, rachas y metas
- [x] Prometheus (Προμηθεύς): el laboratorio de estadísticas
- [x] Apuntar sueño y entrenos
- [x] Hablar con Prometheus con la IA de Claude
- [x] El sueño desde la app Salud del iPhone
- [x] Fotos y vídeos para los consejeros
- [x] Los especialistas: Heracles, Apolo y Deméter
- [x] Atenea y Pluto, con la búsqueda en internet
- [x] Empezar de cero (borrar todos los datos)
- [x] Corregir los 7 días anteriores
- [x] Simplificar: fuera los consejeros de IA, la intención, el diario y la revisión (ahora los escribo en papel); resumen para Claude
- [x] Recordatorios personalizables
- [x] El sueño ya no se apunta a mano
- [ ] El sueño y los entrenos desde el reloj

## Sobre el proyecto

Ergon nace de un objetivo personal: construir buenos hábitos y tener rumbo, y aprender a programar construyendo la herramienta que me ayuda a conseguirlo.
