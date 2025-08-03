
// carga-rendimiento.js
import http from 'k6/http';
import { sleep, check } from 'k6';

// Configuración del test
export let options = {
    // Etapas del test con el modelo "stages"
    stages: [
        // Calentamiento: 10 usuarios en 10 segundos
        { duration: '10s', target: 10 },
        // Carga sostenida: 50 usuarios durante 30 segundos
        { duration: '30s', target: 50 },
        // Enfriamiento: 0 usuarios en 10 segundos
        { duration: '10s', target: 0 },
    ],
    // Umbrales de rendimiento para determinar éxito o falla de la prueba
    thresholds: {
        'http_req_duration': ['p(95)<500'], // El 95% de las peticiones deben responder en menos de 500ms
        'http_req_failed': ['rate<0.01'],   // Menos del 1% de las peticiones deben fallar
    },
};

// Función principal del test que se ejecuta en cada iteración por cada usuario virtual
export default function () {
    // 1. Enviar una solicitud HTTP GET al endpoint /api/hello
    let resGet = http.get('http://localhost:3000/api/hello');
    // 2. Validar la respuesta del GET
    check(resGet, {
        'status GET es 200': (r) => r.status === 200,
        'respuesta GET en < 500ms': (r) => r.timings.duration < 500,
    });
    // 3. Enviar una solicitud HTTP POST al endpoint /api/data
    const payload = JSON.stringify({
        timestamp: Date.now(),
        vu: __VU, // Virtual User ID
        iter: __ITER // Iteration ID
    });
    let resPost = http.post('http://localhost:3000/api/data', payload, {
        headers: { 'Content-Type': 'application/json' },
    });
    // 4. Validar la respuesta del POST
    check(resPost, {
        'status POST es 200': (r) => r.status === 200,
        'respuesta POST en < 800ms': (r) => r.timings.duration < 800,
        'POST devuelve datos enviados': (r) => r.json('recieved.vu') === __VU,
    });
    // 5. Esperar 1 segundo antes de la siguiente iteración
    sleep(1);
}