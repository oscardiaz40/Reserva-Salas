// ==========================================
// 1. CONFIGURACIONES GENERALES Y VARIABLES
// ==========================================
const HORA_INICIO_DIA = 8;  
const HORA_FIN_DIA = 18;     
const HORA_COLACION = 13;  
const HASH_ADMIN = "3453f06c11ef77bed6fe178ab9592f96f585d99a605916eff7692d690079afcc";
// Clave actual: SSITAdmin-2026
const EMAILJS_SERVICE_ID = "service_jotbjie"; 
const EMAILJS_TEMPLATE_ID = "template_d3uomwf";
const EMAILJS_TEMPLATE_RECORDATORIO = "template_lvmb66b";

const firebaseConfig = {
    apiKey: "AIzaSyDYOpUCuGQqlK7poUNxt0d5iCaHfacKy28",
    authDomain: "agenda-de-salas-2d410.firebaseapp.com",
    databaseURL: "https://agenda-de-salas-2d410-default-rtdb.firebaseio.com",
    projectId: "agenda-de-salas-2d410",
    storageBucket: "agenda-de-salas-2d410.firebasestorage.app",
    messagingSenderId: "872624416586",
    appId: "1:872624416586:web:6cd97980cb4da982c203b3"
};

// Inicialización de Firebase
firebase.initializeApp(firebaseConfig);
const db = firebase.database();

let esAdministrador = false;
let modoEliminarRapido = false; 
let desplazamientoSemanas = 0; 
let fechasDeLaSemana = [];
let reservaSeleccionadaGlobal = null;
let reservas = [];

const btnModoAdmin = document.getElementById('btnModoAdmin');
const btnAlternarBorrado = document.getElementById('btnAlternarBorrado'); 
const tituloFormulario = document.getElementById('tituloFormulario');
const bajadaFormulario = document.getElementById('bajadaFormulario');
const btnEnviarForm = document.getElementById('btnEnviarForm');
const panelSolicitudesAdmin = document.getElementById('panelSolicitudesAdmin');
const listaSolicitudesPendientes = document.getElementById('listaSolicitudesPendientes');
const cuerpoCalendario = document.getElementById('cuerpoCalendario');
const visorSala = document.getElementById('visorSala');
const inputFecha = document.getElementById('fecha');
const btnSemanaAnt = document.getElementById('btnSemanaAnt');
const btnSemanaSig = document.getElementById('btnSemanaSig');
const formReserva = document.getElementById('formReserva');
const selectHoraInicio = document.getElementById('horaInicio');
const selectHoraFin = document.getElementById('horaFin');
const modalDetalle = document.getElementById('modalDetalle');
const btnCerrarModal = document.getElementById('btnCerrarModal');
const modalAccionesAdmin = document.getElementById('modalAccionesAdmin');
const btnEliminarReserva = document.getElementById('btnEliminarReserva');
const btnSolicitarEliminar = document.getElementById('btnSolicitarEliminar');
const detSala = document.getElementById('detSala');
const detFecha = document.getElementById('detFecha');
const detHorario = document.getElementById('detHorario');
const detActividad = document.getElementById('detActividad');
const detNombre = document.getElementById('detNombre');
const detCorreo = document.getElementById('detCorreo');


// ==========================================
// 2. CONTROL DE FECHAS
// ==========================================
function obtenerFechaSantiago() {
    const ahora = new Date();
    const formateador = new Intl.DateTimeFormat('es-CL', {
        timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit'
    });
    const [dia, mes, anio] = formateador.format(ahora).split('-');
    return new Date(`${anio}-${mes}-${dia}T00:00:00`);
}

function establecerLimitesCalendario() {
    const hoy = obtenerFechaSantiago();
    inputFecha.min = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;

    const fechaMaxima = new Date(hoy);
    fechaMaxima.setMonth(fechaMaxima.getMonth() + 2);
    inputFecha.max = `${fechaMaxima.getFullYear()}-${String(fechaMaxima.getMonth() + 1).padStart(2, '0')}-${String(fechaMaxima.getDate()).padStart(2, '0')}`;
}

