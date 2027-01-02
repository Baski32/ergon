// @ts-nocheck: el archivo es JavaScript normal, sin tipos de TypeScript.
// Esta línea le dice a Deno que no los revise.
// ==========================================================================
// ERGON — supabase/functions/reloj/index.ts
// La función «reloj» de Supabase: trae a Ergon lo que mide el reloj (un
// Suunto) a través de Intervals.icu. El reloj manda sus datos a la app de
// Suunto; Intervals.icu los recoge de Suunto unas tres veces al día; y esta
// función los lee de Intervals.icu con su API y los guarda en la tabla
// «datos», como si los hubieras apuntado en Ergon:
//  - cada noche (cuánto dormiste, la puntuación del sueño, el pulso y la
//    VFC) como «sueno:<día>», con fuente: "reloj";
//  - cada entreno (con sus estadísticas: distancia, desnivel, pulso,
//    calorías…) como «entreno:<id>»; si es de gimnasio, marca también el
//    hábito del gimnasio ese día;
//  - los pasos de cada día, en el hábito de pasos (si hay uno de cantidad
//    en pasos);
//  - lo dormido cada noche, en el hábito de dormir (si hay uno de cantidad
//    que hable de dormir o del sueño), en horas o en minutos.
// Lo que tú hayas apuntado o cambiado a mano manda: no se pisa. Y lo que
// borres en Ergon (una noche mal medida, un entreno) no vuelve.
//
// La clave de la API de Intervals.icu es tuya y secreta: va en Supabase como
// secreto INTERVALS_API_KEY (Edge Functions → Secrets), nunca en el código.
// Como es la de una sola cuenta de Intervals, el reloj se une a una sola
// cuenta de Ergon (la tuya), la primera que pulsa «Unir el reloj».
//
// Qué hace, según la «accion» que le llega:
//  - "estado" (desde Ergon, con el pase): si el reloj está unido, cuándo
//             trajo datos por última vez y si falló.
//  - "unir"   (desde Ergon, con el pase): comprueba la clave, une el reloj
//             a tu cuenta y trae los últimos 30 días.
//  - "traer"  (desde Ergon, con el pase): trae ahora los últimos 7 días.
//  - "cron"   (desde la base de datos, cada 2 horas: supabase/reloj.sql):
//             lo mismo que «traer», para la cuenta unida.
//
// ÍNDICE
//  1. Ajustes
//  2. Hablar con la base de datos
//  3. Quién pregunta
//  4. Hablar con Intervals.icu
//  5. Fechas
//  6. De Intervals.icu a Ergon
//  7. Traer y guardar
//  8. El reloj unido
//  9. Lo que llega a la función
// ==========================================================================

// ==========================================================================
// 1. AJUSTES
// ==========================================================================

// La dirección del proyecto y su clave secreta (las pone Supabase solas,
// como en las otras funciones).
const url = Deno.env.get("SUPABASE_URL");
const claveSecreta = leerClaveSecreta();

function leerClaveSecreta() {
  const nuevas = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (nuevas) {
    return JSON.parse(nuevas).default;
  }
  return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
}

// La clave de la API de Intervals.icu (el secreto que crea Joel). Vacía si
// aún no está.
const claveIntervals = Deno.env.get("INTERVALS_API_KEY") || "";

// La API de Intervals.icu. «athlete/0» quiere decir «el dueño de la clave».
const apiIntervals = "https://intervals.icu/api/v1/athlete/0";

// La hora de España: con ella se sabe qué día es hoy.
const zona = "Europe/Madrid";

// Cuántos días atrás se traen: al unir el reloj, un mes; después, una
// semana (Intervals.icu puede tardar en recoger algo de Suunto).
const diasAlUnir = 30;
const diasCadaVez = 7;

// Una noche más corta que esto no se guarda (una siesta o un fallo).
const minutosNocheMinima = 60;

// Lo que se recuerda de lo escrito (para saber si luego lo cambiaste tú):
// solo lo de estos últimos días.
const diasRecordados = 40;

