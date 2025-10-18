// Arreglo de colores que se ajustan al estilo Bootstrap (Sin cambios)
const coloresBase = [
  "#dc3545", // Rojo (danger)
  "#28a745", // Verde (success)
  "#ffc107", // Amarillo (warning)
  "#17a2b8", // Cian (info)
  "#6f42c1", // Púrpura
  "#e83e8c", // Rosa
  "#fd7e14", // Naranja
  "#20c997", // Menta
  "#6610f2", // Índigo
  "#007bff", // Azul (primary)
];

// ********************************************************
// 1. Función para generar la tabla de inputs de procesos
// ********************************************************
function generarTablaProcesos() {
  const numProcesos = parseInt(document.getElementById("num-procesos").value);
  const contenedor = document.getElementById("contenedor-procesos");
  const simularBtn = document.getElementById("simular-btn");

  if (numProcesos <= 0 || isNaN(numProcesos)) {
    contenedor.innerHTML = "";
    simularBtn.disabled = true;
    return;
  }

  let html = `
        <h5 class="mt-3">Ingrese Tiempos (Ti = Llegada, Tr = Ráfaga)</h5>
        <div class="table-responsive">
        <table class="table table-bordered align-middle">
            <thead class="table-secondary">
                <tr>
                    <th>Proceso</th>
                    <th>Ti</th>
                    <th>Tr</th>
                </tr>
            </thead>
            <tbody>
    `;

  for (let i = 1; i <= numProcesos; i++) {
    const nombre = String.fromCharCode(64 + i); // A, B, C, ...
    html += `
            <tr data-proceso="${nombre}">
                <td>${nombre}</td>
                <td><input type="number" class="form-control ti" value="" min="0" placeholder="0"></td>
                <td><input type="number" class="form-control tr" value="" min="1" placeholder="0"></td>
            </tr>
        `;
  }

  html += `
            </tbody>
        </table>
        </div>
    `;

  contenedor.innerHTML = html;

  simularBtn.disabled = true;

  const inputs = contenedor.querySelectorAll("input");

  const actualizarEstadoBoton = () => {
    let todosLlenos = true;
    inputs.forEach((i) => {
      const val = i.value.trim();
      const numVal = parseInt(val);

      if (
        val === "" ||
        isNaN(numVal) ||
        (i.classList.contains("ti") && numVal < 0) ||
        (i.classList.contains("tr") && numVal < 1)
      ) {
        todosLlenos = false;
      }
    });
    simularBtn.disabled = !todosLlenos;
  };

  actualizarEstadoBoton();

  inputs.forEach((input) => {
    input.addEventListener("input", actualizarEstadoBoton);
  });
}

