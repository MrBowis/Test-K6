import http from 'k6/http';
import { sleep, check } from 'k6';

// Configuración del test de soak (larga duración)
export let options = {
    // Etapas del test para soak testing
    stages: [
        // Calentamiento gradual: llegar a 20 usuarios en 2 minutos
        { duration: '2m', target: 20 },
        // Carga sostenida: mantener 20 usuarios durante 30 minutos (soak period)
        { duration: '30m', target: 20 },
        // Enfriamiento: reducir a 0 usuarios en 2 minutos
        { duration: '2m', target: 0 },
    ],
    // Umbrales de rendimiento más relajados para pruebas de larga duración
    thresholds: {
        'http_req_duration': ['p(95)<1000'], // El 95% de las peticiones deben responder en menos de 1000ms
        'http_req_failed': ['rate<0.05'],    // Menos del 5% de las peticiones deben fallar
        'http_req_duration{expected_response:true}': ['p(99)<1500'], // P99 para respuestas exitosas
    },
    // Configuraciones adicionales para soak testing
    setupTimeout: '60s',
    teardownTimeout: '60s',
};

// Función principal del test que se ejecuta en cada iteración por cada usuario virtual
export default function () {
    // 1. Enviar una solicitud HTTP GET al endpoint /api/hello
    let resGet = http.get('http://localhost:3010/api/hello');

    // 2. Validar la respuesta del GET
    check(resGet, {
        'status GET es 200': (r) => r.status === 200,
        'respuesta GET en < 800ms': (r) => r.timings.duration < 800,
        'GET tiene contenido': (r) => r.body.length > 0,
    });

    // 3. Enviar una solicitud HTTP POST al endpoint /api/data
    const payload = JSON.stringify({
        timestamp: Date.now(),
        vu: __VU, // Virtual User ID
        iter: __ITER, // Iteration ID
        testType: 'soak',
        duration: 'long'
    });
    let resPost = http.post('http://localhost:3010/api/data', payload, {
        headers: { 'Content-Type': 'application/json' },
    });

    // 4. Validar la respuesta del POST
    check(resPost, {
        'status POST es 200': (r) => r.status === 200,
        'respuesta POST en < 1000ms': (r) => r.timings.duration < 1000,
        'POST devuelve datos enviados': (r) => r.json('recieved.vu') === __VU,
        'POST procesa timestamp': (r) => r.json('recieved.timestamp') !== undefined,
    });

    // 5. Esperar tiempo variable entre 1-3 segundos para simular comportamiento real
    sleep(Math.random() * 2 + 1);
}

// Función de setup que se ejecuta una vez al inicio del test
export function setup() {
    console.log('🚀 Iniciando prueba de SOAK TESTING');
    console.log('⏱️  Duración total: ~34 minutos');
    console.log('👥 Usuarios concurrentes: 20');
    console.log('🎯 Objetivo: detectar memory leaks y degradación de rendimiento');
}

// Función de teardown que se ejecuta una vez al final del test
export function teardown(data) {
    console.log('✅ Prueba de soak testing completada');
    console.log('📊 Revisa las métricas para detectar posibles problemas de memoria o rendimiento');
}
