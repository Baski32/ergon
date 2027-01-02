// ==========================================================================
// ERGON — script.js
// Toda la lógica de la app. Los datos se guardan en este dispositivo y, con
// la cuenta abierta, también en la nube (Supabase, bloques 16 a 18 y 24).
//
// ÍNDICE
//  1. Datos guardados
//  2. Cita del día
//  3. Hábitos · Reglas, rachas y resumen del día
//  4. Hábitos · Iconos
//  5. Hábitos · Lista de hoy
//  6. Hábitos · Ventana del hábito
//  7. Avisos y piezas comunes
//  8. Hoy · Sueño de anoche
//  9. Semana
// 10. Constancia
// 11. Mosaico del mes
// 12. Metas · Tarjetas
// 13. Metas · Ventana de la meta
// 14. Perfil
// 15. Copia de seguridad y empezar de cero
// 16. Nube · Cuenta
// 17. Nube · Sincronizar
// 18. Recordatorios
// 19. Resumen para Claude
// 20. Prometheus · Estadísticas
// 21. Prometheus · El laboratorio
// 22. Prometheus · Apuntar el sueño
// 23. Prometheus · Apuntar los entrenos
// 24. Reloj · Suunto a través de Intervals.icu
// 25. Barra superior y navegación
// 26. App instalable (service worker)
// 27. Inicio
// ==========================================================================

// ==========================================================================
// 1. DATOS GUARDADOS
// Lo que Ergon guarda en el navegador (localStorage) y las funciones que lo
// guardan. Cada dispositivo (PC, iPhone) tiene sus propios datos; si se ha
// entrado en la cuenta, cada cambio se apunta también para subirlo a la
// nube (apuntarCambio, bloque 17).
// ==========================================================================

// Fecha de hoy como texto, p. ej. "2026-10-12". Es la clave de cada día.
const hoy = new Date().toLocaleDateString("en-CA");

// Registro de todos los días: { "2026-10-12": { idDelHábito: true o cantidad } }
const registro = JSON.parse(localStorage.getItem("ergon-registro")) || {};

// Lo apuntado hoy (el trozo del registro que corresponde a hoy).
const habitosHoy = registro[hoy] || {};

// Lista de hábitos: { id, nombre, icono, frecuencia, dias, vecesSemana,
// medida, objetivo, unidad, limite, inicio, comodin, cambios }
const habitos = JSON.parse(localStorage.getItem("ergon-habitos")) || [];

// Lista de metas: { titulo, area, habito, pasos: [{ texto, completado }],
// victoria (el día en que se cumplió) }
const metas = JSON.parse(localStorage.getItem("ergon-metas")) || [];

// Perfil: { nombre, nacimiento, altura, pesos: [{ fecha, kilos }] }. Todo es
// opcional: lo que no se ha rellenado, no está.
const perfil = JSON.parse(localStorage.getItem("ergon-perfil")) || {};

// Rituales de cada día (ya no se usan: se conservan, como todo lo de abajo
// que ya no se usa, para no perder nada; van en la copia y en la nube):
// { "2026-10-16": { intencion, examen, sueno } }. intencion y examen: la
// intención del día y el diario de la noche; sueno: "no" si se pulsó
// «Hoy no» en la antigua tarjeta del sueño.
const rituales = JSON.parse(localStorage.getItem("ergon-rituales")) || {};

// Revisiones de cada semana, por el lunes de esa semana (ya no se hacen:
// se conservan): { "2026-10-12": { fecha, cumplido, bien, costado,
// proposito, perfectos, vividos } }
const revisiones = JSON.parse(localStorage.getItem("ergon-revisiones")) || {};

// Recordatorios (bloque 18), los mismos en todos los dispositivos de la
// cuenta: { manana: { activo, hora }, habitos, noche, domingo, zona }. Vacío
// hasta que se activan o se cambian por primera vez.
const recordatorios =
  JSON.parse(localStorage.getItem("ergon-recordatorios")) || {};

// Conversaciones con los consejeros de IA, por su id (ya no están en la
// app: se conservan): { "c1760700000000": { id, consejero, creada,
// actualizada, titulo, mensajes: [{ de: "yo" o "consejero", texto, hora }] } }
const conversaciones =
  JSON.parse(localStorage.getItem("ergon-conversaciones")) || {};

// Ajustes de los consejeros de IA (ya no se usan: se conservan)
const ajustesConsejeros =
  JSON.parse(localStorage.getItem("ergon-consejeros")) || {};

// El sueño de cada noche, por el día en que me levanté (bloque 22). Llega
// solo, del reloj (bloque 24): { "2027-01-10": { fuente: "reloj", dormido
// (minutos), puntuacion (0 a 100), pulso (medio, durmiendo), pulsoReposo,
// vfc (ms) } }, sin la hora de acostarse ni la de levantarse. Las de antes
// llevan acostarse y levantarse ("23:40", "07:30"): las que llegaron de la
// app Salud, con fuente: "salud" y dormido (o null); las que apunté a mano
// hasta el 1 ene 2027, con calidad: "bien", "regular" o "mal".
const sueno = JSON.parse(localStorage.getItem("ergon-sueno")) || {};

// Los entrenos, por su id (bloque 23):
// { "e1760700000000": { id, fecha, tipo, minutos, intensidad (1 a 10),
//   ejercicios: [{ nombre, series: [{ repeticiones, kilos }] }], nota,
//   habito (el id del hábito que marcó, o "") } }. Los que llegan del
//   reloj (bloque 24; su id empieza por «r») llevan además fuente:
//   "reloj", relojId y reloj: { nombre, duracion (segundos), distancia y
//   desnivel (metros), pulsoMedio, pulsoMax, calorias, carga }, e
//   intensidad null hasta que la pongo yo. Uno apuntado a mano que luego
//   llega del reloj guarda también relojId y reloj.
const entrenos = JSON.parse(localStorage.getItem("ergon-entrenos")) || {};

// Guarda la lista de hábitos.
function guardarHabitos() {
  localStorage.setItem("ergon-habitos", JSON.stringify(habitos));
  apuntarCambio("ergon-habitos");
}

// Guarda lo apuntado un día dentro del registro. id: el hábito que ha
// cambiado (en la nube, cada hábito de cada día va en su propia fila). dia:
// el día que ha cambiado ("2026-11-12"); sin él, hoy.
function guardarRegistro(id, dia) {
  if (!dia) {
    dia = hoy;
  }
  if (dia === hoy) {
    registro[hoy] = habitosHoy;
  }
  localStorage.setItem("ergon-registro", JSON.stringify(registro));
  apuntarCambio("registro:" + dia + ":" + id);
}

// Guarda la lista de metas.
function guardarMetas() {
  localStorage.setItem("ergon-metas", JSON.stringify(metas));
  apuntarCambio("ergon-metas");
}

// Guarda el perfil.
function guardarPerfil() {
  localStorage.setItem("ergon-perfil", JSON.stringify(perfil));
  apuntarCambio("ergon-perfil");
}

// Guarda los ajustes de los recordatorios.
function guardarRecordatorios() {
  localStorage.setItem("ergon-recordatorios", JSON.stringify(recordatorios));
  apuntarCambio("ergon-recordatorios");
}

// Guarda el sueño. dia: la noche que ha cambiado (o se ha borrado).
function guardarSueno(dia) {
  localStorage.setItem("ergon-sueno", JSON.stringify(sueno));
  apuntarCambio("sueno:" + dia);
}

// Guarda los entrenos. id: el que ha cambiado (o se ha borrado).
function guardarEntreno(id) {
  localStorage.setItem("ergon-entrenos", JSON.stringify(entrenos));
  apuntarCambio("entreno:" + id);
}

// ==========================================================================
// 2. CITA DEL DÍA
// Una cita clásica distinta cada día, sacada de citas.json.
// ==========================================================================

// Días que han pasado desde el 1 de enero de 2026. Sirve para elegir la cita.
function numeroDelDia() {
  const inicio = new Date(2026, 0, 1);
  const ahora = new Date();
  const hoyMedianoche = new Date(
    ahora.getFullYear(),
    ahora.getMonth(),
    ahora.getDate(),
  );
  return Math.round((hoyMedianoche - inicio) / 86400000);
}

// Lee citas.json y muestra la cita de hoy. Si falla, muestra una de reserva.
async function mostrarCitaDelDia() {
  const texto = document.getElementById("cita-texto");
  const autor = document.getElementById("cita-autor");

  try {
    const respuesta = await fetch("citas.json");
    const citas = await respuesta.json();

    const cita = citas[numeroDelDia() % citas.length];
    texto.textContent = "«" + cita.texto + "»";
    autor.textContent = "— " + cita.autor + ", " + cita.obra;
  } catch (error) {
    texto.textContent = "«Conócete a ti mismo.»";
    autor.textContent = "— Inscripción del templo de Apolo en Delfos";
  }
}

// ==========================================================================
// 3. HÁBITOS · REGLAS, RACHAS Y RESUMEN DEL DÍA
// Las preguntas que el resto de la app hace sobre los hábitos.
// Cada hábito tiene una frecuencia (cuándo toca: todos los días, días
// concretos o unas veces por semana) y una medida (cómo se cumple).
// Si se edita, sus reglas antiguas se guardan con fecha («cambios»), y los
// días pasados se siguen juzgando con las reglas que tenían. Y se puede
// poner en pausa («pausas»): esos días no tocan.
// ==========================================================================

// Letra de cada día en el orden de getDay(): 0 = domingo, 1 = lunes…
const letrasDias = ["D", "L", "M", "X", "J", "V", "S"];

// Día en que empezó un hábito, como texto "2026-10-12". Los nuevos lo guardan
// en «inicio». Los antiguos no lo tienen: se saca de su id, que lleva dentro
// el momento en que se crearon ("h" + Date.now()).
function inicioDe(habito) {
  if (habito.inicio) {
    return habito.inicio;
  }
  const creado = new Date(Number(habito.id.slice(1)));
  if (isNaN(creado)) {
    return "";
  }
  return creado.toLocaleDateString("en-CA");
}

// Las reglas de un hábito: lo que decide qué días toca y cuándo se cumple.
// Al editarlo, son lo que se guarda para no cambiar el pasado. Los que no
// tiene se rellenan con su valor de siempre (p. ej. "diario"), así dos
// versiones se pueden comparar.
function reglasDe(habito) {
  return {
    frecuencia: habito.frecuencia || "diario",
    dias: habito.dias || [],
    vecesSemana: habito.vecesSemana || 0,
    objetivo: habito.objetivo || 0,
    limite: habito.limite || "minimo",
    comodin: habito.comodin === true,
  };
}

// El hábito tal como era un día ("2026-10-12"). «cambios» guarda, de la más
// antigua a la más nueva, las reglas que tuvo antes de cada edición, cada
// una con el último día en que valió («hasta»). Si ese día es de antes de
// una edición, se usan las reglas de entonces; si no, las de ahora.
function reglasEn(habito, clave) {
  if (!habito.cambios) {
    return habito;
  }

  const cambio = habito.cambios.find(function (c) {
    return clave <= c.hasta;
  });
  if (cambio) {
    // Object.assign copia el hábito en un objeto nuevo ({}) y le pone encima
    // las reglas de entonces. El hábito de verdad no se toca.
    return Object.assign({}, habito, cambio);
  }
  return habito;
}

// ---------- Pausas ----------
// Un hábito se puede poner en pausa (unas vacaciones, una lesión o uno que
// ya no haces): «pausas» guarda cada una con su primer día («desde») y el
// último («hasta»; sin él, dura hasta que se reanude). Los días en pausa no
// tocan: el hábito no sale en Hoy, la racha ni suma ni se rompe y no
// cuentan en la constancia. Nada se borra.

// La pausa que cubre un día ("2027-01-05"), o undefined si ese día no
// estaba en pausa.
function pausaEn(habito, clave) {
  return (habito.pausas || []).find(function (pausa) {
    return pausa.desde <= clave && (!pausa.hasta || clave <= pausa.hasta);
  });
}

// La pausa de ahora o la que está por venir (solo puede haber una), o
// undefined. Las que ya terminaron no cuentan.
function pausaPendiente(habito) {
  return (habito.pausas || []).find(function (pausa) {
    return !pausa.hasta || pausa.hasta >= hoy;
  });
}

// ¿Hay algún día en pausa en la semana que empieza ese lunes? En los de
// «unas veces por semana», una semana así no rompe la racha (y, si se llega
// a las veces, suma igual).
function semanaConPausa(habito, lunes) {
  const dia = new Date(lunes);
  for (let i = 0; i < 7; i++) {
    if (pausaEn(habito, dia.toLocaleDateString("en-CA"))) {
      return true;
    }
    dia.setDate(dia.getDate() + 1);
  }
  return false;
}

// Un día con su mes y sin el año: "2027-01-12" → «12 de enero».
function diaYMes(clave) {
  return new Date(clave + "T00:00").toLocaleDateString("es-ES", {
    day: "numeric",
    month: "long",
  });
}

// Hasta cuándo dura una pausa: «hasta el 12 de enero» o, si no tiene fin,
// «hasta que lo reanudes».
function hastaCuando(pausa) {
  if (pausa.hasta) {
    return "hasta el " + diaYMes(pausa.hasta);
  }
  return "hasta que lo reanudes";
}

// ¿Toca este hábito en esta fecha? Antes de su inicio o en pausa, nunca.
// Después, los diarios (y los antiguos, sin frecuencia) tocan siempre; los
// de días concretos, solo sus días.
function tocaEn(habito, fecha) {
  const clave = fecha.toLocaleDateString("en-CA");
  if (clave < inicioDe(habito) || pausaEn(habito, clave)) {
    return false;
  }

  if (habito.frecuencia === "dias") {
    return habito.dias.includes(fecha.getDay());
  }
  return true;
}

// ¿Está cumplido ese día? Los de cantidad, si llegan al objetivo (o, si es
// un máximo, si se apuntó un número y no se pasa); los de templanza, si no
// hubo recaída; los de casilla, si están marcados.
function estaCumplido(habito, habitosDia) {
  const valor = habitosDia[habito.id];

  if (habito.medida === "cantidad") {
    if (habito.limite === "maximo") {
      return valor !== undefined && valor <= habito.objetivo;
    }
    return valor >= habito.objetivo;
  }

  if (habito.medida === "abstencion") {
    return valor !== "recaida";
  }

  return valor === true;
}

// ¿Hoy ya no tiene remedio? En los de «unas veces por semana», si ya no da
// tiempo a llegar esta semana; en templanza, si hubo recaída; en los de
// «como mucho», si el número apuntado hoy pasa del máximo. En pausa, nunca
// (ni, en los semanales, en una semana con algún día en pausa).
function hoyYaFallado(habito) {
  const valor = habitosHoy[habito.id];

  if (pausaEn(habito, hoy)) {
    return false;
  }

  if (habito.frecuencia === "semanal") {
    const ahora = new Date();
    if (semanaConPausa(habito, lunesDe(ahora))) {
      return false;
    }
    const hechas = vecesEnSemana(habito, ahora);
    // Días que quedan hasta el domingo, hoy incluido (si hoy ya está hecho, no)
    let quedan = 7 - ((ahora.getDay() + 6) % 7);
    if (estaCumplido(habito, habitosHoy)) {
      quedan--;
    }
    return hechas + quedan < habito.vecesSemana;
  }
  if (habito.medida === "abstencion") {
    return valor === "recaida";
  }
  if (habito.medida === "cantidad" && habito.limite === "maximo") {
    return valor > habito.objetivo;
  }
  return false;
}

// Lunes (a las 00:00) de la semana de una fecha.
function lunesDe(fecha) {
  const lunes = new Date(
    fecha.getFullYear(),
    fecha.getMonth(),
    fecha.getDate(),
  );
  lunes.setDate(lunes.getDate() - ((lunes.getDay() + 6) % 7));
  return lunes;
}

// Cuántas veces se cumplió un hábito en la semana (de lunes a domingo) de una
// fecha.
function vecesEnSemana(habito, fecha) {
  const dia = lunesDe(fecha);
  let veces = 0;

  for (let i = 0; i < 7; i++) {
    const clave = dia.toLocaleDateString("en-CA");
    const habitosDia = registro[clave] || {};
    if (estaCumplido(reglasEn(habito, clave), habitosDia)) {
      veces++;
    }
    dia.setDate(dia.getDate() + 1);
  }

  return veces;
}

// ¿Se llegó a las veces de la semana que empieza ese lunes? Se comparan con
// las veces que tocaban esa semana (las que tenía el hábito su domingo).
function semanaCumplida(habito, lunes) {
  const domingo = new Date(lunes);
  domingo.setDate(domingo.getDate() + 6);
  const reglas = reglasEn(habito, domingo.toLocaleDateString("en-CA"));
  return vecesEnSemana(habito, lunes) >= reglas.vecesSemana;
}

// Racha de los hábitos de «unas veces por semana»: semanas seguidas llegando
// a las veces que tocan. La semana actual suma si ya se ha llegado; si no,
// aún hay tiempo (salvo que ya no dé tiempo: entonces la racha cae a 0).
// Una semana con algún día en pausa en la que no se llegó ni suma ni rompe.
function calcularRachaSemanas(habito) {
  let racha = 0;
  const lunes = lunesDe(new Date());
  const inicio = inicioDe(habito);

  if (semanaCumplida(habito, lunes)) {
    racha++;
  } else if (hoyYaFallado(habito)) {
    return 0;
  }

  // Semanas anteriores, hacia atrás, hasta la primera que no llegó
  for (let vueltas = 0; vueltas < 520; vueltas++) {
    lunes.setDate(lunes.getDate() - 7);
    const domingo = new Date(lunes);
    domingo.setDate(domingo.getDate() + 6);

    // Semana entera antes de empezar el hábito: ya no hay nada que contar
    if (domingo.toLocaleDateString("en-CA") < inicio) {
      break;
    }

    if (semanaCumplida(habito, lunes)) {
      racha++;
    } else if (!semanaConPausa(habito, lunes)) {
      break;
    }
  }

  return racha;
}

// Racha de un hábito: días seguidos cumpliéndolo, contando hacia atrás desde
// hoy (los días de descanso y los de pausa ni suman ni rompen la racha). Con
// comodín, el
// primer fallo de cada semana tampoco la rompe. En los de «unas veces por
// semana» se cuentan semanas.
function calcularRacha(id) {
  const habito = habitos.find(function (h) {
    return h.id === id;
  });
  if (!habito) {
    return 0;
  }

  if (habito.frecuencia === "semanal") {
    return calcularRachaSemanas(habito);
  }

  let racha = 0;
  const fecha = new Date();
  const inicio = inicioDe(habito);
  // Semanas (el texto de su lunes) en las que ya se ha gastado el comodín
  const comodinesGastados = [];

  // Si hoy aún no está cumplido, se cuenta desde ayer: todavía hay tiempo.
  // Pero si hoy ya no tiene remedio, la racha cae a 0.
  if (!estaCumplido(habito, habitosHoy) && !hoyYaFallado(habito)) {
    fecha.setDate(fecha.getDate() - 1);
  }

  for (let vueltas = 0; vueltas < 3650; vueltas++) {
    const clave = fecha.toLocaleDateString("en-CA");
    const habitosDia = registro[clave] || {};
    // Antes de empezar el hábito ya no hay nada que contar
    if (clave < inicio) {
      break;
    }

    // Los días en pausa se saltan (aunque en templanza no haya recaída)
    if (pausaEn(habito, clave)) {
      fecha.setDate(fecha.getDate() - 1);
      continue;
    }

    // Las reglas que tenía el hábito ese día
    const reglas = reglasEn(habito, clave);

    if (estaCumplido(reglas, habitosDia)) {
      racha++;
    } else if (tocaEn(reglas, fecha)) {
      // Tocaba y no se cumplió. Con comodín, si esa semana aún no se ha
      // gastado, este día ni suma ni rompe; si no, aquí acaba la racha
      const semana = lunesDe(fecha).toLocaleDateString("en-CA");
      if (reglas.comodin && !comodinesGastados.includes(semana)) {
        comodinesGastados.push(semana);
      } else {
        break;
      }
    }

    fecha.setDate(fecha.getDate() - 1);
  }

  return racha;
}

// ¿Se ha gastado ya el comodín de esta semana? Lo gasta el primer día de la
// semana (de lunes a ayer) que tocaba y no se cumplió; hoy, solo si ya no
// tiene remedio.
function comodinGastado(habito) {
  const fecha = lunesDe(new Date());

  while (fecha.toLocaleDateString("en-CA") < hoy) {
    const clave = fecha.toLocaleDateString("en-CA");
    const reglas = reglasEn(habito, clave);
    if (
      reglas.comodin &&
      tocaEn(reglas, fecha) &&
      !estaCumplido(reglas, registro[clave] || {})
    ) {
      return true;
    }
    fecha.setDate(fecha.getDate() + 1);
  }

  return hoyYaFallado(habito);
}

// Mejor racha y total de días cumplidos, desde el inicio del hábito hasta hoy.
// Lo usan los hábitos de templanza: una recaída no borra lo conseguido.
function mejorRachaYTotal(habito) {
  let mejor = 0;
  let seguidos = 0;
  let total = 0;
  const fecha = new Date(inicioDe(habito) + "T00:00");

  while (fecha.toLocaleDateString("en-CA") <= hoy) {
    const clave = fecha.toLocaleDateString("en-CA");
    const habitosDia = registro[clave] || {};
    const reglas = reglasEn(habito, clave);

    if (tocaEn(reglas, fecha)) {
      if (estaCumplido(reglas, habitosDia)) {
        seguidos++;
        total++;
        if (seguidos > mejor) {
          mejor = seguidos;
        }
      } else {
        seguidos = 0;
      }
    }

    fecha.setDate(fecha.getDate() + 1);
  }

  return { mejor: mejor, total: total };
}

// Número de días en texto: "1 día", "5 días".
function textoDias(numero) {
  if (numero === 1) {
    return "1 día";
  }
  return numero + " días";
}

// Convierte la racha en texto: "", "1 día de racha", "5 días de racha" o, en
// semanas, "3 semanas de racha".
function textoRacha(racha, enSemanas) {
  let unidad = "día";
  let unidades = "días";
  if (enSemanas) {
    unidad = "semana";
    unidades = "semanas";
  }

  if (racha === 0) {
    return "";
  } else if (racha === 1) {
    return "1 " + unidad + " de racha";
  } else {
    return racha + " " + unidades + " de racha";
  }
}

// Nombre de un hábito a partir de su id (lo usan las metas).
function nombreHabito(id) {
  const habito = habitos.find(function (h) {
    return h.id === id;
  });
  if (habito) {
    return habito.nombre;
  }
  return "un hábito eliminado";
}

// Cuántos hábitos tocan un día y cuántos se cumplieron.
// Lo usan la semana y el mosaico.
function resumenDelDia(fecha) {
  const clave = fecha.toLocaleDateString("en-CA");
  const habitosDia = registro[clave] || {};
  let tocan = 0;
  let cumplidos = 0;

  habitos.forEach(function (habito) {
    // Las reglas que tenía el hábito ese día
    const reglas = reglasEn(habito, clave);

    // Los de «unas veces por semana» no tienen días fijos: solo cuentan el día
    // que se hacen (así, un día sin hacerlos no estropea el mosaico)
    if (reglas.frecuencia === "semanal") {
      const enPausa = pausaEn(habito, clave);
      if (clave <= hoy && !enPausa && estaCumplido(reglas, habitosDia)) {
        tocan++;
        cumplidos++;
      }
      return;
    }

    if (tocaEn(reglas, fecha)) {
      tocan++;
      // Los días que aún no han llegado no cuentan como cumplidos
      if (clave <= hoy && estaCumplido(reglas, habitosDia)) {
        cumplidos++;
      }
    }
  });

  return { tocan: tocan, cumplidos: cumplidos };
}

// ==========================================================================
// 4. HÁBITOS · ICONOS
// Diez iconos clásicos en SVG (los dibujos están en index.html). Cada hábito
// guarda el suyo en «icono»; si no tiene, se elige solo por su nombre.
// ==========================================================================

// Los iconos: su id (el dibujo es #icono-id), su nombre corto, su nombre con
// artículo y las palabras que lo eligen solas. Las palabras van
// en minúscula y sin tildes, y basta con su principio: «estudi» vale para
// «estudiar» y para «estudio».
// (prettier-ignore: que Prettier no ponga cada palabra en su propia línea)
// prettier-ignore
const iconos = [
  {
    id: "corona",
    corto: "Corona",
    nombre: "la corona de olivo",
    palabras: [
      "correr", "running", "trot", "gimnas", "gym", "entren", "deport",
      "pesas", "flexion", "abdomin", "sentadilla", "nadar", "natacion",
      "futbol", "bici", "ciclis", "ejercic", "camin", "pasos", "andar",
      "yoga", "estir", "boxeo", "crossfit", "calistenia", "muscul", "cardio",
      "pilates", "escalar", "tenis", "padel",
    ],
  },
  {
    id: "pergamino",
    corto: "Pergamino",
    nombre: "el pergamino",
    palabras: [
      "leer", "lectura", "libro", "estudi", "repas", "apunte", "curso",
      "aprend", "idioma", "ingles", "frances", "aleman", "examen",
      "oposicion", "logistic", "clase", "duolingo", "vocabul",
    ],
  },
  {
    id: "anfora",
    corto: "Ánfora",
    nombre: "el ánfora",
    palabras: [
      "agua", "beber", "hidrat", "comer", "comida", "dieta", "fruta",
      "verdura", "cocin", "desayun", "cenar", "proteina", "vitamina",
      "azucar", "dulce", "refresco", "cafe", "alcohol", "cerveza", "vino",
    ],
  },
  {
    id: "lira",
    corto: "Lira",
    nombre: "la lira",
    palabras: [
      "music", "guitarra", "piano", "cantar", "canto", "tocar", "instrument",
      "dibuj", "pint", "arte", "bail", "violin", "componer", "fotograf",
    ],
  },
  {
    id: "buho",
    corto: "Búho",
    nombre: "el búho de Atenea",
    palabras: [
      "medit", "reflexion", "pensar", "filosof", "respir", "mindful",
      "gratitud", "agradec", "rezar", "orar", "silencio", "calma", "estoic",
    ],
  },
  {
    id: "rama",
    corto: "Olivo",
    nombre: "la rama de olivo",
    palabras: [
      "porno", "fumar", "tabaco", "vape", "vapear", "redes", "instagram",
      "tiktok", "twitter", "youtube", "movil", "pantalla", "apuesta",
      "naturaleza", "planta", "jardin",
    ],
  },
  {
    id: "luna",
    corto: "Luna",
    nombre: "la luna",
    palabras: [
      "dorm", "sueno", "acost", "descans", "siesta", "madrug", "despert",
      "levant", "cama", "noche",
    ],
  },
  {
    id: "dracma",
    corto: "Dracma",
    nombre: "la dracma",
    palabras: [
      "ahorr", "dinero", "gast", "invert", "inversion", "bolsa", "finanz",
      "presupuest", "euro", "trading", "cripto",
    ],
  },
  {
    id: "pluma",
    corto: "Pluma",
    nombre: "la pluma y el tintero",
    palabras: [
      "escrib", "diario", "journal", "nota", "carta", "poes", "poema", "blog",
      "redact", "program", "codigo", "novela",
    ],
  },
  {
    id: "columna",
    corto: "Columna",
    nombre: "la columna",
    palabras: [
      "orden", "limpi", "casa", "trabaj", "rutina", "tarea", "organiz",
      "planific",
    ],
  },
];

// Pasa un texto a minúsculas y sin tildes: «Meditación» → «meditacion».
// normalize("NFD") separa cada letra de su tilde y replace borra las tildes.
function sinTildes(texto) {
  return texto.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

// Elige un icono por el nombre del hábito: el primero de la lista que tenga
// una palabra con la que empiece alguna palabra del nombre. Si no hay
// ninguno, la rama de olivo para la templanza y la columna para lo demás.
function sugerirIcono(nombre, medida) {
  // Las palabras del nombre: se corta por todo lo que no sea letra o número
  const palabrasNombre = sinTildes(nombre).split(/[^a-z0-9]+/);

  // some: ¿alguna cumple? Aquí, ¿alguna palabra del icono es el principio
  // de alguna palabra del nombre?
  const encontrado = iconos.find(function (icono) {
    return icono.palabras.some(function (palabra) {
      return palabrasNombre.some(function (palabraNombre) {
        return palabraNombre.startsWith(palabra);
      });
    });
  });

  if (encontrado) {
    return encontrado.id;
  }
  if (medida === "abstencion") {
    return "rama";
  }
  return "columna";
}

// Icono de un hábito: el que se eligió o, si no tiene (los antiguos), el
// que le toca por su nombre.
function iconoDe(habito) {
  return habito.icono || sugerirIcono(habito.nombre, habito.medida);
}

// Crea el dibujo de un icono, listo para meterlo en la página.
function crearIcono(id) {
  const caja = document.createElement("span");
  caja.classList.add("icono");
  caja.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#icono-' +
    id +
    '"></use></svg>';
  return caja;
}

// Rellena «caja» (un fieldset) con los diez iconos para elegir uno. Son
// botones redondos (radio) con el mismo name, así solo se puede marcar uno.
// marcado: el que sale marcado. alElegir (si se pasa): qué hacer al tocar
// uno; se usa «click» y no «change» para que también funcione al tocar el
// que ya estaba marcado.
function crearSelectorIconos(caja, grupo, marcado, alElegir) {
  // Se borran los de la vez anterior (la leyenda se queda)
  caja.querySelectorAll(".icono-opcion").forEach(function (opcion) {
    opcion.remove();
  });

  iconos.forEach(function (icono) {
    const opcion = document.createElement("label");
    opcion.classList.add("icono-opcion");

    const radio = document.createElement("input");
    radio.type = "radio";
    radio.name = grupo;
    radio.value = icono.id;
    radio.checked = icono.id === marcado;

    if (alElegir) {
      radio.addEventListener("click", function () {
        alElegir(icono.id);
      });
    }

    const nombre = document.createElement("span");
    nombre.textContent = icono.corto;

    opcion.append(radio, crearIcono(icono.id), nombre);
    caja.append(opcion);
  });
}

// ==========================================================================
// 5. HÁBITOS · LISTA DE HOY
// Las fichas de la pantalla Hoy. La del deporte, al marcarla, pregunta si
// apuntar el entreno; las de cantidad llevan su barra de progreso. Con las
// flechas de encima (o tocando un día de la semana) se va a uno de los 7
// días anteriores para marcar lo que se olvidó o corregir lo que se marcó
// mal. Los que están en pausa van abajo, en «En pausa». Dejando el dedo
// sobre una ficha, se levanta y se puede mover a otro sitio (al final del
// bloque).
// ==========================================================================

// Id del hábito recién creado (bloque 6): su ficha brilla un momento.
let habitoRecienCreado = null;

// El día que enseña la lista: hoy o, para corregirlo, uno de los 7 días
// anteriores (diasParaCorregir). Al salir de la pantalla Hoy vuelve a ser
// hoy (mostrarPantalla, bloque 25).
let diaVisible = hoy;
const diasParaCorregir = 7;

// El primer día que se puede corregir (hace 7 días), como texto.
function primerDiaCorregible() {
  return fechaMas(new Date(), -diasParaCorregir).toLocaleDateString("en-CA");
}

// Lo apuntado el día que se ve. El de hoy es habitosHoy; el de otro día, su
// trozo del registro (o uno vacío si ese día aún no tiene nada).
function apuntadoVisible() {
  if (diaVisible === hoy) {
    return habitosHoy;
  }
  return registro[diaVisible] || {};
}

// Apunta el valor de un hábito el día que se ve (undefined: lo borra), lo
// guarda y vuelve a dibujarlo todo: al corregir un día pasado cambian la
// racha, la semana, la constancia y el mosaico.
function apuntarHabito(id, valor) {
  let apuntado = habitosHoy;
  if (diaVisible !== hoy) {
    if (!registro[diaVisible]) {
      registro[diaVisible] = {};
    }
    apuntado = registro[diaVisible];
  }

  if (valor === undefined) {
    delete apuntado[id];
  } else {
    apuntado[id] = valor;
  }
  guardarRegistro(id, diaVisible);
  actualizarTodo();
}

// Enseña otro día en la lista (nunca después de hoy ni antes de hace 7
// días) y lo marca en la semana.
function verDia(clave) {
  if (clave > hoy) {
    clave = hoy;
  }
  if (clave < primerDiaCorregible()) {
    clave = primerDiaCorregible();
  }
  diaVisible = clave;
  mostrarHabitos();
  mostrarHistorial();
}

// El día que se ve, para leer: «Hoy», «Ayer, viernes 13 de noviembre» o
// «Miércoles, 11 de noviembre».
function textoDiaVisible() {
  if (diaVisible === hoy) {
    return "Hoy";
  }
  // toLocaleDateString da «viernes, 13 de noviembre»
  const fecha = new Date(diaVisible + "T00:00").toLocaleDateString("es-ES", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });
  if (diaVisible === fechaMas(new Date(), -1).toLocaleDateString("en-CA")) {
    return "Ayer, " + fecha.replace(",", "");
  }
  // La primera letra, en mayúscula
  return fecha.charAt(0).toUpperCase() + fecha.slice(1);
}

// La barra del día, encima de la lista: «‹ Hoy ›». La flecha de atrás se
// apaga en el último día que se puede corregir, y la de adelante, en hoy.
// En un día pasado sale además el aviso con «Volver a hoy», y la lista
// cambia de color (clase «pasado») para que no se confunda con hoy.
function mostrarDiaVisible() {
  const esHoy = diaVisible === hoy;
  document.getElementById("dia-habitos-texto").textContent = textoDiaVisible();
  document.getElementById("dia-anterior").disabled =
    diaVisible <= primerDiaCorregible();
  document.getElementById("dia-siguiente").disabled = esHoy;
  document.getElementById("dia-pasado").hidden = esHoy;
  document.getElementById("lista-habitos").classList.toggle("pasado", !esHoy);
}

// El botón del lápiz de un hábito: abre su ventana para editarlo, pausarlo
// o borrarlo.
function crearLapiz(habito) {
  const boton = document.createElement("button");
  boton.type = "button";
  boton.classList.add("boton-editar");
  boton.title = "Editar hábito";
  boton.setAttribute("aria-label", "Editar «" + habito.nombre + "»");
  boton.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#editar"></use></svg>';
  boton.addEventListener("click", function () {
    abrirVentanaHabito(habito);
  });
  return boton;
}

// La barra de progreso de los de cantidad, abajo de la ficha: se llena
// según lo apuntado. Con un mínimo, en oliva (entera al llegar); con un
// máximo, en bronce, y en terracota si se pasa. Solo es un dibujo
// (aria-hidden): el número ya sale escrito en la ficha.
function crearProgreso(reglas, cantidad) {
  const barra = document.createElement("div");
  barra.classList.add("habito-progreso");
  barra.setAttribute("aria-hidden", "true");
  const relleno = document.createElement("span");
  const parte = Math.min((cantidad || 0) / reglas.objetivo, 1);
  relleno.style.width = Math.round(parte * 100) + "%";
  if (reglas.limite === "maximo") {
    barra.classList.add("maximo");
    barra.classList.toggle("excedido", cantidad > reglas.objetivo);
  }
  barra.append(relleno);
  return barra;
}

// «En pausa», debajo de la lista: los hábitos que el día que se ve están
// en pausa, cada uno con hasta cuándo y su lápiz (en su ventana se
// reanuda). Va plegado para que no estorbe; si no hay ninguno, no sale.
function mostrarEnPausa(enPausa) {
  const lista = document.getElementById("lista-en-pausa");
  lista.innerHTML = "";
  document.getElementById("en-pausa").hidden = enPausa.length === 0;
  document.getElementById("en-pausa-cuantos").textContent = enPausa.length;

  enPausa.forEach(function (habito) {
    const item = document.createElement("li");
    const nombre = document.createElement("span");
    nombre.classList.add("en-pausa-nombre");
    nombre.textContent = habito.nombre;
    const detalle = document.createElement("small");
    detalle.classList.add("habito-detalles");
    detalle.textContent = hastaCuando(pausaEn(habito, diaVisible));
    nombre.append(detalle);
    item.append(crearIcono(iconoDe(habito)), nombre, crearLapiz(habito));
    lista.append(item);
  });
}

// ¿Ese día (pasado) ya salió mal? En templanza, si hubo recaída; en los de
// «como mucho», si el número apuntado pasa del máximo. (Hoy lo decide
// hoyYaFallado, bloque 3, que mira también si aún da tiempo.)
function diaFallado(reglas, apuntado) {
  const valor = apuntado[reglas.id];
  if (reglas.medida === "abstencion") {
    return valor === "recaida";
  }
  if (reglas.medida === "cantidad" && reglas.limite === "maximo") {
    return valor > reglas.objetivo;
  }
  return false;
}

// ¿Pregunta la ficha por el entreno? Sí si es el hábito del deporte (de
// casilla y con la corona), está marcado hoy, aún no hay un entreno de hoy
// que lo marque (o sin hábito) y no se ha dicho «Hoy no» (se recuerda en
// este dispositivo hasta mañana: «ergon-entreno-no»).
function pideEntreno(habito) {
  if (iconoDe(habito) !== "corona" || habitosHoy[habito.id] !== true) {
    return false;
  }
  if (habito.medida && habito.medida !== "casilla") {
    return false;
  }
  if (localStorage.getItem("ergon-entreno-no") === hoy) {
    return false;
  }
  return !Object.values(entrenos).some(function (entreno) {
    return (
      entreno.fecha === hoy &&
      (entreno.habito === habito.id || entreno.habito === "")
    );
  });
}