// ********************************************************
// 2. Función principal para ejecutar la simulación
// ********************************************************
function simularRoundRobin() {
  const filas = document.querySelectorAll(
    "#contenedor-procesos table tbody tr"
  );
  let procesos = [];

  let validacionExitosa = true;
  filas.forEach((fila) => {
    const nombre = fila.getAttribute("data-proceso");
    const ti = parseInt(fila.querySelector(".ti").value);
    const tr = parseInt(fila.querySelector(".tr").value);

    if (isNaN(ti) || isNaN(tr) || tr <= 0) {
      validacionExitosa = false;
      return;
    }

    procesos.push({
      nombre,
      ti,
      tr_original: tr,
      tr_restante: tr,
      tf: 0,
      te: 0,
      trt: 0,
      ultima_salida: ti,
      tiempo_esperado: 0,
      historial_estados: [],
    });
  });

  if (!validacionExitosa) {
    alert("Asegúrate de que todos los tiempos sean números válidos y Tr > 0.");
    document.getElementById("simular-btn").disabled = true;
    return;
  }
  if (procesos.length === 0) return;

  const quantumInput = parseInt(document.getElementById("quantum").value);
  const QUANTUM = isNaN(quantumInput) || quantumInput < 1 ? 3 : quantumInput;

  let procesosOrdenados = [...procesos].sort((a, b) => a.ti - b.ti);

  let tiempoActual = 0;
  let colaListos = [];
  let procesosCompletados = [];
  let historialEjecucion = [];
  let procesoIndex = 0;

  // Bucle principal de Simulación
  while (procesosCompletados.length < procesos.length) {
    // Revisar llegadas al tiempoActual
    for (let i = procesoIndex; i < procesosOrdenados.length; i++) {
      if (procesosOrdenados[i].ti <= tiempoActual) {
        if (
          !colaListos.includes(procesosOrdenados[i]) &&
          procesosOrdenados[i].tr_restante > 0
        ) {
          colaListos.push(procesosOrdenados[i]);
        }
        procesoIndex++;
      } else {
        break;
      }
    }

    // Planificación
    if (colaListos.length > 0) {
      let procesoActual = colaListos.shift();
      const tiempoEjecutar = Math.min(QUANTUM, procesoActual.tr_restante);

      procesoActual.tiempo_esperado +=
        tiempoActual - procesoActual.ultima_salida;

      for (let i = 0; i < tiempoEjecutar; i++) {
        // Ráfaga restante AL INICIO de este instante de tiempo (T)
        const rafagaEnT = procesoActual.tr_restante;

        // Registrar estado para TODOS los procesos en este tiempoActual
        procesos.forEach((p) => {
          if (p.nombre === procesoActual.nombre) {
            // Guardamos P + Ráfaga restante EN ESTE INSTANTE T
            p.historial_estados.push(procesoActual.nombre + rafagaEnT);
          } else if (p.tr_restante === 0) {
            p.historial_estados.push("F");
          } else if (p.ti > tiempoActual) {
            p.historial_estados.push("·");
          } else {
            p.historial_estados.push("E");
          }
        });

        // Registrar ejecución para la tabla inferior
        historialEjecucion.push({
          tiempo: tiempoActual,
          proceso: procesoActual.nombre,
          cola: colaListos.map((p) => p.nombre),
          tr_restante_en_T: rafagaEnT, // Guardamos la ráfaga restante AL INICIO de T
        });

        procesoActual.tr_restante--;
        tiempoActual++;

        // Revisar llegadas DURANTE el cuantum
        for (let j = procesoIndex; j < procesosOrdenados.length; j++) {
          if (procesosOrdenados[j].ti === tiempoActual) {
            if (
              !colaListos.includes(procesosOrdenados[j]) &&
              procesosOrdenados[j].tr_restante > 0
            ) {
              colaListos.push(procesosOrdenados[j]);
            }
            procesoIndex++;
          }
        }

        if (procesoActual.tr_restante === 0) break;
      }

      procesoActual.ultima_salida = tiempoActual;

      if (procesoActual.tr_restante > 0) {
        colaListos.push(procesoActual);
      } else {
        const procesoFinal = procesos.find(
          (p) => p.nombre === procesoActual.nombre
        );
        procesoFinal.tf = tiempoActual;
        procesoFinal.trt = procesoFinal.tf - procesoFinal.ti;
        procesoFinal.te = procesoActual.tiempo_esperado;
        procesosCompletados.push(procesoFinal);
      }
    } else {
      // CPU inactivo (IDLE)
      if (procesoIndex < procesosOrdenados.length) {
        const proximoTiempoLlegada = procesosOrdenados[procesoIndex].ti;
        const tiempoIdle = proximoTiempoLlegada - tiempoActual;

        for (let i = 0; i < tiempoIdle; i++) {
          // Registrar estado para TODOS los procesos durante IDLE
          procesos.forEach((p) => {
            if (p.tr_restante === 0) {
              p.historial_estados.push("F");
            } else if (p.ti > tiempoActual + i) {
              p.historial_estados.push("·");
            } else {
              p.historial_estados.push("E");
            }
          });

          // Registrar ejecución para la tabla inferior
          historialEjecucion.push({
            tiempo: tiempoActual + i,
            proceso: "IDLE",
            cola: [],
            tr_restante_en_T: 0,
          });
        }
        tiempoActual = proximoTiempoLlegada;
      } else {
        break;
      }
    }
  }

  // POST-SIMULACIÓN: Rellenar estados 'F' hasta el final
  procesos.forEach((p) => {
    while (p.historial_estados.length < tiempoActual) {
      p.historial_estados.push("F");
    }
  });

  document.getElementById("resultados-simulacion").style.display = "block";

  const procesosFinalesOrdenados = procesos.sort((a, b) =>
    a.nombre.localeCompare(b.nombre)
  );

  renderGantt(procesosFinalesOrdenados, tiempoActual);
  renderResultados(procesosFinalesOrdenados);
  renderEjecucionCola(historialEjecucion);
}