function calcularDiasSemana() {
    const baseFecha = obtenerFechaSantiago();
    baseFecha.setDate(baseFecha.getDate() + (desplazamientoSemanas * 7));
    const diaSemana = baseFecha.getDay();
    const diferenciaAlLunes = diaSemana === 0 ? -6 : 1 - diaSemana;
    
    const lunes = new Date(baseFecha);
    lunes.setDate(baseFecha.getDate() + diferenciaAlLunes);

    const dias = [];
    for (let i = 0; i < 5; i++) {
        const diaProyectado = new Date(lunes);
        diaProyectado.setDate(lunes.getDate() + i);
        dias.push(diaProyectado.toISOString().split('T')[0]);
    }
    return dias;
}

function actualizarCalendarioCompleto() {
    fechasDeLaSemana = calcularDiasSemana();
    renderizarCabecerasFechas();
    renderizarCalendario();
    actualizarColorVisorSala(); 
    if (esAdministrador) renderizarBandejaSolicitudes();
    verificarYEnviarRecordatoriosFrontend(); 
}

function actualizarColorVisorSala() {
    const salaSeleccionada = visorSala.value;
    if (salaSeleccionada === 'sala1') {
        visorSala.className = 'visor-sala1';
    } else if (salaSeleccionada === 'sala2') {
        visorSala.className = 'visor-sala2';
    }
}

visorSala.addEventListener('change', () => {
    actualizarColorVisorSala();
    renderizarCalendario();
});

function renderizarCabecerasFechas() {
    const diasId = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes'];
    diasId.forEach((id, index) => {
        const span = document.querySelector(`#header-${id} span`);
        if (span) {
            const [anio, mes, dia] = fechasDeLaSemana[index].split('-');
            span.innerText = `${dia}/${mes}`;
        }
    });
}

function formatearValorHora(valor) {
    const horaEntera = Math.floor(valor);
    const minutos = (valor % 1 === 0) ? "00" : "30";
    return `${String(horaEntera).padStart(2, '0')}:${minutos}`;
}

function inicializarSelectoresHoras30Min() {
    selectHoraInicio.innerHTML = ''; selectHoraFin.innerHTML = '';
    for (let h = HORA_INICIO_DIA; h < HORA_FIN_DIA; h += 0.5) {
        selectHoraInicio.innerHTML += `<option value="${h}">${formatearValorHora(h)}</option>`;
        selectHoraFin.innerHTML += `<option value="${h + 0.5}">${formatearValorHora(h + 0.5)}</option>`;
    }
}