// El entreno de gimnasio de hoy que ha llegado del reloj (bloque 24) sin
// ejercicios, si el hábito del deporte está marcado y no se ha dicho «Hoy
// no» (o undefined). El reloj no guarda las series: así se pueden añadir.
function entrenoSinEjercicios(habito) {
  if (iconoDe(habito) !== "corona" || habitosHoy[habito.id] !== true) {
    return undefined;
  }
  if (localStorage.getItem("ergon-entreno-no") === hoy) {
    return undefined;
  }
  return Object.values(entrenos).find(function (entreno) {
    return (
      entreno.fecha === hoy &&
      entreno.tipo === "gimnasio" &&
      entreno.relojId &&
      entreno.ejercicios.length === 0 &&
      (entreno.habito === habito.id || entreno.habito === "")
    );
  });
}

// La pregunta, abajo de la ficha: «¿Apuntas el entreno de hoy?», con
// «Apuntar» (abre la ventana del entreno, bloque 23, con este hábito) y
// «Hoy no». Si el entreno ya ha llegado del reloj (delReloj), en su lugar:
// «¿Añades los ejercicios al entreno del reloj?», con «Añadir» (abre ese
// entreno).
function avisoEntreno(habito, delReloj) {
  const aviso = document.createElement("div");
  aviso.classList.add("habito-aviso-entreno");
  let pregunta = "¿Apuntas el entreno de hoy?";
  let boton = crearBoton("Apuntar", "habito-aviso-si", function () {
    abrirVentanaEntreno(null, habito.id);
  });
  if (delReloj) {
    pregunta = "¿Añades los ejercicios al entreno del reloj?";
    boton = crearBoton("Añadir", "habito-aviso-si", function () {
      abrirVentanaEntreno(delReloj.id);
    });
  }
  aviso.append(
    crearParrafo(pregunta, "habito-aviso-texto"),
    boton,
    crearBoton("Hoy no", "ritual-hoy-no", function () {
      localStorage.setItem("ergon-entreno-no", hoy);
      mostrarHabitos();
    }),
  );
  return aviso;
}

// Dibuja una ficha por hábito, para el día que se ve (diaVisible): casilla
// o campo de cantidad, icono, nombre, detalles, racha y botón de editar.
// En un día pasado, cada hábito con las reglas que tenía ese día, y sin los
// que aún no existían. La racha es siempre la de ahora.
function mostrarHabitos() {
  // Mientras se arrastra una ficha no se redibuja (se perdería): se hace al
  // soltarla
  if (arrastre && arrastre.levantada) {
    redibujarAlSoltar = true;
    return;
  }

  const lista = document.getElementById("lista-habitos");
  lista.innerHTML = "";
  mostrarDiaVisible();

  const esHoy = diaVisible === hoy;
  const fechaVisible = new Date(diaVisible + "T00:00");
  const apuntado = apuntadoVisible();
  // Los que ese día están en pausa: van aparte, en «En pausa»
  const enPausa = [];

  // Mensaje si aún no hay hábitos
  if (habitos.length === 0) {
    lista.innerHTML =
      "<li class='sin-habitos'>Aún no tienes ningún hábito. Empieza añadiendo uno.</li>";
  }

  habitos.forEach(function (habito) {
    // En un día pasado, los hábitos que aún no habían empezado no salen
    if (!esHoy && diaVisible < inicioDe(habito)) {
      return;
    }

    if (pausaEn(habito, diaVisible)) {
      enPausa.push(habito);
      return;
    }

    // Las reglas que tenía el hábito ese día (hoy, las de ahora)
    const reglas = reglasEn(habito, diaVisible);

    // data-id: el id del hábito, para saber el orden al arrastrar
    const item = document.createElement("li");
    item.dataset.id = habito.id;
    const etiqueta = document.createElement("label");

    // Casilla (se marca como hecho), campo de número (cantidad)
    // o botón de recaída (templanza)
    let control;

    if (habito.medida === "cantidad") {
      // Un campo de texto con el teclado de números con coma del móvil
      // (inputMode «decimal»): así se puede escribir 6,5
      control = document.createElement("input");
      control.type = "text";
      control.inputMode = "decimal";
      control.autocomplete = "off";
      control.placeholder = reglas.objetivo.toLocaleString("es-ES");
      control.classList.add("habito-campo");
      if (apuntado[habito.id] !== undefined) {
        control.value = numeroEnCampo(apuntado[habito.id]);
      }

      control.addEventListener("change", function () {
        // Campo vacío: no se apunta nada (0 es un número de verdad)
        if (control.value.trim() === "") {
          apuntarHabito(habito.id, undefined);
          return;
        }
        // Si no es un número, vuelve lo que había
        const cantidad = leerCantidad(control.value);
        if (Number.isNaN(cantidad)) {
          const antes = apuntadoVisible()[habito.id];
          control.value = antes === undefined ? "" : numeroEnCampo(antes);
          return;
        }
        apuntarHabito(habito.id, cantidad);
      });
    } else if (habito.medida === "abstencion") {
      control = document.createElement("button");
      control.type = "button";
      control.classList.add("habito-recaida");

      if (apuntado[habito.id] === "recaida") {
        control.textContent = "Deshacer";
      } else {
        control.textContent = "Recaída";
      }

      control.addEventListener("click", function () {
        if (apuntadoVisible()[habito.id] === "recaida") {
          apuntarHabito(habito.id, undefined);
        } else {
          apuntarHabito(habito.id, "recaida");
        }
      });
    } else {
      control = document.createElement("input");
      control.type = "checkbox";
      control.checked = apuntado[habito.id] === true;

      control.addEventListener("change", function () {
        apuntarHabito(habito.id, control.checked);
      });
    }

    // Ficha en verde si ese día está cumplido
    if (estaCumplido(reglas, apuntado)) {
      item.classList.add("hecho");
    }

    // Ficha en terracota si ya no tiene remedio (hoy) o salió mal (un día
    // pasado)
    if (esHoy ? hoyYaFallado(habito) : diaFallado(reglas, apuntado)) {
      item.classList.add("fallado");
    }

    // Icono del hábito, en bronce
    const icono = crearIcono(iconoDe(habito));

    // Nombre y detalles debajo (días, objetivo, comodín y «hoy toca descanso»)
    const nombre = document.createElement("span");
    nombre.textContent = habito.nombre;

    const tocaHoy = tocaEn(reglas, fechaVisible);
    const detalles = [];

    if (reglas.frecuencia === "dias") {
      const letras = reglas.dias.map(function (numero) {
        return letrasDias[numero];
      });
      detalles.push(letras.join(" · "));
    }

    if (reglas.frecuencia === "semanal") {
      // La semana del día que se ve: «Esta semana» o, si es la pasada,
      // «Esa semana»
      const hechas = vecesEnSemana(habito, fechaVisible);
      let texto = "Esta semana: ";
      if (lunesDe(fechaVisible) < lunesDe(new Date())) {
        texto = "Esa semana: ";
      }
      texto = texto + hechas + " de " + reglas.vecesSemana;
      if (hechas >= reglas.vecesSemana) {
        texto = texto + ", cumplida";
      }
      detalles.push(texto);
    }

    // En los de cantidad: el objetivo («Objetivo: 8000 pasos») o, si ya hay
    // un número, cuánto llevas («6240 de 8000 pasos»)
    const cantidad = apuntado[habito.id];
    if (habito.medida === "cantidad") {
      const maximo = reglas.limite === "maximo";
      const objetivo = reglas.objetivo.toLocaleString("es-ES");
      const unidad = habito.unidad ? " " + habito.unidad : "";
      let texto = "Objetivo: " + objetivo + unidad;
      if (cantidad !== undefined) {
        texto = cantidad.toLocaleString("es-ES") + " de " + objetivo + unidad;
        if (maximo) {
          texto = texto + " como mucho";
        }
      } else if (maximo) {
        texto = "Máximo: " + objetivo + unidad;
      }
      detalles.push(texto);
    }

    if (habito.medida === "abstencion") {
      const historial = mejorRachaYTotal(habito);
      detalles.push(
        "Mejor: " +
          textoDias(historial.mejor) +
          " · Total: " +
          textoDias(historial.total),
      );
    }

    if (esHoy && habito.comodin && comodinGastado(habito)) {
      detalles.push("comodín gastado esta semana");
    }

    if (!tocaHoy && esHoy) {
      detalles.push("hoy toca descanso");
    } else if (!tocaHoy) {
      detalles.push("ese día tocaba descanso");
    }

    // Una pausa que aún no ha empezado
    const proxima = pausaPendiente(habito);
    if (esHoy && proxima && proxima.desde > hoy) {
      detalles.push("en pausa a partir del " + diaYMes(proxima.desde));
    }

    if (detalles.length > 0) {
      const textoDetalles = document.createElement("small");
      textoDetalles.classList.add("habito-detalles");
      textoDetalles.textContent = detalles.join(" — ");
      nombre.append(textoDetalles);
    }

    // Si ese día descansa: ficha apagada y sin poder marcarla
    if (!tocaHoy) {
      item.classList.add("descanso");
      control.disabled = true;
    }

    // Racha, con la llama de Prometeo a partir de 7 días (o 4 semanas) y la
    // llama grande a partir de 30 días (o 12 semanas)
    const enSemanas = habito.frecuencia === "semanal";
    const numeroRacha = calcularRacha(habito.id);
    const racha = document.createElement("span");
    racha.classList.add("racha");
    racha.textContent = textoRacha(numeroRacha, enSemanas);

    let minimoLlama = 7;
    let minimoLlamaGrande = 30;
    if (enSemanas) {
      minimoLlama = 4;
      minimoLlamaGrande = 12;
    }

    if (numeroRacha >= minimoLlama) {
      const llama = document.createElement("span");
      llama.classList.add("llama");
      if (numeroRacha >= minimoLlamaGrande) {
        llama.classList.add("llama-grande");
      }
      llama.title =
        "La llama de Prometeo: " + textoRacha(numeroRacha, enSemanas);
      llama.innerHTML =
        '<svg viewBox="0 0 24 32"><use href="#llama"></use></svg>';
      racha.prepend(llama);
    }

    // Botón del lápiz: abre la ventana para editar (o borrar) el hábito
    const botonEditar = crearLapiz(habito);

    // El recién creado brilla un momento
    if (habito.id === habitoRecienCreado) {
      item.classList.add("recien-creado");
    }

    // Montar la ficha: el campo de cantidad va a la derecha; la casilla, a la
    // izquierda. El icono, siempre justo antes del nombre. El botón de
    // recaída va fuera de la etiqueta: dentro, tocar el nombre lo pulsaría
    // sin querer.
    if (habito.medida === "cantidad") {
      etiqueta.append(icono, nombre, racha, control);
      item.append(etiqueta, botonEditar, crearProgreso(reglas, cantidad));
    } else if (habito.medida === "abstencion") {
      etiqueta.append(icono, nombre, racha);
      item.append(etiqueta, control, botonEditar);
    } else {
      etiqueta.append(control, icono, nombre, racha);
      item.append(etiqueta, botonEditar);
    }

    // Recién marcado hoy el hábito del deporte: ¿apuntar el entreno? (o,
    // si ya ha llegado del reloj, ¿añadir los ejercicios?)
    const delReloj = esHoy ? entrenoSinEjercicios(habito) : undefined;
    if (delReloj) {
      item.append(avisoEntreno(habito, delReloj));
    } else if (esHoy && pideEntreno(habito)) {
      item.append(avisoEntreno(habito));
    }
    lista.append(item);
  });

  // Sin ninguna ficha: todos en pausa, o un día pasado en el que aún no
  // había ningún hábito
  if (habitos.length > 0 && lista.children.length === 0) {
    let texto = "Ese día aún no tenías ningún hábito.";
    if (enPausa.length > 0 && esHoy) {
      texto = "Todos tus hábitos están en pausa.";
    } else if (enPausa.length > 0) {
      texto = "Ese día todos tus hábitos estaban en pausa.";
    }
    const vacio = document.createElement("li");
    vacio.classList.add("sin-habitos");
    vacio.textContent = texto;
    lista.append(vacio);
  }
  mostrarEnPausa(enPausa);

  // Llevar la vista hasta el hábito recién creado (una sola vez)
  const nuevo = lista.querySelector(".recien-creado");
  if (nuevo) {
    nuevo.scrollIntoView({ block: "center" });
    habitoRecienCreado = null;
  }
}

// Las flechas de la barra del día: un día antes o después.
document.getElementById("dia-anterior").addEventListener("click", function () {
  verDia(
    fechaMas(new Date(diaVisible + "T00:00"), -1).toLocaleDateString("en-CA"),
  );
});

document.getElementById("dia-siguiente").addEventListener("click", function () {
  verDia(
    fechaMas(new Date(diaVisible + "T00:00"), 1).toLocaleDateString("en-CA"),
  );
});

// «Volver a hoy», en el aviso de un día pasado.
document
  .getElementById("dia-volver-hoy")
  .addEventListener("click", function () {
    verDia(hoy);
  });

// ---------- Ordenar arrastrando ----------
// Como las apps del iPhone: se deja el dedo (o el ratón) quieto sobre una
// ficha un momento, la ficha se levanta y se lleva arrastrándola, solo
// arriba y abajo y sin salirse de la franja de los hábitos; las demás se
// apartan y tiemblan un poco. Al soltarla se guarda el nuevo orden, que
// es el de la lista «habitos»: vale para toda la app y se sube a la nube.
// Las fichas de descanso (van al final) y las que están en pausa no se
// mueven.

const listaHabitos = document.getElementById("lista-habitos");

// Cuánto hay que dejar el dedo quieto (en milisegundos) y cuánto se puede
// mover mientras tanto (en píxeles): si se mueve más, es que quería
// desplazar la página.
const esperaParaLevantar = 450;
const margenQuieto = 8;

// El arrastre en marcha (null si no hay ninguno): la ficha, el dedo, dónde
// empezó, dónde está ahora y si la ficha ya se ha levantado.
let arrastre = null;

// Cuándo acabó el último arrastre: el toque de soltar no debe marcar la
// casilla ni pulsar ningún botón.
let finDelArrastre = 0;

// Si algo quiso redibujar la lista mientras se arrastraba (una bajada de
// la nube), se redibuja al soltar.
let redibujarAlSoltar = false;

// Las fichas que se pueden mover, en el orden en que se ven.
function fichasMovibles() {
  return Array.from(
    listaHabitos.querySelectorAll("li[data-id]:not(.descanso)"),
  );
}

// Al poner el dedo en una ficha: empieza a contar el rato. Fuera del campo
// de la cantidad (ahí, dejar el dedo sirve para escribir) y de la pregunta
// del entreno.
listaHabitos.addEventListener("pointerdown", function (evento) {
  const ficha = evento.target.closest("li[data-id]");
  if (
    arrastre ||
    !evento.isPrimary ||
    evento.button !== 0 ||
    !ficha ||
    ficha.classList.contains("descanso") ||
    evento.target.closest(".habito-campo, .habito-aviso-entreno")
  ) {
    return;
  }

  arrastre = {
    ficha: ficha,
    puntero: evento.pointerId,
    x: evento.clientX,
    y: evento.clientY,
    ahoraY: evento.clientY,
    levantada: false,
    movida: false,
    temporizador: setTimeout(levantarFicha, esperaParaLevantar),
  };
});

// Pasado el rato sin moverse: la ficha se levanta (un poco más grande y con
// sombra) y se apunta dónde estaban el dedo y la ficha en la página (con
// lo desplazada que está: window.scrollY).
function levantarFicha() {
  arrastre.levantada = true;
  arrastre.dedoInicio = arrastre.ahoraY + window.scrollY;
  arrastre.fichaInicio = arrastre.ficha.offsetTop;
  arrastre.ficha.classList.add("levantada");
  listaHabitos.classList.add("ordenando");
  // Una vibración cortita, en los móviles que la tienen (el iPhone, no)
  if (navigator.vibrate) {
    navigator.vibrate(10);
  }
  desplazarSola();
}

// Deja de contar el rato (se soltó antes o se movió para desplazar).
function cancelarEspera() {
  clearTimeout(arrastre.temporizador);
  arrastre = null;
}

// Cambia algo del orden (cambiar) y desliza la otra ficha desde donde
// estaba hasta su nuevo sitio: se pone, sin animación, donde estaba
// (translateY) y luego vuelve a 0 con la transición del CSS.
function deslizar(otra, cambiar) {
  const antes = otra.offsetTop;
  cambiar();
  otra.style.transition = "none";
  otra.style.transform = "translateY(" + (antes - otra.offsetTop) + "px)";
  // Leer su tamaño obliga al navegador a colocarla ya (si no, no animaría)
  otra.getBoundingClientRect();
  otra.style.transition = "";
  otra.style.transform = "";
}

// La franja de los hábitos que se pueden mover: desde la parte de arriba
// de la primera ficha hasta la de abajo de la última (con offsetTop, sin
// contar el translateY de ninguna).
function franjaDeFichas() {
  const fichas = fichasMovibles();
  const ultima = fichas[fichas.length - 1];
  return {
    arriba: fichas[0].offsetTop,
    abajo: ultima.offsetTop + ultima.offsetHeight,
  };
}

// Dónde está la franja en la pantalla. Las fichas y la lista miden su
// offsetTop desde el mismo sitio (la lista no tiene «position»), así que
// basta con sumarle a la parte de arriba de la lista la diferencia.
function franjaEnPantalla() {
  const franja = franjaDeFichas();
  const origen =
    listaHabitos.getBoundingClientRect().top - listaHabitos.offsetTop;
  return { arriba: origen + franja.arriba, abajo: origen + franja.abajo };
}

// Lleva la ficha al dedo y, si su centro pasa el de la de al lado, las
// cambia de sitio. offsetTop es dónde está cada ficha en la lista sin
// contar su translateY. La ficha sigue al dedo, pero sin salirse de la
// franja de los hábitos: si el dedo se va más arriba de la primera o más
// abajo de la última, la ficha se queda en el borde (y pasa a ser la
// primera o la última).
function moverFicha() {
  const ficha = arrastre.ficha;
  const dedo = arrastre.ahoraY + window.scrollY;
  // Donde tiene que verse la parte de arriba de la ficha
  const arriba = arrastre.fichaInicio + (dedo - arrastre.dedoInicio);
  const centro = arriba + ficha.offsetHeight / 2;

  // Puede pasar más de una si el dedo va rápido
  let cambiada = true;
  while (cambiada) {
    cambiada = false;
    const fichas = fichasMovibles();
    const posicion = fichas.indexOf(ficha);
    const siguiente = fichas[posicion + 1];
    const anterior = fichas[posicion - 1];

    if (
      siguiente &&
      centro > siguiente.offsetTop + siguiente.offsetHeight / 2
    ) {
      deslizar(siguiente, function () {
        siguiente.after(ficha);
      });
      cambiada = true;
    } else if (
      anterior &&
      centro < anterior.offsetTop + anterior.offsetHeight / 2
    ) {
      deslizar(anterior, function () {
        anterior.before(ficha);
      });
      cambiada = true;
    }
  }

  // Donde se ve: dentro de la franja
  const franja = franjaDeFichas();
  const maximo = franja.abajo - ficha.offsetHeight;
  const seVe = Math.min(Math.max(arriba, franja.arriba), maximo);
  ficha.style.transform = "translateY(" + (seVe - ficha.offsetTop) + "px)";
}

// Con el dedo cerca del borde de arriba o de abajo de la pantalla, la
// página se desplaza sola (más deprisa cuanto más cerca), pero solo
// mientras queden hábitos escondidos por ese lado: en cuanto se ve el
// principio (o el final) de la franja, para. Se repite en cada fotograma
// (requestAnimationFrame) mientras la ficha siga levantada.
function desplazarSola() {
  if (!arrastre || !arrastre.levantada) {
    return;
  }
  const borde = 90;
  const abajo = window.innerHeight - borde;
  const franja = franjaEnPantalla();
  let paso = 0;
  if (arrastre.movida && arrastre.ahoraY < borde && franja.arriba < borde) {
    paso = -Math.ceil((borde - arrastre.ahoraY) / 6);
  } else if (
    arrastre.movida &&
    arrastre.ahoraY > abajo &&
    franja.abajo > abajo
  ) {
    paso = Math.ceil((arrastre.ahoraY - abajo) / 6);
  }
  if (paso !== 0) {
    window.scrollBy(0, paso);
    moverFicha();
  }
  requestAnimationFrame(desplazarSola);
}

// Al mover el dedo: antes de levantarse, si se mueve más del margen, era
// para desplazar la página; ya levantada, la ficha lo sigue.
document.addEventListener("pointermove", function (evento) {
  if (!arrastre || evento.pointerId !== arrastre.puntero) {
    return;
  }
  arrastre.ahoraY = evento.clientY;

  if (!arrastre.levantada) {
    const lejosX = Math.abs(evento.clientX - arrastre.x) > margenQuieto;
    const lejosY = Math.abs(evento.clientY - arrastre.y) > margenQuieto;
    if (lejosX || lejosY) {
      cancelarEspera();
    }
    return;
  }
  arrastre.movida = true;
  moverFicha();
});

// Al soltar: la ficha baja a su hueco (la transición del CSS) y se guarda
// el nuevo orden. Lo mismo si el navegador corta el arrastre
// (pointercancel).
function soltarFicha(evento) {
  if (!arrastre || evento.pointerId !== arrastre.puntero) {
    return;
  }
  if (!arrastre.levantada) {
    cancelarEspera();
    return;
  }

  const ficha = arrastre.ficha;
  arrastre = null;
  finDelArrastre = Date.now();
  listaHabitos.classList.remove("ordenando");
  ficha.classList.remove("levantada");
  ficha.style.transform = "";

  // Se redibuja todo (la constancia, Prometheus…) cuando la ficha ya ha
  // bajado
  if (guardarOrden(ficha) || redibujarAlSoltar) {
    redibujarAlSoltar = false;
    setTimeout(actualizarTodo, 250);
  }
}

document.addEventListener("pointerup", soltarFicha);
document.addEventListener("pointercancel", soltarFicha);

// Guarda el nuevo sitio de la ficha soltada: en la lista «habitos», ese
// hábito pasa justo delante del que ahora tiene debajo (o detrás del de
// encima, si ha quedado la última). Los demás no se mueven, tampoco los de
// descanso ni los que están en pausa. Devuelve true si el orden ha cambiado.
function guardarOrden(ficha) {
  const buscar = function (otra) {
    if (!otra) {
      return undefined;
    }
    return habitos.find(function (habito) {
      return habito.id === otra.dataset.id;
    });
  };
  const habito = buscar(ficha);
  if (!habito) {
    return false;
  }

  const fichas = fichasMovibles();
  const posicion = fichas.indexOf(ficha);
  const debajo = buscar(fichas[posicion + 1]);
  const encima = buscar(fichas[posicion - 1]);
  const antes = habitos.indexOf(habito);

  // Se saca de donde estaba y se pone en su sitio nuevo
  habitos.splice(antes, 1);
  if (debajo) {
    habitos.splice(habitos.indexOf(debajo), 0, habito);
  } else if (encima) {
    habitos.splice(habitos.indexOf(encima) + 1, 0, habito);
  } else {
    habitos.splice(antes, 0, habito);
  }

  if (habitos.indexOf(habito) === antes) {
    return false;
  }
  guardarHabitos();
  return true;
}

// En el móvil, mientras la ficha va levantada, el dedo no desplaza la
// página (para poder pararlo hace falta «passive: false»).
listaHabitos.addEventListener(
  "touchmove",
  function (evento) {
    if (arrastre && arrastre.levantada) {
      evento.preventDefault();
    }
  },
  { passive: false },
);

// Sin el menú que sale al dejar el dedo (o con el botón derecho) mientras
// se cuenta el rato o se arrastra.
listaHabitos.addEventListener("contextmenu", function (evento) {
  if (arrastre) {
    evento.preventDefault();
  }
});

// El toque de soltar no cuenta: ni marca la casilla ni pulsa el lápiz. Se
// para en la fase de captura (true), antes de que llegue a la ficha.
listaHabitos.addEventListener(
  "click",
  function (evento) {
    if (Date.now() - finDelArrastre < 400) {
      evento.preventDefault();
      evento.stopPropagation();
    }
  },
  true,
);

// ==========================================================================
// 6. HÁBITOS · VENTANA DEL HÁBITO
// «+ Nuevo hábito» la abre vacía para crear uno; el lápiz de cada ficha, con
// sus datos, para cambiar el nombre, el icono, los días, las veces, el
// objetivo, el inicio o el comodín, ponerlo en pausa o borrarlo. Cómo se
// cumple (casilla, cantidad o templanza) solo se elige al crearlo.
// ==========================================================================

// Piezas de la ventana.
const ventanaHabito = document.getElementById("ventana-habito");
const formHabito = document.getElementById("form-habito");
const campoNombre = document.getElementById("habito-nombre");
const cajaIcono = document.getElementById("habito-icono");
const selectFrecuencia = document.getElementById("habito-frecuencia");
const cajaDias = document.getElementById("habito-dias");
const cajaSemanal = document.getElementById("habito-semanal");
const campoVeces = document.getElementById("habito-veces");
const cajaCantidad = document.getElementById("habito-cantidad");
const selectLimite = document.getElementById("habito-limite");
const campoObjetivo = document.getElementById("habito-objetivo");
const campoUnidad = document.getElementById("habito-unidad");
const cajaTemplanza = document.getElementById("habito-templanza");
const campoInicio = document.getElementById("habito-inicio");
const cajaComodin = document.getElementById("caja-comodin");
const casillaComodin = document.getElementById("habito-comodin");
const errorHabito = document.getElementById("habito-error");
const selectMedida = document.getElementById("habito-medida");

// El hábito que se está editando (null: se está creando uno nuevo).
let habitoEditado = null;

// ¿Ha elegido el icono la persona? Mientras no, al crear un hábito el icono
// sigue al nombre (el del diccionario del bloque 4).
let iconoElegido = false;

// La fecha de inicio no puede ser futura.
campoInicio.max = hoy;

// Enseña solo lo que toca según cómo se cumple y cada cuánto: los días
// con «Días concretos»; las veces con «Unas veces por semana»; el objetivo
// con una cantidad; el inicio en templanza; y el comodín, salvo en templanza
// y en «unas veces por semana».
function mostrarCamposHabito() {
  const medida = selectMedida.value;
  const frecuencia = selectFrecuencia.value;
  cajaDias.hidden = frecuencia !== "dias";
  cajaSemanal.hidden = frecuencia !== "semanal";
  cajaCantidad.hidden = medida !== "cantidad";
  cajaTemplanza.hidden = medida !== "abstencion";
  cajaComodin.hidden = medida === "abstencion" || frecuencia === "semanal";

  // «Unas veces por semana» no se puede elegir en templanza (cuenta días sin
  // hacer algo, no semanas) ni al editar uno que no lo era (su racha cambia
  // de días a semanas)
  const editadoNoSemanal =
    habitoEditado !== null && reglasDe(habitoEditado).frecuencia !== "semanal";
  selectFrecuencia.querySelector("[value='semanal']").disabled =
    medida === "abstencion" || editadoNoSemanal;
}

selectFrecuencia.addEventListener("change", mostrarCamposHabito);
selectMedida.addEventListener("change", function () {
  const esTemplanza = selectMedida.value === "abstencion";
  if (esTemplanza && selectFrecuencia.value === "semanal") {
    selectFrecuencia.value = "diario";
  }
  mostrarCamposHabito();
  iconoSegunNombre();
});

// Al crear, mientras no se ha elegido otro icono, el icono sigue al nombre:
// «Leer» → pergamino, «Gimnasio» → corona…
function iconoSegunNombre() {
  if (habitoEditado !== null || iconoElegido) {
    return;
  }
  const sugerido = sugerirIcono(campoNombre.value, selectMedida.value);
  const radio = cajaIcono.querySelector("input[value='" + sugerido + "']");
  if (radio) {
    radio.checked = true;
  }
}

campoNombre.addEventListener("input", iconoSegunNombre);

// «+ Nuevo hábito» (en Hoy): la ventana vacía, con cómo se cumple.
function abrirVentanaHabitoNuevo() {
  habitoEditado = null;
  iconoElegido = false;
  document.getElementById("habito-titulo").textContent = "Nuevo hábito";
  document.getElementById("etiqueta-medida").hidden = false;
  selectMedida.hidden = false;
  selectMedida.value = "casilla";
  document.getElementById("habito-nota").hidden = true;
  document.getElementById("habito-eliminar").hidden = true;
  mostrarPausaVentana(null);

  campoNombre.value = "";
  crearSelectorIconos(cajaIcono, "icono-editar", "columna", function () {
    iconoElegido = true;
  });
  selectFrecuencia.value = "diario";
  selectFrecuencia.disabled = false;
  cajaDias.querySelectorAll("input").forEach(function (casilla) {
    casilla.checked = false;
  });
  campoVeces.value = 3;
  selectLimite.value = "minimo";
  campoObjetivo.value = "";
  campoUnidad.value = "";
  campoInicio.value = hoy;
  casillaComodin.checked = false;

  mostrarCamposHabito();
  errorHabito.textContent = "";
  ventanaHabito.showModal();
}

document
  .getElementById("boton-nuevo-habito")
  .addEventListener("click", abrirVentanaHabitoNuevo);

// Abre la ventana con los datos del hábito ya puestos (el lápiz).
function abrirVentanaHabito(habito) {
  habitoEditado = habito;
  const frecuencia = habito.frecuencia || "diario";
  document.getElementById("habito-titulo").textContent = "Editar hábito";
  document.getElementById("etiqueta-medida").hidden = true;
  selectMedida.hidden = true;
  selectMedida.value = habito.medida || "casilla";
  document.getElementById("habito-nota").hidden = false;
  document.getElementById("habito-eliminar").hidden = false;

  campoNombre.value = habito.nombre;
  crearSelectorIconos(cajaIcono, "icono-editar", iconoDe(habito));

  // Frecuencia: los de «unas veces por semana» se quedan así (su racha va en
  // semanas); los demás pueden pasar de todos los días a días concretos
  selectFrecuencia.value = frecuencia;
  selectFrecuencia.disabled = frecuencia === "semanal";

  cajaDias.querySelectorAll("input").forEach(function (casilla) {
    casilla.checked = (habito.dias || []).includes(Number(casilla.value));
  });
  campoVeces.value = habito.vecesSemana || 3;

  // Cantidad: al menos o como mucho, objetivo y unidad
  selectLimite.value = habito.limite || "minimo";
  campoObjetivo.value = habito.objetivo ? numeroEnCampo(habito.objetivo) : "";
  campoUnidad.value = habito.unidad || "";

  // Templanza: desde cuándo se cuenta
  campoInicio.value = inicioDe(habito);

  // Comodín
  casillaComodin.checked = habito.comodin === true;
  mostrarCamposHabito();

  // La pausa: la que tiene o los campos para ponerla
  mostrarPausaVentana(habito);

  // Sin fallos de la vez anterior. showModal abre el <dialog> encima de todo
  // y oscurece el fondo
  errorHabito.textContent = "";
  ventanaHabito.showModal();
}

// Guarda las reglas de antes de editar en «cambios», valiendo hasta ayer.
// Si el hábito empezó hoy, no hay días pasados que cuidar; y si ya se editó
// hoy, las reglas de hasta ayer ya están guardadas.
function guardarReglasAntiguas(habito, antes) {
  const fecha = new Date();
  fecha.setDate(fecha.getDate() - 1);
  const ayer = fecha.toLocaleDateString("en-CA");

  if (inicioDe(habito) > ayer) {
    return;
  }
  if (!habito.cambios) {
    habito.cambios = [];
  }

  const ultimo = habito.cambios[habito.cambios.length - 1];
  if (ultimo && ultimo.hasta === ayer) {
    return;
  }

  antes.hasta = ayer;
  habito.cambios.push(antes);
}

// Al pulsar «Guardar»: comprueba los datos y crea el hábito o lo cambia (y
// guarda las reglas de antes si han cambiado). Si algo falla, lo explica en
// la propia ventana (errorHabito) y no la cierra.
formHabito.addEventListener("submit", function (evento) {
  evento.preventDefault();
  const nuevo = habitoEditado === null;
  // Uno nuevo empieza hoy; su id lleva la hora en milisegundos (única)
  const habito = nuevo
    ? { id: "h" + Date.now(), medida: selectMedida.value, inicio: hoy }
    : habitoEditado;
  const medida = habito.medida || "casilla";

  // Nombre (obligatorio)
  const nombre = campoNombre.value.trim();
  if (nombre === "") {
    errorHabito.textContent = "Escribe el nombre del hábito.";
    return;
  }

  // Frecuencia: los días marcados, como números de getDay()
  const frecuencia = selectFrecuencia.value;
  const dias = [];
  cajaDias.querySelectorAll("input:checked").forEach(function (casilla) {
    dias.push(Number(casilla.value));
  });

  if (frecuencia === "dias" && dias.length === 0) {
    errorHabito.textContent = "Elige al menos un día.";
    return;
  }

  // Unas veces por semana: de 1 a 6
  const veces = Number(campoVeces.value);
  if (frecuencia === "semanal" && !(veces >= 1 && veces <= 6)) {
    errorHabito.textContent = "Elige entre 1 y 6 veces por semana.";
    return;
  }

  // Cantidad: el objetivo, mayor que 0 (con decimales: 7,5)
  const objetivo = leerCantidad(campoObjetivo.value);
  if (medida === "cantidad" && !(objetivo > 0)) {
    errorHabito.textContent = "Escribe el objetivo de cada día.";
    return;
  }

  // Templanza: el inicio, nunca futuro
  const inicio = campoInicio.value || inicioDe(habito);
  if (medida === "abstencion" && inicio > hoy) {
    errorHabito.textContent = "La fecha de inicio no puede ser futura.";
    return;
  }

  // Las reglas de antes, para saber si cambian (en uno nuevo, nada)
  const antes = nuevo ? null : reglasDe(habito);

  habito.nombre = nombre;
  habito.icono = cajaIcono.querySelector("input:checked").value;
  habito.frecuencia = frecuencia;

  if (frecuencia === "dias") {
    habito.dias = dias;
  } else {
    delete habito.dias;
  }

  if (frecuencia === "semanal") {
    habito.vecesSemana = veces;
    delete habito.comodin;
  }

  if (medida === "cantidad") {
    habito.objetivo = objetivo;
    habito.unidad = campoUnidad.value.trim();
    habito.limite = selectLimite.value;
  }

  if (medida === "abstencion") {
    habito.inicio = inicio;
  }

  if (!cajaComodin.hidden) {
    habito.comodin = casillaComodin.checked;
  }

  if (nuevo) {
    // Uno nuevo: a la lista, y su ficha brilla un momento en Hoy
    habitos.push(habito);
    habitoRecienCreado = habito.id;
  } else if (JSON.stringify(antes) !== JSON.stringify(reglasDe(habito))) {
    // JSON.stringify convierte las reglas en texto: si los textos no son
    // iguales, algo ha cambiado y se guardan las de antes
    guardarReglasAntiguas(habito, antes);
  }

  guardarHabitos();
  actualizarTodo();
  ventanaHabito.close();
});

// «Eliminar»: borra el hábito después de preguntar. La función es async
// para poder esperar (await) la respuesta de la ventana de aviso.
document
  .getElementById("habito-eliminar")
  .addEventListener("click", async function () {
    const borrar = await preguntar(
      "¿Eliminar el hábito «" +
        habitoEditado.nombre +
        "»? Se perderán su racha y sus días apuntados. Si solo quieres " +
        "dejarlo un tiempo, mejor ponlo en pausa.",
      "Eliminar",
      "Cancelar",
    );
    if (borrar) {
      habitos.splice(habitos.indexOf(habitoEditado), 1);
      guardarHabitos();
      actualizarTodo();
      ventanaHabito.close();
    }
  });

// ---------- La pausa ----------
// Al editar, abajo: «Pausar» con desde qué día (de entrada, hoy) y, si se
// sabe, hasta cuál. Sin «hasta», sigue en pausa hasta que se reanude (así
// sirve también para archivarlo sin perder su historia). Con una pausa
// puesta, se ve cuál es y «Reanudar». Pausar y reanudar se guardan al
// momento y cierran la ventana, como «Eliminar».
const cajaPausa = document.getElementById("habito-pausa");
const textoPausaVentana = document.getElementById("habito-pausa-estado");
const botonReanudar = document.getElementById("habito-reanudar");
const cajaPausar = document.getElementById("habito-pausar");
const campoPausaDesde = document.getElementById("habito-pausa-desde");
const campoPausaHasta = document.getElementById("habito-pausa-hasta");

