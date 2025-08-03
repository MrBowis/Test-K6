// spike-testing.js
// Prueba de picos súbitos de carga para evaluar el comportamiento del sistema ante aumentos repentinos
import http from 'k6/http';
import { sleep, check } from 'k6';

// Configuración del test de spike (pico súbito)
export let options = {
    // Etapas del test para spike testing
    stages: [
        // Carga base: 10 usuarios durante 30 segundos
        { duration: '30s', target: 10 },
        // SPIKE 1: Salto súbito a 200 usuarios en 10 segundos
        { duration: '10s', target: 200 },
        // Mantener spike durante 1 minuto
        { duration: '1m', target: 200 },
        // Regreso a carga base: 10 usuarios en 10 segundos
        { duration: '10s', target: 10 },
        // Periodo de recuperación: mantener 10 usuarios por 1 minuto
        { duration: '1m', target: 10 },
        // SPIKE 2: Segundo pico aún mayor - 400 usuarios en 5 segundos
        { duration: '5s', target: 400 },
        // Mantener el segundo spike por 30 segundos
        { duration: '30s', target: 400 },
        // Enfriamiento rápido: 0 usuarios en 10 segundos
        { duration: '10s', target: 0 },
    ],
    // Umbrales de rendimiento para spike testing
    thresholds: {
        'http_req_duration': ['p(95)<2000'], // El 95% de las peticiones deben responder en menos de 2000ms
        'http_req_failed': ['rate<0.10'],    // Menos del 10% de las peticiones deben fallar
        'http_req_duration{expected_response:true}': ['p(99)<3000'], // P99 para respuestas exitosas
        // Métricas específicas para evaluar el comportamiento durante los spikes
        'http_reqs': ['rate>50'], // Mínimo 50 requests por segundo durante el test
    },
    // Configuraciones para manejar el alto volumen
    maxRedirects: 4,
    userAgent: 'K6-Spike-Test/1.0',
};

// Función principal del test que se ejecuta en cada iteración por cada usuario virtual
export default function () {
    // Identificar si estamos en un período de spike basado en el número de usuarios
    const isSpikePeriod = __VU > 50;
    
    // 1. Enviar una solicitud HTTP GET al endpoint /api/hello
    let resGet = http.get('http://localhost:3000/api/hello');

    // 2. Validar la respuesta del GET con criterios adaptativos
    check(resGet, {
        'status GET es 200': (r) => r.status === 200,
        'respuesta GET en tiempo aceptable': (r) => {
            // Durante spikes, permitir tiempos de respuesta más altos
            const maxTime = isSpikePeriod ? 1500 : 500;
            return r.timings.duration < maxTime;
        },
        'GET no devuelve error 5xx': (r) => r.status < 500,
    });

    // 3. Enviar una solicitud HTTP POST al endpoint /api/data
    const payload = JSON.stringify({
        timestamp: Date.now(),
        vu: __VU, // Virtual User ID
        iter: __ITER, // Iteration ID
        testType: 'spike',
        isSpikePeriod: isSpikePeriod,
        currentLoad: __VU
    });
    let resPost = http.post('http://localhost:3000/api/data', payload, {
        headers: { 'Content-Type': 'application/json' },
        timeout: isSpikePeriod ? '5s' : '2s', // Timeout más alto durante spikes
    });

    // 4. Validar la respuesta del POST
    check(resPost, {
        'status POST es 200': (r) => r.status === 200,
        'respuesta POST en tiempo aceptable': (r) => {
            // Durante spikes, permitir tiempos de respuesta más altos
            const maxTime = isSpikePeriod ? 2000 : 800;
            return r.timings.duration < maxTime;
        },
        'POST devuelve datos enviados': (r) => r.json('recieved.vu') === __VU,
        'POST no devuelve error de servidor': (r) => r.status < 500,
    });

    // 5. Tiempo de espera variable según la carga
    if (isSpikePeriod) {
        // Durante spikes, menos tiempo de espera para maximizar la presión
        sleep(0.1 + Math.random() * 0.4); // 0.1-0.5 segundos
    } else {
        // En períodos normales, tiempo de espera estándar
        sleep(0.5 + Math.random() * 1); // 0.5-1.5 segundos
    }
}

// Función de setup que se ejecuta una vez al inicio del test
export function setup() {
    console.log('⚡ Iniciando prueba de SPIKE TESTING');
    console.log('📈 Patrón: 10 → 200 → 10 → 400 → 0 usuarios');
    console.log('⏱️  Duración total: ~5 minutos');
    console.log('🎯 Objetivo: evaluar comportamiento ante picos súbitos de carga');
    
    // Hacer una petición de warmup para verificar que el servidor está disponible
    let warmupRes = http.get('http://localhost:3000/api/hello');
    if (warmupRes.status !== 200) {
        console.error('❌ Servidor no disponible. Verifica que esté ejecutándose en puerto 3000');
        throw new Error('Server not available');
    }
    console.log('✅ Servidor disponible, iniciando test...');
}

// Función de teardown que se ejecuta una vez al final del test
export function teardown(data) {
    console.log('✅ Prueba de spike testing completada');
    console.log('📊 Analiza las métricas durante los períodos de spike:');
    console.log('   - Tiempo de respuesta durante picos');
    console.log('   - Tasa de errores en momentos de alta carga');
    console.log('   - Capacidad de recuperación del sistema');
}