// ==========================================
// 3. RENDERIZACIÓN DE LA GRILLA REACTIVA
// ==========================================
function renderizarCalendario() {
    if (!cuerpoCalendario) return;
    cuerpoCalendario.innerHTML = '';
    const salaSeleccionada = visorSala.value;

    if (esAdministrador && modoEliminarRapido) {
        cuerpoCalendario.classList.add('modo-eliminar-activo');
    } else {
        cuerpoCalendario.classList.remove('modo-eliminar-activo');
    }

    for (let hora = HORA_INICIO_DIA; hora < HORA_FIN_DIA; hora += 0.5) {
        const celdaHoraLabel = document.createElement('div');
        celdaHoraLabel.classList.add('celda-hora');
        celdaHoraLabel.innerText = formatearValorHora(hora);
        cuerpoCalendario.appendChild(celdaHoraLabel);

        fechasDeLaSemana.forEach(fechaDia => {
            const espacioCuerpo = document.createElement('div');
            espacioCuerpo.classList.add('celda-espacio');
            espacioCuerpo.style.height = "38px"; 

            // Rango Colación Fijo (13:00 a 14:00)
            if (hora >= HORA_COLACION && hora < (HORA_COLACION + 1.5)) {
                const bloqueColacion = document.createElement('div');
                bloqueColacion.classList.add('bloque-almuerzo'); 
                bloqueColacion.innerText = "COLACIÓN";
                espacioCuerpo.appendChild(bloqueColacion);
                cuerpoCalendario.appendChild(espacioCuerpo);
                return;
            }

            const reservaEncontrada = reservas.find(r => 
                (r.estado === 'aprobada' || r.estado === 'pendiente' || r.estado === 'pendiente_eliminar') && r.sala === salaSeleccionada && r.fecha === fechaDia && hora >= r.horaInicio && hora < r.horaFin
            );

            if (reservaEncontrada) {
                const bloqueReserva = document.createElement('div');
                bloqueReserva.classList.add('reserva-activa');
                
                bloqueReserva.setAttribute('data-id', reservaEncontrada.id);
                
                if (reservaEncontrada.estado === 'pendiente') {
                    bloqueReserva.classList.add('naranjo');
                    bloqueReserva.innerHTML = `<div style="font-size:0.7rem; font-weight:600; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:white;">PENDIENTE: ${reservaEncontrada.actividad}</div>`;
                } else if (reservaEncontrada.estado === 'pendiente_eliminar') {
                    bloqueReserva.classList.add('naranjo');
                    bloqueReserva.innerHTML = `<div style="font-size:0.7rem; font-weight:600; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; color:white;">❌ PENDIENTE ELIMINAR</div>`;
                } else {
                    bloqueReserva.classList.add(reservaEncontrada.sala === 'sala1' ? 'azul' : 'verde');
                    bloqueReserva.innerHTML = `<div style="font-size:0.75rem; font-weight:500; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${reservaEncontrada.actividad}</div>`;
                }
                
                bloqueReserva.addEventListener('mouseenter', () => {
                    if (esAdministrador && modoEliminarRapido) {
                        const idReserva = bloqueReserva.getAttribute('data-id');
                        const delMismoGrupo = document.querySelectorAll(`.reserva-activa[data-id="${idReserva}"]`);
                        delMismoGrupo.forEach(bloque => bloque.classList.add('hover-eliminar'));
                    }
                });

                bloqueReserva.addEventListener('mouseleave', () => {
                    const idReserva = bloqueReserva.getAttribute('data-id');
                    const delMismoGrupo = document.querySelectorAll(`.reserva-activa[data-id="${idReserva}"]`);
                    delMismoGrupo.forEach(bloque => bloque.classList.remove('hover-eliminar'));
                });
                
                bloqueReserva.addEventListener('click', () => {
                    if (esAdministrador && modoEliminarRapido) {
                        ejecutarBorradoDirecto(reservaEncontrada);
                    } else {
                        abrirModalDetalle(reservaEncontrada);
                    }
                });

                espacioCuerpo.appendChild(bloqueReserva);
            } else {
                espacioCuerpo.innerHTML = `<span style="font-size:0.55rem; color:#f1f5f9; display:block; text-align:center; margin-top:10px;">--</span>`;
            }
            cuerpoCalendario.appendChild(espacioCuerpo);
        });
    }
}

function ejecutarBorradoDirecto(reserva) {
    const conf = confirm(`[MODO ELIMINAR] ¿Remover de inmediato esta hora?\n\n• Actividad: ${reserva.actividad}`);
    if (conf) {
        db.ref('reservas/' + reserva.id).remove();
    }
}

function abrirModalDetalle(reserva) {
    reservaSeleccionadaGlobal = reserva;
    detSala.innerText = reserva.sala === 'sala1' ? 'Sala de Reuniones SSIT' : 'Sala Multipropósito SSIT';
    detFecha.innerText = reserva.fecha;
    detHorario.innerText = `${formatearValorHora(reserva.horaInicio)} a ${formatearValorHora(reserva.horaFin)}`;
    
    let prefijo = "";
    if(reserva.estado === 'pendiente') prefijo = "[SOLICITUD PENDIENTE] ";
    if(reserva.estado === 'pendiente_eliminar') prefijo = "[PROCESO DE CANCELACIÓN] ";
    detActividad.innerText = `${prefijo}${reserva.actividad}`;
    
    detNombre.innerText = reserva.nombre;
    detCorreo.innerText = reserva.correo;

    modalAccionesAdmin.style.display = "flex"; 

    if (esAdministrador) {
        btnEliminarReserva.style.display = "inline-block";
        btnSolicitarEliminar.style.display = "none";
    } else {
        btnEliminarReserva.style.display = "none";
        if (reserva.estado === 'aprobada') {
            btnSolicitarEliminar.style.display = "inline-block";
        } else {
            btnSolicitarEliminar.style.display = "none";
        }
    }
    modalDetalle.style.display = "flex";
}