// Permisos para que el navegador (Ergon) pueda llamar a la función (CORS).
const cabecerasCors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// La respuesta: datos en JSON, con los permisos de CORS.
function contestar(datos, estado) {
  return new Response(JSON.stringify(datos), {
    status: estado || 200,
    headers: Object.assign(
      { "Content-Type": "application/json" },
      cabecerasCors,
    ),
  });
}

// Un fallo con su código HTTP y su explicación (la que verá Ergon).
function fallo(estado, explicacion) {
  const error = new Error(explicacion);
  error.estado = estado;
  return error;
}

// ==========================================================================
// 2. HABLAR CON LA BASE DE DATOS
// Como en las otras funciones, con la clave secreta. preferencias: la
// cabecera «Prefer» (p. ej., para sustituir una fila si ya existe).
// ==========================================================================

async function baseDeDatos(metodo, ruta, cuerpo, preferencias) {
  const opciones = {
    method: metodo,
    headers: {
      apikey: claveSecreta,
      Authorization: "Bearer " + claveSecreta,
      "Content-Type": "application/json",
    },
  };
  if (preferencias) {
    opciones.headers.Prefer = preferencias;
  }
  if (cuerpo !== undefined) {
    opciones.body = JSON.stringify(cuerpo);
  }

  const respuesta = await fetch(url + "/rest/v1/" + ruta, opciones);
  if (!respuesta.ok) {
    const texto = await respuesta.text();
    // Sin la tabla del reloj: falta ejecutar reloj.sql
    if (texto.includes("public.reloj")) {
      throw fallo(
        500,
        "Falta crear la tabla «reloj»: ejecuta supabase/reloj.sql en Supabase (SQL Editor).",
      );
    }
    throw new Error("base de datos " + respuesta.status + ": " + texto);
  }
  const texto = await respuesta.text();
  if (texto === "") {
    return null;
  }
  return JSON.parse(texto);
}

// Las filas de «datos» de un usuario con un filtro (p. ej.
// "clave=eq.ergon-habitos"): { clave: valor }. Un valor null es un dato
// borrado.
async function filasDe(usuario, filtro) {
  const filas = await baseDeDatos(
    "GET",
    "datos?select=clave,valor&usuario=eq." + usuario + "&" + filtro,
  );
  const valores = {};
  filas.forEach(function (fila) {
    valores[fila.clave] = fila.valor;
  });
  return valores;
}

// Las claves de un tramo: de «desde» a «hasta», las dos incluidas (en orden
// alfabético, que con las fechas es el de los días).
function filtroTramo(desde, hasta) {
  return (
    "clave=gte." +
    encodeURIComponent(desde) +
    "&clave=lte." +
    encodeURIComponent(hasta)
  );
}

// ==========================================================================
// 3. QUIÉN PREGUNTA
// Desde Ergon, con el pase de la sesión (como en «salud»).
// ==========================================================================

// El id del usuario de un pase, o un fallo 401 si no vale.
async function usuarioDelPase(peticion) {
  const respuesta = await fetch(url + "/auth/v1/user", {
    headers: {
      apikey: peticion.headers.get("apikey") || claveSecreta,
      Authorization: peticion.headers.get("Authorization") || "",
    },
  });
  if (!respuesta.ok) {
    throw fallo(401, "Hace falta entrar en la cuenta.");
  }
  return (await respuesta.json()).id;
}

// ==========================================================================
// 4. HABLAR CON INTERVALS.ICU
// Con la clave de la API: usuario «API_KEY» y, de contraseña, la clave
// (autenticación «Basic», en base64). ruta: "/wellness?oldest=…".
// ==========================================================================