// ********************************************************
// 3. Funciones de Renderizado
// ********************************************************

function renderResultados(procesos) {
  const tbody = document.querySelector("#tabla-resultados tbody");
  tbody.innerHTML = "";

  let totalTrt = 0;
  let totalTe = 0;

  procesos.forEach((p) => {
    const row = tbody.insertRow();
    row.insertCell().textContent = p.nombre;
    row.insertCell().textContent = p.ti;
    row.insertCell().textContent = p.tr_original;
    row.insertCell().textContent = p.tf;
    row.insertCell().textContent = p.trt;
    row.insertCell().textContent = p.te;

    totalTrt += p.trt;
    totalTe += p.te;
  });

  if (procesos.length > 0) {
    const rowAvg = tbody.insertRow();
    rowAvg.innerHTML = `
            <td colspan="4" class="text-end fw-bold table-secondary">Promedios:</td>
            <td class="fw-bold table-secondary">${(
              totalTrt / procesos.length
            ).toFixed(2)}</td>
            <td class="fw-bold table-secondary">${(
              totalTe / procesos.length
            ).toFixed(2)}</td>
        `;
  }
}

// renderGantt: Detallado por Celda - Alineación Fina
function renderGantt(procesos, maxTime) {
  const container = document.getElementById("gantt-container");
  container.innerHTML = "";

  if (maxTime === 0 || procesos.length === 0) return;

  const PIXEL_PER_UNIT = 40;
  const GANTT_LABEL_WIDTH = 50;
  const ganttContentWidth = maxTime * PIXEL_PER_UNIT;

  const colores = {};
  procesos.forEach((p, i) => {
    colores[p.nombre] = coloresBase[i % coloresBase.length];
  });

  document.documentElement.style.setProperty(
    "--pixel-per-unit",
    `${PIXEL_PER_UNIT}px`
  );
  document.documentElement.style.setProperty("--max-time", maxTime);
  document.documentElement.style.setProperty(
    "--gantt-label-width",
    `${GANTT_LABEL_WIDTH}px`
  );

  const wrapper = document.createElement("div");
  wrapper.id = "gantt-processes-wrapper";

  // Renderizar de "E" a "A"
  [...procesos].reverse().forEach((p) => {
    const nombreProceso = p.nombre;
    const fila = document.createElement("div");
    fila.className = "proceso-fila";

    const label = document.createElement("div");
    label.className = "proceso-label";
    label.textContent = nombreProceso;
    fila.appendChild(label);

    const bloquesContainer = document.createElement("div");
    bloquesContainer.className = "bloques-container-celdas";
    bloquesContainer.style.width = `${ganttContentWidth}px`;

    for (let t = 0; t < maxTime; t++) {
      const estado = p.historial_estados[t];

      const cell = document.createElement("div");
      cell.className = "gantt-cell";
      cell.style.width = PIXEL_PER_UNIT + "px";

      if (estado && estado.length > 1 && estado[0] >= "A" && estado[0] <= "Z") {
        // Ejecución (P+R)
        const nombre = estado[0];
        const restante = estado.substring(1);
        cell.textContent = restante; // Ráfaga restante AL INICIO de T
        cell.setAttribute("data-state", "X");
        cell.style.backgroundColor = colores[nombre];
        cell.style.color = "white";
      } else if (estado === "E") {
        // Espera
        cell.textContent = "E";
        cell.setAttribute("data-state", "E");
      } else if (estado === "·") {
        // No Llegado
        cell.textContent = "·";
        cell.setAttribute("data-state", "punto");
      } else if (estado === "F") {
        // Finalizado
        cell.textContent = "";
        cell.setAttribute("data-state", "F");
      } else {
        cell.textContent = "";
        cell.setAttribute("data-state", "V");
      }

      bloquesContainer.appendChild(cell);
    }

    fila.appendChild(bloquesContainer);
    wrapper.appendChild(fila);
  });

  container.appendChild(wrapper);

  // Línea de tiempo (Números)
  const timeline = document.createElement("div");
  timeline.className = "gantt-timeline";
  timeline.style.minWidth = ganttContentWidth + "px";
  timeline.style.marginLeft = `${GANTT_LABEL_WIDTH}px`;

  for (let t = 0; t <= maxTime; t++) {
    const timeMark = document.createElement("span");
    timeMark.textContent = t;
    timeMark.style.left = t * PIXEL_PER_UNIT + "px";
    timeline.appendChild(timeMark);
  }

  container.appendChild(timeline);
}