function cerrarModalDetalle() { modalDetalle.style.display = "none"; reservaSeleccionadaGlobal = null; }
btnCerrarModal.addEventListener('click', cerrarModalDetalle);


// ==========================================
// 4. ACCIONES MODAL
// ==========================================
btnAlternarBorrado.addEventListener('click', () => {
    modoEliminarRapido = !modoEliminarRapido;
    if (modoEliminarRapido) {
        btnAlternarBorrado.innerText = "Eliminar Hora 🔴";
        btnAlternarBorrado.classList.add('activo');
    } else {
        btnAlternarBorrado.innerText = "Eliminar Hora ⚪";
        btnAlternarBorrado.classList.remove('activo');
    }
    renderizarCalendario();
});

btnEliminarReserva.addEventListener('click', () => {
    if (!reservaSeleccionadaGlobal) return;
    const conf = confirm(`¿Estás seguro de eliminar esta reserva definitivamente?`);
    if (conf) {
        db.ref('reservas/' + reservaSeleccionadaGlobal.id).remove()
          .then(() => cerrarModalDetalle());
    }
});

btnSolicitarEliminar.addEventListener('click', () => {
    if (!reservaSeleccionadaGlobal) return;
    
    const motivo = prompt("Por favor, ingresa el motivo de la cancelación:");
    if (motivo === null) return; 

    db.ref('reservas/' + reservaSeleccionadaGlobal.id).update({
        estado: 'pendiente_eliminar',
        motivoBaja: motivo.trim() || "No especificado"
    }).then(() => {
        alert("Tu solicitud de cancelación ha sido enviada al administrador.");
        cerrarModalDetalle();
    });
});


// ==========================================
// 5. BANDEJA DE SOLICITUDES UNIFICADA (ADMIN)
// ==========================================
function renderizarBandejaSolicitudes() {
    listaSolicitudesPendientes.innerHTML = '';
    const pendientes = reservas.filter(r => r.estado === 'pendiente' || r.estado === 'pendiente_eliminar');

    if (pendientes.length === 0) {
        listaSolicitudesPendientes.innerHTML = `<p style="color: #64748b; font-size: 0.9rem; padding: 10px;">No hay solicitudes pendientes en este momento.</p>`;
        return;
    }

    let htmlTabla = `
        <table class="tabla-solicitudes">
            <thead>
                <tr style="background:#f1f5f9; color:#475569;">
                    <th>Tipo</th><th>Fecha</th><th>Horario</th><th>Sala</th><th>Solicitante</th><th>Actividad / Detalles</th><th style="text-align:center;">Acciones</th>
                </tr>
            </thead>
            <tbody>
    `;

    pendientes.forEach((sol) => {
        const indexReal = reservas.findIndex(r => r === sol);
        const nombreSala = sol.sala === 'sala1' ? 'Reuniones' : 'Multipropósito';
        const esBaja = sol.estado === 'pendiente_eliminar';

        const badgeTipo = esBaja 
            ? `<span style="background:#fee2e2; color:#991b1b; padding:2px 6px; border-radius:4px; font-size:0.75rem; font-weight:bold;">ELIMINAR </span>`
            : `<span style="background:#fef3c7; color:#92400e; padding:2px 6px; border-radius:4px; font-size:0.75rem; font-weight:bold;">RESERVA </span>`;

        const celdaDetalle = esBaja 
            ? `<strong>Actividad:</strong> ${sol.actividad}<br><span style="color:#dc2626; font-size:0.8rem;"><strong>Motivo Baja:</strong> ${sol.motivoBaja}</span>`
            : sol.actividad;

        htmlTabla += `
            <tr>
                <td>${badgeTipo}</td>
                <td style="font-weight:600;">${sol.fecha}</td>
                <td>${formatearValorHora(sol.horaInicio)} - ${formatearValorHora(sol.horaFin)}</td>
                <td>${nombreSala}</td>
                <td>${sol.nombre}<br><span style="color:#64748b; font-size:0.75rem;">${sol.correo}</span></td>
                <td>${celdaDetalle}</td>
                <td style="text-align:center;">
                    <button onclick="gestionarSolicitudPro(${indexReal}, 'aprobar')" style="background:#16a34a; color:white; border:none; padding:5px 8px; border-radius:4px; cursor:pointer; font-weight:bold; margin-right:5px;">✔ Autorizar</button>
                    <button onclick="gestionarSolicitudPro(${indexReal}, 'rechazar')" style="background:#dc2626; color:white; border:none; padding:5px 8px; border-radius:4px; cursor:pointer; font-weight:bold;">✖ Rechazar</button>
                </td>
            </tr>
        `;
    });

    htmlTabla += `</tbody></table>`;
    listaSolicitudesPendientes.innerHTML = htmlTabla;
}