async function intervals(ruta) {
  if (claveIntervals === "") {
    throw fallo(
      400,
      "Falta la clave de Intervals.icu: créala en Intervals.icu (Settings → Developer Settings) y guárdala en Supabase como secreto INTERVALS_API_KEY (Edge Functions → Secrets).",
    );
  }

  let respuesta;
  try {
    respuesta = await fetch(apiIntervals + ruta, {
      headers: {
        Authorization: "Basic " + btoa("API_KEY:" + claveIntervals),
        Accept: "application/json",
      },
    });
  } catch (error) {
    throw fallo(502, "No se ha podido hablar con Intervals.icu. Prueba luego.");
  }

  if (respuesta.status === 401 || respuesta.status === 403) {
    throw fallo(
      400,
      "Intervals.icu no acepta la clave: revisa el secreto INTERVALS_API_KEY en Supabase.",
    );
  }
  if (!respuesta.ok) {
    throw fallo(
      502,
      "Intervals.icu ha fallado (" + respuesta.status + "). Prueba luego.",
    );
  }
  return await respuesta.json();
}

// ==========================================================================
// 5. FECHAS
// Los días van como texto: "2027-01-01".
// ==========================================================================

// El día de hoy en España.
function hoyEnEspana() {
  return new Date().toLocaleDateString("en-CA", { timeZone: zona });
}

// El día que hay unos días antes o después de otro ("2027-01-01", -1 →
// "2026-12-31"). A mediodía en UTC: los cambios de hora no lo lían.
function sumarDias(dia, dias) {
  const fecha = new Date(dia + "T12:00:00Z");
  fecha.setUTCDate(fecha.getUTCDate() + dias);
  return fecha.toISOString().slice(0, 10);
}

// ==========================================================================
// 6. DE INTERVALS.ICU A ERGON
// ==========================================================================

// Un número de verdad y mayor que 0, redondeado (o null).
function numero(valor) {
  if (typeof valor !== "number" || !isFinite(valor) || valor <= 0) {
    return null;
  }
  return Math.round(valor);
}

// Un dato con las claves de sus objetos ordenadas (para compararlo).
function ordenado(valor) {
  if (Array.isArray(valor)) {
    return valor.map(ordenado);
  }
  if (valor && typeof valor === "object") {
    const limpio = {};
    Object.keys(valor)
      .sort()
      .forEach(function (clave) {
        limpio[clave] = ordenado(valor[clave]);
      });
    return limpio;
  }
  return valor;
}

// ¿Dicen lo mismo dos datos? La base de datos (jsonb) devuelve las claves
// de un objeto en su propio orden, así que se comparan ordenadas: si no,
// cada vuelta volvería a escribir lo mismo.
function igual(a, b) {
  return JSON.stringify(ordenado(a)) === JSON.stringify(ordenado(b));
}

// Un objeto sin lo que está a null (para guardar solo lo que hay).
function sinVacios(objeto) {
  const limpio = {};
  Object.keys(objeto).forEach(function (clave) {
    if (objeto[clave] !== null && objeto[clave] !== "") {
      limpio[clave] = objeto[clave];
    }
  });
  return limpio;
}

// La noche de un día de bienestar de Intervals.icu (o null si no hay
// sueño). Intervals.icu la guarda por el día en que te levantaste, como
// Ergon. No trae a qué hora te acostaste ni te levantaste: solo cuánto
// dormiste (sleepSecs), la puntuación de Suunto (sleepScore, de 0 a 100),
// el pulso medio durmiendo, el pulso en reposo y la VFC (hrv, en ms).
function nocheDe(bienestar) {
  const minutos = numero((bienestar.sleepSecs || 0) / 60);
  if (minutos === null || minutos < minutosNocheMinima) {
    return null;
  }
  return sinVacios({
    fuente: "reloj",
    dormido: minutos,
    puntuacion: numero(bienestar.sleepScore),
    pulso: numero(bienestar.avgSleepingHR),
    pulsoReposo: numero(bienestar.restingHR),
    vfc: numero(bienestar.hrv),
  });
}