// Función de Renderizado para la tabla de Ejecución (¡SIN TÍTULO y Alineación Fina!)
function renderEjecucionCola(historialEjecucion) {
  const container = document.getElementById("ejecucion-cola-container");
  container.className = "gantt-ejecucion-cola";
  container.innerHTML = ""; // Limpiamos el contenedor (y el título)

  if (historialEjecucion.length === 0) return;

  const tiempoTotal = historialEjecucion.length;
  const PIXEL_PER_UNIT = 40;
  const EXECUTION_LABEL_WIDTH = 80; // Ancho del Label "P + R"

  // Calculamos el ancho total para que la tabla abarque el contenido de tiempo + el label de "P + R"
  const tableWidth = tiempoTotal * PIXEL_PER_UNIT + EXECUTION_LABEL_WIDTH;

  let html = `
        <div class="table-container-with-label">
            <div class="table-responsive">
                <table style="width: ${tableWidth}px;">
                    <thead>
                        <tr class="header-fila">
                            <th style="min-width: ${EXECUTION_LABEL_WIDTH}px;">T:</th>
                            ${historialEjecucion
                              .map(
                                (h, i) =>
                                  `<th style="min-width: ${PIXEL_PER_UNIT}px;">${i}</th>`
                              )
                              .join("")}
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td class="ejecucion-label" style="min-width: ${EXECUTION_LABEL_WIDTH}px;">P + R</td>
                            ${historialEjecucion
                              .map((h) => {
                                const index =
                                  h.proceso !== "IDLE"
                                    ? h.proceso.charCodeAt(0) - 65
                                    : -1;

                                // Ráfaga restante (R) en el instante T
                                const cellText =
                                  h.proceso === "IDLE"
                                    ? "IDLE"
                                    : h.proceso + h.tr_restante_en_T;

                                let cellStyle = "";
                                if (h.proceso !== "IDLE") {
                                  cellStyle = `background-color: ${
                                    coloresBase[index % coloresBase.length]
                                  }; color: white;`;
                                } else {
                                  cellStyle = `background-color: #f1f1f1; color: #888;`;
                                }

                                return `<td style="${cellStyle}; min-width: ${PIXEL_PER_UNIT}px;">${cellText}</td>`;
                              })
                              .join("")}
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    `;

  container.innerHTML = html;
}

// Inicializar la tabla al cargar la página
document.addEventListener("DOMContentLoaded", generarTablaProcesos);