window.gestionarSolicitudPro = function(indexArregloPrincipal, accion) {
    const solicitud = reservas[indexArregloPrincipal];
    if (!solicitud) return;

    if (solicitud.estado === 'pendiente_eliminar') {
        if (accion === 'aprobar') {
            db.ref('reservas/' + solicitud.id).remove();
        } else {
            db.ref('reservas/' + solicitud.id).update({ estado: 'aprobada' });
        }
    } else {
        if (accion === 'aprobar') {
            const choque = reservas.some(r => 
                r.estado === 'aprobada' && r.sala === solicitud.sala && r.fecha === solicitud.fecha && (solicitud.horaInicio < r.horaFin && solicitud.horaFin > r.horaInicio)
            );
            if (choque) { alert("Imposible Aprobar: Choque horario detectado."); return; }
            
            db.ref('reservas/' + solicitud.id).update({ estado: 'aprobada' })
              .then(() => enviarCorreoConfirmacion(solicitud));
        } else {
            db.ref('reservas/' + solicitud.id).remove();
        }
    }
};


// ==========================================
// 6. FORMULARIO SUBMIT Y VALIDACIONES
// ==========================================
formReserva.addEventListener('submit', (e) => {
    e.preventDefault();

    const salaSeleccionadaInput = document.querySelector('input[name="sala"]:checked');
    const salaForm = salaSeleccionadaInput ? salaSeleccionadaInput.value : null;
    if (!salaForm) {
        alert("Seleccione una sala antes de enviar la solicitud.");
        return;
    }

    const fechaForm = document.getElementById('fecha').value;
    const hInicio = parseFloat(selectHoraInicio.value); 
    const hFin = parseFloat(selectHoraFin.value);
    const nombreForm = document.getElementById('nombre').value.trim();
    const correoForm = document.getElementById('correo').value.trim();
    const actividadForm = document.getElementById('actividad').value.trim();

    const hoy = obtenerFechaSantiago();
    const fechaElegida = new Date(fechaForm + "T12:00:00");
    const fechaMaximaPermitida = new Date(hoy);
    fechaMaximaPermitida.setMonth(fechaMaximaPermitida.getMonth() + 2);

    if (fechaElegida < hoy || fechaElegida > fechaMaximaPermitida) { alert("Error: Fecha fuera de rango."); return; }
    if (fechaElegida.getDay() === 0 || fechaElegida.getDay() === 6) { alert("Acción Denegada: Fin de semana."); return; }
    if (hFin <= hInicio) { alert("Error: Término incorrecto."); return; }

    if (hInicio < (HORA_COLACION + 1) && hFin > HORA_COLACION) { alert("Acción Denegada: Horario de Colación (13:00 a 14:00)."); return; }

    const existeChoque = reservas.some(r => 
        (r.estado === 'aprobada' || r.estado === 'pendiente' || r.estado === 'pendiente_eliminar') && r.sala === salaForm && r.fecha === fechaForm && (hInicio < r.horaFin && hFin > r.horaInicio)
    );
    if (existeChoque) { alert("¡Conflicto! El tramo ya se encuentra ocupado o tiene transacciones pendientes."); return; }

    const nuevoEstado = esAdministrador ? 'aprobada' : 'pendiente';
    const nuevaReserva = {
        sala: salaForm, fecha: fechaForm, horaInicio: hInicio, horaFin: hFin,
        nombre: nombreForm, correo: correoForm, actividad: actividadForm, estado: nuevoEstado 
    };

    db.ref('reservas').push(nuevaReserva)
      .then(() => {
          formReserva.reset();
          if (!esAdministrador) {
              alert("Solicitud enviada correctamente, su solicitud de agenda quedará confirmada cuando el administrador realice la respectiva evaluación.");
          }
      });
});