// El tipo de Ergon de un tipo de actividad de Intervals.icu (son los de
// Strava: "Run", "WeightTraining"…).
const tiposDeIntervals = {
  gimnasio: [
    "WeightTraining",
    "Workout",
    "Crossfit",
    "HighIntensityIntervalTraining",
  ],
  correr: ["Run", "TrailRun", "VirtualRun"],
  caminar: ["Walk", "Hike"],
  bici: [
    "Ride",
    "VirtualRide",
    "MountainBikeRide",
    "GravelRide",
    "EBikeRide",
    "EMountainBikeRide",
  ],
  nadar: ["Swim", "OpenWaterSwim"],
  deporte: [
    "Soccer",
    "Basketball",
    "Volleyball",
    "Handball",
    "Rugby",
    "Tennis",
    "Padel",
    "Squash",
    "Badminton",
    "TableTennis",
    "Pickleball",
  ],
};

function tipoDe(tipoIntervals) {
  const tipo = Object.keys(tiposDeIntervals).find(function (ergon) {
    return tiposDeIntervals[ergon].includes(tipoIntervals);
  });
  return tipo || "otro";
}

// Las estadísticas de una actividad, tal como se guardan en el entreno
// (reloj: { … }): su nombre, la duración total (segundos), la distancia y
// el desnivel (metros), el pulso medio y el máximo, las calorías y la carga
// de entreno de Intervals.icu.
function estadisticasDe(actividad) {
  return sinVacios({
    nombre: actividad.name || "",
    duracion: numero(actividad.elapsed_time),
    distancia: numero(actividad.distance),
    desnivel: numero(actividad.total_elevation_gain),
    pulsoMedio: numero(actividad.average_heartrate),
    pulsoMax: numero(actividad.max_heartrate),
    calorias: numero(actividad.calories),
    carga: numero(actividad.icu_training_load),
  });
}

// Los minutos de una actividad (en movimiento o, si no, los totales), de 1
// a 600 como en la ventana del entreno.
function minutosDe(actividad) {
  const minutos = numero(
    (actividad.moving_time || actividad.elapsed_time || 0) / 60,
  );
  if (minutos === null) {
    return null;
  }
  return Math.min(minutos, 600);
}

// El id del entreno de Ergon para una actividad: «r» y el de Intervals.icu
// (solo letras y números).
function idDeEntreno(actividad) {
  return "r" + String(actividad.id).replace(/[^A-Za-z0-9]/g, "");
}

// El hábito del gimnasio: el primero de casilla con el icono de la corona
// (el mismo que elige la ventana del entreno). Los antiguos sin icono, por
// el nombre.
function habitoGimnasio(habitos) {
  return habitos.find(function (habito) {
    const deCasilla = !habito.medida || habito.medida === "casilla";
    const corona =
      habito.icono === "corona" ||
      (!habito.icono && /gim|gym|pesas|entren|deporte/i.test(habito.nombre));
    return deCasilla && corona;
  });
}

// El hábito de pasos: el primero de cantidad cuya unidad (o nombre) habla
// de pasos.
function habitoPasos(habitos) {
  return habitos.find(function (habito) {
    return (
      habito.medida === "cantidad" &&
      /paso/i.test((habito.unidad || "") + " " + habito.nombre)
    );
  });
}

// El hábito de dormir: el primero de cantidad cuyo nombre (o unidad) habla
// de dormir o del sueño («Dormir», «Horas de sueño»…).
function habitoSueno(habitos) {
  return habitos.find(function (habito) {
    return (
      habito.medida === "cantidad" &&
      /dorm|sue[ñn]o/i.test(habito.nombre + " " + (habito.unidad || ""))
    );
  });
}

// Lo dormido en la unidad del hábito: en minutos si su unidad habla de
// minutos; si no, en horas, con dos decimales (7 h 5 min → 7,08).
function dormidoEn(habito, minutos) {
  if (/min/i.test(habito.unidad || "")) {
    return Math.round(minutos);
  }
  return Math.round((minutos / 60) * 100) / 100;
}

// ¿Existía ya el hábito ese día? (antes de su inicio no se marca nada)
function existiaEse(habito, dia) {
  return !habito.inicio || habito.inicio <= dia;
}