// El primer día desde el que se puede pausar: como mucho, hace 7 días (como
// al corregir), nunca antes de empezar el hábito ni dentro de una pausa
// anterior.
function primerDiaPausable(habito) {
  let primero = primerDiaCorregible();
  if (inicioDe(habito) > primero) {
    primero = inicioDe(habito);
  }
  (habito.pausas || []).forEach(function (pausa) {
    if (pausa.hasta && pausa.hasta >= primero) {
      const siguiente = fechaMas(new Date(pausa.hasta + "T00:00"), 1);
      primero = siguiente.toLocaleDateString("en-CA");
    }
  });
  return primero;
}

// Enseña la pausa en la ventana. Al crear (habito: null), nada. Con una
// pausa de ahora o por venir: cuál es y «Reanudar» (o «Quitar la pausa»,
// si aún no ha empezado). Si no, los campos para ponerla.
function mostrarPausaVentana(habito) {
  cajaPausa.hidden = habito === null;
  if (habito === null) {
    return;
  }

  const pausa = pausaPendiente(habito);
  textoPausaVentana.hidden = !pausa;
  botonReanudar.hidden = !pausa;
  cajaPausar.hidden = Boolean(pausa);

  if (pausa && pausa.desde > hoy) {
    textoPausaVentana.textContent =
      "En pausa a partir del " +
      diaYMes(pausa.desde) +
      ", " +
      hastaCuando(pausa) +
      ".";
    botonReanudar.textContent = "Quitar la pausa";
  } else if (pausa) {
    let desde = "el " + diaYMes(pausa.desde);
    if (pausa.desde === hoy) {
      desde = "hoy";
    }
    textoPausaVentana.textContent =
      "En pausa desde " + desde + ", " + hastaCuando(pausa) + ".";
    botonReanudar.textContent = "Reanudar";
  } else {
    campoPausaDesde.min = primerDiaPausable(habito);
    campoPausaDesde.value = hoy;
    campoPausaHasta.min = campoPausaDesde.min;
    campoPausaHasta.value = "";
  }
}

// «Pausar»: comprueba las fechas, guarda la pausa y cierra la ventana.
document.getElementById("boton-pausar").addEventListener("click", function () {
  const habito = habitoEditado;
  const desde = campoPausaDesde.value;
  const hasta = campoPausaHasta.value;
  const primero = primerDiaPausable(habito);

  if (desde === "") {
    errorHabito.textContent = "Elige desde qué día lo pausas.";
    return;
  }
  if (desde < primero) {
    errorHabito.textContent =
      "La pausa puede empezar, como muy pronto, el " + diaYMes(primero) + ".";
    return;
  }
  if (hasta !== "" && hasta < desde) {
    errorHabito.textContent =
      "El último día de la pausa no puede ser antes del primero.";
    return;
  }

  const pausa = { desde: desde };
  if (hasta !== "") {
    pausa.hasta = hasta;
  }
  if (!habito.pausas) {
    habito.pausas = [];
  }
  habito.pausas.push(pausa);
  guardarHabitos();
  actualizarTodo();
  ventanaHabito.close();
});

// «Reanudar» (o «Quitar la pausa»): si la pausa aún no ha empezado o empezó
// hoy, se quita entera; si empezó antes, acaba ayer (esos días siguen
// siendo de pausa y no rompen la racha).
botonReanudar.addEventListener("click", function () {
  const habito = habitoEditado;
  const pausa = pausaPendiente(habito);

  if (pausa.desde >= hoy) {
    habito.pausas.splice(habito.pausas.indexOf(pausa), 1);
    if (habito.pausas.length === 0) {
      delete habito.pausas;
    }
  } else {
    pausa.hasta = fechaMas(new Date(), -1).toLocaleDateString("en-CA");
  }
  guardarHabitos();
  actualizarTodo();
  ventanaHabito.close();
});

// «Cancelar»: cierra sin guardar.
document
  .getElementById("habito-cancelar")
  .addEventListener("click", function () {
    ventanaHabito.close();
  });

// Tocar fuera de la ventana (en el fondo oscuro) también la cierra: ese
// toque le llega al propio <dialog>, no a lo que hay dentro.
function cerrarAlTocarFuera(ventana) {
  ventana.addEventListener("click", function (evento) {
    if (evento.target === ventana) {
      ventana.close();
    }
  });
}

cerrarAlTocarFuera(ventanaHabito);

// ==========================================================================
// 7. AVISOS Y PIEZAS COMUNES
// La ventana de aviso de Ergon, en lugar de los alert() y confirm() del
// navegador (que no se pueden decorar y paran toda la página).
// ==========================================================================

// Piezas de la ventana de aviso.
const ventanaAviso = document.getElementById("ventana-aviso");
const textoAviso = document.getElementById("aviso-texto");
const botonAvisoSi = document.getElementById("aviso-si");
const botonAvisoNo = document.getElementById("aviso-no");

// Hace una pregunta en la ventana de aviso y espera la respuesta.
// Devuelve una promesa (Promise): una respuesta que llegará más tarde. Con
// «await preguntar(…)», el código se queda esperando y recibe true (el
// botón del sí) o false (el del no, Escape o tocar fuera).
// Los botones están en un <form method="dialog">: al pulsar uno, la ventana
// se cierra sola y guarda en returnValue el value del botón ("si" o "no").
function preguntar(mensaje, textoSi, textoNo) {
  textoAviso.textContent = mensaje;
  botonAvisoSi.textContent = textoSi;
  botonAvisoNo.textContent = textoNo || "";
  botonAvisoNo.hidden = !textoNo;
  ventanaAviso.returnValue = "";
  ventanaAviso.showModal();

  return new Promise(function (resolver) {
    // { once: true }: este «close» se escucha una sola vez
    ventanaAviso.addEventListener(
      "close",
      function () {
        resolver(ventanaAviso.returnValue === "si");
      },
      { once: true },
    );
  });
}

// Un aviso con un solo botón, «Entendido».
function avisar(mensaje) {
  return preguntar(mensaje, "Entendido");
}

cerrarAlTocarFuera(ventanaAviso);

// ---------- Piezas comunes ----------

// Convierte lo escrito en un número. Con decimales, la coma vale como punto
// (72,5 → 72.5); sin decimales, los puntos y comas de los miles se quitan
// (10.000 → 10000). Si no es un número, da NaN («no es un número»).
function leerNumero(texto, decimales) {
  if (decimales) {
    return Number(texto.replace(",", "."));
  }
  return Number(texto.replace(/[.,]/g, ""));
}

// Lee la cantidad de un hábito escrita a la española: «6,5» (o «6.5») es
// seis y medio, y «10.000», diez mil (un punto con tres cifras detrás es de
// los miles). Se queda con dos decimales como mucho. Si no es un número de
// 0 en adelante, da NaN.
function leerCantidad(texto) {
  let limpio = texto.trim().replace(/\s/g, "");
  if (limpio.includes(",")) {
    limpio = limpio.replace(/\./g, "").replace(",", ".");
  } else if (/^\d{1,3}(\.\d{3})+$/.test(limpio)) {
    limpio = limpio.replace(/\./g, "");
  }
  if (!/^\d+(\.\d+)?$/.test(limpio)) {
    return NaN;
  }
  return Math.round(Number(limpio) * 100) / 100;
}

// Un número para ponerlo en un campo: con coma y sin el punto de los miles
// (6.5 → «6,5»; 10000 → «10000»).
function numeroEnCampo(numero) {
  return String(numero).replace(".", ",");
}