// ==========================================
// 7. CONTROL DE SESIÓN ADMINISTRATIVA
// ==========================================
btnModoAdmin.addEventListener('click', () => {
    if (esAdministrador) {
        esAdministrador = false; modoEliminarRapido = false; 
        btnAlternarBorrado.style.display = "none"; 
        btnAlternarBorrado.classList.remove('activo');
        btnAlternarBorrado.innerText = "Eliminar Hora ⚪";
        
        btnModoAdmin.innerText = "Acceso Administrador";
        btnModoAdmin.style.background = "#475569";
        tituloFormulario.innerText = "Enviar Solicitud de Agenda";
        bajadaFormulario.innerText = "Completa los datos para enviar una propuesta al administrador. Sujeta a aprobación.";
        btnEnviarForm.innerText = "Enviar Solicitud ✉";
        panelSolicitudesAdmin.style.display = "none";
    } else {
        const pass = prompt("Ingresa la clave de administrador:");
        if (pass !== null) {
            const claveLimpia = pass.trim(); 
            const hashIngresado = CryptoJS.SHA256(claveLimpia).toString(CryptoJS.enc.Hex);
            const hashCorrecto = "3453f06c11ef77bed6fe178ab9592f96f585d99a605916eff7692d690079afcc";

            console.log("Texto ingresado:", claveLimpia);
            console.log("Hash generado por el botón:", hashIngresado);
            console.log("Hash que debería dar:", hashCorrecto);

            if (hashIngresado.toLowerCase() === hashCorrecto.toLowerCase()) {
                esAdministrador = true;
                btnAlternarBorrado.style.display = "inline-block"; 
                btnAlternarBorrado.innerText = "Eliminar Hora ⚪";
                
                btnModoAdmin.innerText = "Cerrar Sesión Admin";
                btnModoAdmin.style.background = "#dc2626";
                tituloFormulario.innerText = "Reserva Directa (Admin)";
                bajadaFormulario.innerText = "Modo administrativo activo. Tus registros se publicarán inmediatamente.";
                btnEnviarForm.innerText = "Reservar Cupo Directo ✔";
                panelSolicitudesAdmin.style.display = "block";
                renderInitializeBandeja();
            } else {
                alert("Clave incorrecta.");
            }
        }
    }
    renderizarCalendario();
});

function renderInitializeBandeja() { renderizarBandejaSolicitudes(); }

btnSemanaAnt.addEventListener('click', () => { desplazamientoSemanas--; actualizarCalendarioCompleto(); });
btnSemanaSig.addEventListener('click', () => { desplazamientoSemanas++; actualizarCalendarioCompleto(); });
visorSala.addEventListener('change', renderizarCalendario);


// ==========================================
// 8. ESCUCHADOR CENTRAL TIEMPO REAL (FIREBASE)
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    inicializarSelectoresHoras30Min();
    establecerLimitesCalendario();
    procesarAccionesURL();

    db.ref('reservas').on('value', (snapshot) => {
        const datosNube = snapshot.val();
        reservas = [];

        if (datosNube) {
            reservas = Object.keys(datosNube).map(key => {
                return {
                    id: key,
                    ...datosNube[key]
                };
            });
        }
        actualizarCalendarioCompleto();
    });
});