// ==========================================================================
// 7. TRAER Y GUARDAR
// Se lee lo de Intervals.icu de esos días y lo que ya hay en Ergon, se
// decide qué cambia y se guarda todo de una vez. «escritos» recuerda lo que
// escribió la función en el registro y qué entreno hizo de cada actividad:
// así se sabe si luego lo cambiaste o lo borraste tú (y entonces no se
// toca).
// ==========================================================================

async function traer(fila, dias) {
  const usuario = fila.usuario;
  const escritos = Object.assign({}, fila.escritos || {});
  const hasta = hoyEnEspana();
  const desde = sumarDias(hasta, -dias);

  // 1. Lo de Intervals.icu
  const consulta = "?oldest=" + desde + "&newest=" + hasta;
  const bienestar = await intervals("/wellness" + consulta);
  const actividades = await intervals("/activities" + consulta);

  // 2. Lo que ya hay en Ergon
  const noches = await filasDe(
    usuario,
    filtroTramo("sueno:" + desde, "sueno:" + hasta),
  );
  const delRegistro = await filasDe(
    usuario,
    filtroTramo("registro:" + desde, "registro:" + hasta + ":~"),
  );
  const todosEntrenos = await filasDe(
    usuario,
    "clave=like." + encodeURIComponent("entreno:*"),
  );
  const habitos =
    (await filasDe(usuario, "clave=eq.ergon-habitos"))["ergon-habitos"] || [];
  const gimnasio = habitoGimnasio(habitos);
  const pasos = habitoPasos(habitos);
  const dormir = habitoSueno(habitos);

  const filas = [];
  const ahora = new Date().toISOString();
  const resumen = { noches: 0, entrenos: 0, pasos: 0, marcados: 0 };

  function guardar(clave, valor) {
    filas.push({
      usuario: usuario,
      clave: clave,
      valor: valor,
      actualizado: ahora,
    });
  }

  // Marca un día del registro si aún no tiene nada (ni lo has borrado tú)
  // Pone un número en el registro (pasos, horas dormidas) si el día está
  // vacío o lo que hay lo puso la función (los pasos de hoy van subiendo).
  // Si lo escribiste o lo borraste tú, se queda lo tuyo. Devuelve true si
  // lo ha escrito.
  function ponerSiSinTocar(clave, valor) {
    const actual = delRegistro[clave];
    const sinTocar =
      (!(clave in delRegistro) && !(clave in escritos)) ||
      (clave in escritos && actual === escritos[clave]);
    if (!sinTocar || actual === valor) {
      return false;
    }
    guardar(clave, valor);
    delRegistro[clave] = valor;
    escritos[clave] = valor;
    return true;
  }

  function marcarSiVacio(clave, valor) {
    if (!(clave in delRegistro) && !(clave in escritos)) {
      guardar(clave, valor);
      delRegistro[clave] = valor;
      escritos[clave] = valor;
      return true;
    }
    return false;
  }

  // 3. Las noches. Lo apuntado a mano manda; lo borrado no vuelve; lo que
  // llegó de Salud se cambia por lo del reloj (conservando cómo dijiste que
  // dormiste, si lo dijiste). Y lo dormido va al hábito de dormir (si la
  // noche se borró o es tuya, no)
  bienestar.forEach(function (dia) {
    const noche = nocheDe(dia);
    if (!noche || dia.id > hasta) {
      return;
    }
    const clave = "sueno:" + dia.id;
    const antes = noches[clave];
    if (antes === null) {
      return;
    }
    if (antes && antes.fuente !== "reloj" && antes.fuente !== "salud") {
      return;
    }
    if (antes && antes.calidad) {
      noche.calidad = antes.calidad;
    }
    if (!igual(antes, noche)) {
      guardar(clave, noche);
      resumen.noches++;
    }
    if (dormir && existiaEse(dormir, dia.id)) {
      const valor = dormidoEn(dormir, noche.dormido);
      ponerSiSinTocar("registro:" + dia.id + ":" + dormir.id, valor);
    }
  });

  // 4. Los pasos, en el hábito de pasos: se ponen si el día está vacío o si
  // lo que hay lo puso el reloj (los de hoy van subiendo). Si escribiste
  // otro número o lo borraste, se queda el tuyo
  if (pasos) {
    bienestar.forEach(function (dia) {
      const cuantos = numero(dia.steps);
      if (cuantos === null || !existiaEse(pasos, dia.id) || dia.id > hasta) {
        return;
      }
      if (ponerSiSinTocar("registro:" + dia.id + ":" + pasos.id, cuantos)) {
        resumen.pasos++;
      }
    });
  }

  // 5. Los entrenos
  actividades.forEach(function (actividad) {
    // Las que llegan de Strava no se pueden leer por la API (vienen vacías)
    if (!actividad.id || actividad.source === "STRAVA" || actividad._note) {
      return;
    }
    const fecha = String(actividad.start_date_local || "").slice(0, 10);
    if (fecha === "" || fecha > hasta) {
      return;
    }
    const marca = "actividad:" + actividad.id;
    const estadisticas = estadisticasDe(actividad);

    // Ya traída antes: solo se ponen al día sus estadísticas (lo demás
    // puede que lo hayas cambiado tú). Si la borraste, no vuelve
    if (marca in escritos) {
      const clave = escritos[marca];
      const entreno = todosEntrenos[clave];
      if (!entreno) {
        return;
      }
      if (!igual(entreno.reloj, estadisticas)) {
        guardar(clave, Object.assign({}, entreno, { reloj: estadisticas }));
      }
      return;
    }

    const tipo = tipoDe(actividad.type);

    // ¿Lo apuntaste tú ese día (del mismo tipo y aún sin reloj)? Entonces
    // se le añaden las estadísticas: así no sale dos veces
    const claveSuya = Object.keys(todosEntrenos).find(function (clave) {
      const entreno = todosEntrenos[clave];
      return (
        entreno &&
        entreno.fecha === fecha &&
        entreno.tipo === tipo &&
        !entreno.relojId
      );
    });

    let clave;
    let entreno;
    if (claveSuya) {
      clave = claveSuya;
      entreno = Object.assign({}, todosEntrenos[claveSuya], {
        relojId: String(actividad.id),
        reloj: estadisticas,
      });
      resumen.entrenos++;
    } else {
      const id = idDeEntreno(actividad);
      clave = "entreno:" + id;
      if (clave in todosEntrenos) {
        // Existe con ese id pero no estaba en «escritos» (p. ej., borrado
        // antes de que se recordara): no se vuelve a crear
        escritos[marca] = clave;
        return;
      }
      let habito = "";
      if (tipo === "gimnasio" && gimnasio && existiaEse(gimnasio, fecha)) {
        habito = gimnasio.id;
      }
      entreno = {
        id: id,
        fecha: fecha,
        tipo: tipo,
        minutos: minutosDe(actividad),
        intensidad: null,
        ejercicios: [],
        nota: "",
        habito: habito,
        fuente: "reloj",
        relojId: String(actividad.id),
        reloj: estadisticas,
      };
      resumen.entrenos++;

      // El hábito del gimnasio, marcado ese día (si aún no tiene nada)
      if (habito && marcarSiVacio("registro:" + fecha + ":" + habito, true)) {
        resumen.marcados++;
      }
    }

    todosEntrenos[clave] = entreno;
    escritos[marca] = clave;
    guardar(clave, entreno);
  });

  // 6. Se guarda todo de una vez (merge-duplicates: si la fila existe, se
  // sustituye)
  if (filas.length > 0) {
    await baseDeDatos("POST", "datos", filas, "resolution=merge-duplicates");
  }

  // 7. Lo recordado, sin lo de hace mucho (las claves llevan el día; las de
  // las actividades se quedan: son pocas y evitan que vuelva lo borrado)
  const limite = sumarDias(hasta, -diasRecordados);
  Object.keys(escritos).forEach(function (clave) {
    const partes = clave.split(":");
    if (partes[0] === "registro" && partes[1] < limite) {
      delete escritos[clave];
    }
  });
  await guardarFila(
    Object.assign({}, fila, { escritos: escritos, ultima: ahora, error: null }),
  );

  return resumen;
}