// Una fecha "2026-10-16" escrita para leer: «16 de octubre de 2026».
function fechaLarga(clave) {
  return new Date(clave + "T00:00").toLocaleDateString("es-ES", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// Un párrafo con su clase (para no repetir siempre las mismas tres líneas).
function crearParrafo(texto, clase) {
  const parrafo = document.createElement("p");
  parrafo.classList.add(clase);
  parrafo.textContent = texto;
  return parrafo;
}

// Crea un botón con su clase y lo que hace al pulsarlo.
function crearBoton(texto, clase, alPulsar) {
  const boton = document.createElement("button");
  boton.type = "button";
  boton.classList.add(clase);
  boton.textContent = texto;
  boton.addEventListener("click", alPulsar);
  return boton;
}

// ==========================================================================
// 8. HOY · SUEÑO DE ANOCHE
// Por la mañana, en Hoy, una línea con el sueño de anoche, si ya ha llegado
// solo del reloj (bloque 24). Desde el 1 ene 2027 ya no se apunta a mano,
// y la intención del día y el diario de la noche van en el diario de papel.
// ==========================================================================

// La mañana empieza a las 4 y la noche, a las 20. De madrugada (antes de las
// 4) todavía es la noche del día anterior. Cambia estas horas si quieres.
const horaManana = 4;
const horaNoche = 20;

// ¿Es de noche? (de las 20 a las 4)
function esDeNoche() {
  const hora = new Date().getHours();
  return hora >= horaNoche || hora < horaManana;
}

// El día de esta mañana, como "2026-10-16": hoy o, de madrugada, el día
// que se acaba de vivir (la noche de anoche se guarda por este día).
function diaDelRitual() {
  const fecha = new Date();
  if (fecha.getHours() < horaManana) {
    fecha.setDate(fecha.getDate() - 1);
  }
  return fecha.toLocaleDateString("en-CA");
}

// Dibuja el sueño de anoche (solo por la mañana y si ya ha llegado): una
// línea que lo recuerda. Al tocarla se abre la noche (bloque 22), por si
// hay que borrarla porque se midió mal.
function mostrarSuenoDeAnoche() {
  const caja = document.getElementById("ritual");
  caja.innerHTML = "";
  const dia = diaDelRitual();
  const noche = sueno[dia];

  if (!esDeNoche() && noche) {
    const linea = crearBoton(
      "Anoche: " + textoNoche(noche) + ".",
      "recordatorio",
      function () {
        abrirVentanaSueno(dia);
      },
    );
    linea.title = "Ver el sueño de anoche";
    caja.append(linea);
  }

  caja.hidden = caja.children.length === 0;
}

// ==========================================================================
// 9. SEMANA
// Los siete días de esta semana, con el dios de cada día y lo cumplido.
// ==========================================================================

// Símbolo, dios y color (su metal en la alquimia) de cada día, de lunes a domingo.
const diosesSemana = [
  { simbolo: "☽", dios: "la Luna", color: "#8E9AA6" },
  { simbolo: "♂", dios: "Marte", color: "#A23B2A" },
  { simbolo: "☿", dios: "Mercurio", color: "#5E7C8C" },
  { simbolo: "♃", dios: "Júpiter", color: "#6B4C8A" },
  { simbolo: "♀", dios: "Venus", color: "#3F8A7A" },
  { simbolo: "♄", dios: "Saturno", color: "#55555E" },
  { simbolo: "☉", dios: "el Sol", color: "#C9A23A" },
];

// Dibuja la semana actual con cuántos hábitos se cumplieron cada día. Los
// días que aún se pueden corregir (hasta 7 atrás) se pueden tocar: la lista
// de Hoy pasa a ese día (bloque 5), que queda marcado con la clase «viendo».
function mostrarHistorial() {
  const contenedor = document.getElementById("semana");
  contenedor.innerHTML = "";

  // Lunes de esta semana
  const lunes = new Date();
  lunes.setDate(lunes.getDate() - ((lunes.getDay() + 6) % 7));

  for (let i = 0; i < 7; i++) {
    const fecha = new Date(lunes);
    fecha.setDate(lunes.getDate() + i);
    const clave = fecha.toLocaleDateString("en-CA");
    const resumen = resumenDelDia(fecha);

    // Casilla del día: verde si se cumplió todo, borde terracota si es hoy, clara si es futuro
    const dia = document.createElement("div");
    dia.classList.add("dia");

    if (resumen.tocan > 0 && resumen.cumplidos === resumen.tocan) {
      dia.classList.add("cumplido");
    }
    if (clave === hoy) {
      dia.classList.add("hoy");
    }
    if (clave > hoy) {
      dia.classList.add("futuro");
    }
    if (clave === diaVisible && clave !== hoy) {
      dia.classList.add("viendo");
    }

    // Un día que aún se puede corregir: se toca (o, con el teclado, Intro o
    // espacio) para verlo en la lista
    if (clave <= hoy && clave >= primerDiaCorregible()) {
      dia.classList.add("corregible");
      dia.setAttribute("role", "button");
      dia.tabIndex = 0;
      dia.setAttribute(
        "aria-label",
        "Ver " +
          fecha.toLocaleDateString("es-ES", {
            weekday: "long",
            day: "numeric",
          }) +
          " en la lista",
      );
      dia.addEventListener("click", function () {
        verDia(clave);
        document.querySelector(".dia-habitos").scrollIntoView();
      });
      dia.addEventListener("keydown", function (evento) {
        if (evento.key === "Enter" || evento.key === " ") {
          evento.preventDefault();
          dia.click();
        }
      });
    }

    const nombreDia = document.createElement("span");
    nombreDia.classList.add("nombre-dia");
    nombreDia.textContent = fecha.toLocaleDateString("es-ES", {
      weekday: "short",
    });

    // Símbolo y color del dios del día (\uFE0E: que se vea como letra, no como emoji)
    const simbolo = document.createElement("span");
    simbolo.classList.add("simbolo-dia");
    simbolo.textContent = diosesSemana[i].simbolo + "\uFE0E";
    simbolo.style.color = diosesSemana[i].color;
    dia.title = "Día de " + diosesSemana[i].dios;

    // Cumplidos / los que tocaban ese día (— si no tocaba ninguno)
    const marcador = document.createElement("span");

    if (resumen.tocan === 0) {
      marcador.textContent = "—";
    } else {
      marcador.textContent = resumen.cumplidos + "/" + resumen.tocan;
    }

    dia.appendChild(simbolo);
    dia.appendChild(nombreDia);
    dia.appendChild(marcador);
    contenedor.appendChild(dia);
  }
}

// «Semana del 12 de octubre»
function nombreSemana(clave) {
  return (
    "Semana del " +
    new Date(clave + "T00:00").toLocaleDateString("es-ES", {
      day: "numeric",
      month: "long",
    })
  );
}

// ==========================================================================
// 10. CONSTANCIA
// Cuántas veces se ha cumplido cada hábito en los últimos 30 días.
// ==========================================================================

// Constancia de un hábito: de los últimos 30 días que tocaba, en cuántos se
// cumplió. Hoy solo cuenta si ya está cumplido o ya no tiene remedio (si
// no, aún hay tiempo). Los de «unas veces por semana» cuentan semanas.
function constancia(habito) {
  if (habito.frecuencia === "semanal") {
    return constanciaSemanas(habito);
  }

  let cumplidos = 0;
  let posibles = 0;
  const fecha = new Date();
  fecha.setDate(fecha.getDate() - 29);

  for (let i = 0; i < 30; i++) {
    const clave = fecha.toLocaleDateString("en-CA");
    const reglas = reglasEn(habito, clave);
    const cumplido = estaCumplido(reglas, registro[clave] || {});
    const yaCuenta = clave < hoy || cumplido || hoyYaFallado(habito);

    if (tocaEn(reglas, fecha) && yaCuenta) {
      posibles++;
      if (cumplido) {
        cumplidos++;
      }
    }

    fecha.setDate(fecha.getDate() + 1);
  }

  return { cumplidos: cumplidos, posibles: posibles, enSemanas: false };
}

// Constancia de los de «unas veces por semana»: de las últimas 4 semanas
// (esta incluida, si ya se llegó o ya no da tiempo), cuántas se cumplieron.
// Una semana con algún día en pausa solo cuenta si se llegó.
function constanciaSemanas(habito) {
  let cumplidos = 0;
  let posibles = 0;
  const lunes = lunesDe(new Date());
  const inicio = inicioDe(habito);

  for (let i = 0; i < 4; i++) {
    const domingo = new Date(lunes);
    domingo.setDate(domingo.getDate() + 6);

    // Solo las semanas desde que empezó el hábito
    if (domingo.toLocaleDateString("en-CA") >= inicio) {
      const cumplida = semanaCumplida(habito, lunes);
      const yaCuenta = i > 0 || cumplida || hoyYaFallado(habito);
      const conPausa = !cumplida && semanaConPausa(habito, lunes);
      if (yaCuenta && !conPausa) {
        posibles++;
        if (cumplida) {
          cumplidos++;
        }
      }
    }

    lunes.setDate(lunes.getDate() - 7);
  }

  return { cumplidos: cumplidos, posibles: posibles, enSemanas: true };
}

// Dibuja una fila por hábito: icono, nombre, barra y «26 de 30 días».
// Los que hoy están en pausa no salen. Si no queda ninguno, la sección se
// esconde.
function mostrarConstancia() {
  const lista = document.getElementById("lista-constancia");
  lista.innerHTML = "";
  const activos = habitos.filter(function (habito) {
    return !pausaEn(habito, hoy);
  });
  document.getElementById("seccion-constancia").hidden = activos.length === 0;

  activos.forEach(function (habito) {
    const datos = constancia(habito);

    const fila = document.createElement("li");

    const nombre = document.createElement("span");
    nombre.classList.add("constancia-nombre");
    nombre.textContent = habito.nombre;

    // La barra de progreso, la misma de las metas
    const barra = document.createElement("div");
    barra.classList.add("barra");
    const relleno = document.createElement("div");
    relleno.classList.add("barra-relleno");
    if (datos.posibles > 0) {
      relleno.style.width =
        Math.round((datos.cumplidos / datos.posibles) * 100) + "%";
    } else {
      relleno.style.width = "0%";
    }
    barra.append(relleno);

    // «26 de 30 días», «3 de 4 semanas» o, si aún no ha tocado, «empieza hoy»
    const cifra = document.createElement("span");
    cifra.classList.add("constancia-cifra");
    if (datos.posibles === 0) {
      cifra.textContent = "empieza hoy";
    } else if (datos.enSemanas) {
      let semanas = " semanas";
      if (datos.posibles === 1) {
        semanas = " semana";
      }
      cifra.textContent = datos.cumplidos + " de " + datos.posibles + semanas;
    } else {
      cifra.textContent = datos.cumplidos + " de " + textoDias(datos.posibles);
    }

    fila.append(crearIcono(iconoDe(habito)), nombre, cifra, barra);
    lista.append(fila);
  });
}

// ==========================================================================
// 11. MOSAICO DEL MES
// Cada día es una tesela que se colorea según lo cumplido; los perfectos, en oro.
// ==========================================================================

// Mes que se ve en el mosaico (siempre en su día 1). Las flechas lo cambian.
const mesVisible = new Date();
mesVisible.setDate(1);

// Nivel de la tesela: 0 nada, 1 algo, 2 la mitad o más, 3 todo (oro).
function nivelDelDia(fecha) {
  const resumen = resumenDelDia(fecha);
  if (resumen.tocan === 0) {
    return 0;
  }

  const proporcion = resumen.cumplidos / resumen.tocan;
  if (proporcion === 1) {
    return 3;
  } else if (proporcion >= 0.5) {
    return 2;
  } else if (proporcion > 0) {
    return 1;
  }
  return 0;
}

// Dibuja el mosaico del mes que se está viendo.
function mostrarMosaico() {
  const contenedor = document.getElementById("mosaico");
  contenedor.innerHTML = "";

  const anio = mesVisible.getFullYear();
  const mes = mesVisible.getMonth();
  document.getElementById("mosaico-titulo").textContent =
    mesVisible.toLocaleDateString("es-ES", { month: "long", year: "numeric" });

  // Días que tiene el mes y huecos hasta su primer día (la semana empieza en lunes)
  const diasDelMes = new Date(anio, mes + 1, 0).getDate();
  const huecos = (new Date(anio, mes, 1).getDay() + 6) % 7;

  for (let i = 0; i < huecos; i++) {
    contenedor.appendChild(document.createElement("span"));
  }

  let perfectos = 0;
  let vividos = 0;

  // Una tesela por día. Los futuros, sin color; los vividos, según su nivel
  for (let dia = 1; dia <= diasDelMes; dia++) {
    const fecha = new Date(anio, mes, dia);
    const clave = fecha.toLocaleDateString("en-CA");

    const tesela = document.createElement("span");
    tesela.classList.add("tesela");
    tesela.textContent = dia;
    tesela.title = fecha.toLocaleDateString("es-ES", {
      weekday: "long",
      day: "numeric",
      month: "long",
    });

    if (clave > hoy) {
      tesela.classList.add("futura");
    } else {
      const nivel = nivelDelDia(fecha);
      tesela.classList.add("nivel-" + nivel);
      vividos++;
      if (nivel === 3) {
        perfectos++;
      }
    }
    if (clave === hoy) {
      tesela.classList.add("hoy");
    }

    contenedor.appendChild(tesela);
  }

  // Resumen: días perfectos del mes
  document.getElementById("mosaico-resumen").textContent =
    perfectos + " de " + vividos + " días con todas tus disciplinas cumplidas";
}

// ¿Se está enrollando el pergamino? Mientras dura, las flechas no hacen nada.
let enrollando = false;

// Cambia de mes con la animación del pergamino: la hoja se enrolla, cambia el
// mes y se vuelve a desenrollar. paso: -1 (mes anterior) o 1 (mes siguiente).
async function cambiarMes(paso) {
  if (enrollando) {
    return;
  }

  // Con «reducir movimiento» activado en el móvil, se cambia sin animación
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    mesVisible.setMonth(mesVisible.getMonth() + paso);
    mostrarMosaico();
    return;
  }

  enrollando = true;
  const hoja = document.getElementById("mosaico-hoja");
  const rodillo = document.getElementById("mosaico-rodillo");

  // Hacia delante, la hoja se enrolla hacia arriba; hacia atrás, hacia abajo.
  // clip-path: inset(arriba derecha abajo izquierda) recorta la hoja, y el
  // rodillo va siempre por el borde que se está recortando.
  const abierta = "inset(0 0 0 0)";
  let enrollada = "inset(0 0 100% 0)";
  let bordeAbierto = "100%";
  let bordeEnrollado = "0%";
  if (paso < 0) {
    enrollada = "inset(100% 0 0 0)";
    bordeAbierto = "0%";
    bordeEnrollado = "100%";
  }

  // 1. Enrollar
  const enrollar = { duration: 350, easing: "ease-in", fill: "forwards" };
  const hojaSube = hoja.animate(
    [{ clipPath: abierta }, { clipPath: enrollada }],
    enrollar,
  );
  const rodilloSube = rodillo.animate(
    [
      { top: bordeAbierto, opacity: 1 },
      { top: bordeEnrollado, opacity: 1 },
    ],
    enrollar,
  );
  await rodilloSube.finished;

  // 2. Con la hoja enrollada, cambiar de mes
  mesVisible.setMonth(mesVisible.getMonth() + paso);
  mostrarMosaico();

  // 3. Desenrollar
  const desenrollar = { duration: 450, easing: "ease-out", fill: "forwards" };
  const hojaBaja = hoja.animate(
    [{ clipPath: enrollada }, { clipPath: abierta }],
    desenrollar,
  );
  const rodilloBaja = rodillo.animate(
    [
      { top: bordeEnrollado, opacity: 1 },
      { top: bordeAbierto, opacity: 1 },
    ],
    desenrollar,
  );
  hojaSube.cancel();
  rodilloSube.cancel();
  await rodilloBaja.finished;

  // 4. Quitar las animaciones: la hoja queda abierta y el rodillo, escondido
  hojaBaja.cancel();
  rodilloBaja.cancel();
  enrollando = false;
}

// Flechas para ir al mes anterior y al siguiente.
document.getElementById("mes-anterior").addEventListener("click", function () {
  cambiarMes(-1);
});

document.getElementById("mes-siguiente").addEventListener("click", function () {
  cambiarMes(1);
});

// ==========================================================================
// 12. METAS · TARJETAS
// Objetivos divididos en pasos. Las cumplidas pasan a «Laureles», con su
// corona y el día de la victoria. Las metas nuevas se crean con «+ Nueva
// meta», en su ventana (bloque 13).
// ==========================================================================

// Índice (posición en «metas») de la meta recién creada: su
// tarjeta brilla un momento.
let metaRecienCreada = null;

// ¿Está cumplida la meta? Sí, si todos sus pasos están hechos.
// every: ¿lo cumplen todos? (some, en cambio, pregunta si alguno).
function metaCumplida(meta) {
  return meta.pasos.every(function (paso) {
    return paso.completado;
  });
}

// Apunta el día de la victoria cuando una meta pasa a estar cumplida y lo
// borra si deja de estarlo (al desmarcar un paso o añadir uno nuevo).
// Las cumplidas antes de esta lección no tienen fecha: no se inventa.
function apuntarVictoria(meta, estabaCumplida) {
  const cumplida = metaCumplida(meta);
  if (cumplida && !estabaCumplida) {
    meta.victoria = hoy;
  }
  if (!cumplida) {
    delete meta.victoria;
  }
}

// Dibuja las metas: las pendientes arriba y las cumplidas en «Laureles»,
// con su corona y el día de la victoria.
function mostrarMetas() {
  const contenedor = document.getElementById("lista-metas");
  const contenedorCumplidas = document.getElementById("lista-cumplidas");
  const seccionCumplidas = document.getElementById("seccion-cumplidas");
  contenedor.innerHTML = "";
  contenedorCumplidas.innerHTML = "";

  metas.forEach(function (meta, posicion) {
    // 1. Contar los pasos completados
    let hechos = 0;
    meta.pasos.forEach(function (paso) {
      if (paso.completado) {
        hechos++;
      }
    });

    const porcentaje = Math.round((hechos / meta.pasos.length) * 100);
    const cumplida = metaCumplida(meta);

    // 2. Crear las piezas de la tarjeta
    const tarjeta = document.createElement("article");
    tarjeta.classList.add("meta");

    if (cumplida) {
      tarjeta.classList.add("cumplida");
    }

    // La recién creada brilla un momento
    if (posicion === metaRecienCreada) {
      tarjeta.classList.add("recien-creada");
    }

    const area = document.createElement("span");
    area.classList.add("meta-area");
    area.textContent = meta.area;

    const titulo = document.createElement("h3");
    titulo.textContent = meta.titulo;

    const barra = document.createElement("div");
    barra.classList.add("barra");
    const relleno = document.createElement("div");
    relleno.classList.add("barra-relleno");
    relleno.style.width = porcentaje + "%";
    barra.appendChild(relleno);

    // «5 pasos cumplidos» y «2 de 5 pasos», en singular si solo hay uno
    let pasosCumplidos = meta.pasos.length + " pasos cumplidos";
    let deLosPasos = " de " + meta.pasos.length + " pasos";
    if (meta.pasos.length === 1) {
      pasosCumplidos = "1 paso cumplido";
      deLosPasos = " de 1 paso";
    }

    const progreso = document.createElement("p");
    progreso.classList.add("meta-progreso");
    if (cumplida) {
      progreso.textContent = "Victoria · " + pasosCumplidos;
    } else {
      progreso.textContent = hechos + deLosPasos;
    }

    const vinculo = document.createElement("p");
    vinculo.classList.add("meta-habito");

    if (meta.habito) {
      const racha = calcularRacha(meta.habito);
      const habitoMeta = habitos.find(function (h) {
        return h.id === meta.habito;
      });
      const enSemanas =
        habitoMeta !== undefined && habitoMeta.frecuencia === "semanal";

      let texto = "Impulsada por: " + nombreHabito(meta.habito);
      if (racha > 0) {
        texto = texto + " · " + textoRacha(racha, enSemanas);
      }
      vinculo.textContent = texto;
    }

    // 3. Crear la lista de pasos, cada uno con su casilla
    const listaPasos = document.createElement("ul");
    listaPasos.classList.add("meta-pasos");

    meta.pasos.forEach(function (paso) {
      const item = document.createElement("li");
      const etiqueta = document.createElement("label");

      const casillaPaso = document.createElement("input");
      casillaPaso.type = "checkbox";
      casillaPaso.checked = paso.completado;

      casillaPaso.addEventListener("change", function () {
        const estabaCumplida = metaCumplida(meta);
        paso.completado = casillaPaso.checked;
        apuntarVictoria(meta, estabaCumplida);
        guardarMetas();
        mostrarMetas();
      });

      etiqueta.append(casillaPaso, paso.texto);

      if (paso.completado) {
        item.classList.add("completado");
      }

      item.appendChild(etiqueta);
      listaPasos.appendChild(item);
    });

    // 4. Montar la tarjeta y colocarla en la página

    // Botón del lápiz, en la esquina: abre la ventana para editar o borrar
    const botonEditar = document.createElement("button");
    botonEditar.type = "button";
    botonEditar.classList.add("boton-editar", "meta-editar");
    botonEditar.title = "Editar meta";
    botonEditar.setAttribute("aria-label", "Editar «" + meta.titulo + "»");
    botonEditar.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#editar"></use></svg>';

    botonEditar.addEventListener("click", function () {
      abrirVentanaMeta(meta);
    });

    tarjeta.appendChild(botonEditar);

    if (cumplida) {
      const laurel = document.createElement("div");
      laurel.classList.add("laurel");
      laurel.innerHTML =
        '<svg viewBox="0 0 100 100"><use href="#laurel"></use></svg>';
      tarjeta.appendChild(laurel);

      // El día de la victoria, bajo la corona: «16 de octubre de 2026»
      if (meta.victoria) {
        const fecha = document.createElement("p");
        fecha.classList.add("meta-victoria");
        fecha.textContent = fechaLarga(meta.victoria);
        tarjeta.appendChild(fecha);
      }
    }

    tarjeta.appendChild(area);
    tarjeta.appendChild(titulo);
    tarjeta.appendChild(barra);
    tarjeta.appendChild(progreso);
    tarjeta.appendChild(vinculo);

    if (cumplida) {
      const detalles = document.createElement("details");
      const resumen = document.createElement("summary");
      resumen.textContent = "Ver los pasos";
      detalles.append(resumen, listaPasos);
      tarjeta.appendChild(detalles);
      contenedorCumplidas.appendChild(tarjeta);
    } else {
      tarjeta.appendChild(listaPasos);
      contenedor.appendChild(tarjeta);
    }
  });

  if (metas.length === 0) {
    contenedor.innerHTML =
      "<p class='sin-metas'>No hay metas registradas. Toda gran obra comienza con la primera piedra.</p>";
  } else if (contenedor.children.length === 0) {
    contenedor.innerHTML =
      "<p class='sin-metas'>Todas tus metas están cumplidas. ¿Cuál será la siguiente?</p>";
  }

  seccionCumplidas.hidden = contenedorCumplidas.children.length === 0;

  // Llevar la vista hasta la meta recién creada (una sola vez)
  const nueva = document.querySelector(".meta.recien-creada");
  if (nueva) {
    nueva.scrollIntoView({ block: "center" });
    metaRecienCreada = null;
  }
}

// ==========================================================================
// 13. METAS · VENTANA DE LA META
// «+ Nueva meta» la abre vacía para crear una; el lápiz de cada tarjeta, con
// sus datos, para cambiarla o borrarla.
// ==========================================================================

// Piezas de la ventana.
const ventanaMeta = document.getElementById("ventana-meta");
const formMeta = document.getElementById("form-meta");
const selectHabito = document.getElementById("meta-habito");
const campoPasos = document.getElementById("meta-pasos");
const errorMeta = document.getElementById("meta-error");

// La meta que se está editando (null: se está creando una nueva).
let metaEditada = null;

// Rellena el desplegable de hábitos para vincular la meta.
function rellenarSelectHabitos() {
  selectHabito.innerHTML = "<option value=''>Sin hábito vinculado</option>";

  habitos.forEach(function (habito) {
    const opcion = document.createElement("option");
    opcion.value = habito.id;
    opcion.textContent = habito.nombre;
    selectHabito.appendChild(opcion);
  });
}

// «+ Nueva meta» (en Metas): la ventana vacía.
function abrirVentanaMetaNueva() {
  metaEditada = null;
  rellenarSelectHabitos();
  document.getElementById("meta-titulo-ventana").textContent = "Nueva meta";
  document.getElementById("meta-nota").hidden = true;
  document.getElementById("meta-eliminar").hidden = true;

  document.getElementById("meta-titulo").value = "";
  document.getElementById("meta-area").value = "Hábitos";
  selectHabito.value = "";
  campoPasos.value = "";

  errorMeta.textContent = "";
  ventanaMeta.showModal();
}

document
  .getElementById("boton-nueva-meta")
  .addEventListener("click", abrirVentanaMetaNueva);

// Abre la ventana con los datos de la meta (el lápiz). Los pasos van uno
// por línea.
function abrirVentanaMeta(meta) {
  metaEditada = meta;
  rellenarSelectHabitos();
  document.getElementById("meta-titulo-ventana").textContent = "Editar meta";
  document.getElementById("meta-nota").hidden = false;
  document.getElementById("meta-eliminar").hidden = false;

  document.getElementById("meta-titulo").value = meta.titulo;
  document.getElementById("meta-area").value = meta.area;
  selectHabito.value = meta.habito;
  campoPasos.value = meta.pasos
    .map(function (paso) {
      return paso.texto;
    })
    .join("\n");

  errorMeta.textContent = "";
  ventanaMeta.showModal();
}

// Al pulsar «Guardar»: cada línea del texto es un paso (hace falta al menos
// uno). Crea la meta o la cambia; al cambiarla, los pasos que se quedan
// igual conservan si estaban hechos.
formMeta.addEventListener("submit", function (event) {
  event.preventDefault();

  const titulo = document.getElementById("meta-titulo").value.trim();
  const area = document.getElementById("meta-area").value;
  const habito = selectHabito.value;
  const lineas = campoPasos.value.trim().split("\n");

  if (titulo === "") {
    errorMeta.textContent = "Escribe qué quieres conseguir.";
    return;
  }

  const pasos = [];
  lineas.forEach(function (linea) {
    const texto = linea.trim();
    if (texto === "") {
      return;
    }

    // ¿Ya existía este paso? Entonces sigue hecho (o sin hacer) como estaba
    let completado = false;
    const pasosDeAntes = metaEditada ? metaEditada.pasos : [];
    const antiguo = pasosDeAntes.find(function (paso) {
      return paso.texto === texto;
    });
    if (antiguo) {
      completado = antiguo.completado;
    }
    pasos.push({ texto: texto, completado: completado });
  });

  if (pasos.length === 0) {
    errorMeta.textContent = "Añade al menos un paso para la meta.";
    return;
  }

  if (metaEditada === null) {
    // Una nueva: al final de la lista, y su tarjeta brilla un momento
    metas.push({ titulo: titulo, area: area, habito: habito, pasos: pasos });
    metaRecienCreada = metas.length - 1;
  } else {
    const estabaCumplida = metaCumplida(metaEditada);
    metaEditada.titulo = titulo;
    metaEditada.area = area;
    metaEditada.habito = habito;
    metaEditada.pasos = pasos;
    apuntarVictoria(metaEditada, estabaCumplida);
  }

  guardarMetas();
  mostrarMetas();
  ventanaMeta.close();
});

// «Eliminar»: borra la meta después de preguntar.
document
  .getElementById("meta-eliminar")
  .addEventListener("click", async function () {
    const borrar = await preguntar(
      "¿Eliminar la meta «" + metaEditada.titulo + "»?",
      "Eliminar",
      "Cancelar",
    );
    if (borrar) {
      metas.splice(metas.indexOf(metaEditada), 1);
      guardarMetas();
      mostrarMetas();
      ventanaMeta.close();
    }
  });

// «Cancelar» y tocar fuera: cierran sin guardar.
document.getElementById("meta-cancelar").addEventListener("click", function () {
  ventanaMeta.close();
});

cerrarAlTocarFuera(ventanaMeta);

// ==========================================================================
// 14. PERFIL
// En Archivo: nombre, edad, altura y peso, con el historial del peso. Se
// cambia en la ventana de perfil. Todo es opcional.
// ==========================================================================

// Piezas de la ventana de perfil.
const ventanaPerfil = document.getElementById("ventana-perfil");
const formPerfil = document.getElementById("form-perfil");
const campoPerfilNombre = document.getElementById("perfil-nombre");
const campoNacimiento = document.getElementById("perfil-nacimiento");
const campoAltura = document.getElementById("perfil-altura");
const campoPeso = document.getElementById("perfil-peso");
const errorPerfil = document.getElementById("perfil-error");

// El nacimiento no puede ser futuro.
campoNacimiento.max = hoy;

// Años cumplidos a partir de la fecha de nacimiento ("2004-10-03").
// Se restan los años y, si este año aún no ha llegado el cumpleaños, uno
// menos.
function edadDe(nacimiento) {
  const hoyFecha = new Date();
  const fecha = new Date(nacimiento + "T00:00");
  let edad = hoyFecha.getFullYear() - fecha.getFullYear();
  const cumpleEsteAno = new Date(
    hoyFecha.getFullYear(),
    fecha.getMonth(),
    fecha.getDate(),
  );
  if (hoyFecha < cumpleEsteAno) {
    edad--;
  }
  return edad;
}

// Los pesos apuntados (del más antiguo al más nuevo), o una lista vacía.
function pesosDe() {
  return perfil.pesos || [];
}

// Un número de kilos para leer: 72.5 → «72,5 kg».
function textoKilos(kilos) {
  return kilos.toLocaleString("es-ES") + " kg";
}

// Dibuja el perfil en Archivo y el historial del peso (los 6 últimos, del
// más nuevo al más antiguo, con lo que ha cambiado desde el anterior).
function mostrarPerfil() {
  const datos = document.getElementById("perfil-datos");
  datos.innerHTML = "";

  const lineas = [];
  if (perfil.nombre) {
    lineas.push(["Nombre", perfil.nombre]);
  }
  if (perfil.nacimiento) {
    lineas.push(["Edad", edadDe(perfil.nacimiento) + " años"]);
  }
  if (perfil.altura) {
    lineas.push(["Altura", perfil.altura + " cm"]);
  }
  const pesos = pesosDe();
  if (pesos.length > 0) {
    lineas.push(["Peso", textoKilos(pesos[pesos.length - 1].kilos)]);
  }

  if (lineas.length === 0) {
    datos.append(
      crearParrafo(
        "Aún no has rellenado tu perfil. Todo es opcional.",
        "pie-texto",
      ),
    );
  }

  // Cada dato en una fila: el nombre a la izquierda y el valor a la derecha
  lineas.forEach(function (linea) {
    const fila = document.createElement("p");
    fila.classList.add("perfil-fila");
    const nombre = document.createElement("span");
    nombre.textContent = linea[0];
    const valor = document.createElement("strong");
    valor.textContent = linea[1];
    fila.append(nombre, valor);
    datos.append(fila);
  });

  // Historial del peso
  const historial = document.getElementById("historial-peso");
  historial.innerHTML = "";
  historial.hidden = pesos.length < 2;

  if (pesos.length >= 2) {
    historial.append(crearParrafo("Historial del peso", "perfil-subtitulo"));
    const lista = document.createElement("ul");

    // Desde el último hacia atrás, como mucho 6
    for (let i = pesos.length - 1; i >= 0 && i >= pesos.length - 6; i--) {
      const item = document.createElement("li");
      let texto =
        new Date(pesos[i].fecha + "T00:00").toLocaleDateString("es-ES", {
          day: "numeric",
          month: "short",
          year: "numeric",
        }) +
        " · " +
        textoKilos(pesos[i].kilos);

      // La diferencia con el anterior: «(−0,4)» o «(+1,2)». toFixed(1) deja
      // un decimal y evita cosas como 0,40000000001
      if (i > 0) {
        const diferencia = pesos[i].kilos - pesos[i - 1].kilos;
        let signo = "+";
        if (diferencia < 0) {
          signo = "−";
        }
        texto =
          texto +
          " (" +
          signo +
          Math.abs(diferencia).toFixed(1).replace(".", ",") +
          ")";
      }

      item.textContent = texto;

      // × para borrar un peso mal apuntado
      const posicion = i;
      const borrar = crearBoton("×", "perfil-borrar", async function () {
        const si = await preguntar(
          "¿Borrar el peso del " + fechaLarga(pesos[posicion].fecha) + "?",
          "Borrar",
          "Cancelar",
        );
        if (si) {
          pesos.splice(posicion, 1);
          guardarPerfil();
          mostrarPerfil();
        }
      });
      borrar.setAttribute("aria-label", "Borrar este peso");
      item.append(borrar);
      lista.append(item);
    }
    historial.append(lista);
  }
}

// Abre la ventana de perfil con los datos puestos. El peso es el de hoy (si
// ya se apuntó hoy, sale para corregirlo).
function abrirVentanaPerfil() {
  campoPerfilNombre.value = perfil.nombre || "";
  campoNacimiento.value = perfil.nacimiento || "";
  campoAltura.value = perfil.altura || "";

  const pesos = pesosDe();
  const ultimo = pesos[pesos.length - 1];
  if (ultimo && ultimo.fecha === hoy) {
    campoPeso.value = ultimo.kilos.toLocaleString("es-ES");
  } else {
    campoPeso.value = "";
  }

  errorPerfil.textContent = "";
  ventanaPerfil.showModal();
}

// Al pulsar «Guardar»: comprueba los datos y los guarda. Lo que se deja
// vacío se borra del perfil (delete). El peso de hoy se añade al historial
// (o corrige el de hoy, si ya había uno).
formPerfil.addEventListener("submit", function (evento) {
  evento.preventDefault();

  const nombre = campoPerfilNombre.value.trim();
  const nacimiento = campoNacimiento.value;
  const altura = campoAltura.value.trim();
  const peso = campoPeso.value.trim();

  if (nacimiento > hoy) {
    errorPerfil.textContent = "La fecha de nacimiento aún no ha llegado.";
    return;
  }

  const alturaNumero = leerNumero(altura, false);
  if (altura !== "" && !(alturaNumero >= 50 && alturaNumero <= 250)) {
    errorPerfil.textContent = "Escribe la altura en centímetros, p. ej. 175.";
    return;
  }

  const pesoNumero = leerNumero(peso, true);
  if (peso !== "" && !(pesoNumero >= 20 && pesoNumero <= 400)) {
    errorPerfil.textContent = "Escribe el peso en kilos, p. ej. 72,5.";
    return;
  }

  if (nombre) {
    perfil.nombre = nombre;
  } else {
    delete perfil.nombre;
  }

  if (nacimiento) {
    perfil.nacimiento = nacimiento;
  } else {
    delete perfil.nacimiento;
  }

  if (altura) {
    perfil.altura = alturaNumero;
  } else {
    delete perfil.altura;
  }

  if (peso) {
    const pesos = pesosDe();
    const ultimo = pesos[pesos.length - 1];
    if (ultimo && ultimo.fecha === hoy) {
      ultimo.kilos = pesoNumero;
    } else {
      pesos.push({ fecha: hoy, kilos: pesoNumero });
    }
    perfil.pesos = pesos;
  }

  guardarPerfil();
  actualizarTodo();
  ventanaPerfil.close();
});

// Botones de la ventana y de Archivo.
document
  .getElementById("perfil-cancelar")
  .addEventListener("click", function () {
    ventanaPerfil.close();
  });

document
  .getElementById("boton-editar-perfil")
  .addEventListener("click", abrirVentanaPerfil);

cerrarAlTocarFuera(ventanaPerfil);

// ==========================================================================
// 15. COPIA DE SEGURIDAD Y EMPEZAR DE CERO
// Descargar todos los datos en un archivo y restaurarlos después. Ergon
// recuerda el día de la última copia y avisa si hace una semana o más.
// «Borrar todos mis datos» los borra para empezar de cero.
// ==========================================================================

// Datos que entran en la copia.
const claves = [
  "ergon-registro",
  "ergon-habitos",
  "ergon-metas",
  "ergon-perfil",
  "ergon-rituales",
  "ergon-revisiones",
  "ergon-conversaciones",
  "ergon-sueno",
  "ergon-entrenos",
];

// El día de la última copia se guarda aparte, en «ergon-ultima-copia»: no
// va dentro de la copia porque es de este dispositivo. Los recordatorios
// tampoco van: son ajustes, no datos (y ya los guarda la nube).

// Junta los datos en un archivo .json y lo descarga.
function descargarCopia() {
  const copia = { app: "Ergon", fecha: hoy, datos: {} };

  claves.forEach(function (clave) {
    copia.datos[clave] = JSON.parse(localStorage.getItem(clave));
  });

  const archivo = new Blob([JSON.stringify(copia, null, 2)], {
    type: "application/json",
  });
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(archivo);
  enlace.download = "ergon-copia-" + hoy + ".json";
  enlace.click();

  // El enlace se borra al cabo de un segundo: si se borra en el acto,
  // Safari a veces no llega a descargar el archivo
  setTimeout(function () {
    URL.revokeObjectURL(enlace.href);
  }, 1000);

  localStorage.setItem("ergon-ultima-copia", hoy);
  mostrarAvisoCopia();
}

// Días que han pasado desde la última copia (null si nunca se ha hecho).
function diasDesdeLaCopia() {
  const ultima = localStorage.getItem("ergon-ultima-copia");
  if (!ultima) {
    return null;
  }
  return Math.round(
    (new Date(hoy + "T00:00") - new Date(ultima + "T00:00")) / 86400000,
  );
}

// Pone «Última copia: hace N días» en Archivo y, en Hoy, el aviso si hace 7
// días o más (o si nunca se ha hecho y ya hay algo que perder). Con la
// cuenta abierta no hay aviso: los datos ya están también en la nube (la
// copia sigue en Archivo, por si acaso).
function mostrarAvisoCopia() {
  const dias = diasDesdeLaCopia();
  const ultimaCopia = document.getElementById("ultima-copia");

  if (dias === null) {
    ultimaCopia.textContent = "Aún no has descargado ninguna copia aquí.";
  } else if (dias === 0) {
    ultimaCopia.textContent = "Última copia: hoy.";
  } else if (dias === 1) {
    ultimaCopia.textContent = "Última copia: ayer.";
  } else {
    ultimaCopia.textContent = "Última copia: hace " + dias + " días.";
  }
  if (sesion !== null) {
    ultimaCopia.textContent =
      ultimaCopia.textContent +
      " Con la cuenta abierta, tus datos también están en la nube.";
  }

  const aviso = document.getElementById("aviso-copia");
  const textoAviso = document.getElementById("aviso-copia-texto");
  const hayDatos = habitos.length > 0 || metas.length > 0;

  aviso.hidden = sesion !== null || !hayDatos || (dias !== null && dias < 7);

  if (dias === null) {
    textoAviso.textContent =
      "Aún no has guardado ninguna copia de tus datos. Si borras la app, se pierden.";
  } else {
    textoAviso.textContent =
      "Hace " + dias + " días que no guardas una copia de tus datos.";
  }
}

// Los botones «Descargar copia» (Archivo) y «Hacer copia ahora» (Hoy).
document
  .getElementById("boton-exportar")
  .addEventListener("click", descargarCopia);
document
  .getElementById("aviso-copia-boton")
  .addEventListener("click", descargarCopia);

// «Restaurar copia»: lee el archivo, pide confirmación, sustituye los
// datos y recarga la app.
document
  .getElementById("archivo-importar")
  .addEventListener("change", async function (evento) {
    const archivo = evento.target.files[0];
    evento.target.value = "";
    if (!archivo) {
      return;
    }

    try {
      const copia = JSON.parse(await archivo.text());

      if (copia.app !== "Ergon") {
        throw new Error("El archivo no es una copia de Ergon");
      }

      const seguir = await preguntar(
        "Esto sustituirá tus datos actuales por los de la copia del " +
          fechaLarga(copia.fecha) +
          ". ¿Continuar?",
        "Restaurar",
        "Cancelar",
      );
      if (!seguir) {
        return;
      }

      claves.forEach(function (clave) {
        const valor = copia.datos[clave];
        if (valor === null || valor === undefined) {
          localStorage.removeItem(clave);
        } else {
          localStorage.setItem(clave, JSON.stringify(valor));
        }
      });

      // Los datos ahora son los de esa copia: su día pasa a ser la última copia
      localStorage.setItem("ergon-ultima-copia", copia.fecha);

      // Con la cuenta unida, la copia sustituirá también lo de la nube
      // (bloque 17, sustituirNube)
      if (localStorage.getItem("ergon-usuario-nube")) {
        localStorage.setItem("ergon-sustituir-nube", "sí");
      }

      location.reload();
    } catch (error) {
      avisar("El archivo no es una copia válida de Ergon.");
    }
  });

// Lo que se queda al empezar de cero: la cuenta, los ajustes (los
// recordatorios, iguales en todos los dispositivos, y los de los consejeros
// de antes) y lo que es de este dispositivo (los avisos, el día de la
// última copia…). Estos son los ajustes que también están en la nube.
const ajustesQueSeQuedan = ["ergon-recordatorios", "ergon-consejeros"];

// «Borrar todos mis datos» (Empezar de cero). Borra lo mismo que va en la
// copia (claves) y lo que se guardó aparte al traer los de la cuenta.
// Antes ofrece descargar una copia y pregunta si seguro. Con la cuenta
// unida, borra primero en la nube y, solo si eso va bien, aquí. Al acabar
// recarga la app, que empieza vacía.
async function borrarTodo() {
  const unido = localStorage.getItem("ergon-usuario-nube");

  // Unido a la cuenta pero sin sesión (ha caducado): sin entrar no se puede
  // tocar la nube, y al volver a entrar traería otra vez lo de antes
  if (unido && !sesion) {
    avisar(
      "Para borrar también lo de la nube, entra antes en tu cuenta (Archivo → Cuenta). No se ha borrado nada.",
    );
    return;
  }

  // Primero, la copia (si hoy aún no se ha descargado ninguna)
  if (diasDesdeLaCopia() !== 0) {
    const copiar = await preguntar(
      "Antes de borrar, descarga una copia: con ella podrás recuperarlo todo si te arrepientes.",
      "Descargar copia",
      "Seguir sin copia",
    );
    if (copiar) {
      descargarCopia();
    }
  }

  // Después, la pregunta de verdad: el botón del sí es el que borra (así
  // Escape o tocar fuera nunca borran nada sin querer)
  let pregunta =
    "¿Seguro? Se borrarán todos tus datos, aquí y en la nube, y desaparecerán también de tus otros dispositivos. No se puede deshacer.";
  if (!unido) {
    pregunta =
      "¿Seguro? Se borrarán todos tus datos de este dispositivo. No se puede deshacer. Como no has entrado en tu cuenta, lo que haya en la nube no se toca.";
  }
  if (!(await preguntar(pregunta, "Sí, borrar todo", "Cancelar"))) {
    return;
  }

  if (unido && !(await borrarDeLaNube())) {
    return;
  }

  claves.forEach(function (clave) {
    localStorage.removeItem(clave);
  });
  localStorage.removeItem("ergon-antes-de-la-nube");
  localStorage.removeItem("ergon-sustituir-nube");
  localStorage.removeItem("ergon-entreno-no");
  location.reload();
}

// Vacía en la nube todas mis filas menos las de los ajustes. No se borran:
// se ponen a null (valor: null), como al borrar una conversación, y así
// mis otros dispositivos, al sincronizar, borran también lo suyo. Mientras
// tanto no se sincroniza (borrandoTodo, bloque 17): así no se sube nada de
// lo de antes encima. Devuelve true si ha ido bien; si no, lo explica y
// todo se queda como estaba.
async function borrarDeLaNube() {
  borrandoTodo = true;
  clearTimeout(temporizadorSubida);
  // Si justo se estaba sincronizando, se espera a que acabe
  while (sincronizando) {
    await new Promise(function (resolver) {
      setTimeout(resolver, 100);
    });
  }

  // Lo que estaba pendiente de subir ya no hace falta, salvo los ajustes
  const pendientesDeAntes = pendientes;
  pendientes = {};
  ajustesQueSeQuedan.forEach(function (clave) {
    if (pendientesDeAntes[clave]) {
      pendientes[clave] = pendientesDeAntes[clave];
    }
  });
  guardarPendientes();

  try {
    // PATCH cambia todas las filas que cumplen el filtro de una vez;
    // not.in.(…): todas menos esas
    await peticion(
      "PATCH",
      "/rest/v1/datos?usuario=eq." +
        encodeURIComponent(sesion.usuario) +
        "&clave=not.in.(" +
        ajustesQueSeQuedan.join(",") +
        ")",
      { valor: null, actualizado: new Date().toISOString() },
      { Prefer: "return=minimal" },
    );
    return true;
  } catch (error) {
    // No se ha borrado nada: vuelve lo pendiente (con lo que se haya
    // cambiado mientras tanto) y se puede sincronizar otra vez
    pendientes = Object.assign(pendientesDeAntes, pendientes);
    guardarPendientes();
    borrandoTodo = false;
    mostrarCuenta();

    if (error.message === "sesion") {
      avisar(
        "Tu sesión ha caducado: vuelve a entrar en tu cuenta (Archivo → Cuenta) y repítelo. No se ha borrado nada.",
      );
    } else if (error instanceof TypeError) {
      // fetch da TypeError cuando no hay conexión
      avisar(
        "Sin conexión no se puede borrar lo de la nube. No se ha borrado nada: vuelve a intentarlo cuando tengas internet.",
      );
    } else {
      avisar(
        "No se ha podido borrar lo de la nube (" +
          error.message +
          "). No se ha borrado nada.",
      );
    }
    return false;
  }
}

// El botón «Borrar todos mis datos».
document
  .getElementById("boton-borrar-todo")
  .addEventListener("click", borrarTodo);

// ==========================================================================
// 16. NUBE · CUENTA
// Entrar en la cuenta de Supabase con email y contraseña. Supabase es el
// servidor: guarda los datos en una base de datos (tabla «datos») y solo
// deja ver a cada usuario sus propias filas. Aquí se habla con él con
// fetch, sin librerías.
// ==========================================================================

// La dirección del proyecto y su clave publicable. No son secretos: la
// clave solo identifica el proyecto; lo que protege los datos es la
// contraseña y la seguridad por filas de la tabla.
const nube = {
  url: "https://drommbeoqtffrhrtlywo.supabase.co",
  clave: "sb_publishable_aR0M4Xp1c_UQzO1jJ274PQ_TdUQUjMa",
};

// La sesión de este dispositivo (null si no se ha entrado):
// { acceso, renovar, caduca, usuario, email }. «acceso» es el pase que se
// enseña al servidor en cada petición; dura una hora y se renueva solo con
// «renovar». Es de este dispositivo: no va en la copia de seguridad.
let sesion = JSON.parse(localStorage.getItem("ergon-sesion")) || null;

// ¿Está la nube configurada (con dirección y clave)?
function hayNube() {
  return nube.url !== "" && nube.clave !== "";
}

// Guarda (o borra, si es null) la sesión. Al entrar o salir cambia el
// aviso de copia de Hoy (con la cuenta abierta no sale).
function guardarSesion(nueva) {
  sesion = nueva;
  if (nueva) {
    localStorage.setItem("ergon-sesion", JSON.stringify(nueva));
  } else {
    localStorage.removeItem("ergon-sesion");
  }
  mostrarAvisoCopia();
}

// Convierte la respuesta de Supabase al entrar o renovar en nuestra sesión.
// expires_in: los segundos que dura el pase.
function sesionDe(respuesta) {
  return {
    acceso: respuesta.access_token,
    renovar: respuesta.refresh_token,
    caduca: Date.now() + respuesta.expires_in * 1000,
    usuario: respuesta.user.id,
    email: respuesta.user.email,
  };
}

// Pide un pase nuevo a Supabase. tipo: "password" (entrar con email y
// contraseña) o "refresh_token" (renovar). Devuelve la respuesta ya leída.
async function pedirPase(tipo, datos) {
  const respuesta = await fetch(
    nube.url + "/auth/v1/token?grant_type=" + tipo,
    {
      method: "POST",
      headers: { apikey: nube.clave, "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    },
  );
  const cuerpo = await respuesta.json();
  if (!respuesta.ok) {
    // Error con su código (400: email o contraseña mal; caducado…)
    const error = new Error(cuerpo.error_description || cuerpo.msg || "");
    error.estado = respuesta.status;
    throw error;
  }
  return cuerpo;
}

// La renovación que está en marcha (null si no hay ninguna).
let renovacion = null;

// Si el pase está a punto de caducar (queda menos de un minuto), lo renueva.
// Si dos peticiones lo ven caducado a la vez (p. ej., sincronizar y probar
// un aviso), se renueva una sola vez y las dos esperan a esa renovación: el
// pase para renovar solo vale una vez.
async function renovarSiHaceFalta() {
  if (Date.now() < sesion.caduca - 60000) {
    return;
  }
  if (!renovacion) {
    // finally: al terminar (bien o mal), ya no hay renovación en marcha
    renovacion = renovarPase().finally(function () {
      renovacion = null;
    });
  }
  await renovacion;
}

// Pide un pase nuevo con el de renovar. Si ya no se puede renovar, la
// sesión se cierra.
async function renovarPase() {
  try {
    guardarSesion(
      sesionDe(
        await pedirPase("refresh_token", { refresh_token: sesion.renovar }),
      ),
    );
  } catch (error) {
    // Sin conexión: se deja como está y se vuelve a intentar más tarde
    if (error.estado === undefined) {
      throw error;
    }
    // El servidor dice que no: hay que volver a entrar (lo pendiente se
    // guarda y se subirá al volver)
    cerrarSesionAqui(false);
    throw new Error("sesion");
  }
}

// Una petición a la base de datos (ruta: "/rest/v1/datos?…"), con la clave
// del proyecto (apikey) y el pase de la sesión (Authorization). Devuelve lo
// que conteste el servidor (o null si no contesta nada). Si el servidor
// dice que el pase ya no vale (401), lo renueva y lo intenta otra vez.
async function peticion(metodo, ruta, cuerpo, cabecerasExtra, esReintento) {
  await renovarSiHaceFalta();

  const cabeceras = {
    apikey: nube.clave,
    Authorization: "Bearer " + sesion.acceso,
    "Content-Type": "application/json",
  };
  Object.assign(cabeceras, cabecerasExtra || {});

  const opciones = { method: metodo, headers: cabeceras };
  if (cuerpo !== undefined) {
    opciones.body = JSON.stringify(cuerpo);
  }

  const respuesta = await fetch(nube.url + ruta, opciones);
  if (respuesta.status === 401 && !esReintento) {
    // Se marca el pase como caducado: renovarSiHaceFalta pedirá uno nuevo
    sesion.caduca = 0;
    return peticion(metodo, ruta, cuerpo, cabecerasExtra, true);
  }
  if (respuesta.status === 401) {
    cerrarSesionAqui(false);
    throw new Error("sesion");
  }
  if (!respuesta.ok) {
    throw new Error(
      "servidor " + respuesta.status + ": " + (await respuesta.text()),
    );
  }

  const texto = await respuesta.text();
  if (texto === "") {
    return null;
  }
  return JSON.parse(texto);
}

// Cierra la sesión en este dispositivo (los datos se quedan aquí).
// olvidar: true al pulsar «Salir»: se olvida también lo pendiente de subir
// y la cuenta con la que se sincronizaba (al volver a entrar se empieza
// como la primera vez). false si la sesión ha caducado: lo pendiente se
// sigue apuntando y se sube al volver a entrar.
function cerrarSesionAqui(olvidar) {
  guardarSesion(null);
  if (olvidar) {
    pendientes = {};
    guardarPendientes();
    localStorage.removeItem("ergon-ultima-bajada");
    localStorage.removeItem("ergon-usuario-nube");
  }
  mostrarCuenta();
  mostrarReloj();
}

// Piezas de la sección Cuenta (en Archivo).
const formEntrar = document.getElementById("form-entrar");
const errorEntrar = document.getElementById("entrar-error");

// Al pulsar «Entrar»: pide el pase con el email y la contraseña y, si va
// bien, hace la primera sincronización.
formEntrar.addEventListener("submit", async function (evento) {
  evento.preventDefault();
  const email = document.getElementById("entrar-email").value.trim();
  const contrasena = document.getElementById("entrar-contrasena").value;

  if (email === "" || contrasena === "") {
    errorEntrar.textContent = "Escribe tu email y tu contraseña.";
    return;
  }

  errorEntrar.textContent = "Entrando…";
  try {
    guardarSesion(
      sesionDe(
        await pedirPase("password", { email: email, password: contrasena }),
      ),
    );
  } catch (error) {
    if (error.estado === 400) {
      errorEntrar.textContent = "El email o la contraseña no son correctos.";
    } else if (error.estado === undefined) {
      errorEntrar.textContent =
        "Sin conexión. Prueba otra vez cuando tengas internet.";
    } else {
      errorEntrar.textContent =
        "No se ha podido entrar (" + error.message + ").";
    }
    return;
  }

  errorEntrar.textContent = "";
  formEntrar.reset();
  mostrarCuenta();
  // Después de sincronizar, lo de los recordatorios y el reloj (bloques 18
  // y 24)
  sincronizar().then(revisarAvisos).then(revisarReloj);
});

// «Salir»: pregunta, quita los avisos de este dispositivo (si los tenía),
// avisa al servidor (si hay conexión) y cierra la sesión.
document
  .getElementById("boton-salir")
  .addEventListener("click", async function () {
    let texto =
      "¿Salir de tu cuenta en este dispositivo? Tus datos se quedan aquí.";
    if (Object.keys(pendientes).length > 0) {
      texto =
        "Hay cambios que aún no se han subido a la nube y se quedarán solo aquí. ¿Salir de todos modos?";
    }
    if (!(await preguntar(texto, "Salir", "Cancelar"))) {
      return;
    }
    try {
      await quitarAvisosAqui();
      await peticion("POST", "/auth/v1/logout");
    } catch (error) {
      // Sin conexión: da igual, la sesión se cierra aquí igualmente
    }
    cerrarSesionAqui(true);
  });

// «Sincronizar ahora».
document
  .getElementById("boton-sincronizar")
  .addEventListener("click", function () {
    sincronizar();
  });

// Dibuja la sección Cuenta: el formulario para entrar o, si ya se ha
// entrado, el email y cómo va la sincronización. También el puntito de la
// barra de arriba (verde: todo subido; bronce: hay cambios esperando;
// terracota: algo ha fallado) y la sección Recordatorios, que solo se ve con
// la cuenta abierta.
function mostrarCuenta() {
  mostrarRecordatorios();
  const seccion = document.getElementById("seccion-cuenta");
  const punto = document.getElementById("estado-nube");
  seccion.hidden = !hayNube();
  punto.hidden = !hayNube() || !sesion;
  if (!hayNube()) {
    return;
  }

  formEntrar.hidden = sesion !== null;
  document.getElementById("cuenta-dentro").hidden = sesion === null;
  document.getElementById("boton-datos-apartados").hidden =
    localStorage.getItem("ergon-antes-de-la-nube") === null;

  // El estado: sincronizando, error, cambios esperando o todo guardado
  const estado = document.getElementById("cuenta-estado");
  if (!sesion) {
    estado.textContent = "";
    return;
  }

  document.getElementById("cuenta-email").textContent = sesion.email;
  const esperando = Object.keys(pendientes).length;
  punto.className = "estado-nube";

  if (sincronizando) {
    estado.textContent = "Sincronizando…";
  } else if (ultimoError) {
    estado.textContent = ultimoError;
    punto.classList.add("con-error");
  } else if (esperando > 0) {
    let cambios = " cambios esperan";
    if (esperando === 1) {
      cambios = " cambio espera";
    }
    estado.textContent = esperando + cambios + " para subir a la nube.";
    punto.classList.add("esperando");
  } else {
    let texto = "Todo guardado en la nube.";
    const ultima = localStorage.getItem("ergon-ultima-sincronizacion");
    if (ultima) {
      texto =
        texto +
        " Última vez: " +
        new Date(ultima).toLocaleTimeString("es-ES", {
          hour: "2-digit",
          minute: "2-digit",
        }) +
        ".";
    }
    estado.textContent = texto;
  }
  punto.title = estado.textContent;
}

// Llama a una función de Supabase (p. ej. «reloj», bloque 24)
// con el pase de la sesión. Si dice que no, su explicación (en castellano)
// pasa a ser el mensaje del error.
async function llamarALaFuncion(nombre, cuerpo) {
  try {
    return await peticion("POST", "/functions/v1/" + nombre, cuerpo);
  } catch (error) {
    // peticion avisa de los fallos como «servidor 429: {"error": "…"}»
    const partes = /^servidor (\d+): ([\s\S]*)$/.exec(error.message);
    if (!partes) {
      throw error;
    }
    let explicacion = "";
    try {
      explicacion = JSON.parse(partes[2]).error || "";
    } catch (otroError) {
      // No era JSON: se queda sin explicación
    }
    if (explicacion === "" && partes[1] === "404") {
      explicacion = "Falta desplegar la función «" + nombre + "» en Supabase.";
    }
    if (explicacion === "") {
      explicacion = "El servidor ha fallado (" + partes[1] + ").";
    }
    throw new Error(explicacion);
  }
}

// Un error al llamar a una función, convertido en mensaje para la sección
// (los del servidor ya vienen explicados). Lo usa «Reloj» (bloque 24).
function textoErrorFuncion(error) {
  if (error.message === "sesion") {
    return "Tu sesión ha caducado: vuelve a entrar.";
  }
  if (error instanceof TypeError) {
    return "Sin conexión. Prueba otra vez cuando tengas internet.";
  }
  return error.message;
}

// ==========================================================================
// 17. NUBE · SINCRONIZAR
// Cómo se mantienen iguales los datos del móvil y del ordenador.
// - En la nube, cada dato es una fila con su «clave»: "ergon-habitos",
//   "ergon-metas", "ergon-perfil", "ergon-recordatorios", "ergon-consejeros",
//   "ritual:2026-10-16",
//   "revision:2026-10-12", "conversacion:c1760700000000" (las de los
//   consejeros de antes), "sueno:2026-10-16" (una por noche),
//   "entreno:e1760700000000" (una por entreno) y, del registro, una fila
//   por hábito y día: "registro:2026-10-16:h123".
//   Así, marcar hábitos distintos en dos dispositivos no se pisa.
// - Cada cambio de aquí se apunta en «pendientes» con su hora. Se sube en
//   cuanto se puede; sin conexión, espera (también si se cierra la app).
// - Al sincronizar, primero se baja lo nuevo de la nube (lo que el servidor
//   recibió después de la última bajada) y luego se sube lo pendiente. Si
//   un mismo dato ha cambiado en los dos sitios, gana el cambio más nuevo.
// ==========================================================================

// Lo pendiente de subir: { clave: hora del cambio (texto ISO) }
let pendientes = JSON.parse(localStorage.getItem("ergon-pendientes")) || {};

// ¿Se está sincronizando ahora? ¿Hay que repetir al terminar?
let sincronizando = false;
let repetirSincronizacion = false;

// ¿Se están borrando todos los datos (bloque 15)? Entonces no se sincroniza.
let borrandoTodo = false;

// El último fallo, para mostrarlo en Cuenta ("" si todo fue bien).
let ultimoError = "";

// Temporizador para subir los cambios un momento después de hacerlos.
let temporizadorSubida = null;

// Guarda la lista de pendientes.
function guardarPendientes() {
  localStorage.setItem("ergon-pendientes", JSON.stringify(pendientes));
}

// Apunta que un dato ha cambiado aquí (lo llaman las funciones de guardar
// del bloque 1). Solo si este dispositivo está unido a una cuenta.
function apuntarCambio(clave) {
  if (localStorage.getItem("ergon-usuario-nube") === null) {
    return;
  }
  pendientes[clave] = new Date().toISOString();
  guardarPendientes();
  programarSubida();
}

// Sincroniza dos segundos después del último cambio (si se marcan varios
// hábitos seguidos, se suben todos de una vez).
function programarSubida() {
  clearTimeout(temporizadorSubida);
  temporizadorSubida = setTimeout(sincronizar, 2000);
  mostrarCuenta();
}

// Una hora en texto convertida en milisegundos, para poder compararlas
// (el servidor y el navegador las escriben de forma distinta).
function momento(texto) {
  return new Date(texto).getTime();
}

// El valor que tiene aquí un dato, por su clave (null si no existe).
function valorLocal(clave) {
  const partes = clave.split(":");

  if (partes[0] === "registro") {
    const dia = registro[partes[1]] || {};
    if (dia[partes[2]] === undefined) {
      return null;
    }
    return dia[partes[2]];
  }
  if (partes[0] === "ritual") {
    return rituales[partes[1]] || null;
  }
  if (partes[0] === "revision") {
    return revisiones[partes[1]] || null;
  }
  if (partes[0] === "conversacion") {
    return conversaciones[partes[1]] || null;
  }
  if (partes[0] === "sueno") {
    return sueno[partes[1]] || null;
  }
  if (partes[0] === "entreno") {
    return entrenos[partes[1]] || null;
  }
  if (clave === "ergon-habitos") {
    return habitos;
  }
  if (clave === "ergon-metas") {
    return metas;
  }
  if (clave === "ergon-perfil") {
    return perfil;
  }
  if (clave === "ergon-recordatorios") {
    return recordatorios;
  }
  if (clave === "ergon-consejeros") {
    return ajustesConsejeros;
  }
  return null;
}

// Cambia el contenido de una lista sin cambiar la lista (habitos y metas
// son const: se vacían y se rellenan).
function reemplazarLista(lista, nueva) {
  lista.length = 0;
  nueva.forEach(function (elemento) {
    lista.push(elemento);
  });
}

// Lo mismo para un objeto: borra sus propiedades y le pone las nuevas.
function reemplazarObjeto(objeto, nuevo) {
  Object.keys(objeto).forEach(function (clave) {
    delete objeto[clave];
  });
  Object.assign(objeto, nuevo);
}

// Pone aquí un dato que llega de la nube. Del registro, el de hoy va a
// habitosHoy (el objeto que usan las fichas de Hoy).
function aplicarFila(fila) {
  const partes = fila.clave.split(":");

  if (partes[0] === "registro") {
    let dia;
    if (partes[1] === hoy) {
      registro[hoy] = habitosHoy;
      dia = habitosHoy;
    } else {
      if (!registro[partes[1]]) {
        registro[partes[1]] = {};
      }
      dia = registro[partes[1]];
    }
    if (fila.valor === null) {
      delete dia[partes[2]];
    } else {
      dia[partes[2]] = fila.valor;
    }
  } else if (partes[0] === "ritual") {
    if (fila.valor === null) {
      delete rituales[partes[1]];
    } else {
      rituales[partes[1]] = fila.valor;
    }
  } else if (partes[0] === "revision") {
    if (fila.valor === null) {
      delete revisiones[partes[1]];
    } else {
      revisiones[partes[1]] = fila.valor;
    }
  } else if (partes[0] === "conversacion") {
    if (fila.valor === null) {
      delete conversaciones[partes[1]];
    } else {
      conversaciones[partes[1]] = fila.valor;
    }
  } else if (partes[0] === "sueno") {
    if (fila.valor === null) {
      delete sueno[partes[1]];
    } else {
      sueno[partes[1]] = fila.valor;
    }
  } else if (partes[0] === "entreno") {
    if (fila.valor === null) {
      delete entrenos[partes[1]];
    } else {
      entrenos[partes[1]] = fila.valor;
    }
  } else if (fila.clave === "ergon-habitos") {
    reemplazarLista(habitos, fila.valor || []);
  } else if (fila.clave === "ergon-metas") {
    reemplazarLista(metas, fila.valor || []);
  } else if (fila.clave === "ergon-perfil") {
    reemplazarObjeto(perfil, fila.valor || {});
  } else if (fila.clave === "ergon-recordatorios") {
    reemplazarObjeto(recordatorios, fila.valor || {});
  } else if (fila.clave === "ergon-consejeros") {
    reemplazarObjeto(ajustesConsejeros, fila.valor || {});
  }
}

// Guarda en este dispositivo todo lo que ha llegado de la nube (sin
// apuntarlo como cambio: ya está en la nube).
function guardarLoBajado() {
  localStorage.setItem("ergon-habitos", JSON.stringify(habitos));
  localStorage.setItem("ergon-registro", JSON.stringify(registro));
  localStorage.setItem("ergon-metas", JSON.stringify(metas));
  localStorage.setItem("ergon-perfil", JSON.stringify(perfil));
  localStorage.setItem("ergon-rituales", JSON.stringify(rituales));
  localStorage.setItem("ergon-revisiones", JSON.stringify(revisiones));
  localStorage.setItem("ergon-recordatorios", JSON.stringify(recordatorios));
  localStorage.setItem("ergon-conversaciones", JSON.stringify(conversaciones));
  localStorage.setItem("ergon-consejeros", JSON.stringify(ajustesConsejeros));
  localStorage.setItem("ergon-sueno", JSON.stringify(sueno));
  localStorage.setItem("ergon-entrenos", JSON.stringify(entrenos));
}

// Un valor convertido en texto con las propiedades en orden alfabético. La
// base de datos guarda las propiedades en otro orden, así que para saber si
// dos valores son iguales se comparan así.
function textoOrdenado(valor) {
  if (Array.isArray(valor)) {
    return "[" + valor.map(textoOrdenado).join(",") + "]";
  }
  if (valor !== null && typeof valor === "object") {
    const claves = Object.keys(valor).sort();
    return (
      "{" +
      claves
        .map(function (clave) {
          return JSON.stringify(clave) + ":" + textoOrdenado(valor[clave]);
        })
        .join(",") +
      "}"
    );
  }
  return JSON.stringify(valor);
}

// Lee de la nube las filas que el servidor recibió después de «desde», de
// 1000 en 1000 (es lo máximo que da de una vez), en orden de llegada.
async function leerFilas(desde) {
  const filas = [];
  let saltar = 0;
  while (true) {
    const pagina = await peticion(
      "GET",
      "/rest/v1/datos?select=clave,valor,actualizado,subido&subido=gt." +
        encodeURIComponent(desde) +
        "&order=subido.asc&limit=1000&offset=" +
        saltar,
    );
    pagina.forEach(function (fila) {
      filas.push(fila);
    });
    if (pagina.length < 1000) {
      return filas;
    }
    saltar += 1000;
  }
}

// Baja lo nuevo de la nube y lo pone aquí, salvo lo que haya cambiado aquí
// después (eso se queda y se subirá). Devuelve true si algo ha cambiado.
async function bajarCambios() {
  const desde = localStorage.getItem("ergon-ultima-bajada");
  // Un minuto de margen hacia atrás, por si algo llegó al servidor justo
  // mientras se bajaba la vez anterior (lo repetido no cambia nada)
  const conMargen = new Date(momento(desde) - 60000).toISOString();
  const filas = await leerFilas(conMargen);

  let hayCambios = false;
  let ultima = desde;

  filas.forEach(function (fila) {
    if (momento(fila.subido) > momento(ultima)) {
      ultima = fila.subido;
    }

    // Si aquí hay un cambio más nuevo, gana el de aquí
    const cambioAqui = pendientes[fila.clave];
    if (cambioAqui && momento(cambioAqui) >= momento(fila.actualizado)) {
      return;
    }
    delete pendientes[fila.clave];

    // Si ya es igual, no hace falta tocar nada
    if (textoOrdenado(valorLocal(fila.clave)) === textoOrdenado(fila.valor)) {
      return;
    }
    aplicarFila(fila);
    hayCambios = true;
  });

  if (hayCambios) {
    guardarLoBajado();
  }
  guardarPendientes();
  localStorage.setItem("ergon-ultima-bajada", ultima);
  return hayCambios;
}

// Sube lo pendiente (de 500 en 500). «Prefer: resolution=merge-duplicates»
// le dice al servidor que, si la fila ya existe, la sustituya (upsert).
async function subirCambios() {
  const claves = Object.keys(pendientes);
  for (let i = 0; i < claves.length; i += 500) {
    const trozo = claves.slice(i, i + 500);
    const filas = trozo.map(function (clave) {
      return {
        usuario: sesion.usuario,
        clave: clave,
        valor: valorLocal(clave),
        actualizado: pendientes[clave],
      };
    });

    await peticion("POST", "/rest/v1/datos", filas, {
      Prefer: "resolution=merge-duplicates,return=minimal",
    });

    // Fuera de pendientes, salvo lo que haya vuelto a cambiar mientras subía
    filas.forEach(function (fila) {
      if (pendientes[fila.clave] === fila.actualizado) {
        delete pendientes[fila.clave];
      }
    });
    guardarPendientes();
  }
}

// Apunta como pendiente todo lo que hay en este dispositivo (para subirlo
// entero a la nube).
function apuntarTodo() {
  const ahora = new Date().toISOString();
  pendientes["ergon-habitos"] = ahora;
  pendientes["ergon-metas"] = ahora;
  pendientes["ergon-perfil"] = ahora;
  pendientes["ergon-recordatorios"] = ahora;
  pendientes["ergon-consejeros"] = ahora;
  Object.keys(registro).forEach(function (fecha) {
    Object.keys(registro[fecha]).forEach(function (id) {
      pendientes["registro:" + fecha + ":" + id] = ahora;
    });
  });
  Object.keys(rituales).forEach(function (dia) {
    pendientes["ritual:" + dia] = ahora;
  });
  Object.keys(revisiones).forEach(function (lunes) {
    pendientes["revision:" + lunes] = ahora;
  });
  Object.keys(conversaciones).forEach(function (id) {
    pendientes["conversacion:" + id] = ahora;
  });
  Object.keys(sueno).forEach(function (dia) {
    pendientes["sueno:" + dia] = ahora;
  });
  Object.keys(entrenos).forEach(function (id) {
    pendientes["entreno:" + id] = ahora;
  });
  guardarPendientes();
}

// Guarda aparte los datos de este dispositivo (antes de sustituirlos por
// los de la nube), por si acaso. Se pueden descargar desde Cuenta.
function apartarDatosLocales() {
  const copia = { app: "Ergon", fecha: hoy, datos: {} };
  claves.forEach(function (clave) {
    copia.datos[clave] = JSON.parse(localStorage.getItem(clave));
  });
  localStorage.setItem("ergon-antes-de-la-nube", JSON.stringify(copia));
}

// La primera vez que este dispositivo se une a la cuenta:
// - si la nube está vacía, se sube todo lo de aquí;
// - si la nube ya tiene datos (de otro dispositivo) y aquí no hay, se traen;
// - si hay en los dos sitios, se pregunta con cuáles quedarse. Si son los
//   de la cuenta, los de aquí se guardan aparte, por si acaso.
async function primeraSincronizacion() {
  const filas = await leerFilas("1970-01-01T00:00:00Z");

  if (filas.length === 0) {
    localStorage.setItem("ergon-usuario-nube", sesion.usuario);
    apuntarTodo();
    await subirCambios();
    // La próxima bajada empieza desde el principio: así no depende de la
    // hora de este dispositivo (lo repetido no cambia nada)
    localStorage.setItem("ergon-ultima-bajada", "1970-01-01T00:00:00Z");
    return false;
  }

  if (habitos.length > 0 || metas.length > 0) {
    const traer = await preguntar(
      "Tu cuenta ya tiene datos de otro dispositivo, y este tiene los suyos. ¿Con cuáles te quedas? Si eliges los de la cuenta, los de aquí se guardan aparte, por si acaso.",
      "Los de la cuenta",
      "Los de este dispositivo",
    );

    if (!traer) {
      // Segunda pregunta, porque esto borra lo que hay en la cuenta (y así
      // Escape o tocar fuera nunca lo hace sin querer)
      const subir = await preguntar(
        "¿Seguro? Lo que hay en la cuenta se sustituirá por lo de este dispositivo.",
        "Sí, usar los de este dispositivo",
        "Cancelar",
      );
      if (!subir) {
        cerrarSesionAqui(true);
        return false;
      }
      localStorage.setItem("ergon-usuario-nube", sesion.usuario);
      await sustituirNube();
      localStorage.setItem("ergon-ultima-bajada", "1970-01-01T00:00:00Z");
      return false;
    }

    apartarDatosLocales();
  }

  // Vaciar lo de aquí y poner lo de la nube
  reemplazarLista(habitos, []);
  reemplazarLista(metas, []);
  reemplazarObjeto(registro, {});
  reemplazarObjeto(habitosHoy, {});
  reemplazarObjeto(perfil, {});
  reemplazarObjeto(rituales, {});
  reemplazarObjeto(revisiones, {});
  reemplazarObjeto(recordatorios, {});
  reemplazarObjeto(conversaciones, {});
  reemplazarObjeto(ajustesConsejeros, {});
  reemplazarObjeto(sueno, {});
  reemplazarObjeto(entrenos, {});

  let ultima = filas[0].subido;
  filas.forEach(function (fila) {
    aplicarFila(fila);
    if (momento(fila.subido) > momento(ultima)) {
      ultima = fila.subido;
    }
  });
  guardarLoBajado();

  localStorage.setItem("ergon-usuario-nube", sesion.usuario);
  localStorage.setItem("ergon-ultima-bajada", ultima);
  pendientes = {};
  guardarPendientes();
  return true;
}

// Restaurar una copia con la cuenta unida: se borra todo lo de la nube y se
// sube la copia entera (lo pide la copia de seguridad antes de recargar).
async function sustituirNube() {
  await peticion(
    "DELETE",
    "/rest/v1/datos?usuario=eq." + encodeURIComponent(sesion.usuario),
  );
  localStorage.removeItem("ergon-sustituir-nube");
  apuntarTodo();
  await subirCambios();
}

// Sincroniza: primero baja, luego sube. Si ya se está sincronizando, lo
// repite al acabar. Si falla (sin conexión), lo pendiente sigue esperando.
async function sincronizar() {
  if (!hayNube() || !sesion || borrandoTodo) {
    return;
  }
  if (sincronizando) {
    repetirSincronizacion = true;
    return;
  }

  sincronizando = true;
  clearTimeout(temporizadorSubida);
  mostrarCuenta();

  try {
    let hayCambios = false;
    const unido = localStorage.getItem("ergon-usuario-nube");

    if (unido !== sesion.usuario) {
      hayCambios = await primeraSincronizacion();
    } else if (localStorage.getItem("ergon-sustituir-nube")) {
      await sustituirNube();
    } else {
      hayCambios = await bajarCambios();
      await subirCambios();
    }

    localStorage.setItem(
      "ergon-ultima-sincronizacion",
      new Date().toISOString(),
    );
    ultimoError = "";
    if (hayCambios) {
      actualizarTodo();
    }
  } catch (error) {
    if (error.message === "sesion") {
      ultimoError = "";
      errorEntrar.textContent =
        "Tu sesión ha caducado: vuelve a entrar. Lo que hayas cambiado se subirá entonces.";
    } else if (error instanceof TypeError) {
      // fetch da TypeError cuando no hay conexión
      ultimoError = "Sin conexión: los cambios se subirán cuando vuelva.";
    } else {
      ultimoError = "No se ha podido sincronizar (" + error.message + ").";
    }
  }

  sincronizando = false;
  mostrarCuenta();

  if (repetirSincronizacion) {
    repetirSincronizacion = false;
    sincronizar();
  }
}

// Volver a sincronizar al recuperar la conexión.
window.addEventListener("online", sincronizar);

// «Descargar los datos de antes» (los que se guardaron aparte al traer los
// de la cuenta).
document
  .getElementById("boton-datos-apartados")
  .addEventListener("click", function () {
    const archivo = new Blob([localStorage.getItem("ergon-antes-de-la-nube")], {
      type: "application/json",
    });
    const enlace = document.createElement("a");
    enlace.href = URL.createObjectURL(archivo);
    enlace.download = "ergon-antes-de-la-nube.json";
    enlace.click();
    setTimeout(function () {
      URL.revokeObjectURL(enlace.href);
    }, 1000);
  });

// ==========================================================================
// 18. RECORDATORIOS
// Avisos en el móvil a la hora elegida, aunque Ergon esté cerrada. No los
// envía la app sino el servidor (la función «recordatorios» de Supabase, en
// supabase/functions): por eso hace falta la cuenta.
// - Al pulsar «Activar avisos», el navegador pide permiso y da una
//   «suscripción»: la dirección a la que el servicio de avisos (el de Apple,
//   en el iPhone) entrega los avisos de este dispositivo. Se guarda en la
//   tabla «suscripciones» de la nube.
// - Los ajustes (cuáles y a qué hora) son un dato más, «ergon-recordatorios»,
//   y se sincronizan: son los mismos en todos los dispositivos.
// - Todos los creo yo (desde el 1 ene 2027), con su texto, su hora y sus
//   días («propios»). Uno puede avisar solo si me quedan hábitos por
//   marcar (y decir cuáles): así es el de «Hábitos sin marcar».
// - Cada 5 minutos, el servidor mira si toca alguno y si hace falta (p. ej.,
//   si quedan hábitos sin marcar) y lo envía. sw.js lo enseña.
// ==========================================================================

// Los recordatorios que había antes (intención de la mañana, diario de la
// noche y revisión del domingo). Al abrir la app, después de sincronizar,
// se apagan en los ajustes, que suben a la nube: así el servidor deja de
// enviarlos.
const recordatoriosAntiguos = ["manana", "noche", "domingo"];

// Apaga los recordatorios antiguos que sigan encendidos y pasa el que era
// fijo, el de los hábitos sin marcar, a mis recordatorios (con su hora y
// «solo si quedan hábitos»), para poder cambiarlo o borrarlo como los
// demás. Una sola vez: luego ya están apagados.
function apagarRecordatoriosAntiguos() {
  let cambiado = false;
  recordatoriosAntiguos.forEach(function (tipo) {
    if (recordatorios[tipo] && recordatorios[tipo].activo) {
      recordatorios[tipo].activo = false;
      cambiado = true;
    }
  });
  const fijo = recordatorios.habitos;
  if (fijo && fijo.activo) {
    fijo.activo = false;
    recordatorios.propios = recordatoriosPropios().concat({
      id: "r" + Date.now(),
      texto: "Hábitos sin marcar",
      hora: fijo.hora || "21:00",
      dias: [0, 1, 2, 3, 4, 5, 6],
      activo: true,
      soloSiQuedan: true,
    });
    cambiado = true;
  }
  if (cambiado) {
    guardarRecordatorios();
  }
}

// Lo que se está haciendo o lo que acaba de pasar («Activando…»,
// «Enviado…»). "" si nada.
let mensajeAvisos = "";

// ¿Puede este navegador recibir avisos? En el iPhone, solo si Ergon se ha
// abierto desde la pantalla de inicio (y con iOS 16.4 o posterior).
function puedeAvisar() {
  return (
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  );
}

// ¿Es un iPhone o un iPad?
function esIphone() {
  return /iPhone|iPad|iPod/.test(navigator.userAgent);
}

// La zona horaria de este dispositivo, p. ej. "Europe/Madrid". El servidor
// la necesita para saber qué hora es aquí.
function zonaDeAqui() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

// Pone en los ajustes la zona horaria de aquí (el servidor la necesita).
// Se llama antes de guardarlos.
function completarRecordatorios() {
  recordatorios.zona = zonaDeAqui();
}

// La clave pública de los avisos (llega en base64url: letras, números, «-»
// y «_») convertida en bytes, que es como la pide el navegador. atob
// convierte el base64 normal (con «+» y «/») en texto, una letra por byte.
function bytesDeClave(texto) {
  const base64 = texto.replace(/-/g, "+").replace(/_/g, "/");
  return Uint8Array.from(atob(base64), function (letra) {
    return letra.charCodeAt(0);
  });
}

// Llama a la función «recordatorios» del servidor, con el pase de la sesión.
function llamarFuncion(cuerpo) {
  return peticion("POST", "/functions/v1/recordatorios", cuerpo);
}

// La clave pública de los avisos. Se pide al servidor una vez y se guarda:
// así, al pulsar «Activar avisos» no hay que esperarla (el iPhone quiere
// que todo pase justo después de pulsar).
async function claveDeAvisos() {
  let clave = localStorage.getItem("ergon-clave-avisos");
  if (!clave) {
    clave = (await llamarFuncion({ accion: "clave" })).clave;
    localStorage.setItem("ergon-clave-avisos", clave);
  }
  return clave;
}

// Da la suscripción de este dispositivo al servidor y la recuerda aquí (en
// «ergon-avisos-aqui», solo su dirección: es de este dispositivo).
async function guardarSuscripcion(suscripcion) {
  // toJSON la convierte en { endpoint, keys: { p256dh, auth } }
  const datos = suscripcion.toJSON();
  await peticion(
    "POST",
    "/rest/v1/suscripciones",
    {
      usuario: sesion.usuario,
      endpoint: datos.endpoint,
      p256dh: datos.keys.p256dh,
      auth: datos.keys.auth,
    },
    { Prefer: "resolution=merge-duplicates,return=minimal" },
  );
  localStorage.setItem("ergon-avisos-aqui", datos.endpoint);
}

// Borra del servidor la suscripción de una dirección.
function borrarSuscripcion(endpoint) {
  return peticion(
    "DELETE",
    "/rest/v1/suscripciones?endpoint=eq." + encodeURIComponent(endpoint),
  );
}

// Un error convertido en mensaje. inicio: lo que no se ha podido hacer.
function textoDeError(error, inicio) {
  if (error.message === "sesion") {
    return "Tu sesión ha caducado: vuelve a entrar.";
  }
  if (error instanceof TypeError) {
    return "Sin conexión. Prueba otra vez cuando tengas internet.";
  }
  return inicio + " (" + error.message + ").";
}

// «Activar avisos en este dispositivo»: el permiso, la suscripción y los
// ajustes.
async function activarAvisos() {
  mensajeAvisos = "Activando…";
  mostrarRecordatorios();

  try {
    // 1. El permiso: el navegador pregunta «¿Permitir notificaciones?»
    const permiso = await Notification.requestPermission();
    if (permiso !== "granted") {
      mensajeAvisos = "";
      mostrarRecordatorios();
      return;
    }

    // 2. La suscripción, con la clave pública del servidor. Si ya había una
    // (de otra vez), se quita antes: podría ser de otra clave
    const clave = await claveDeAvisos();
    const trabajador = await navigator.serviceWorker.ready;
    const anterior = await trabajador.pushManager.getSubscription();
    if (anterior) {
      await anterior.unsubscribe();
    }
    const suscripcion = await trabajador.pushManager.subscribe({
      // Cada aviso se enseña (el iPhone no deja avisos «invisibles»)
      userVisibleOnly: true,
      applicationServerKey: bytesDeClave(clave),
    });

    // 3. Al servidor, con los ajustes (y la zona horaria de aquí)
    await guardarSuscripcion(suscripcion);
    completarRecordatorios();
    guardarRecordatorios();
    mensajeAvisos =
      "Avisos activados. Pulsa «Probar aviso» para ver cómo llegan.";
  } catch (error) {
    mensajeAvisos = textoDeError(error, "No se han podido activar los avisos");
  }
  mostrarRecordatorios();
}

// Quita los avisos de este dispositivo: la suscripción se borra del
// navegador y del servidor. Lo usan «Quitar de este dispositivo» y «Salir».
async function quitarAvisosAqui() {
  const endpoint = localStorage.getItem("ergon-avisos-aqui");
  if (!endpoint) {
    return;
  }
  localStorage.removeItem("ergon-avisos-aqui");

  const trabajador = await navigator.serviceWorker.ready;
  const suscripcion = await trabajador.pushManager.getSubscription();
  if (suscripcion) {
    await suscripcion.unsubscribe();
  }
  // Sin conexión, esto falla; da igual: la suscripción ya no existe y el
  // servidor la borrará al ver que el aviso no llega
  await borrarSuscripcion(endpoint);
}

// «Probar aviso»: el servidor envía uno solo a este dispositivo.
async function probarAviso() {
  mensajeAvisos = "Enviando un aviso de prueba…";
  mostrarRecordatorios();

  try {
    const respuesta = await llamarFuncion({
      accion: "prueba",
      endpoint: localStorage.getItem("ergon-avisos-aqui"),
    });
    if (respuesta.enviados > 0) {
      mensajeAvisos = "Enviado: te llegará en unos segundos.";
    } else {
      mensajeAvisos =
        "El aviso no ha llegado a este dispositivo. Prueba a quitar los avisos y a activarlos otra vez.";
    }
  } catch (error) {
    mensajeAvisos = textoDeError(
      error,
      "No se ha podido enviar el aviso de prueba",
    );
  }
  mostrarRecordatorios();
}

// Al abrir la app con la cuenta abierta (después de sincronizar):
// - si este dispositivo tiene los avisos activados, comprueba que su
//   suscripción sigue viva (el navegador a veces la cambia) y se la vuelve a
//   dar al servidor. Si se ha perdido (p. ej., se quitó el permiso en los
//   ajustes), se dan por quitados. Si se ha cambiado de zona horaria (de
//   viaje), se actualiza;
// - si no, deja preparada la clave pública para activarlos al momento.
async function revisarAvisos() {
  if (!hayNube() || !sesion || !puedeAvisar()) {
    return;
  }

  try {
    const endpoint = localStorage.getItem("ergon-avisos-aqui");
    if (!endpoint) {
      await claveDeAvisos();
      return;
    }

    const trabajador = await navigator.serviceWorker.ready;
    const suscripcion = await trabajador.pushManager.getSubscription();
    if (!suscripcion || Notification.permission !== "granted") {
      await quitarAvisosAqui();
    } else {
      if (suscripcion.endpoint !== endpoint) {
        await borrarSuscripcion(endpoint);
      }
      await guardarSuscripcion(suscripcion);
      if (recordatorios.zona && recordatorios.zona !== zonaDeAqui()) {
        completarRecordatorios();
        guardarRecordatorios();
      }
    }
  } catch (error) {
    // Sin conexión: ya se hará la próxima vez
  }
  mostrarRecordatorios();
}

// ---------- Mis recordatorios ----------
// Los que creo yo, en recordatorios.propios: una lista de { id, texto,
// hora, dias (los números de getDay(): 0 = domingo), activo, soloSiQuedan }.
// El servidor los envía los días elegidos, a su hora; los de soloSiQuedan,
// solo si me quedan hábitos por marcar ese día (y dicen cuáles).

// Mis recordatorios (una lista vacía si aún no hay ninguno).
function recordatoriosPropios() {
  if (Array.isArray(recordatorios.propios)) {
    return recordatorios.propios;
  }
  return [];
}

// Uno de mis recordatorios por su id (o undefined si ya no está: p. ej.,
// se ha borrado en otro dispositivo).
function propioPorId(id) {
  return recordatoriosPropios().find(function (propio) {
    return propio.id === id;
  });
}

// Los días de un recordatorio en palabras: «Todos los días», «De lunes a
// viernes», «Los fines de semana» o «Los lunes, miércoles y viernes».
function diasEnTexto(dias) {
  // Ordenados empezando por el lunes
  const ordenados = dias.slice().sort(function (a, b) {
    return ((a + 6) % 7) - ((b + 6) % 7);
  });
  const lista = ordenados.join(",");
  if (ordenados.length === 7) {
    return "Todos los días";
  }
  if (lista === "1,2,3,4,5") {
    return "De lunes a viernes";
  }
  if (lista === "6,0") {
    return "Los fines de semana";
  }
  const nombres = ordenados.map(function (dia) {
    return diasEnPlural[dia];
  });
  return "Los " + enFrase(nombres);
}

// Guarda mis recordatorios (con los ajustes completos y la zona horaria de
// aquí, como los demás) y vuelve a dibujar su lista.
function guardarPropios() {
  completarRecordatorios();
  guardarRecordatorios();
  dibujarListaPropios();
}

// Una fila de mis recordatorios: la casilla (encendido o apagado) con el
// texto y cuándo avisa y, a la derecha, el lápiz para cambiarlo.
function crearFilaPropio(propio) {
  const fila = document.createElement("div");
  fila.classList.add("recordatorio-fila", "recordatorio-propio");

  const casilla = document.createElement("input");
  casilla.type = "checkbox";
  casilla.checked = propio.activo !== false;
  casilla.addEventListener("change", function () {
    const actual = propioPorId(propio.id);
    if (actual) {
      actual.activo = casilla.checked;
      guardarPropios();
    }
  });

  const nombre = document.createElement("span");
  nombre.classList.add("recordatorio-nombre");
  nombre.textContent = propio.texto;
  const cuando = document.createElement("span");
  cuando.classList.add("recordatorio-cuando");
  cuando.textContent =
    diasEnTexto(propio.dias) + ", a las " + propio.hora + ".";
  if (propio.soloSiQuedan) {
    cuando.textContent += " Solo si te quedan hábitos.";
  }
  const textos = document.createElement("span");
  textos.append(nombre, cuando);

  // La etiqueta envuelve la casilla y los textos: tocar el texto también
  // la marca
  const etiqueta = document.createElement("label");
  etiqueta.append(casilla, textos);

  const editar = document.createElement("button");
  editar.type = "button";
  editar.classList.add("boton-editar");
  editar.title = "Cambiar recordatorio";
  editar.setAttribute("aria-label", "Cambiar «" + propio.texto + "»");
  editar.innerHTML =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#editar"></use></svg>';
  editar.addEventListener("click", function () {
    abrirVentanaRecordatorio(propio.id);
  });

  fila.append(etiqueta, editar);
  return fila;
}

// Dibuja mis recordatorios, por hora (el más temprano, arriba), o el texto
// de cuando aún no hay ninguno.
function dibujarListaPropios() {
  const caja = document.getElementById("lista-propios");
  caja.innerHTML = "";
  const propios = recordatoriosPropios()
    .slice()
    .sort(function (a, b) {
      return a.hora.localeCompare(b.hora);
    });
  propios.forEach(function (propio) {
    caja.append(crearFilaPropio(propio));
  });
  document.getElementById("propios-vacio").hidden = propios.length > 0;
}

// Piezas de la ventana del recordatorio.
const ventanaRecordatorio = document.getElementById("ventana-recordatorio");
const formRecordatorio = document.getElementById("form-recordatorio");
const campoTextoRecordatorio = document.getElementById("recordatorio-texto");
const campoHoraRecordatorio = document.getElementById("recordatorio-hora");
const cajaDiasRecordatorio = document.getElementById("recordatorio-dias");
const casillaSoloSiQuedan = document.getElementById("recordatorio-habitos");
const errorRecordatorio = document.getElementById("recordatorio-error");
const botonEliminarRecordatorio = document.getElementById(
  "recordatorio-eliminar",
);

// El id del recordatorio que se está cambiando (null si es uno nuevo). Se
// guarda el id y no el recordatorio: si mientras tanto llega otra versión
// de la nube, se cambia la nueva.
let propioEditadoId = null;

// Abre la ventana: vacía para uno nuevo (a las 9:00, todos los días) o con
// los datos del recordatorio de ese id.
function abrirVentanaRecordatorio(id) {
  const propio = id ? propioPorId(id) : undefined;
  propioEditadoId = propio ? propio.id : null;

  let titulo = "Nuevo recordatorio";
  if (propio) {
    titulo = "Cambiar recordatorio";
  }
  document.getElementById("recordatorio-titulo").textContent = titulo;

  campoTextoRecordatorio.value = propio ? propio.texto : "";
  campoHoraRecordatorio.value = propio ? propio.hora : "09:00";
  const dias = propio ? propio.dias : [0, 1, 2, 3, 4, 5, 6];
  cajaDiasRecordatorio.querySelectorAll("input").forEach(function (casilla) {
    casilla.checked = dias.includes(Number(casilla.value));
  });
  casillaSoloSiQuedan.checked = Boolean(propio && propio.soloSiQuedan);
  botonEliminarRecordatorio.hidden = !propio;
  errorRecordatorio.textContent = "";
  ventanaRecordatorio.showModal();
}

// «+ Nuevo recordatorio» (dentro de una función: así no recibe el evento
// del clic como si fuera el id que abrir).
document
  .getElementById("boton-nuevo-recordatorio")
  .addEventListener("click", function () {
    abrirVentanaRecordatorio();
  });

// «Guardar»: comprueba lo escrito y guarda el recordatorio (nuevo o
// cambiado).
formRecordatorio.addEventListener("submit", function (evento) {
  evento.preventDefault();
  const texto = campoTextoRecordatorio.value.trim();
  const hora = campoHoraRecordatorio.value;
  const dias = Array.from(
    cajaDiasRecordatorio.querySelectorAll("input:checked"),
  ).map(function (casilla) {
    return Number(casilla.value);
  });

  if (texto === "") {
    errorRecordatorio.textContent = "Escribe qué quieres que te recuerde.";
    return;
  }
  if (hora === "") {
    errorRecordatorio.textContent = "Elige a qué hora.";
    return;
  }
  if (dias.length === 0) {
    errorRecordatorio.textContent = "Elige al menos un día.";
    return;
  }

  const propio = propioEditadoId ? propioPorId(propioEditadoId) : undefined;
  if (propio) {
    propio.texto = texto;
    propio.hora = hora;
    propio.dias = dias;
    propio.soloSiQuedan = casillaSoloSiQuedan.checked;
  } else {
    // Uno nuevo (o uno que se estaba cambiando pero se ha borrado en otro
    // dispositivo: vuelve con su id)
    recordatorios.propios = recordatoriosPropios().concat({
      id: propioEditadoId || "r" + Date.now(),
      texto: texto,
      hora: hora,
      dias: dias,
      activo: true,
      soloSiQuedan: casillaSoloSiQuedan.checked,
    });
  }

  ventanaRecordatorio.close();
  guardarPropios();
});

// «Eliminar»: pregunta antes y lo quita.
botonEliminarRecordatorio.addEventListener("click", async function () {
  const propio = propioPorId(propioEditadoId);
  if (!propio) {
    ventanaRecordatorio.close();
    return;
  }
  const seguro = await preguntar(
    "¿Eliminar el recordatorio «" + propio.texto + "»?",
    "Eliminar",
    "Cancelar",
  );
  if (!seguro) {
    return;
  }
  recordatorios.propios = recordatoriosPropios().filter(function (otro) {
    return otro.id !== propio.id;
  });
  ventanaRecordatorio.close();
  guardarPropios();
});

document
  .getElementById("recordatorio-cancelar")
  .addEventListener("click", function () {
    ventanaRecordatorio.close();
  });

cerrarAlTocarFuera(ventanaRecordatorio);

// Dibuja la sección Recordatorios (en Archivo), solo con la cuenta abierta:
// mis recordatorios, la nota si aquí no se puede (iPhone sin instalar, permiso
// bloqueado), cómo está este dispositivo y sus botones.
function mostrarRecordatorios() {
  const seccion = document.getElementById("seccion-recordatorios");
  seccion.hidden = !hayNube() || !sesion;
  if (seccion.hidden) {
    return;
  }

  const activados = localStorage.getItem("ergon-avisos-aqui") !== null;
  const nota = document.getElementById("avisos-nota");

  nota.textContent = "";
  if (!puedeAvisar()) {
    if (esIphone()) {
      nota.textContent =
        "En el iPhone, los avisos solo llegan con Ergon en la pantalla de inicio: en Safari, pulsa Compartir → «Añadir a pantalla de inicio» y abre Ergon desde allí (hace falta iOS 16.4 o posterior). Desde aquí puedes elegir los recordatorios igualmente.";
    } else {
      nota.textContent =
        "Este navegador no puede recibir avisos. Desde aquí puedes elegir los recordatorios igualmente.";
    }
  } else if (Notification.permission === "denied") {
    nota.textContent =
      "Los avisos están bloqueados para Ergon. Para activarlos, permite las notificaciones en los ajustes (en el iPhone: Ajustes → Notificaciones → Ergon).";
  }
  nota.hidden = nota.textContent === "";

  // Los botones: activar o, si ya está, probar y quitar
  const sePuede = puedeAvisar() && Notification.permission !== "denied";
  document.getElementById("boton-activar-avisos").hidden =
    !sePuede || activados;
  document.getElementById("boton-probar-aviso").hidden = !sePuede || !activados;
  document.getElementById("boton-quitar-avisos").hidden = !activados;

  let estado = mensajeAvisos;
  if (estado === "" && activados) {
    estado = "Avisos activados en este dispositivo.";
  }
  document.getElementById("avisos-estado").textContent = estado;

  dibujarListaPropios();
}

// Los botones de la sección.
document
  .getElementById("boton-activar-avisos")
  .addEventListener("click", activarAvisos);
document
  .getElementById("boton-probar-aviso")
  .addEventListener("click", probarAviso);
document
  .getElementById("boton-quitar-avisos")
  .addEventListener("click", async function () {
    try {
      await quitarAvisosAqui();
    } catch (error) {
      // Sin conexión: aquí ya están quitados (ver quitarAvisosAqui)
    }
    mensajeAvisos = "Avisos quitados de este dispositivo.";
    mostrarRecordatorios();
  });

// ==========================================================================
// 19. RESUMEN PARA CLAUDE
// Archivo → «Copiar resumen»: mis datos de Ergon escritos en texto, para
// pegarlos en un chat con Claude y pedirle consejo (desde el 1 ene 2027,
// en vez de los consejeros de la app, que costaban dinero). Lleva el día,
// quién soy, cada hábito con sus cifras (constancia, racha, récord y
// total), los últimos 30 días, semana a semana, las metas, el peso, el
// sueño, los entrenos y el progreso en el gimnasio. Lo calcula la app en el
// momento, con las mismas funciones que dibujan las pantallas.
// ==========================================================================

// Los días de la semana en plural, por getDay() (0 = domingo): «los
// lunes, miércoles y viernes».
const diasEnPlural = [
  "domingos",
  "lunes",
  "martes",
  "miércoles",
  "jueves",
  "viernes",
  "sábados",
];

// Una lista en una frase: ["a", "b", "c"] → «a, b y c».
function enFrase(lista) {
  if (lista.length <= 1) {
    return lista.join("");
  }
  return lista.slice(0, -1).join(", ") + " y " + lista[lista.length - 1];
}

// Un número con sus puntos de miles: 10000 → «10.000».
function numero(cantidad) {
  return cantidad.toLocaleString("es-ES");
}

// Las reglas de un hábito en palabras: «al menos 10.000 pasos, todos los
// días», «los lunes, miércoles y viernes, con comodín»…
function reglasEnTexto(habito) {
  const partes = [];

  if (habito.medida === "cantidad") {
    let limite = "al menos ";
    if (habito.limite === "maximo") {
      limite = "como mucho ";
    }
    partes.push(
      (limite + numero(habito.objetivo) + " " + (habito.unidad || "")).trim(),
    );
  } else if (habito.medida === "abstencion") {
    partes.push("templanza: algo que quiere dejar");
  }

  if (habito.frecuencia === "dias") {
    // Ordenados empezando por el lunes
    const dias = (habito.dias || [])
      .slice()
      .sort(function (a, b) {
        return ((a + 6) % 7) - ((b + 6) % 7);
      })
      .map(function (dia) {
        return diasEnPlural[dia];
      });
    partes.push("los " + enFrase(dias));
  } else if (habito.frecuencia === "semanal") {
    if (habito.vecesSemana === 1) {
      partes.push("1 vez por semana");
    } else {
      partes.push(habito.vecesSemana + " veces por semana");
    }
  } else if (habito.medida !== "abstencion") {
    partes.push("todos los días");
  }

  if (habito.comodin) {
    partes.push("con comodín: un fallo a la semana no rompe la racha");
  }
  return partes.join(", ");
}

// Una línea por meta pendiente (pasos hechos, el siguiente y el hábito que
// la impulsa) y, al final, las últimas cumplidas.
function metasEnTexto() {
  const lineas = [];
  const pendientes = metas.filter(function (meta) {
    return !metaCumplida(meta);
  });
  const cumplidas = metas.filter(metaCumplida);

  pendientes.forEach(function (meta) {
    const hechos = meta.pasos.filter(function (paso) {
      return paso.completado;
    }).length;
    const siguiente = meta.pasos.find(function (paso) {
      return !paso.completado;
    });

    let linea = "- «" + meta.titulo + "»";
    if (meta.area) {
      linea = linea + " (" + meta.area + ")";
    }
    linea = linea + ": " + hechos + " de " + meta.pasos.length + " pasos";
    if (siguiente) {
      linea = linea + "; siguiente paso: «" + siguiente.texto + "»";
    }
    if (meta.habito) {
      linea =
        linea + "; la impulsa el hábito «" + nombreHabito(meta.habito) + "»";
    }
    lineas.push(linea);
  });

  // Las cumplidas: las 5 más recientes (las que no tienen fecha, al final)
  cumplidas
    .sort(function (a, b) {
      return (b.victoria || "").localeCompare(a.victoria || "");
    })
    .slice(0, 5)
    .forEach(function (meta) {
      let linea = "- Cumplida: «" + meta.titulo + "»";
      if (meta.victoria) {
        linea = linea + ", el " + fechaLarga(meta.victoria);
      }
      lineas.push(linea);
    });

  return lineas;
}

// La primera línea de los resúmenes: el día y la hora («Ahora: viernes,
// 16 de octubre de 2026, 10:30.»).
function lineaAhora(ahora) {
  return (
    "Ahora: " +
    ahora.toLocaleDateString("es-ES", {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }) +
    ", " +
    ahora.toLocaleTimeString("es-ES", {
      hour: "2-digit",
      minute: "2-digit",
    }) +
    "."
  );
}

// ---------- Las piezas de los números ----------

// Una fecha corta con su día de la semana: "2026-10-16" → «vie, 16 oct».
function fechaConDia(clave) {
  return new Date(clave + "T00:00").toLocaleDateString("es-ES", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

// «1 noche», «6 noches».
function textoNoches(cantidad) {
  if (cantidad === 1) {
    return "1 noche";
  }
  return cantidad + " noches";
}

// Lo que duró una noche, para el resumen: «7 h 50 min» (apuntada a mano),
// «7 h 35 min en cama, según Salud» (el iPhone), «7 h 5 min dormido de 7
// h 50 min en cama, según Salud» (un reloj, por Salud) o «7 h 5 min
// dormido, según el reloj (puntuación 82 de 100, pulso medio 52…)» (el
// reloj, por Intervals.icu).
function horasEnTexto(noche) {
  if (!tieneHoras(noche)) {
    const partes = [];
    if (noche.puntuacion) {
      partes.push("puntuación " + noche.puntuacion + " de 100");
    }
    if (noche.pulso) {
      partes.push("pulso medio " + noche.pulso);
    }
    if (noche.pulsoReposo) {
      partes.push("pulso en reposo " + noche.pulsoReposo);
    }
    if (noche.vfc) {
      partes.push("VFC " + noche.vfc + " ms");
    }
    let texto = textoHoras(minutosDeNoche(noche)) + " dormido, según el reloj";
    if (partes.length > 0) {
      texto += " (" + partes.join(", ") + ")";
    }
    return texto;
  }
  const enCama = textoHoras(minutosDormidos(noche.acostarse, noche.levantarse));
  if (noche.fuente !== "salud") {
    return enCama;
  }
  if (typeof noche.dormido === "number") {
    return (
      textoHoras(noche.dormido) +
      " dormido de " +
      enCama +
      " en cama, según Salud"
    );
  }
  return enCama + " en cama, según Salud";
}

// Cómo dijo que durmió: «durmió bien» o, si aún no lo ha dicho, «no ha
// dicho cómo durmió».
function calidadEnTexto(noche) {
  if (noche.calidad) {
    return "durmió " + noche.calidad;
  }
  if (noche.fuente === "reloj") {
    return "";
  }
  return "no ha dicho cómo durmió";
}

// Cómo le fue un día con los hábitos, para ponerlo junto a la noche de
// antes: «ese día cumplió 5 de 6 hábitos» (hoy: «hoy, de momento, 2 de 6
// hábitos»).
function diaEnTexto(clave) {
  const resumen = resumenDelDia(new Date(clave + "T00:00"));
  if (resumen.tocan === 0) {
    return "ese día no tocaba ningún hábito";
  }
  const cuenta = resumen.cumplidos + " de " + resumen.tocan + " hábitos";
  if (clave === hoy) {
    return "hoy, de momento, " + cuenta;
  }
  return "ese día cumplió " + cuenta;
}

// Una línea por hábito con las cifras del laboratorio: sus reglas, su
// constancia, su racha, su récord y el total (en templanza, los días sin
// recaer).
function habitoEnNumeros(habito) {
  if (inicioDe(habito) > hoy) {
    return (
      "- " +
      habito.nombre +
      " (" +
      reglasEnTexto(habito) +
      "): empieza el " +
      fechaLarga(inicioDe(habito))
    );
  }

  const datos = numerosDe(habito);
  const partes = [];
  if (habito.medida === "abstencion") {
    partes.push("lleva " + textoDias(datos.racha) + " sin recaer");
    partes.push("récord: " + textoDias(datos.record));
    partes.push("en total, " + textoDias(datos.total) + " sin recaer");
  } else {
    if (datos.posibles > 0) {
      let periodo = " días que tocaba, en los últimos 30";
      if (datos.enSemanas) {
        periodo = " semanas, en las últimas 4";
      }
      partes.push(
        "constancia: " +
          textoPorcentaje(datos.porcentaje) +
          " (" +
          datos.cumplidos +
          " de " +
          datos.posibles +
          periodo +
          ")",
      );
    }
    partes.push("racha: " + textoDuracion(datos.racha, datos.enSemanas));
    partes.push("récord: " + textoDuracion(datos.record, datos.enSemanas));
    let total = textoDias(datos.total);
    if (datos.enSemanas) {
      total = datos.total + " veces";
      if (datos.total === 1) {
        total = "1 vez";
      }
    }
    partes.push("en total: " + total);
  }

  // En pausa: desde cuándo y hasta cuándo
  const pausa = pausaEn(habito, hoy);
  if (pausa) {
    let texto = "en pausa desde el " + diaYMes(pausa.desde);
    if (pausa.hasta) {
      texto = texto + " hasta el " + diaYMes(pausa.hasta);
    } else {
      texto = texto + ", sin fecha de vuelta";
    }
    partes.unshift(texto);
  }

  return (
    "- " +
    habito.nombre +
    " (" +
    reglasEnTexto(habito) +
    "): " +
    partes.join("; ")
  );
}

// Un entreno en una línea: el día, el tipo, los minutos, la intensidad (si
// la hay), lo que midió el reloj, cada ejercicio con sus series y la nota.
function entrenoEnTexto(entreno) {
  let texto =
    "- " +
    fechaConDia(entreno.fecha) +
    ": " +
    nombreTipo(entreno.tipo).toLowerCase();
  if (entreno.minutos) {
    texto += ", " + entreno.minutos + " min";
  }
  if (typeof entreno.intensidad === "number") {
    texto +=
      ", intensidad " +
      entreno.intensidad +
      " (" +
      textoIntensidad(entreno.intensidad) +
      ")";
  }
  if (entreno.reloj) {
    const delReloj = estadisticasEnTexto(entreno.reloj);
    if (delReloj.length > 0) {
      texto += "; según el reloj: " + delReloj.join(", ");
    }
  }
  entreno.ejercicios.forEach(function (ejercicio) {
    let series = "sin series apuntadas";
    if (ejercicio.series.length > 0) {
      series = ejercicio.series.map(textoSerie).join(", ");
    }
    texto += ". " + ejercicio.nombre + ": " + series;
  });
  if (entreno.nota) {
    texto += ". Nota: «" + entreno.nota + "»";
  }
  return texto + ".";
}

// ---------- Trozos del resumen ----------
// Cada uno da sus líneas; el resumen las junta.

// Quién es: «Se llama Joel, tiene 22 años y mide 178 cm.» (o null si no
// hay nada en el perfil).
function lineaQuien() {
  const quien = [];
  if (perfil.nombre) {
    quien.push("se llama " + perfil.nombre);
  }
  if (perfil.nacimiento) {
    quien.push("tiene " + edadDe(perfil.nacimiento) + " años");
  }
  if (perfil.altura) {
    quien.push("mide " + perfil.altura + " cm");
  }
  if (quien.length === 0) {
    return null;
  }
  return conMayuscula(enFrase(quien)) + ".";
}

// El peso: los 20 últimos y cuánto ha cambiado del primero al último.
// datos: las estadísticas (bloque 20).
function lineasPeso(datos) {
  const pesos = datos.peso.pesos;
  if (pesos.length === 0) {
    return ["Peso: aún no ha apuntado ninguno."];
  }
  const lineas = [
    "Peso (del más antiguo al más nuevo): " +
      pesos
        .slice(-20)
        .map(function (apunte) {
          return fechaCorta(apunte.fecha) + ": " + textoKilos(apunte.kilos);
        })
        .join("; ") +
      ".",
  ];
  if (pesos.length > 1) {
    const primero = datos.peso.primero;
    const ultimo = datos.peso.ultimo;
    const dias = Math.round(
      (new Date(ultimo.fecha + "T00:00") - new Date(primero.fecha + "T00:00")) /
        86400000,
    );
    lineas.push(
      "Del primero al último: " +
        textoDiferencia(ultimo.kilos - primero.kilos) +
        " en " +
        textoDias(dias) +
        ".",
    );
  }
  return lineas;
}

// La media de sueño de los últimos 7 días (y de los 7 de antes), o null si
// no hay noches.
function lineaMediaSueno(datos) {
  const semana = datos.sueno.semana;
  const antes = datos.sueno.antes;
  if (semana.media === null) {
    return null;
  }
  let linea =
    "Media de los últimos 7 días: " +
    textoHoras(semana.media) +
    " (" +
    textoNoches(semana.noches) +
    ")";
  if (antes.media !== null) {
    linea +=
      "; de los 7 anteriores: " +
      textoHoras(antes.media) +
      " (" +
      textoNoches(antes.noches) +
      ")";
  }
  return linea + ".";
}

// El sueño, noche a noche (las de las últimas 4 semanas, con cómo le fue
// cada día con los hábitos) y la media.
function lineasSueno(datos) {
  const noches = nochesRecientes(28);
  if (noches.length === 0) {
    return ["Sueño: aún no ha apuntado ninguna noche."];
  }
  const lineas = [
    "Sueño (cada noche va por el día en que se levantó; las de las últimas 4 semanas, de la más antigua a la más nueva; las que dicen «según el reloj» las midió su reloj Suunto, que mide lo dormido de verdad pero no da la hora de acostarse; las que dicen «según Salud», el iPhone; las demás las apuntó él):",
  ];
  const sinApuntar = [];
  noches.forEach(function (noche) {
    if (noche.minutos === null) {
      sinApuntar.push(fechaCorta(noche.dia));
      return;
    }
    let texto = horasEnTexto(noche.noche);
    if (tieneHoras(noche.noche)) {
      texto =
        "de " +
        noche.noche.acostarse +
        " a " +
        noche.noche.levantarse +
        " (" +
        texto +
        ")";
    }
    const calidad = calidadEnTexto(noche.noche);
    if (calidad) {
      texto += ", " + calidad;
    }
    lineas.push(
      "- " +
        fechaConDia(noche.dia) +
        ": " +
        texto +
        "; " +
        diaEnTexto(noche.dia),
    );
  });
  if (sinApuntar.length > 0) {
    lineas.push("Noches sin apuntar: " + sinApuntar.join(", ") + ".");
  }
  const media = lineaMediaSueno(datos);
  if (media) {
    lineas.push(media);
  }
  return lineas;
}

// Cuántos entrenos ha hecho cada semana (las últimas 8; la última es esta).
function lineaEntrenosPorSemana(ahora) {
  const lunes = lunesDe(ahora);
  const semanas = [];
  for (let i = 7; i >= 0; i--) {
    const inicio = fechaMas(lunes, -7 * i);
    const suma = entrenosDeLaSemana(inicio);
    let texto =
      fechaCorta(inicio.toLocaleDateString("en-CA")) + ": " + suma.cuantos;
    if (suma.minutos > 0) {
      texto += " (" + suma.minutos + " min)";
    }
    semanas.push(texto);
  }
  return (
    "Entrenos por semana (por el lunes de cada semana; la última es esta): " +
    semanas.join(", ") +
    "."
  );
}

// Los entrenos de las últimas 8 semanas (30 como mucho), cada uno con sus
// ejercicios y series, y cuántos cada semana. Con «enBreve», solo cuántos
// cada semana.
function lineasEntrenos(ahora, enBreve) {
  const todos = entrenosOrdenados();
  const desde = fechaMas(lunesDe(ahora), -49).toLocaleDateString("en-CA");
  const recientes = todos.filter(function (entreno) {
    return entreno.fecha >= desde;
  });
  if (todos.length === 0) {
    return ["Entrenos: aún no ha apuntado ninguno."];
  }
  if (recientes.length === 0) {
    return [
      "Entrenos: ninguno en las últimas 8 semanas (el último, el " +
        fechaLarga(todos[0].fecha) +
        ").",
    ];
  }
  if (enBreve) {
    return [lineaEntrenosPorSemana(ahora)];
  }
  const lineas = [
    "Entrenos de las últimas 8 semanas (del más reciente al más antiguo; la intensidad, que pone él, va del 1 al 10; cada serie, kilos × repeticiones; lo de «según el reloj» lo midió su Suunto):",
  ];
  recientes.slice(0, 30).forEach(function (entreno) {
    lineas.push(entrenoEnTexto(entreno));
  });
  lineas.push(lineaEntrenosPorSemana(ahora));
  return lineas;
}

// El progreso de los 8 ejercicios más recientes, con sus 6 últimas sesiones
// (o ninguna línea si no hay ejercicios).
function lineasProgreso() {
  const ejercicios = nombresEjercicios().slice(0, 8);
  if (ejercicios.length === 0) {
    return [];
  }
  const lineas = [
    "Progreso en el gimnasio (la mejor serie de cada sesión: más kilos o, con los mismos kilos, más repeticiones; de la más antigua a la más nueva):",
  ];
  ejercicios.forEach(function (nombre) {
    lineas.push(
      "- " +
        nombre +
        ": " +
        historialEjercicio(nombre)
          .slice(-6)
          .map(function (sesion) {
            return fechaCorta(sesion.fecha) + " " + textoSerie(sesion.mejor);
          })
          .join("; "),
    );
  });
  return lineas;
}

// Un resumen hecho de trozos: cada trozo es una lista de líneas y entre
// trozo y trozo va una línea en blanco (los vacíos se saltan).
function juntarTrozos(trozos) {
  return trozos
    .filter(function (trozo) {
      return trozo.length > 0;
    })
    .map(function (trozo) {
      return trozo.join("\n");
    })
    .join("\n\n");
}

// ---------- El resumen ----------

// El resumen entero: las cifras de los hábitos (las del laboratorio), las
// metas, el peso, cada noche de sueño (con cómo me fue ese día con los
// hábitos, para ver si van juntos), los entrenos con sus series y el
// progreso de cada ejercicio. Para que no sea demasiado largo: las noches
// de las últimas 4 semanas, los entrenos de las últimas 8 (30 como mucho),
// los 20 últimos pesos y los 8 ejercicios más recientes, con sus 6 últimas
// sesiones. Habla de mí en tercera persona («Se llama…»), como un informe.
function resumenParaClaude() {
  const ahora = new Date();
  const datos = estadisticas();

  // Para qué es, el día y quién es: nombre, edad y altura
  const primero = [
    "Estos son mis datos de Ergon, mi app de hábitos. Tenlos en cuenta para aconsejarme.",
    lineaAhora(ahora),
  ];
  const quien = lineaQuien();
  if (quien) {
    primero.push(quien);
  }

  // Los hábitos, con las cifras del laboratorio
  const lineas = [];
  if (habitos.length === 0) {
    lineas.push("Hábitos: aún no tiene ninguno.");
  } else {
    lineas.push(
      "Hábitos (hoy lleva " +
        datos.hoy.cumplidos +
        " de " +
        datos.hoy.tocan +
        " de los que tocan; en las cifras, hoy no cuenta: aún hay tiempo):",
    );
    habitos.forEach(function (habito) {
      lineas.push(habitoEnNumeros(habito));
    });

    // Los últimos 30 días frente a los 30 de antes
    const treinta = datos.treinta;
    if (treinta.ahora.contados > 0) {
      let linea =
        "Últimos 30 días: " +
        treinta.ahora.perfectos +
        " días perfectos (todo lo que tocaba) de " +
        treinta.ahora.contados +
        " y " +
        textoPorcentaje(
          porcentaje(treinta.ahora.cumplidos, treinta.ahora.tocan),
        ) +
        " de lo que tocaba";
      if (treinta.antes.contados > 0) {
        linea +=
          ". Los 30 de antes: " +
          treinta.antes.perfectos +
          " de " +
          treinta.antes.contados +
          " y " +
          textoPorcentaje(
            porcentaje(treinta.antes.cumplidos, treinta.antes.tocan),
          );
      }
      lineas.push(linea + ".");
    }

    // Semana a semana y la semana tipo
    if (datos.semanas.length > 0) {
      lineas.push(
        "Semana a semana (lo cumplido de lo que tocaba, por el lunes de cada semana; la última va hasta ayer): " +
          datos.semanas
            .map(function (semana) {
              return (
                fechaCorta(semana.lunes) +
                " " +
                textoPorcentaje(semana.porcentaje)
              );
            })
            .join(", ") +
          ".",
      );
    }
    const dias = datos.dias.filter(function (dia) {
      return dia.porcentaje !== null;
    });
    if (dias.length > 0) {
      lineas.push(
        "Cada día de la semana, en las últimas 8 semanas: " +
          dias
            .map(function (dia) {
              return dia.nombre + " " + textoPorcentaje(dia.porcentaje);
            })
            .join(", ") +
          ".",
      );
    }
  }

  // Las metas
  const lineasMetas = metasEnTexto();
  if (lineasMetas.length > 0) {
    lineasMetas.unshift("Metas:");
  }

  return juntarTrozos([
    primero,
    lineas,
    lineasMetas,
    lineasPeso(datos),
    lineasSueno(datos),
    lineasEntrenos(ahora, false),
    lineasProgreso(),
  ]);
}

// ---------- En Archivo ----------

const cajaResumen = document.querySelector(".resumen-ver");
const textoResumen = document.getElementById("resumen-texto");
const estadoResumen = document.getElementById("resumen-estado");

// Si «Ver el resumen» está abierto, lo vuelve a escribir (los datos pueden
// haber cambiado). Cerrado no hace falta: se calcula al abrirlo.
function mostrarResumenClaude() {
  if (cajaResumen.open) {
    textoResumen.textContent = resumenParaClaude();
  }
}

cajaResumen.addEventListener("toggle", mostrarResumenClaude);

// «Copiar resumen»: lo copia al portapapeles para pegarlo en un chat con
// Claude. Si el navegador no deja copiar, lo enseña para copiarlo a mano.
document
  .getElementById("boton-copiar-resumen")
  .addEventListener("click", async function () {
    const resumen = resumenParaClaude();
    try {
      await navigator.clipboard.writeText(resumen);
      estadoResumen.textContent =
        "Copiado. Pégalo en un chat con Claude y pregúntale lo que quieras.";
    } catch (error) {
      cajaResumen.open = true;
      textoResumen.textContent = resumen;
      estadoResumen.textContent =
        "No se ha podido copiar solo: selecciona el resumen de abajo y cópialo.";
    }
  });

// ==========================================================================
// 20. PROMETHEUS · ESTADÍSTICAS
// Los números de la pestaña Prometheus. Salen de los mismos datos y de las
// mismas funciones que el resto de la app (racha, constancia, resumen del
// día…), así siempre cuadran con lo que se ve en Hoy y en el mosaico.
// Aquí solo se calcula; el bloque 21 lo dibuja.
// ==========================================================================

// Los días de la semana, de lunes a domingo: el nombre y su abreviatura.
const diasLab = [
  { nombre: "lunes", corto: "Lun" },
  { nombre: "martes", corto: "Mar" },
  { nombre: "miércoles", corto: "Mié" },
  { nombre: "jueves", corto: "Jue" },
  { nombre: "viernes", corto: "Vie" },
  { nombre: "sábado", corto: "Sáb" },
  { nombre: "domingo", corto: "Dom" },
];

// La fecha de unos días antes (número negativo) o después, a las 00:00:
// fechaMas(fecha, -1) es el día anterior.
function fechaMas(fecha, dias) {
  const nueva = new Date(
    fecha.getFullYear(),
    fecha.getMonth(),
    fecha.getDate(),
  );
  nueva.setDate(nueva.getDate() + dias);
  return nueva;
}

// Qué parte de un total es un número, en tanto por ciento y redondeado.
// Si el total es 0 no hay nada que medir: devuelve null.
function porcentaje(parte, total) {
  if (total === 0) {
    return null;
  }
  return Math.round((parte / total) * 100);
}

// Un tanto por ciento para leer: «87 %» (con un espacio que no se parte
// en dos líneas,  ), o «—» si no hay dato.
function textoPorcentaje(valor) {
  if (valor === null) {
    return "—";
  }
  return valor + " %";
}

// Días o semanas en texto: «1 día», «19 días», «1 semana», «3 semanas».
function textoDuracion(cantidad, enSemanas) {
  if (enSemanas) {
    if (cantidad === 1) {
      return "1 semana";
    }
    return cantidad + " semanas";
  }
  return textoDias(cantidad);
}

// Una fecha corta para las gráficas: "2026-10-03" → «3 oct».
function fechaCorta(clave) {
  return new Date(clave + "T00:00").toLocaleDateString("es-ES", {
    day: "numeric",
    month: "short",
  });
}

// Lo que ha cambiado un peso, con su signo: «−0,7 kg», «+0,4 kg» o «sin
// cambios». Se redondea a una décima (como se apunta).
function textoDiferencia(kilos) {
  const redondo = Math.round(kilos * 10) / 10;
  if (redondo === 0) {
    return "sin cambios";
  }
  // El espacio antes de «kg» no se parte en dos líneas (\u00A0). «−» es el
  // signo menos de verdad (más largo que el guion «-»)
  const texto = textoKilos(Math.abs(redondo)).replace(" ", "\u00A0");
  if (redondo > 0) {
    return "+" + texto;
  }
  return "−" + texto;
}

// Suma unos días seguidos: desde «desde» y durante «dias» días. Hoy no
// cuenta (aún hay tiempo), ni los días en que no tocaba nada. Devuelve lo
// que tocaba, lo cumplido, los días perfectos y los días que contaron.
function sumarDias(desde, dias) {
  const suma = { tocan: 0, cumplidos: 0, perfectos: 0, contados: 0 };

  for (let i = 0; i < dias; i++) {
    const fecha = fechaMas(desde, i);
    if (fecha.toLocaleDateString("en-CA") < hoy) {
      const resumen = resumenDelDia(fecha);
      if (resumen.tocan > 0) {
        suma.tocan += resumen.tocan;
        suma.cumplidos += resumen.cumplidos;
        suma.contados++;
        if (resumen.cumplidos === resumen.tocan) {
          suma.perfectos++;
        }
      }
    }
  }

  return suma;
}

// Los últimos 30 días (sin hoy) y los 30 de antes, para compararlos.
function ultimos30() {
  const ahora = new Date();
  return {
    ahora: sumarDias(fechaMas(ahora, -30), 30),
    antes: sumarDias(fechaMas(ahora, -60), 30),
  };
}

// Las últimas 12 semanas (de lunes a domingo), de la más antigua a la de
// ahora, con lo que tocaba y lo cumplido. La de ahora cuenta hasta ayer y
// va «en curso». No salen las semanas de antes del primer hábito, ni la de
// ahora si aún no tiene ningún día (los lunes).
function semanasRecientes() {
  const semanas = [];
  const esteLunes = lunesDe(new Date());

  for (let i = 11; i >= 0; i--) {
    const lunes = fechaMas(esteLunes, -7 * i);
    const suma = sumarDias(lunes, 7);
    semanas.push({
      lunes: lunes.toLocaleDateString("en-CA"),
      tocan: suma.tocan,
      cumplidos: suma.cumplidos,
      porcentaje: porcentaje(suma.cumplidos, suma.tocan),
      enCurso: i === 0,
    });
  }

  // findIndex busca la primera semana con datos; slice se queda con esa y
  // las siguientes
  const primera = semanas.findIndex(function (semana) {
    return semana.tocan > 0;
  });
  if (primera === -1) {
    return [];
  }
  return semanas.slice(primera).filter(function (semana) {
    return semana.tocan > 0 || !semana.enCurso;
  });
}

// Cada día de la semana (de lunes a domingo) en las últimas 8 semanas, sin
// hoy: lo que tocaba, lo cumplido y el tanto por ciento.
function semanaTipo() {
  const dias = diasLab.map(function (dia) {
    return {
      nombre: dia.nombre,
      corto: dia.corto,
      tocan: 0,
      cumplidos: 0,
    };
  });
  const desde = fechaMas(new Date(), -56);

  for (let i = 0; i < 56; i++) {
    const fecha = fechaMas(desde, i);
    const resumen = resumenDelDia(fecha);
    // getDay() da 0 el domingo; (+ 6) % 7 lo pasa a 0 = lunes … 6 = domingo
    const dia = dias[(fecha.getDay() + 6) % 7];
    dia.tocan += resumen.tocan;
    dia.cumplidos += resumen.cumplidos;
  }

  dias.forEach(function (dia) {
    dia.porcentaje = porcentaje(dia.cumplidos, dia.tocan);
  });
  return dias;
}

// Los días de la semana que mejor van y los que más cuestan (de los que
// tienen datos; si empatan, todos los empatados). Si hay menos de dos
// días con datos o todos van igual, no hay ni mejores ni peores: listas
// vacías.
function mejorYPeorDia(dias) {
  const conDatos = dias.filter(function (dia) {
    return dia.porcentaje !== null;
  });
  const porcentajes = conDatos.map(function (dia) {
    return dia.porcentaje;
  });
  const maximo = Math.max(...porcentajes);
  const minimo = Math.min(...porcentajes);

  if (conDatos.length < 2 || maximo === minimo) {
    return { mejores: [], peores: [] };
  }
  return {
    mejores: conDatos.filter(function (dia) {
      return dia.porcentaje === maximo;
    }),
    peores: conDatos.filter(function (dia) {
      return dia.porcentaje === minimo;
    }),
  };
}

// Unos días de la semana en una frase: «el miércoles» o «el miércoles y el
// domingo».
function losDias(lista) {
  return enFrase(
    lista.map(function (dia) {
      return "el " + dia.nombre;
    }),
  );
}

// La racha más larga de las que siguen vivas: { habito, racha, enSemanas }
// (o null si no hay ninguna). Las de «unas veces por semana» van en
// semanas: para compararlas con las demás, cada semana vale 7 días.
function rachaMasLarga() {
  let mejor = null;

  habitos.forEach(function (habito) {
    const racha = calcularRacha(habito.id);
    const enSemanas = habito.frecuencia === "semanal";
    let enDias = racha;
    if (enSemanas) {
      enDias = racha * 7;
    }
    if (racha > 0 && (!mejor || enDias > mejor.enDias)) {
      mejor = {
        habito: habito,
        racha: racha,
        enSemanas: enSemanas,
        enDias: enDias,
      };
    }
  });

  return mejor;
}

// La mejor racha de los de «unas veces por semana», en semanas: recorre las
// semanas desde la de su inicio. La de ahora suma si ya se ha llegado; si
// aún no, no corta la racha (todavía hay tiempo). Tampoco la corta una
// semana con algún día en pausa.
function mejorRachaSemanas(habito) {
  let mejor = 0;
  let seguidas = 0;
  const lunes = lunesDe(new Date(inicioDe(habito) + "T00:00"));
  const esteLunes = lunesDe(new Date()).toLocaleDateString("en-CA");

  while (lunes.toLocaleDateString("en-CA") <= esteLunes) {
    if (semanaCumplida(habito, lunes)) {
      seguidas++;
      mejor = Math.max(mejor, seguidas);
    } else if (
      lunes.toLocaleDateString("en-CA") !== esteLunes &&
      !semanaConPausa(habito, lunes)
    ) {
      seguidas = 0;
    }
    lunes.setDate(lunes.getDate() + 7);
  }

  return mejor;
}

// Cuántos días se ha cumplido un hábito desde su inicio hasta hoy (con las
// reglas que tenía cada día). En templanza, los días sin recaer. Los días
// en pausa no cuentan.
function totalCumplidos(habito) {
  let total = 0;
  const fecha = new Date(inicioDe(habito) + "T00:00");

  while (fecha.toLocaleDateString("en-CA") <= hoy) {
    const clave = fecha.toLocaleDateString("en-CA");
    const cumplido = estaCumplido(
      reglasEn(habito, clave),
      registro[clave] || {},
    );
    if (cumplido && !pausaEn(habito, clave)) {
      total++;
    }
    fecha.setDate(fecha.getDate() + 1);
  }

  return total;
}

// Los números de un hábito: su constancia (la misma de Hoy), su racha, su
// récord (la mejor racha) y cuántas veces se ha cumplido en total.
function numerosDe(habito) {
  const datos = constancia(habito);
  const racha = calcularRacha(habito.id);
  const mejorYTotal = mejorRachaYTotal(habito);

  // El récord nunca es menor que la racha de ahora (la de ahora cuenta el
  // comodín; mejorRachaYTotal, no)
  let record = Math.max(mejorYTotal.mejor, racha);
  if (habito.frecuencia === "semanal") {
    record = Math.max(mejorRachaSemanas(habito), racha);
  }

  return {
    porcentaje: porcentaje(datos.cumplidos, datos.posibles),
    cumplidos: datos.cumplidos,
    posibles: datos.posibles,
    enSemanas: datos.enSemanas,
    racha: racha,
    record: record,
    total: totalCumplidos(habito),
  };
}

// Los pesos apuntados, de la fecha más antigua a la más nueva (sort con
// localeCompare ordena los textos "2026-10-03" como fechas), y el primero,
// el penúltimo y el último.
function datosPeso() {
  const pesos = pesosDe()
    .slice()
    .sort(function (a, b) {
      return a.fecha.localeCompare(b.fecha);
    });

  return {
    pesos: pesos,
    primero: pesos[0] || null,
    anterior: pesos[pesos.length - 2] || null,
    ultimo: pesos[pesos.length - 1] || null,
  };
}

// Las noches de los últimos «dias» días (hoy incluido: cada noche va por
// el día en que me levanté), de la más antigua a la más nueva, con los
// minutos dormidos (null si no está apuntada). No salen las del principio
// sin apuntar.
function nochesRecientes(dias) {
  const noches = [];
  for (let i = dias - 1; i >= 0; i--) {
    const dia = fechaMas(new Date(), -i).toLocaleDateString("en-CA");
    const noche = sueno[dia] || null;
    let minutos = null;
    if (noche) {
      minutos = minutosDeNoche(noche);
    }
    noches.push({ dia: dia, noche: noche, minutos: minutos });
  }

  const primera = noches.findIndex(function (noche) {
    return noche.minutos !== null;
  });
  if (primera === -1) {
    return [];
  }
  return noches.slice(primera);
}

// Lo dormido de media en unos días seguidos (desde «desde», durante «dias»
// días): { media (en minutos, o null si no hay ninguna noche), noches }.
function mediaSueno(desde, dias) {
  let total = 0;
  let noches = 0;
  for (let i = 0; i < dias; i++) {
    const dia = fechaMas(desde, i).toLocaleDateString("en-CA");
    const noche = sueno[dia];
    if (noche && dia <= hoy) {
      total += minutosDeNoche(noche);
      noches++;
    }
  }

  let media = null;
  if (noches > 0) {
    media = Math.round(total / noches);
  }
  return { media: media, noches: noches };
}

// Los entrenos de la semana que empieza un lunes: cuántos y cuántos
// minutos en total.
function entrenosDeLaSemana(lunes) {
  const desde = lunes.toLocaleDateString("en-CA");
  const hasta = fechaMas(lunes, 6).toLocaleDateString("en-CA");
  let cuantos = 0;
  let minutos = 0;
  Object.values(entrenos).forEach(function (entreno) {
    if (entreno.fecha >= desde && entreno.fecha <= hasta) {
      cuantos++;
      minutos += entreno.minutos || 0;
    }
  });
  return { cuantos: cuantos, minutos: minutos };
}

// El nombre de un ejercicio, preparado para compararlo con otros: sin
// mayúsculas, sin tildes y sin espacios de más («Press  de Banca» y «press
// de banca» son el mismo).
function claveEjercicio(nombre) {
  return sinTildes(nombre).trim().replace(/\s+/g, " ");
}

// Los ejercicios usados, sin repetir, del más reciente al más antiguo (con
// el nombre tal como se escribió la última vez).
function nombresEjercicios() {
  const vistos = {};
  const nombres = [];
  entrenosOrdenados().forEach(function (entreno) {
    entreno.ejercicios.forEach(function (ejercicio) {
      const clave = claveEjercicio(ejercicio.nombre);
      if (!vistos[clave]) {
        vistos[clave] = true;
        nombres.push(ejercicio.nombre);
      }
    });
  });
  return nombres;
}

// ¿Es la serie «a» mejor que la «b»? Más kilos o, con los mismos kilos,
// más repeticiones (sin kilos cuentan como 0: peso del cuerpo).
function esMejorSerie(a, b) {
  const kilosA = a.kilos || 0;
  const kilosB = b.kilos || 0;
  if (kilosA !== kilosB) {
    return kilosA > kilosB;
  }
  return a.repeticiones > b.repeticiones;
}

// La mejor serie de un ejercicio (null si no tiene series).
function mejorSerie(ejercicio) {
  let mejor = null;
  ejercicio.series.forEach(function (serie) {
    if (!mejor || esMejorSerie(serie, mejor)) {
      mejor = serie;
    }
  });
  return mejor;
}

// Una serie para leer: «80 kg × 6» o, sin kilos, «6 repeticiones».
function textoSerie(serie) {
  if (serie.kilos) {
    return textoKilos(serie.kilos) + " × " + serie.repeticiones;
  }
  return textoRepeticiones(serie.repeticiones);
}

// «1 repetición», «12 repeticiones».
function textoRepeticiones(cantidad) {
  if (cantidad === 1) {
    return "1 repetición";
  }
  return cantidad + " repeticiones";
}

// Cómo ha ido un ejercicio, de la sesión más antigua a la más nueva:
// [{ fecha, mejor: la mejor serie de ese día }]. Si sale dos veces en un
// mismo entreno, cuenta la mejor.
function historialEjercicio(nombre) {
  const clave = claveEjercicio(nombre);
  const sesiones = [];

  entrenosOrdenados()
    .reverse()
    .forEach(function (entreno) {
      let mejor = null;
      entreno.ejercicios.forEach(function (ejercicio) {
        if (claveEjercicio(ejercicio.nombre) === clave) {
          const suya = mejorSerie(ejercicio);
          if (suya && (!mejor || esMejorSerie(suya, mejor))) {
            mejor = suya;
          }
        }
      });
      if (mejor) {
        sesiones.push({ fecha: entreno.fecha, mejor: mejor });
      }
    });

  return sesiones;
}

// La última mejora: en el último entreno de gimnasio, el primer ejercicio
// cuya mejor serie supera a la de la vez anterior. { nombre, ahora, antes }
// o null si no hay ninguna.
function ultimaMejora() {
  const ultimo = entrenosOrdenados().find(function (entreno) {
    return entreno.tipo === "gimnasio" && entreno.ejercicios.length > 0;
  });
  if (!ultimo) {
    return null;
  }

  for (let i = 0; i < ultimo.ejercicios.length; i++) {
    const nombre = ultimo.ejercicios[i].nombre;
    const sesiones = historialEjercicio(nombre);
    const ahora = sesiones[sesiones.length - 1];
    const antes = sesiones[sesiones.length - 2];
    if (
      antes &&
      ahora.fecha === ultimo.fecha &&
      esMejorSerie(ahora.mejor, antes.mejor)
    ) {
      return { nombre: nombre, ahora: ahora.mejor, antes: antes.mejor };
    }
  }
  return null;
}

// Todas las estadísticas juntas (las usan las gráficas y las señales).
function estadisticas() {
  const dias = semanaTipo();
  const ahora = new Date();
  const esteLunes = lunesDe(ahora);
  return {
    hoy: resumenDelDia(ahora),
    treinta: ultimos30(),
    semanas: semanasRecientes(),
    dias: dias,
    extremos: mejorYPeorDia(dias),
    racha: rachaMasLarga(),
    peso: datosPeso(),
    sueno: {
      noches: nochesRecientes(14),
      semana: mediaSueno(fechaMas(ahora, -6), 7),
      antes: mediaSueno(fechaMas(ahora, -13), 7),
    },
    entrenos: {
      estaSemana: entrenosDeLaSemana(esteLunes),
      pasada: entrenosDeLaSemana(fechaMas(esteLunes, -7)),
      lista: entrenosOrdenados(),
    },
    mejora: ultimaMejora(),
  };
}

// Las señales: frases cortas sobre los números, que van pasando arriba del
// laboratorio.
function senalesDe(datos) {
  const lista = [];

  if (habitos.length > 0) {
    if (datos.hoy.tocan === 0) {
      lista.push("Hoy no te toca ninguna disciplina.");
    } else if (datos.hoy.cumplidos === datos.hoy.tocan) {
      lista.push("Hoy lo llevas todo cumplido: día perfecto.");
    } else {
      let disciplinas = " disciplinas.";
      if (datos.hoy.tocan === 1) {
        disciplinas = " disciplina.";
      }
      lista.push(
        "Hoy llevas " +
          datos.hoy.cumplidos +
          " de " +
          datos.hoy.tocan +
          disciplinas,
      );
    }
  }

  if (datos.racha) {
    lista.push(
      "Tu racha más larga: «" +
        datos.racha.habito.nombre +
        "», " +
        textoDuracion(datos.racha.racha, datos.racha.enSemanas) +
        ".",
    );
  }

  const treinta = datos.treinta.ahora;
  if (treinta.contados > 0) {
    lista.push(
      "Constancia de los últimos " +
        textoDias(treinta.contados) +
        ": " +
        textoPorcentaje(porcentaje(treinta.cumplidos, treinta.tocan)) +
        ".",
    );
    lista.push(
      "Días perfectos en los últimos " +
        textoDias(treinta.contados) +
        ": " +
        treinta.perfectos +
        ".",
    );
  }

  const mejores = datos.extremos.mejores;
  const peores = datos.extremos.peores;
  if (mejores.length > 0) {
    let inicio = "Tu mejor día de la semana: ";
    if (mejores.length > 1) {
      inicio = "Tus mejores días de la semana: ";
    }
    lista.push(
      inicio +
        losDias(mejores) +
        " (" +
        textoPorcentaje(mejores[0].porcentaje) +
        ").",
    );

    let peor = "El que más te cuesta: ";
    if (peores.length > 1) {
      peor = "Los que más te cuestan: ";
    }
    lista.push(
      peor +
        losDias(peores) +
        " (" +
        textoPorcentaje(peores[0].porcentaje) +
        ").",
    );
  }

  if (sueno[hoy]) {
    lista.push("Anoche: " + textoNoche(sueno[hoy]) + ".");
  }
  if (datos.sueno.semana.noches >= 2) {
    lista.push(
      "Sueño de la última semana: " +
        textoHoras(datos.sueno.semana.media) +
        " de media (" +
        datos.sueno.semana.noches +
        " noches).",
    );
  }

  const semana = datos.entrenos.estaSemana;
  if (semana.cuantos > 0) {
    let texto = "Esta semana llevas " + semana.cuantos + " entrenos";
    if (semana.cuantos === 1) {
      texto = "Esta semana llevas 1 entreno";
    }
    if (semana.minutos > 0) {
      texto += " (" + semana.minutos + " min)";
    }
    lista.push(texto + ".");
  }

  if (datos.mejora) {
    lista.push(
      datos.mejora.nombre +
        ": " +
        textoSerie(datos.mejora.ahora) +
        ", mejor que la vez anterior (" +
        textoSerie(datos.mejora.antes) +
        ").",
    );
  }

  const peso = datos.peso;
  if (peso.ultimo && peso.anterior) {
    lista.push(
      "Peso: " +
        textoKilos(peso.ultimo.kilos) +
        ", " +
        textoDiferencia(peso.ultimo.kilos - peso.anterior.kilos) +
        " desde el " +
        fechaCorta(peso.anterior.fecha) +
        ".",
    );
  } else if (peso.ultimo) {
    lista.push(
      "Peso: " +
        textoKilos(peso.ultimo.kilos) +
        " (" +
        fechaCorta(peso.ultimo.fecha) +
        ").",
    );
  }

  if (lista.length === 0) {
    lista.push("Apunta tus hábitos unos días y aquí irán saliendo señales.");
  }
  return lista;
}

// ==========================================================================
// 21. PROMETHEUS · EL LABORATORIO
// Dibuja la pestaña Prometheus con los números del bloque 20: el anillo de
// hoy, las cifras, las columnas de cada semana, las barras de la semana
// tipo, el peso, el sueño, los entrenos, el progreso en el gimnasio y cada
// disciplina. Las columnas y los puntos enseñan su dato al pasar por
// encima o al tocarlos, y las gráficas tienen sus datos también en una
// tabla («Ver los datos»). El estilo futurista está en style.css, bloque 20.
// ==========================================================================

// El cuadrito con el dato de una columna o de un punto.
const datoLab = document.getElementById("lab-dato");

// Largo de la línea del anillo de hoy: el de una circunferencia de radio 52
// (2 · π · radio).
const largoAnillo = 2 * Math.PI * 52;

// Las señales que van pasando, cuál toca ahora y el temporizador que las
// cambia cada 5 segundos (null si están paradas).
let senales = [];
let senalActual = 0;
let temporizadorSenales = null;

// Enseña el dato de un elemento (su data-dato) en el cuadrito, encima de
// él. Math.max y Math.min lo dejan siempre dentro de la pantalla.
function mostrarDato(elemento) {
  datoLab.textContent = elemento.dataset.dato;
  datoLab.hidden = false;

  const caja = elemento.getBoundingClientRect();
  const ancho = datoLab.offsetWidth;
  let izquierda = caja.left + caja.width / 2 - ancho / 2;
  izquierda = Math.max(8, Math.min(izquierda, window.innerWidth - ancho - 8));

  datoLab.style.left = izquierda + "px";
  datoLab.style.top = caja.top - datoLab.offsetHeight - 8 + "px";
}

// Esconde el cuadrito.
function esconderDato() {
  datoLab.hidden = true;
}

// Prepara un elemento (una columna, un punto) para enseñar su dato: con el
// ratón al pasar por encima, en el móvil al tocarlo y con el teclado al
// llegar a él. aria-label hace que un lector de pantalla lo lea igual.
function conectarDato(elemento, texto) {
  elemento.dataset.dato = texto;
  elemento.setAttribute("aria-label", texto);
  elemento.addEventListener("pointerenter", function () {
    mostrarDato(elemento);
  });
  elemento.addEventListener("click", function () {
    mostrarDato(elemento);
  });
  elemento.addEventListener("focus", function () {
    mostrarDato(elemento);
  });
  elemento.addEventListener("pointerleave", esconderDato);
  elemento.addEventListener("blur", esconderDato);
}

// Al bajar por la pantalla, el cuadrito se quedaría flotando: se esconde.
window.addEventListener("scroll", esconderDato, { passive: true });

// Rellena una tabla: una fila de títulos y una fila por dato. Los textos,
// con textContent (como texto, nunca como HTML); un botón (un elemento), tal
// cual.
function rellenarTabla(tabla, titulos, filas) {
  tabla.innerHTML = "";

  const cabecera = tabla.createTHead().insertRow();
  titulos.forEach(function (titulo) {
    const celda = document.createElement("th");
    celda.textContent = titulo;
    cabecera.append(celda);
  });

  const cuerpo = tabla.createTBody();
  filas.forEach(function (fila) {
    const linea = cuerpo.insertRow();
    fila.forEach(function (dato) {
      const celda = linea.insertCell();
      if (dato instanceof Element) {
        celda.append(dato);
      } else {
        celda.textContent = dato;
      }
    });
  });
}

// Una línea de la rejilla de una gráfica, a una altura (en %) y con su
// número a la izquierda.
function lineaRejilla(altura, texto) {
  const linea = document.createElement("span");
  linea.classList.add("lab-eje");
  linea.style.bottom = altura + "%";
  const numero = document.createElement("span");
  numero.textContent = texto;
  linea.append(numero);
  return linea;
}

// Un mensaje en lugar de una gráfica («Aún no hay…»).
function sinGrafica(contenedor, texto) {
  contenedor.innerHTML = "";
  contenedor.append(crearParrafo(texto, "lab-nota"));
}

// Hoy: el anillo se llena con lo cumplido (stroke-dashoffset es la parte
// de la línea que queda sin pintar), el tanto por ciento en el centro y, al
// lado, cuántas van y cuáles quedan.
function dibujarHoy(resumen) {
  let parte = 0;
  if (resumen.tocan > 0) {
    parte = resumen.cumplidos / resumen.tocan;
  }

  const relleno = document.getElementById("lab-anillo-relleno");
  relleno.style.strokeDasharray = largoAnillo;
  relleno.style.strokeDashoffset = largoAnillo * (1 - parte);
  // Vacío no se ve (si no, el borde redondo dejaría un punto arriba)
  relleno.classList.toggle("vacio", parte === 0);

  const centro = document.getElementById("lab-hoy-porcentaje");
  const cuenta = document.getElementById("lab-hoy-cuenta");
  const quedan = document.getElementById("lab-hoy-quedan");

  if (resumen.tocan === 0) {
    centro.textContent = "—";
    cuenta.textContent = "Hoy no te toca ninguna disciplina.";
    quedan.textContent = "";
    return;
  }

  centro.textContent = textoPorcentaje(Math.round(parte * 100));
  let disciplinas = " disciplinas cumplidas";
  if (resumen.tocan === 1) {
    disciplinas = " disciplina cumplida";
  }
  cuenta.textContent = resumen.cumplidos + " de " + resumen.tocan + disciplinas;

  // Las que tocan hoy y aún se pueden hacer (sin las de «unas veces por
  // semana», que no tienen día fijo)
  const pendientes = habitos.filter(function (habito) {
    return (
      habito.frecuencia !== "semanal" &&
      tocaEn(habito, new Date()) &&
      !estaCumplido(habito, habitosHoy) &&
      !hoyYaFallado(habito)
    );
  });
  if (pendientes.length === 0) {
    quedan.textContent = "No te queda nada por hoy.";
  } else {
    const nombres = pendientes.map(function (habito) {
      return habito.nombre;
    });
    quedan.textContent = "Te quedan: " + enFrase(nombres) + ".";
  }
}

// Una cifra: su nombre, el número, un detalle y, si lo hay, lo que ha
// cambiado («▲ 3 más…»). sentido: "sube" (a mejor, verde), "baja" (a peor,
// rojo) o "igual" (sin color: así se usa también en el peso, donde subir
// o bajar no es ni bueno ni malo).
function crearCifra(nombre, valor, detalle, cambio, sentido) {
  const cifra = document.createElement("div");
  cifra.classList.add("lab-cifra");
  cifra.append(
    crearParrafo(nombre, "lab-cifra-nombre"),
    crearParrafo(valor, "lab-cifra-valor"),
    crearParrafo(detalle, "lab-cifra-detalle"),
  );
  if (cambio) {
    const linea = crearParrafo(cambio, "lab-cifra-cambio");
    linea.classList.add(sentido);
    cifra.append(linea);
  }
  return cifra;
}

// Lo que ha cambiado una cifra frente a otra anterior, con su flecha:
// { texto, sentido }. singular y plural son la unidad que va detrás del
// número (« punto», « puntos»; en los días perfectos, nada) y «frente»,
// con qué se compara («los 30 días anteriores»).
function cambioFrente(ahora, antes, singular, plural, frente) {
  const diferencia = ahora - antes;
  if (diferencia === 0) {
    return { texto: "= igual que " + frente, sentido: "igual" };
  }

  let unidad = plural;
  if (Math.abs(diferencia) === 1) {
    unidad = singular;
  }
  if (diferencia > 0) {
    return {
      texto: "▲ " + diferencia + unidad + " más que " + frente,
      sentido: "sube",
    };
  }
  return {
    texto: "▼ " + -diferencia + unidad + " menos que " + frente,
    sentido: "baja",
  };
}

// Las seis cifras: días perfectos, constancia, mejor racha, peso, sueño y
// entrenos.
function dibujarCifras(datos) {
  const caja = document.getElementById("lab-cifras");
  caja.innerHTML = "";
  const ahora = datos.treinta.ahora;
  const antes = datos.treinta.antes;

  // 1. Días perfectos (y constancia) de los últimos 30 días; si aún no
  // hay 30, los que haya. Se comparan con los 30 de antes, si los hay
  if (ahora.contados === 0) {
    caja.append(
      crearCifra("Días perfectos", "—", "aún sin días que contar"),
      crearCifra("Constancia", "—", "aún sin días que contar"),
    );
  } else {
    let cambioPerfectos = null;
    let cambioConstancia = null;
    const constanciaAhora = porcentaje(ahora.cumplidos, ahora.tocan);
    if (antes.contados > 0) {
      cambioPerfectos = cambioFrente(
        ahora.perfectos,
        antes.perfectos,
        "",
        "",
        "los 30 días anteriores",
      );
      cambioConstancia = cambioFrente(
        constanciaAhora,
        porcentaje(antes.cumplidos, antes.tocan),
        " punto",
        " puntos",
        "los 30 días anteriores",
      );
    }
    caja.append(
      crearCifra(
        "Días perfectos",
        String(ahora.perfectos),
        "de los últimos " + textoDias(ahora.contados),
        cambioPerfectos && cambioPerfectos.texto,
        cambioPerfectos && cambioPerfectos.sentido,
      ),
      crearCifra(
        "Constancia",
        textoPorcentaje(constanciaAhora),
        "de lo que tocaba, últimos " + textoDias(ahora.contados),
        cambioConstancia && cambioConstancia.texto,
        cambioConstancia && cambioConstancia.sentido,
      ),
    );
  }

  // 2. La racha más larga de las que siguen vivas
  if (datos.racha) {
    caja.append(
      crearCifra(
        "Mejor racha viva",
        textoDuracion(datos.racha.racha, datos.racha.enSemanas),
        datos.racha.habito.nombre,
      ),
    );
  } else {
    caja.append(crearCifra("Mejor racha viva", "—", "aún ninguna"));
  }

  // 3. El último peso y lo que ha cambiado desde el anterior
  const peso = datos.peso;
  if (peso.ultimo) {
    let cambio = null;
    if (peso.anterior) {
      cambio =
        textoDiferencia(peso.ultimo.kilos - peso.anterior.kilos) +
        " desde el " +
        fechaCorta(peso.anterior.fecha);
    }
    caja.append(
      crearCifra(
        "Peso",
        textoKilos(peso.ultimo.kilos),
        "el " + fechaCorta(peso.ultimo.fecha),
        cambio,
        "igual",
      ),
    );
  } else {
    caja.append(crearCifra("Peso", "—", "aún sin apuntar"));
  }

  // 4. El sueño de media en la última semana, frente a la anterior (sin
  // color: dormir más no siempre es mejor)
  const sueno7 = datos.sueno.semana;
  const suenoAntes = datos.sueno.antes;
  if (sueno7.media === null) {
    caja.append(crearCifra("Sueño", "—", "aún sin apuntar"));
  } else {
    let cambio = null;
    if (suenoAntes.media !== null) {
      cambio = cambioFrente(
        sueno7.media,
        suenoAntes.media,
        " min",
        " min",
        "la semana anterior",
      ).texto;
    }
    let noches = " noches";
    if (sueno7.noches === 1) {
      noches = " noche";
    }
    caja.append(
      crearCifra(
        "Sueño",
        textoHoras(sueno7.media),
        "de media, última semana (" + sueno7.noches + noches + ")",
        cambio,
        "igual",
      ),
    );
  }

  // 5. Los entrenos de esta semana, frente a la pasada (también sin color)
  if (datos.entrenos.lista.length === 0) {
    caja.append(crearCifra("Entrenos", "—", "aún sin apuntar"));
    return;
  }
  const semana = datos.entrenos.estaSemana;
  const pasada = datos.entrenos.pasada;
  let detalle = "esta semana";
  if (semana.minutos > 0) {
    detalle = "esta semana, " + semana.minutos + " min";
  }
  let cambioEntrenos = null;
  if (pasada.cuantos > 0 || semana.cuantos > 0) {
    cambioEntrenos = cambioFrente(
      semana.cuantos,
      pasada.cuantos,
      "",
      "",
      "la semana pasada",
    ).texto;
  }
  caja.append(
    crearCifra(
      "Entrenos",
      String(semana.cuantos),
      detalle,
      cambioEntrenos,
      "igual",
    ),
  );
}

// Dibuja una gráfica de columnas (la usan «Semana a semana» y el sueño).
// columnas: [{ altura (en %, de 0 a 100; null si no hay dato), numero (el
// texto de encima: solo se enseña en la última), etiqueta (la de debajo),
// dato (lo que se ve al tocarla), apagada (más clara) }]. rejilla: las
// líneas, [{ altura, texto }]. Si hay más de 7 columnas, las etiquetas de
// debajo van una sí y una no (contando desde la última): si no, no caben.
function dibujarColumnas(contenedor, columnas, rejilla) {
  contenedor.innerHTML = "";

  const grafica = document.createElement("div");
  grafica.classList.add("lab-grafica");
  rejilla.forEach(function (linea) {
    grafica.append(lineaRejilla(linea.altura, linea.texto));
  });

  const fila = document.createElement("div");
  fila.classList.add("lab-columnas-fila");
  const etiquetas = document.createElement("div");
  etiquetas.classList.add("lab-columnas-etiquetas");

  columnas.forEach(function (columna, i) {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.classList.add("lab-columna");
    boton.classList.toggle("apagada", Boolean(columna.apagada));

    if (columna.altura !== null) {
      const barra = document.createElement("span");
      barra.classList.add("lab-columna-barra");
      barra.style.height = columna.altura + "%";
      boton.append(barra);

      // El número encima, solo en la última (las demás, al tocarlas)
      if (i === columnas.length - 1 && columna.numero) {
        const numero = document.createElement("span");
        numero.classList.add("lab-columna-valor");
        numero.style.bottom = columna.altura + "%";
        numero.textContent = columna.numero;
        boton.append(numero);
      }
    }

    conectarDato(boton, columna.dato);
    fila.append(boton);

    const etiqueta = document.createElement("span");
    if (columnas.length <= 7 || (columnas.length - 1 - i) % 2 === 0) {
      etiqueta.textContent = columna.etiqueta;
    }
    etiquetas.append(etiqueta);
  });

  grafica.append(fila);
  contenedor.append(grafica, etiquetas);
}

// Semana a semana: una columna por semana, de 0 a 100 %, con la rejilla a
// 0, 50 y 100 %. La de ahora va más clara (está en curso).
function dibujarSemanas(semanas) {
  const contenedor = document.getElementById("lab-semanas");
  const tabla = document.getElementById("lab-semanas-tabla");

  if (semanas.length === 0) {
    sinGrafica(contenedor, "Aún no hay semanas que mostrar.");
    tabla.innerHTML = "";
    return;
  }

  dibujarColumnas(
    contenedor,
    semanas.map(function (semana) {
      let dato =
        nombreSemana(semana.lunes) +
        ": " +
        textoPorcentaje(semana.porcentaje) +
        " (" +
        semana.cumplidos +
        " de " +
        semana.tocan +
        ")";
      if (semana.enCurso) {
        dato += " · en curso, hasta ayer";
      }
      return {
        altura: semana.porcentaje || 0,
        numero: textoPorcentaje(semana.porcentaje),
        etiqueta: fechaCorta(semana.lunes),
        dato: dato,
        apagada: semana.enCurso,
      };
    }),
    [
      { altura: 100, texto: "100 %" },
      { altura: 50, texto: "50 %" },
      { altura: 0, texto: "0 %" },
    ],
  );

  // La misma información, en la tabla de «Ver los datos»
  rellenarTabla(
    tabla,
    ["Semana", "Cumplido", "De lo que tocaba"],
    semanas.map(function (semana) {
      let nombre = "del " + fechaCorta(semana.lunes);
      if (semana.enCurso) {
        nombre += " (en curso)";
      }
      return [
        nombre,
        textoPorcentaje(semana.porcentaje),
        semana.cumplidos + " de " + semana.tocan,
      ];
    }),
  );
}

// Un texto con la primera letra en mayúscula: «noche del…» → «Noche del…».
function conMayuscula(texto) {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

// El sueño: una columna por noche de las últimas 2 semanas (por el día en
// que me levanté). La altura son las horas; la rejilla marca 0, 8 y el
// tope (10 h, o más si alguna noche pasa de 10). Arriba, la media de la
// última semana y lo de anoche.
function dibujarSueno(datosSueno) {
  const contenedor = document.getElementById("lab-sueno");
  const resumen = document.getElementById("lab-sueno-resumen");
  const tabla = document.getElementById("lab-sueno-tabla");
  const noches = datosSueno.noches;
  document.getElementById("lab-sueno-datos").hidden = noches.length === 0;

  if (noches.length === 0) {
    resumen.textContent =
      "Aún no ha llegado ninguna noche. El sueño llega solo del reloj (Archivo → Reloj).";
    contenedor.innerHTML = "";
    tabla.innerHTML = "";
    return;
  }

  let texto = "";
  if (datosSueno.semana.media !== null) {
    texto =
      "Media de la última semana: " + textoHoras(datosSueno.semana.media) + ".";
  }
  if (sueno[hoy]) {
    texto += " Anoche: " + textoNoche(sueno[hoy]) + ".";
  }
  resumen.textContent = texto.trim();

  // El tope de la gráfica, en minutos: 10 h o la noche más larga, redondeada
  // a la hora de arriba
  let tope = 10 * 60;
  noches.forEach(function (noche) {
    if (noche.minutos !== null) {
      tope = Math.max(tope, Math.ceil(noche.minutos / 60) * 60);
    }
  });

  dibujarColumnas(
    contenedor,
    noches.map(function (noche) {
      const nombre = conMayuscula(nombreNoche(noche.dia));
      if (noche.minutos === null) {
        return {
          altura: null,
          etiqueta: String(new Date(noche.dia + "T00:00").getDate()),
          dato: nombre + ": sin apuntar",
        };
      }
      return {
        altura: (noche.minutos / tope) * 100,
        numero: textoHorasCorto(noche.minutos),
        etiqueta: String(new Date(noche.dia + "T00:00").getDate()),
        dato: nombre + ": " + textoNocheConHoras(noche.noche),
      };
    }),
    [
      { altura: 100, texto: tope / 60 + " h" },
      { altura: ((8 * 60) / tope) * 100, texto: "8 h" },
      { altura: 0, texto: "0 h" },
    ],
  );

  // La tabla, con «Ver» en cada noche: abre su ventana (para borrarla si
  // se midió mal)
  rellenarTabla(
    tabla,
    ["Noche", "De–a", "Horas", "Puntos", ""],
    noches
      .filter(function (noche) {
        return noche.noche !== null;
      })
      .map(function (noche) {
        const ver = crearBoton("Ver", "lab-tabla-boton", function () {
          abrirVentanaSueno(noche.dia);
        });
        ver.setAttribute("aria-label", "Ver la " + nombreNoche(noche.dia));
        let horas = "—";
        if (tieneHoras(noche.noche)) {
          horas = noche.noche.acostarse + "–" + noche.noche.levantarse;
        }
        return [
          "al " + fechaCorta(noche.dia),
          horas,
          textoHoras(noche.minutos),
          noche.noche.puntuacion || "—",
          ver,
        ];
      }),
  );
}

// Los entrenos: cuántos van esta semana y los 6 últimos. Al tocar uno, se
// abre su ventana para verlo, cambiarlo o borrarlo.
function dibujarEntrenos(datosEntrenos) {
  const resumen = document.getElementById("lab-entrenos-resumen");
  const lista = document.getElementById("lab-entrenos");
  lista.innerHTML = "";

  if (datosEntrenos.lista.length === 0) {
    resumen.textContent = "Aún no has apuntado ningún entreno.";
    return;
  }

  const semana = datosEntrenos.estaSemana;
  let texto = "Esta semana: " + semana.cuantos + " entrenos";
  if (semana.cuantos === 1) {
    texto = "Esta semana: 1 entreno";
  }
  if (semana.minutos > 0) {
    texto += ", " + semana.minutos + " min";
  }
  resumen.textContent = texto + ".";

  datosEntrenos.lista.slice(0, 6).forEach(function (entreno) {
    const partes = [
      new Date(entreno.fecha + "T00:00").toLocaleDateString("es-ES", {
        weekday: "short",
        day: "numeric",
        month: "short",
      }),
    ];
    if (entreno.minutos) {
      partes.push(entreno.minutos + " min");
    }
    if (entreno.reloj && entreno.reloj.distancia) {
      partes.push(textoDistancia(entreno.reloj.distancia));
    }
    if (typeof entreno.intensidad === "number") {
      partes.push("intensidad " + entreno.intensidad);
    }
    if (entreno.reloj && entreno.reloj.pulsoMedio) {
      partes.push("pulso " + entreno.reloj.pulsoMedio);
    }
    if (entreno.ejercicios.length === 1) {
      partes.push("1 ejercicio");
    } else if (entreno.ejercicios.length > 1) {
      partes.push(entreno.ejercicios.length + " ejercicios");
    }

    const boton = crearBoton("", "lab-entreno", function () {
      abrirVentanaEntreno(entreno.id);
    });
    boton.append(
      crearParrafo(nombreTipo(entreno.tipo), "lab-entreno-tipo"),
      crearParrafo(partes.join(" · "), "lab-entreno-detalle"),
    );
    const fila = document.createElement("li");
    fila.append(boton);
    lista.append(fila);
  });
}

// El ejercicio que se está viendo en «Progreso en el gimnasio» (se
// recuerda al volver a dibujar).
let ejercicioElegido = "";

// Progreso en el gimnasio: para el ejercicio elegido, una línea con la
// mejor serie de cada sesión (los kilos; si nunca lleva kilos, las
// repeticiones) y, arriba, la última frente a la anterior.
function dibujarProgreso() {
  const selector = document.getElementById("lab-ejercicio");
  const resumen = document.getElementById("lab-progreso-resumen");
  const contenedor = document.getElementById("lab-progreso");
  const nombres = nombresEjercicios();
  contenedor.innerHTML = "";
  selector.parentElement.hidden = nombres.length === 0;

  if (nombres.length === 0) {
    resumen.textContent =
      "Cuando apuntes entrenos de gimnasio con ejercicios, aquí verás cómo progresa cada uno.";
    return;
  }

  // Si el elegido ya no existe (o aún no hay ninguno), el más reciente
  const elegido = nombres.find(function (nombre) {
    return claveEjercicio(nombre) === claveEjercicio(ejercicioElegido);
  });
  ejercicioElegido = elegido || nombres[0];

  selector.innerHTML = "";
  nombres.forEach(function (nombre) {
    const opcion = document.createElement("option");
    opcion.value = nombre;
    opcion.textContent = nombre;
    selector.append(opcion);
  });
  selector.value = ejercicioElegido;

  const sesiones = historialEjercicio(ejercicioElegido);
  const ultima = sesiones[sesiones.length - 1];
  if (sesiones.length === 1) {
    resumen.textContent =
      "Una sesión (" +
      fechaCorta(ultima.fecha) +
      "): " +
      textoSerie(ultima.mejor) +
      ". Con la siguiente verás la línea.";
    return;
  }

  const anterior = sesiones[sesiones.length - 2];
  resumen.textContent =
    "Mejor serie el " +
    fechaCorta(ultima.fecha) +
    ": " +
    textoSerie(ultima.mejor) +
    " (la vez anterior, " +
    textoSerie(anterior.mejor) +
    ").";

  // Con kilos, la línea va en kilos; sin kilos nunca, en repeticiones
  const conKilos = sesiones.some(function (sesion) {
    return sesion.mejor.kilos;
  });
  let textoValor = textoRepeticiones;
  let margen = 1;
  if (conKilos) {
    textoValor = textoKilos;
    margen = 2.5;
  }
  dibujarLinea(
    contenedor,
    sesiones.map(function (sesion) {
      let valor = sesion.mejor.repeticiones;
      if (conKilos) {
        valor = sesion.mejor.kilos || 0;
      }
      return {
        fecha: sesion.fecha,
        valor: valor,
        dato: fechaLarga(sesion.fecha) + ": " + textoSerie(sesion.mejor),
      };
    }),
    textoValor,
    margen,
  );
}

// Tu semana tipo: una barra por día de la semana, con su número al final.
// El mejor día (o los mejores, si empatan) va en el color del fuego;
// debajo, una nota con los mejores y los que más cuestan.
function dibujarDias(dias, extremos) {
  const contenedor = document.getElementById("lab-dias");
  const nota = document.getElementById("lab-dias-nota");
  contenedor.innerHTML = "";

  dias.forEach(function (dia) {
    const fila = document.createElement("div");
    fila.classList.add("lab-barra-fila");
    fila.classList.toggle("mejor", extremos.mejores.includes(dia));

    const pista = document.createElement("span");
    pista.classList.add("lab-barra-pista");
    const relleno = document.createElement("span");
    relleno.classList.add("lab-barra-relleno");
    relleno.style.width = (dia.porcentaje || 0) + "%";
    pista.append(relleno);

    fila.append(
      crearParrafo(dia.corto, "lab-barra-dia"),
      pista,
      crearParrafo(textoPorcentaje(dia.porcentaje), "lab-barra-valor"),
    );
    contenedor.append(fila);
  });

  if (extremos.mejores.length > 0) {
    let mejor = "Tu mejor día es ";
    if (extremos.mejores.length > 1) {
      mejor = "Tus mejores días son ";
    }
    let peor = " y el que más te cuesta, ";
    if (extremos.peores.length > 1) {
      peor = " y los que más te cuestan, ";
    }
    nota.textContent =
      mejor + losDias(extremos.mejores) + peor + losDias(extremos.peores) + ".";
  } else {
    nota.textContent =
      "Con unas semanas más de datos verás qué días te cuestan más.";
  }
}

// Dibuja una línea en el tiempo (la usan el peso y el progreso de cada
// ejercicio). puntos: [{ fecha, valor, dato }], de más antiguo a más
// nuevo; cada uno va a la izquierda o a la derecha según su fecha. Debajo
// de la línea, el área sombreada; en cada punto, un botón que enseña su
// dato al tocarlo, y el último con su número (textoValor lo escribe:
// «75,5 kg»). margenMinimo: cuánto deja como poco por encima del máximo y
// por debajo del mínimo, para que la línea no toque los bordes. El dibujo
// es un SVG de 100 × 100 que se estira a todo el ancho
// (preserveAspectRatio "none"); los puntos y los números van encima, en
// HTML, con left y top en %.
function dibujarLinea(contenedor, puntos, textoValor, margenMinimo) {
  contenedor.innerHTML = "";

  // De qué valor a qué valor va la gráfica (nunca por debajo de 0)
  const valores = puntos.map(function (punto) {
    return punto.valor;
  });
  const maximo = Math.max(...valores);
  const minimo = Math.min(...valores);
  const margen = Math.max(margenMinimo, (maximo - minimo) * 0.15);
  const arriba = Math.round((maximo + margen) * 10) / 10;
  const abajo = Math.max(0, Math.round((minimo - margen) * 10) / 10);

  // Las fechas, en milisegundos, para colocar cada punto según su día
  // (|| 1: por si acaso, que nunca se divida entre 0)
  const primero = new Date(puntos[0].fecha + "T00:00").getTime();
  const ultimo = new Date(puntos[puntos.length - 1].fecha + "T00:00").getTime();
  const tiempo = ultimo - primero || 1;

  // Dónde va cada punto, en % del ancho (x) y del alto (y, 0 arriba)
  const sitios = puntos.map(function (punto) {
    const momento = new Date(punto.fecha + "T00:00").getTime();
    return {
      x: ((momento - primero) / tiempo) * 100,
      y: ((arriba - punto.valor) / (arriba - abajo)) * 100,
    };
  });

  // El SVG: el área (la línea y las dos esquinas de abajo) y la línea
  const trazo = sitios
    .map(function (sitio) {
      return sitio.x + "," + sitio.y;
    })
    .join(" ");
  contenedor.innerHTML =
    '<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">' +
    '<polygon class="lab-linea-area" points="' +
    trazo +
    ' 100,100 0,100" />' +
    '<polyline class="lab-linea-trazo" points="' +
    trazo +
    '" />' +
    "</svg>";

  contenedor.append(
    lineaRejilla(100, numero(arriba)),
    lineaRejilla(0, numero(abajo)),
  );

  // Un punto por dato; con muchos (más de 15), solo se ve el último, pero
  // todos se pueden tocar
  sitios.forEach(function (sitio, i) {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.classList.add("lab-punto");
    if (i === sitios.length - 1) {
      boton.classList.add("ultimo");
    }
    if (sitios.length <= 15 || i === sitios.length - 1) {
      boton.classList.add("visible");
    }
    boton.style.left = sitio.x + "%";
    boton.style.top = sitio.y + "%";
    boton.append(document.createElement("span"));
    conectarDato(boton, puntos[i].dato);
    contenedor.append(boton);
  });

  // El número del último junto a su punto: debajo si la línea llega bajando
  // (así no la tapa) y encima si llega subiendo. Y las fechas de los
  // extremos, debajo de la gráfica
  const fin = puntos[puntos.length - 1];
  const penultimo = puntos[puntos.length - 2];
  const valor = crearParrafo(textoValor(fin.valor), "lab-punto-valor");
  valor.style.top = sitios[sitios.length - 1].y + "%";
  if (fin.valor < penultimo.valor) {
    valor.classList.add("debajo");
  }
  const fechaFinal = crearParrafo(fechaCorta(fin.fecha), "lab-linea-fecha");
  fechaFinal.classList.add("final");
  contenedor.append(
    valor,
    crearParrafo(fechaCorta(puntos[0].fecha), "lab-linea-fecha"),
    fechaFinal,
  );
}

// El peso: el resumen (del primero al último), la tabla de «Ver los datos»
// y, con dos pesos o más, la línea.
function dibujarPeso(peso) {
  const resumen = document.getElementById("lab-peso-resumen");
  const contenedor = document.getElementById("lab-peso");
  const datos = document.getElementById("lab-peso-datos");
  contenedor.innerHTML = "";
  datos.hidden = peso.pesos.length === 0;

  rellenarTabla(
    document.getElementById("lab-peso-tabla"),
    ["Fecha", "Peso", "Cambio"],
    peso.pesos.map(function (apunte, i) {
      let cambio = "—";
      if (i > 0) {
        cambio = textoDiferencia(apunte.kilos - peso.pesos[i - 1].kilos);
      }
      return [fechaCorta(apunte.fecha), textoKilos(apunte.kilos), cambio];
    }),
  );

  if (peso.pesos.length === 0) {
    resumen.textContent = "Aún no has apuntado ningún peso.";
    return;
  }
  if (peso.pesos.length === 1) {
    resumen.textContent =
      "Un peso apuntado: " +
      textoKilos(peso.ultimo.kilos) +
      " el " +
      fechaCorta(peso.ultimo.fecha) +
      ". Apunta otro día para ver la línea.";
    return;
  }

  resumen.textContent =
    "De " +
    textoKilos(peso.primero.kilos) +
    " (" +
    fechaCorta(peso.primero.fecha) +
    ") a " +
    textoKilos(peso.ultimo.kilos) +
    " (" +
    fechaCorta(peso.ultimo.fecha) +
    "): " +
    textoDiferencia(peso.ultimo.kilos - peso.primero.kilos) +
    ".";

  dibujarLinea(
    contenedor,
    peso.pesos.map(function (apunte) {
      return {
        fecha: apunte.fecha,
        valor: apunte.kilos,
        dato: fechaLarga(apunte.fecha) + ": " + textoKilos(apunte.kilos),
      };
    }),
    textoKilos,
    0.5,
  );
}

// Cada disciplina: icono, nombre, constancia (número y barra) y, debajo,
// racha, récord y total (y, si está en pausa, hasta cuándo).
function dibujarDisciplinas() {
  const lista = document.getElementById("lab-disciplinas");
  lista.innerHTML = "";

  habitos.forEach(function (habito) {
    const datos = numerosDe(habito);
    const fila = document.createElement("li");
    fila.classList.add("lab-disciplina");

    const medidor = document.createElement("div");
    medidor.classList.add("lab-medidor");
    const relleno = document.createElement("span");
    relleno.style.width = (datos.porcentaje || 0) + "%";
    medidor.append(relleno);

    // En templanza, el total son días sin recaer; en los semanales, veces
    let total = "En total: " + textoDias(datos.total);
    if (datos.enSemanas) {
      total = "En total: " + datos.total + " veces";
      if (datos.total === 1) {
        total = "En total: 1 vez";
      }
    }
    let cifras =
      "Racha: " +
      textoDuracion(datos.racha, datos.enSemanas) +
      " · Récord: " +
      textoDuracion(datos.record, datos.enSemanas) +
      " · " +
      total;
    const pausa = pausaEn(habito, hoy);
    if (pausa) {
      cifras = "En pausa " + hastaCuando(pausa) + " · " + cifras;
    }

    fila.append(
      crearIcono(iconoDe(habito)),
      crearParrafo(habito.nombre, "lab-disciplina-nombre"),
      crearParrafo(textoPorcentaje(datos.porcentaje), "lab-disciplina-cifra"),
      medidor,
      crearParrafo(cifras, "lab-disciplina-detalle"),
    );
    lista.append(fila);
  });
}

// Pone la señal que toca en su caja (con la animación de entrar) y pasa a
// la siguiente; al llegar a la última, vuelve a la primera (% es el resto
// de la división).
function pasarSenal() {
  const caja = document.getElementById("lab-senal");
  caja.innerHTML = "";
  if (senales.length === 0) {
    return;
  }
  if (senalActual >= senales.length) {
    senalActual = 0;
  }

  caja.append(crearParrafo(senales[senalActual], "lab-senal"));
  document.getElementById("lab-senal-cuenta").textContent =
    senalActual + 1 + "/" + senales.length;
  senalActual = (senalActual + 1) % senales.length;
}

// Empiezan a pasar las señales (al entrar en la pestaña), desde la primera.
function iniciarSenales() {
  pararSenales();
  senalActual = 0;
  pasarSenal();
  temporizadorSenales = setInterval(pasarSenal, 5000);
}

// Se paran (al salir de la pestaña).
function pararSenales() {
  clearInterval(temporizadorSenales);
  temporizadorSenales = null;
}

// Dibuja todo el laboratorio. Sin hábitos, las secciones de hábitos se
// esconden y sale el aviso; el peso, el sueño y los entrenos se ven
// siempre.
function mostrarPrometheus() {
  const datos = estadisticas();
  const hayHabitos = habitos.length > 0;

  document.getElementById("lab-vacio").hidden = hayHabitos;
  document.querySelectorAll(".lab-de-habitos").forEach(function (seccion) {
    seccion.hidden = !hayHabitos;
  });

  dibujarHoy(datos.hoy);
  dibujarCifras(datos);
  dibujarSemanas(datos.semanas);
  dibujarDias(datos.dias, datos.extremos);
  dibujarPeso(datos.peso);
  dibujarSueno(datos.sueno);
  dibujarEntrenos(datos.entrenos);
  dibujarProgreso();
  dibujarDisciplinas();
  senales = senalesDe(datos);
}

// Los botones de apuntar, arriba del laboratorio: un entreno (bloque 23)
// y el peso (en la ventana del perfil, bloque 14). (El del entreno, dentro
// de una función: así no recibe el evento del clic como si fuera el
// entreno que abrir.)
document
  .getElementById("boton-apuntar-entreno")
  .addEventListener("click", function () {
    abrirVentanaEntreno();
  });
document
  .getElementById("boton-apuntar-peso")
  .addEventListener("click", abrirVentanaPerfil);

// Al elegir otro ejercicio en «Progreso en el gimnasio», su línea.
document
  .getElementById("lab-ejercicio")
  .addEventListener("change", function (evento) {
    ejercicioElegido = evento.target.value;
    dibujarProgreso();
  });

// ==========================================================================
// 22. PROMETHEUS · EL SUEÑO DE CADA NOCHE
// Cada noche se guarda por el día en que me levanté. Ya no se apunta a
// mano (desde el 1 ene 2027): llega sola del reloj (bloque 24), con lo
// dormido de verdad, la puntuación, el pulso y la VFC, pero sin la hora de
// acostarse ni la de levantarse (las de antes sí las tienen). Su ventana
// (al tocar lo de anoche en Hoy, o «Ver» en los datos del sueño de
// Prometheus) la enseña y deja borrarla si se midió mal.
// ==========================================================================

// Minutos dormidos entre dos horas ("23:40" y "07:30"). Si la de levantarse
// es más temprana que la de acostarse, entre medias pasó la medianoche: se
// suma un día entero (1440 minutos).
function minutosDormidos(acostarse, levantarse) {
  const a = acostarse.split(":");
  const l = levantarse.split(":");
  let minutos =
    Number(l[0]) * 60 + Number(l[1]) - (Number(a[0]) * 60 + Number(a[1]));
  if (minutos <= 0) {
    minutos += 1440;
  }
  return minutos;
}

// ¿Tiene la noche la hora de acostarse y la de levantarse? (las del reloj
// no: solo traen lo dormido)
function tieneHoras(noche) {
  return Boolean(noche.acostarse && noche.levantarse);
}

// Los minutos de una noche: los dormidos de verdad si los midió un reloj
// («dormido»); si no, de la hora de acostarse a la de levantarse.
function minutosDeNoche(noche) {
  if (typeof noche.dormido === "number") {
    return noche.dormido;
  }
  if (tieneHoras(noche)) {
    return minutosDormidos(noche.acostarse, noche.levantarse);
  }
  return 0;
}

// Unos minutos en horas: «7 h 50 min», «8 h» o «45 min».
function textoHoras(minutos) {
  const horas = Math.floor(minutos / 60);
  const resto = Math.round(minutos % 60);
  if (horas === 0) {
    return resto + " min";
  }
  if (resto === 0) {
    return horas + " h";
  }
  return horas + " h " + resto + " min";
}

// Lo mismo, más corto (para encima de una columna): «7 h 50» u «8 h».
function textoHorasCorto(minutos) {
  const horas = Math.floor(minutos / 60);
  const resto = Math.round(minutos % 60);
  if (resto === 0) {
    return horas + " h";
  }
  return horas + " h " + String(resto).padStart(2, "0");
}

// Una noche en una frase: «7 h 50 min» (o «7 h 50 min, dormiste bien» en
// las que apunté a mano, con cómo dormí).
function textoNoche(noche) {
  const horas = textoHoras(minutosDeNoche(noche));
  if (!noche.calidad) {
    return horas;
  }
  return horas + ", dormiste " + noche.calidad;
}

// Una noche con sus horas, para el dato de la gráfica: «7 h 50 min,
// dormiste bien (23:20–07:10)». Si llegó de Salud, lo dice y, si un reloj
// midió lo dormido, también: «7 h 5 min dormido, dormiste bien
// (23:30–07:20, de Salud)». Las del reloj, sin horas: «7 h 5 min dormido,
// puntuación 82 (del reloj)».
function textoNocheConHoras(noche) {
  if (!tieneHoras(noche)) {
    let delReloj = textoHoras(minutosDeNoche(noche)) + " dormido";
    if (noche.puntuacion) {
      delReloj += ", puntuación " + noche.puntuacion;
    }
    return delReloj + " (del reloj)";
  }
  let texto = textoNoche(noche);
  if (typeof noche.dormido === "number") {
    texto = textoHoras(noche.dormido) + " dormido";
    if (noche.calidad) {
      texto += ", dormiste " + noche.calidad;
    }
  }
  let horas = noche.acostarse + "–" + noche.levantarse;
  if (noche.fuente === "salud") {
    horas += ", de Salud";
  }
  return texto + " (" + horas + ")";
}

// El nombre de una noche por el día en que me levanté: «noche del 15 al 16
// de octubre» (o «del 31 de octubre al 1 de noviembre»).
function nombreNoche(dia) {
  const despues = new Date(dia + "T00:00");
  const antes = fechaMas(despues, -1);
  const mesDespues = despues.toLocaleDateString("es-ES", { month: "long" });
  if (antes.getMonth() === despues.getMonth()) {
    return (
      "noche del " +
      antes.getDate() +
      " al " +
      despues.getDate() +
      " de " +
      mesDespues
    );
  }
  return (
    "noche del " +
    antes.getDate() +
    " de " +
    antes.toLocaleDateString("es-ES", { month: "long" }) +
    " al " +
    despues.getDate() +
    " de " +
    mesDespues
  );
}

// Piezas de la ventana de una noche.
const ventanaSueno = document.getElementById("ventana-sueno");
const tituloSueno = document.getElementById("sueno-titulo");
const detalleSueno = document.getElementById("sueno-detalle");

// El día (en que me levanté) de la noche que enseña la ventana.
let diaSuenoAbierto = "";

// Abre la ventana con la noche de un día: sus horas (si las tiene), lo
// dormido (si lo midió un reloj), la puntuación, el pulso y la VFC (las del
// reloj), cómo dormí (en las apuntadas a mano) y de dónde llegó.
function abrirVentanaSueno(dia) {
  const noche = sueno[dia];
  if (!noche) {
    return;
  }
  diaSuenoAbierto = dia;
  tituloSueno.textContent = conMayuscula(nombreNoche(dia));

  const lineas = [];
  if (tieneHoras(noche)) {
    lineas.push(
      "De " +
        noche.acostarse +
        " a " +
        noche.levantarse +
        ": " +
        textoHoras(minutosDormidos(noche.acostarse, noche.levantarse)) +
        " en cama.",
    );
  }
  if (typeof noche.dormido === "number") {
    lineas.push("Dormido de verdad: " + textoHoras(noche.dormido) + ".");
  }
  if (noche.puntuacion) {
    lineas.push("Puntuación del sueño: " + noche.puntuacion + " de 100.");
  }
  if (noche.pulso && noche.pulsoReposo) {
    lineas.push(
      "Pulso medio durmiendo: " +
        noche.pulso +
        " (en reposo, " +
        noche.pulsoReposo +
        ").",
    );
  } else if (noche.pulso) {
    lineas.push("Pulso medio durmiendo: " + noche.pulso + ".");
  } else if (noche.pulsoReposo) {
    lineas.push("Pulso en reposo: " + noche.pulsoReposo + ".");
  }
  if (noche.vfc) {
    lineas.push("VFC: " + noche.vfc + " ms.");
  }
  if (noche.calidad) {
    lineas.push("Dormiste " + noche.calidad + ".");
  }
  if (noche.fuente === "reloj") {
    lineas.push("Llegó del reloj.");
  } else if (noche.fuente === "salud") {
    lineas.push("Llegó de Salud.");
  } else {
    lineas.push("La apuntaste a mano.");
  }

  detalleSueno.innerHTML = "";
  lineas.forEach(function (linea) {
    detalleSueno.append(crearParrafo(linea, "sueno-linea"));
  });
  ventanaSueno.showModal();
}

// «Borrar esta noche»: pregunta antes y la borra (también en la nube).
document
  .getElementById("sueno-eliminar")
  .addEventListener("click", async function () {
    const dia = diaSuenoAbierto;
    const borrar = await preguntar(
      "¿Borrar el sueño de la " + nombreNoche(dia) + "?",
      "Borrar",
      "Cancelar",
    );
    if (!borrar) {
      return;
    }
    delete sueno[dia];
    guardarSueno(dia);
    ventanaSueno.close();
    actualizarTodo();
  });

cerrarAlTocarFuera(ventanaSueno);

// ==========================================================================
// 23. PROMETHEUS · APUNTAR LOS ENTRENOS
// Cada entreno guarda el día, el tipo, los minutos, la intensidad (del 1 al
// 10), una nota y, en los de gimnasio, los ejercicios con sus series
// (repeticiones y kilos). Puede marcar también un hábito de casilla (el
// del gimnasio), para no apuntarlo dos veces. Se apunta, se cambia y se
// borra en su ventana («+ Entreno» en Prometheus, o al tocar uno de la
// lista). Los que llegan del reloj (bloque 24) traen sus estadísticas, que
// la ventana enseña; en ellos se pueden añadir los ejercicios, la
// intensidad y la nota.
// ==========================================================================

// Los tipos de entreno: su id (lo que se guarda) y su nombre.
const tiposEntreno = [
  { id: "gimnasio", nombre: "Gimnasio" },
  { id: "correr", nombre: "Correr" },
  { id: "caminar", nombre: "Caminar" },
  { id: "bici", nombre: "Bici" },
  { id: "nadar", nombre: "Nadar" },
  { id: "deporte", nombre: "Deporte de equipo" },
  { id: "otro", nombre: "Otro" },
];

// El nombre de un tipo: "gimnasio" → «Gimnasio».
function nombreTipo(id) {
  const tipo = tiposEntreno.find(function (t) {
    return t.id === id;
  });
  if (tipo) {
    return tipo.nombre;
  }
  return "Entreno";
}

// Cómo de duro fue, en palabras: 1–3 suave, 4–6 media, 7–8 dura y 9–10 al
// límite.
// Una distancia en metros, para leer: «5,02 km» o «850 m».
function textoDistancia(metros) {
  if (metros < 1000) {
    return metros + " m";
  }
  return (
    (metros / 1000).toLocaleString("es-ES", { maximumFractionDigits: 2 }) +
    " km"
  );
}

// Lo que midió el reloj en un entreno, en trozos para leer: «5,02 km», «56
// m de desnivel», «pulso medio 150 (máx. 178)», «380 kcal», «carga 45».
function estadisticasEnTexto(reloj) {
  const partes = [];
  if (reloj.distancia) {
    partes.push(textoDistancia(reloj.distancia));
  }
  if (reloj.desnivel) {
    partes.push(reloj.desnivel + " m de desnivel");
  }
  if (reloj.pulsoMedio && reloj.pulsoMax) {
    partes.push(
      "pulso medio " + reloj.pulsoMedio + " (máx. " + reloj.pulsoMax + ")",
    );
  } else if (reloj.pulsoMedio) {
    partes.push("pulso medio " + reloj.pulsoMedio);
  }
  if (reloj.calorias) {
    partes.push(reloj.calorias + " kcal");
  }
  if (reloj.carga) {
    partes.push("carga " + reloj.carga);
  }
  return partes;
}

function textoIntensidad(intensidad) {
  if (intensidad <= 3) {
    return "suave";
  }
  if (intensidad <= 6) {
    return "media";
  }
  if (intensidad <= 8) {
    return "dura";
  }
  return "al límite";
}

// Los entrenos de más nuevo a más antiguo (por día y, el mismo día, por
// cuándo se apuntaron: el id lleva dentro ese momento).
function entrenosOrdenados() {
  return Object.values(entrenos).sort(function (a, b) {
    if (a.fecha !== b.fecha) {
      return b.fecha.localeCompare(a.fecha);
    }
    return b.id.localeCompare(a.id);
  });
}

// Los hábitos que puede marcar un entreno: los de casilla (los antiguos,
// sin «medida», también lo son).
function habitosDeCasilla() {
  return habitos.filter(function (habito) {
    return !habito.medida || habito.medida === "casilla";
  });
}

// Marca un hábito de casilla como hecho un día. El de hoy va a habitosHoy
// (el objeto que usan las fichas de Hoy).
function marcarHabito(id, fecha) {
  if (fecha === hoy) {
    habitosHoy[id] = true;
    guardarRegistro(id);
    return;
  }
  if (!registro[fecha]) {
    registro[fecha] = {};
  }
  registro[fecha][id] = true;
  localStorage.setItem("ergon-registro", JSON.stringify(registro));
  apuntarCambio("registro:" + fecha + ":" + id);
}

// Piezas de la ventana del entreno.
const ventanaEntreno = document.getElementById("ventana-entreno");
const formEntreno = document.getElementById("form-entreno");
const campoEntrenoFecha = document.getElementById("entreno-fecha");
const campoEntrenoTipo = document.getElementById("entreno-tipo");
const campoEntrenoMinutos = document.getElementById("entreno-minutos");
const campoIntensidad = document.getElementById("entreno-intensidad");
const textoIntensidadElegida = document.getElementById(
  "entreno-intensidad-texto",
);
const cajaEjercicios = document.getElementById("entreno-ejercicios");
const listaEjercicios = document.getElementById("entreno-lista-ejercicios");
const botonCopiarEntreno = document.getElementById("entreno-copiar");
const campoEntrenoHabito = document.getElementById("entreno-habito");
const campoEntrenoNota = document.getElementById("entreno-nota");
const errorEntreno = document.getElementById("entreno-error");
const botonBorrarEntreno = document.getElementById("entreno-eliminar");
const textoEntrenoReloj = document.getElementById("entreno-reloj");

// El entreno que se está cambiando (su id), o null si es uno nuevo.
let entrenoEditado = null;

// Los ejercicios de la ventana mientras se escriben, como texto:
// [{ nombre, series: [{ repeticiones, kilos }] }]
let ejerciciosVentana = [];

// Un ejercicio vacío, con una serie vacía.
function ejercicioVacio() {
  return { nombre: "", series: [{ repeticiones: "", kilos: "" }] };
}

// Los ejercicios del último entreno de gimnasio (o null si no hay), como
// texto para la ventana. Si se está cambiando un entreno, otro que no sea
// ese.
function ejerciciosDelUltimo() {
  const ultimo = entrenosOrdenados().find(function (entreno) {
    return (
      entreno.tipo === "gimnasio" &&
      entreno.id !== entrenoEditado &&
      entreno.ejercicios.length > 0
    );
  });
  if (!ultimo) {
    return null;
  }
  return ejerciciosComoTexto(ultimo.ejercicios);
}

// Unos ejercicios guardados (con números) pasados a texto, para la ventana.
function ejerciciosComoTexto(ejercicios) {
  return ejercicios.map(function (ejercicio) {
    return {
      nombre: ejercicio.nombre,
      series: ejercicio.series.map(function (serie) {
        let kilos = "";
        if (serie.kilos !== null) {
          kilos = serie.kilos.toLocaleString("es-ES");
        }
        return { repeticiones: String(serie.repeticiones), kilos: kilos };
      }),
    };
  });
}

// Lee de la ventana lo escrito en los ejercicios (antes de volver a
// dibujarlos, para no perder nada).
function leerEjercicios() {
  ejerciciosVentana = [];
  cajaEjercicios.querySelectorAll(".ejercicio").forEach(function (caja) {
    const series = [];
    caja.querySelectorAll(".serie").forEach(function (fila) {
      series.push({
        repeticiones: fila.querySelector(".serie-repeticiones").value,
        kilos: fila.querySelector(".serie-kilos").value,
      });
    });
    ejerciciosVentana.push({
      nombre: caja.querySelector(".ejercicio-nombre").value,
      series: series,
    });
  });
}

// Un campo pequeño para una serie (repeticiones o kilos).
function campoSerie(clase, valor, modo, ejemplo, nombre) {
  const campo = document.createElement("input");
  campo.type = "text";
  campo.classList.add(clase);
  campo.value = valor;
  campo.inputMode = modo;
  campo.placeholder = ejemplo;
  campo.setAttribute("aria-label", nombre);
  return campo;
}

// Dibuja los ejercicios de la ventana: cada uno con su nombre (que sugiere
// los ya usados, con la lista «entreno-lista-ejercicios»), sus series
// (repeticiones × kilos) y los botones para añadir o quitar. Cada botón
// lee primero lo escrito y luego cambia la lista.
function dibujarEjercicios() {
  cajaEjercicios.innerHTML = "";

  ejerciciosVentana.forEach(function (ejercicio, i) {
    const caja = document.createElement("fieldset");
    caja.classList.add("ejercicio");

    const nombre = document.createElement("input");
    nombre.type = "text";
    nombre.classList.add("ejercicio-nombre");
    nombre.value = ejercicio.nombre;
    nombre.maxLength = 40;
    nombre.placeholder = "Ejercicio (p. ej., press de banca)";
    nombre.setAttribute("list", "entreno-lista-ejercicios");
    nombre.setAttribute("aria-label", "Nombre del ejercicio " + (i + 1));

    const quitar = crearBoton("×", "ejercicio-quitar", function () {
      leerEjercicios();
      ejerciciosVentana.splice(i, 1);
      dibujarEjercicios();
    });
    quitar.setAttribute("aria-label", "Quitar este ejercicio");

    const cabecera = document.createElement("div");
    cabecera.classList.add("ejercicio-cabecera");
    cabecera.append(nombre, quitar);

    const series = document.createElement("ol");
    series.classList.add("series");
    ejercicio.series.forEach(function (serie, j) {
      const fila = document.createElement("li");
      fila.classList.add("serie");
      const quitarSerie = crearBoton("×", "serie-quitar", function () {
        leerEjercicios();
        ejerciciosVentana[i].series.splice(j, 1);
        dibujarEjercicios();
      });
      quitarSerie.setAttribute("aria-label", "Quitar la serie " + (j + 1));
      fila.append(
        crearParrafo(String(j + 1), "serie-numero"),
        campoSerie(
          "serie-repeticiones",
          serie.repeticiones,
          "numeric",
          "reps",
          "Repeticiones de la serie " + (j + 1),
        ),
        crearParrafo("×", "serie-por"),
        campoSerie(
          "serie-kilos",
          serie.kilos,
          "decimal",
          "kg",
          "Kilos de la serie " + (j + 1),
        ),
        crearParrafo("kg", "serie-unidad"),
        quitarSerie,
      );
      series.append(fila);
    });

    // «+ Serie» copia la última (lo normal es repetir el mismo peso)
    const nuevaSerie = crearBoton("+ Serie", "serie-nueva", function () {
      leerEjercicios();
      const lista = ejerciciosVentana[i].series;
      const ultima = lista[lista.length - 1] || { repeticiones: "", kilos: "" };
      lista.push({ repeticiones: ultima.repeticiones, kilos: ultima.kilos });
      dibujarEjercicios();
    });

    caja.append(cabecera, series, nuevaSerie);
    cajaEjercicios.append(caja);
  });

  // «Copiar el último entreno» solo si hay uno y aún no se ha escrito nada
  const vacia = ejerciciosVentana.every(function (ejercicio) {
    return ejercicio.nombre.trim() === "";
  });
  botonCopiarEntreno.hidden = !vacia || ejerciciosDelUltimo() === null;
}

// Los ejercicios solo salen en los entrenos de gimnasio.
function mostrarSeccionEjercicios() {
  document.getElementById("entreno-seccion-ejercicios").hidden =
    campoEntrenoTipo.value !== "gimnasio";
}

// La intensidad elegida, en número y en palabras: «7 · dura».
function mostrarIntensidad() {
  textoIntensidadElegida.textContent =
    campoIntensidad.value +
    " · " +
    textoIntensidad(Number(campoIntensidad.value));
}

// Rellena la lista de hábitos que puede marcar el entreno («Ninguno» y los
// de casilla) y deja elegido el que toque.
function rellenarHabitosEntreno(elegido) {
  campoEntrenoHabito.innerHTML = "";
  const ninguno = document.createElement("option");
  ninguno.value = "";
  ninguno.textContent = "Ninguno";
  campoEntrenoHabito.append(ninguno);
  habitosDeCasilla().forEach(function (habito) {
    const opcion = document.createElement("option");
    opcion.value = habito.id;
    opcion.textContent = habito.nombre;
    campoEntrenoHabito.append(opcion);
  });
  campoEntrenoHabito.value = elegido;
}

// Las sugerencias del nombre del ejercicio: los ya usados.
function rellenarNombresEjercicios() {
  listaEjercicios.innerHTML = "";
  nombresEjercicios().forEach(function (nombre) {
    const opcion = document.createElement("option");
    opcion.value = nombre;
    listaEjercicios.append(opcion);
  });
}

// Abre la ventana: con un entreno para cambiarlo (su id) o vacía para uno
// nuevo. El nuevo empieza hoy, del tipo y la intensidad del último, con un
// ejercicio vacío y marcando el hábito que se diga (habito: al abrirla
// desde una ficha de Hoy) o, si no, el del deporte (el de la corona), si
// hay uno de casilla.
function abrirVentanaEntreno(id, habito) {
  const entreno = entrenos[id] || null;
  entrenoEditado = null;
  if (entreno) {
    entrenoEditado = entreno.id;
  }
  const ultimo = entrenosOrdenados()[0];

  campoEntrenoFecha.max = hoy;
  errorEntreno.textContent = "";
  botonBorrarEntreno.hidden = !entreno;
  let titulo = "Entreno nuevo";
  if (entreno) {
    titulo = "Editar entreno";
  }
  document.getElementById("entreno-titulo").textContent = titulo;

  // Lo que midió el reloj (si llegó de él), encima de los campos
  textoEntrenoReloj.hidden = !(entreno && entreno.reloj);
  if (entreno && entreno.reloj) {
    const partes = estadisticasEnTexto(entreno.reloj);
    textoEntrenoReloj.textContent =
      "Del reloj" +
      (entreno.reloj.nombre ? " («" + entreno.reloj.nombre + "»)" : "") +
      (partes.length > 0 ? ": " + partes.join(" · ") + "." : ".");
  }

  if (entreno) {
    campoEntrenoFecha.value = entreno.fecha;
    campoEntrenoTipo.value = entreno.tipo;
    campoEntrenoMinutos.value = entreno.minutos || "";
    // Los del reloj llegan sin intensidad: de entrada, la del último
    campoIntensidad.value =
      entreno.intensidad || (ultimo && ultimo.intensidad) || 6;
    campoEntrenoNota.value = entreno.nota;
    rellenarHabitosEntreno(entreno.habito);
    ejerciciosVentana = ejerciciosComoTexto(entreno.ejercicios);
  } else {
    campoEntrenoFecha.value = hoy;
    campoEntrenoTipo.value = (ultimo && ultimo.tipo) || "gimnasio";
    campoEntrenoMinutos.value = "";
    campoIntensidad.value = (ultimo && ultimo.intensidad) || 6;
    campoEntrenoNota.value = "";
    const deporte = habitosDeCasilla().find(function (habito) {
      return iconoDe(habito) === "corona";
    });
    rellenarHabitosEntreno(habito || (deporte && deporte.id) || "");
    ejerciciosVentana = [ejercicioVacio()];
  }

  if (ejerciciosVentana.length === 0) {
    ejerciciosVentana = [ejercicioVacio()];
  }
  rellenarNombresEjercicios();
  mostrarSeccionEjercicios();
  mostrarIntensidad();
  dibujarEjercicios();
  ventanaEntreno.showModal();
}

// Pasa los ejercicios escritos a números y comprueba que estén bien.
// Devuelve { ejercicios } o { fallo }. Se saltan los ejercicios y las
// series que estén vacíos del todo; los kilos se pueden dejar vacíos (con
// el peso del cuerpo: se guardan como null).
function ejerciciosEscritos() {
  const ejercicios = [];

  for (let i = 0; i < ejerciciosVentana.length; i++) {
    const ejercicio = ejerciciosVentana[i];
    const nombre = ejercicio.nombre.trim();
    const series = [];

    for (let j = 0; j < ejercicio.series.length; j++) {
      const serie = ejercicio.series[j];
      const repeticiones = serie.repeticiones.trim();
      const kilos = serie.kilos.trim();
      if (repeticiones === "" && kilos === "") {
        continue;
      }
      const donde =
        "«" + (nombre || "Ejercicio " + (i + 1)) + "», serie " + (j + 1);
      const numeroRepeticiones = leerNumero(repeticiones, false);
      if (
        !Number.isInteger(numeroRepeticiones) ||
        numeroRepeticiones < 1 ||
        numeroRepeticiones > 100
      ) {
        return { fallo: donde + ": las repeticiones van de 1 a 100." };
      }
      let numeroKilos = null;
      if (kilos !== "") {
        numeroKilos = leerNumero(kilos, true);
        if (isNaN(numeroKilos) || numeroKilos < 0 || numeroKilos > 500) {
          return { fallo: donde + ": los kilos van de 0 a 500." };
        }
      }
      series.push({ repeticiones: numeroRepeticiones, kilos: numeroKilos });
    }

    if (nombre === "" && series.length > 0) {
      return { fallo: "Ponle nombre al ejercicio " + (i + 1) + "." };
    }
    if (nombre !== "") {
      ejercicios.push({ nombre: nombre, series: series });
    }
  }

  return { ejercicios: ejercicios };
}

// Al cambiar el tipo, salen o se esconden los ejercicios; al mover la
// intensidad, cambia su número.
campoEntrenoTipo.addEventListener("change", mostrarSeccionEjercicios);
campoIntensidad.addEventListener("input", mostrarIntensidad);

// «+ Ejercicio» añade uno vacío y pone el cursor en su nombre.
document
  .getElementById("entreno-nuevo-ejercicio")
  .addEventListener("click", function () {
    leerEjercicios();
    ejerciciosVentana.push(ejercicioVacio());
    dibujarEjercicios();
    const nombres = cajaEjercicios.querySelectorAll(".ejercicio-nombre");
    nombres[nombres.length - 1].focus();
  });

// «Copiar el último entreno»: pone los ejercicios y las series del último
// entreno de gimnasio, para cambiar solo lo que haya cambiado.
botonCopiarEntreno.addEventListener("click", function () {
  ejerciciosVentana = ejerciciosDelUltimo();
  dibujarEjercicios();
});

// «Guardar»: comprueba todo, guarda el entreno, marca el hábito (si se ha
// elegido uno) y vuelve a dibujar todo.
formEntreno.addEventListener("submit", function (evento) {
  evento.preventDefault();
  leerEjercicios();

  const fecha = campoEntrenoFecha.value;
  if (!fecha || fecha > hoy) {
    errorEntreno.textContent = "Elige el día del entreno (hoy o antes).";
    return;
  }

  let minutos = null;
  if (campoEntrenoMinutos.value.trim() !== "") {
    minutos = leerNumero(campoEntrenoMinutos.value.trim(), false);
    if (!Number.isInteger(minutos) || minutos < 1 || minutos > 600) {
      errorEntreno.textContent =
        "Los minutos van de 1 a 600 (o déjalos vacíos).";
      return;
    }
  }

  let ejercicios = [];
  if (campoEntrenoTipo.value === "gimnasio") {
    const leidos = ejerciciosEscritos();
    if (leidos.fallo) {
      errorEntreno.textContent = leidos.fallo;
      return;
    }
    ejercicios = leidos.ejercicios;
  }

  // Lo que llegó del reloj (de dónde, su id y sus estadísticas) se queda
  const id = entrenoEditado || "e" + Date.now();
  const antes = entrenos[id] || {};
  const delReloj = {};
  ["fuente", "relojId", "reloj"].forEach(function (campo) {
    if (antes[campo] !== undefined) {
      delReloj[campo] = antes[campo];
    }
  });
  entrenos[id] = Object.assign(delReloj, {
    id: id,
    fecha: fecha,
    tipo: campoEntrenoTipo.value,
    minutos: minutos,
    intensidad: Number(campoIntensidad.value),
    ejercicios: ejercicios,
    nota: campoEntrenoNota.value.trim(),
    habito: campoEntrenoHabito.value,
  });
  guardarEntreno(id);

  if (campoEntrenoHabito.value) {
    marcarHabito(campoEntrenoHabito.value, fecha);
  }

  ventanaEntreno.close();
  actualizarTodo();
});

// «Borrar»: pregunta antes y borra el entreno (el hábito que marcó se
// queda marcado: se puede desmarcar en Hoy). Si llegó del reloj, no
// vuelve.
botonBorrarEntreno.addEventListener("click", async function () {
  const entreno = entrenos[entrenoEditado];
  const borrar = await preguntar(
    "¿Borrar el entreno de " +
      nombreTipo(entreno.tipo).toLowerCase() +
      " del " +
      fechaLarga(entreno.fecha) +
      "?",
    "Borrar",
    "Cancelar",
  );
  if (!borrar) {
    return;
  }
  delete entrenos[entrenoEditado];
  guardarEntreno(entrenoEditado);
  ventanaEntreno.close();
  actualizarTodo();
});

// «Cancelar». Esta ventana no se cierra al tocar fuera: se perdería lo
// escrito por un toque sin querer.
document
  .getElementById("entreno-cancelar")
  .addEventListener("click", function () {
    ventanaEntreno.close();
  });

// ==========================================================================
// 24. RELOJ · SUUNTO A TRAVÉS DE INTERVALS.ICU
// Ergon no puede leer el reloj, pero Intervals.icu sí: recoge de Suunto el
// sueño, los pasos y los entrenos unas tres veces al día. La función
// «reloj» de Supabase (supabase/functions/reloj) los lee de Intervals.icu
// cada dos horas y los guarda en la nube como si los hubieras apuntado
// («sueno:<día>», «entreno:r<id>», los pasos en el hábito de pasos y el
// hábito del gimnasio marcado); Ergon los baja al sincronizar. Lo que
// cambies o borres a mano manda. En Archivo → Reloj: cómo está, «Unir el
// reloj» (la primera vez) y «Traer ahora». (Hasta el 1 ene 2027, el sueño
// llegaba de la app Salud con un atajo del iPhone.)
// ==========================================================================

// Cómo está el reloj, según la función: { clave, unido, otro, ultima,
// error } (null mientras no se sabe); lo que se está haciendo o acaba de
// pasar («Trayendo…», «Traídas 2 noches…») y el último fallo ("" si
// ninguno).
let estadoReloj = null;
let mensajeReloj = "";
let errorReloj = "";

// Cuándo pasó algo, para leer: «hoy a las 09:02», «ayer a las 22:15» o
// «16 oct a las 08:00».
function cuandoFue(momento) {
  const fecha = new Date(momento);
  const dia = fecha.toLocaleDateString("en-CA");
  const hora = fecha.toLocaleTimeString("es-ES", {
    hour: "2-digit",
    minute: "2-digit",
  });
  if (dia === hoy) {
    return "hoy a las " + hora;
  }
  if (dia === fechaMas(new Date(), -1).toLocaleDateString("en-CA")) {
    return "ayer a las " + hora;
  }
  return fechaCorta(dia) + " a las " + hora;
}

// Lo traído, en una frase: «Han llegado 2 noches, 1 entreno y los pasos
// de 3 días.» (o «No había nada nuevo.»).
function textoTraido(resumen) {
  const partes = [];
  if (resumen.noches === 1) {
    partes.push("1 noche");
  } else if (resumen.noches > 1) {
    partes.push(resumen.noches + " noches");
  }
  if (resumen.entrenos === 1) {
    partes.push("1 entreno");
  } else if (resumen.entrenos > 1) {
    partes.push(resumen.entrenos + " entrenos");
  }
  if (resumen.pasos === 1) {
    partes.push("los pasos de 1 día");
  } else if (resumen.pasos > 1) {
    partes.push("los pasos de " + resumen.pasos + " días");
  }
  if (partes.length === 0) {
    return "No había nada nuevo.";
  }
  // «Ha llegado 1 noche.», pero «Han llegado 2 noches y 1 entreno.»
  let verbo = "Han llegado ";
  if (partes.length === 1 && partes[0].startsWith("1 ")) {
    verbo = "Ha llegado ";
  }
  return verbo + enFrase(partes) + ".";
}

// Dibuja la sección Reloj (en Archivo), solo con la cuenta abierta: cómo
// está y sus botones («Unir el reloj» o «Traer ahora»).
function mostrarReloj() {
  const seccion = document.getElementById("seccion-reloj");
  seccion.hidden = !hayNube() || !sesion;
  if (seccion.hidden) {
    return;
  }

  let estado = "";
  if (errorReloj) {
    estado = errorReloj;
  } else if (mensajeReloj) {
    estado = mensajeReloj;
  } else if (estadoReloj && estadoReloj.otro) {
    estado = "El reloj está unido a otra cuenta de Ergon.";
  } else if (estadoReloj && estadoReloj.unido) {
    estado = "Unido.";
    if (estadoReloj.ultima) {
      estado +=
        " Última vez que trajo datos: " + cuandoFue(estadoReloj.ultima) + ".";
    }
    if (estadoReloj.error) {
      estado += " La última vez falló: " + estadoReloj.error;
    }
  } else if (estadoReloj && !estadoReloj.clave) {
    estado = "Falta la clave de Intervals.icu en Supabase: mira «Cómo unirlo».";
  } else if (estadoReloj) {
    estado = "Aún no está unido.";
  }
  document.getElementById("reloj-estado").textContent = estado;

  const unido = Boolean(estadoReloj && estadoReloj.unido);
  const otro = Boolean(estadoReloj && estadoReloj.otro);
  document.getElementById("boton-unir-reloj").hidden = unido || otro;
  document.getElementById("boton-traer-reloj").hidden = !unido;
}

// Pregunta a la función cómo está el reloj (al abrir la app, después de
// sincronizar, y al entrar en la cuenta).
async function revisarReloj() {
  if (!hayNube() || !sesion) {
    return;
  }
  try {
    estadoReloj = await llamarALaFuncion("reloj", { accion: "estado" });
    errorReloj = "";
  } catch (error) {
    errorReloj = textoErrorFuncion(error);
  }
  mostrarReloj();
}

// «Unir el reloj» (accion "unir": comprueba la clave y trae el último mes)
// y «Traer ahora» (accion "traer": la última semana). Mientras tanto, los
// botones se apagan. Al acabar, se sincroniza para bajar lo que ha llegado.
async function llamarAlReloj(accion, mientras) {
  const botones = document.querySelectorAll(
    "#seccion-reloj .pie-botones button",
  );
  botones.forEach(function (boton) {
    boton.disabled = true;
  });
  errorReloj = "";
  mensajeReloj = mientras;
  mostrarReloj();

  try {
    const respuesta = await llamarALaFuncion("reloj", { accion: accion });
    estadoReloj = respuesta.estado;
    mensajeReloj = textoTraido(respuesta.resumen);
    await sincronizar();
  } catch (error) {
    mensajeReloj = "";
    errorReloj = textoErrorFuncion(error);
  }

  botones.forEach(function (boton) {
    boton.disabled = false;
  });
  mostrarReloj();
}

document
  .getElementById("boton-unir-reloj")
  .addEventListener("click", function () {
    llamarAlReloj("unir", "Uniendo el reloj y trayendo el último mes…");
  });
document
  .getElementById("boton-traer-reloj")
  .addEventListener("click", function () {
    llamarAlReloj("traer", "Trayendo los datos del reloj…");
  });

// ==========================================================================
// 25. BARRA SUPERIOR Y NAVEGACIÓN
// Arriba, el nombre de la pantalla y la fecha. Abajo, los botones:
// Hoy · Mosaico · Prometheus · Metas · Archivo.
// ==========================================================================

const pantallas = document.querySelectorAll(".pantalla");
const botonesNavegacion = document.querySelectorAll(".navegacion button");
const tituloPantalla = document.getElementById("titulo-pantalla");

// Pone la fecha de hoy en la barra de arriba, p. ej. «vie, 16 oct».
function mostrarFecha() {
  document.getElementById("fecha-hoy").textContent =
    new Date().toLocaleDateString("es-ES", {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
}

// Muestra una pantalla, ilumina su botón, pone su nombre en la barra de
// arriba y la recuerda para la próxima vez.
function mostrarPantalla(nombre) {
  pantallas.forEach(function (pantalla) {
    pantalla.hidden = pantalla.dataset.pantalla !== nombre;
  });

  // Al salir de Hoy, su lista vuelve a hoy (si se estaba corrigiendo otro
  // día, bloque 5)
  if (nombre !== "hoy" && diaVisible !== hoy) {
    diaVisible = hoy;
    mostrarHabitos();
    mostrarHistorial();
  }

  botonesNavegacion.forEach(function (boton) {
    const esLaActiva = boton.dataset.destino === nombre;
    boton.classList.toggle("activa", esLaActiva);

    // El título de la barra es el texto del botón de la pantalla activa
    if (esLaActiva) {
      tituloPantalla.textContent = boton.textContent;
    }
  });

  // En Prometheus, toda la app se vuelve el laboratorio: la clase
  // «en-prometheus» del body oscurece el fondo y las barras (style.css,
  // bloque 20), y la franja de la hora del móvil (theme-color) pasa a
  // oscura. Las señales solo van pasando mientras se ve Prometheus
  const enPrometheus = nombre === "prometheus";
  document.body.classList.toggle("en-prometheus", enPrometheus);
  document
    .querySelector('meta[name="theme-color"]')
    .setAttribute("content", enPrometheus ? "#090C10" : "#F4F1EA");
  esconderDato();
  if (!enPrometheus) {
    pararSenales();
  }

  // Se recuerda para la próxima vez que se abra la app
  localStorage.setItem("ergon-pantalla", nombre);

  // Prometheus pone en marcha sus señales; todas empiezan arriba
  if (enPrometheus) {
    iniciarSenales();
  }
  window.scrollTo(0, 0);
}

// Cada botón de la barra abre su pantalla.
botonesNavegacion.forEach(function (boton) {
  boton.addEventListener("click", function () {
    mostrarPantalla(boton.dataset.destino);
  });
});

// ==========================================================================
// 26. APP INSTALABLE (SERVICE WORKER)
// sw.js guarda una copia de la app para poder instalarla y usarla sin conexión.
// ==========================================================================

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("sw.js");
}

// ==========================================================================
// 27. INICIO
// Lo que pasa al abrir la app.
// ==========================================================================

// Vuelve a dibujar todo. Se llama cada vez que cambia algo.
function actualizarTodo() {
  mostrarCuenta();
  mostrarReloj();
  mostrarSuenoDeAnoche();
  mostrarHabitos();
  mostrarHistorial();
  mostrarConstancia();
  mostrarMosaico();
  mostrarPrometheus();
  mostrarMetas();
  mostrarPerfil();
  mostrarResumenClaude();
  mostrarAvisoCopia();
}

// Al abrir: dibujar todo, poner la cita y la fecha y volver a la última
// pantalla usada (la que ya no existe, como la antigua de Méntor, lleva a
// Hoy).
actualizarTodo();
mostrarCitaDelDia();
mostrarFecha();

const pantallaGuardada = localStorage.getItem("ergon-pantalla");
const selectorPantalla = '.pantalla[data-pantalla="' + pantallaGuardada + '"]';
if (document.querySelector(selectorPantalla)) {
  mostrarPantalla(pantallaGuardada);
} else {
  mostrarPantalla("hoy");
}

// Con la cuenta abierta, sincronizar nada más abrir y, después, apagar los
// recordatorios antiguos y revisar los avisos de este dispositivo (bloque
// 18) y el reloj (24).
sincronizar()
  .then(apagarRecordatoriosAntiguos)
  .then(revisarAvisos)
  .then(revisarReloj);

// En el iPhone, la app puede quedarse abierta de fondo y volver horas
// después. Al volver (visibilitychange): si ya es otro día, se recarga para
// que «hoy» sea hoy; si es el mismo, se vuelve a dibujar el sueño de anoche
// (de noche no sale) y se sincroniza.
document.addEventListener("visibilitychange", function () {
  if (document.visibilityState !== "visible") {
    return;
  }
  if (new Date().toLocaleDateString("en-CA") !== hoy) {
    location.reload();
  } else {
    mostrarSuenoDeAnoche();
    // Por si se ha cambiado algo en otro dispositivo mientras tanto
    sincronizar();
  }
});