// ==========================================
// 9. ALERTA CORREO (EMAILJS)
// ==========================================
function enviarCorreoConfirmacion(datosReserva) {
    const nombreSala = datosReserva.sala === 'sala1' ? 'Sala de Reuniones SSIT' : 'Sala Multipropósito SSIT';
    
    const parametrosPlantilla = {
        nombre: datosReserva.nombre,
        destinatario: datosReserva.correo, 
        sala: nombreSala,
        fecha: datosReserva.fecha,
        hora_inicio: formatearValorHora(datosReserva.horaInicio),
        hora_fin: formatearValorHora(datosReserva.horaFin),
        actividad: datosReserva.actividad
    };

    window.emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, parametrosPlantilla)
        .then((response) => console.log('¡Notificación enviada!', response.status))
        .catch((error) => console.error('Error EmailJS:', error));
}

// ==========================================
// 10. RECORDATORIOS GRATUITOS (FRONTEND)
// ==========================================
function verificarYEnviarRecordatoriosFrontend() {

    const ahoraSantiago = obtenerFechaSantiago();
    const momentoTarget = new Date(ahoraSantiago.getTime() + 24 * 60 * 60 * 1000);
    
    const fechaTargetStr = momentoTarget.toISOString().split('T')[0]; 
    const horaDecimalTarget = momentoTarget.getHours() + (momentoTarget.getMinutes() >= 30 ? 0.5 : 0);

    const pendientes = reservas.filter(r => 
        r.estado === 'aprobada' && 
        r.fecha === fechaTargetStr && 
        horaDecimalTarget >= r.horaInicio && 
        !r.recordatorioEnviado
    );

    if (pendientes.length === 0) return;

    pendientes.forEach(reserva => {
        const nombreSala = reserva.sala === 'sala1' ? 'Sala de Reuniones SSIT' : 'Sala Multipropósito SSIT';
        
        const urlBase = window.location.origin + window.location.pathname;
        const parametrosPlantilla = {
            id: reserva.id,
            nombre: reserva.nombre,
            destinatario: reserva.correo,
            sala: nombreSala,
            actividad: reserva.actividad,
            fecha: reserva.fecha,
            hora_inicio: formatearValorHora(reserva.horaInicio),
            url_confirmar: `${urlBase}?reservaId=${reserva.id}&accion=confirmar`,
            url_cancelar: `${urlBase}?reservaId=${reserva.id}&accion=cancelar`
        };

        window.emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_RECORDATORIO, parametrosPlantilla)
            .then(() => {
                db.ref('reservas/' + reserva.id).update({ recordatorioEnviado: true });
                console.log(`Recordatorio enviado a ${reserva.correo}`);
            })
            .catch(error => console.error('Error en EmailJS:', error));
    });
}

function procesarAccionesURL() {
    const parametrosURL = new URLSearchParams(window.location.search);
    const idReserva = parametrosURL.get('reservaId');
    const accion = parametrosURL.get('accion');

    if (!idReserva || !accion) return;

    window.history.replaceState({}, document.title, window.location.pathname);

    db.ref('reservas/' + idReserva).once('value', (snapshot) => {
        const reserva = snapshot.val();
        if (!reserva) {
            alert("Esta reserva no existe o ya fue removida.");
            return;
        }

        if (accion === 'confirmar') {
            if (reserva.recordatorioConfirmado) {
                alert(`Tu asistencia ya se encontraba confirmada, ${reserva.nombre}.`);
                return;
            }

            db.ref('reservas/' + idReserva).update({ recordatorioConfirmado: true })
                .then(() => alert(`¡Asistencia confirmada! Gracias por tu respuesta, ${reserva.nombre}.`));
        } 
        else if (accion === 'cancelar') {
            if (reserva.estado === 'pendiente_eliminar') {
                alert("Tu solicitud de cancelación ya había sido enviada previamente.");
                return;
            }

            db.ref('reservas/' + idReserva).update({
                estado: 'pendiente_eliminar',
                motivoBaja: "Cancelado por el usuario a través del recordatorio de correo."
            }).then(() => {
                alert("Solicitud de cancelación enviada. El cambio ya se refleja en la plataforma de administración.");
            });
        }
    });
}