// ==========================================================================
// 8. EL RELOJ UNIDO
// Una sola fila en la tabla «reloj» (id 1): de qué usuario es el reloj,
// cuándo se unió, cuándo trajo datos por última vez, el último fallo y lo
// escrito (bloque 7).
// ==========================================================================

// La fila del reloj (o null si aún no se ha unido).
async function leerFila() {
  const filas = await baseDeDatos(
    "GET",
    "reloj?select=usuario,unido,ultima,error,escritos&id=eq.1",
  );
  return filas[0] || null;
}

// Guarda la fila del reloj (la crea o la sustituye).
async function guardarFila(fila) {
  await baseDeDatos(
    "POST",
    "reloj",
    Object.assign({ id: 1 }, fila),
    "resolution=merge-duplicates",
  );
}

// Cómo está el reloj, para la app.
function estadoPara(usuario, fila) {
  return {
    clave: claveIntervals !== "",
    unido: Boolean(fila && fila.usuario === usuario),
    otro: Boolean(fila && fila.usuario !== usuario),
    ultima: (fila && fila.ultima) || null,
    error: (fila && fila.error) || null,
  };
}

// «Unir el reloj»: comprueba que la clave vale (pide a Intervals.icu quién
// es su dueño), une el reloj a este usuario y trae el último mes.
async function unir(usuario) {
  const fila = await leerFila();
  if (fila && fila.usuario !== usuario) {
    throw fallo(409, "El reloj ya está unido a otra cuenta de Ergon.");
  }
  await intervals("");
  const nueva = {
    usuario: usuario,
    unido: (fila && fila.unido) || new Date().toISOString(),
    ultima: (fila && fila.ultima) || null,
    error: null,
    escritos: (fila && fila.escritos) || {},
  };
  await guardarFila(nueva);
  const resumen = await traer(nueva, diasAlUnir);
  return { estado: estadoPara(usuario, await leerFila()), resumen: resumen };
}

// Trae los datos y, si falla, apunta el fallo en la fila (así la app puede
// decir qué pasó en la última vuelta).
async function traerApuntando(fila, dias) {
  try {
    return await traer(fila, dias);
  } catch (error) {
    await guardarFila(Object.assign({}, fila, { error: error.message }));
    throw error;
  }
}

// ==========================================================================
// 9. LO QUE LLEGA A LA FUNCIÓN
// ==========================================================================

Deno.serve(async function (peticion) {
  // La pregunta del navegador antes de llamar (CORS): sí, puede
  if (peticion.method === "OPTIONS") {
    return new Response("ok", { headers: cabecerasCors });
  }

  let cuerpo = {};
  try {
    cuerpo = await peticion.json();
  } catch (error) {
    // Sin cuerpo o sin JSON: se queda vacío
  }

  try {
    // Desde la base de datos, cada 2 horas: para la cuenta unida
    if (cuerpo.accion === "cron") {
      const fila = await leerFila();
      if (!fila) {
        return contestar({ unido: false });
      }
      return contestar({ resumen: await traerApuntando(fila, diasCadaVez) });
    }

    // Desde Ergon: con el pase de la sesión
    const usuario = await usuarioDelPase(peticion);
    if (cuerpo.accion === "estado") {
      return contestar(estadoPara(usuario, await leerFila()));
    }
    if (cuerpo.accion === "unir") {
      return contestar(await unir(usuario));
    }
    if (cuerpo.accion === "traer") {
      const fila = await leerFila();
      if (!fila || fila.usuario !== usuario) {
        throw fallo(403, "Primero une el reloj (Archivo → Reloj).");
      }
      const resumen = await traerApuntando(fila, diasCadaVez);
      return contestar({
        estado: estadoPara(usuario, await leerFila()),
        resumen: resumen,
      });
    }
    return contestar({ error: "Acción desconocida." }, 400);
  } catch (error) {
    if (error.estado) {
      return contestar({ error: error.message }, error.estado);
    }
    console.error(error);
    return contestar({ error: error.message }, 500);
  }
});
