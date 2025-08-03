import { check, sleep } from 'k6'
import http from 'k6/http'

export let options = {
    stages:[
        { duration: '5s', target: 5},
        { duration: '15s', target: 20},
        { duration: '5s', target: 0},
    ],
    thresholds: {
        http_req_duration: ['p(95)<600'],
        http_req_failed: ['rate<0.05']
    }
};

function generateMail() {
    return `user_${__VU}_${__ITER}@test.com`
}

export default function () {
    const email = generateMail();
    const password = 'password123';

    let resRegister = http.post('http://localhost:3000/api/auth/register', JSON.stringify({
        correo: email,
        contraseña: password
    }), {
        headers: { 'Content-Type': 'application/json' }
    });

    let resLogin = http.post('http://localhost:3000/api/auth/login', JSON.stringify({
        correo: email,
        contraseña: password
    }), {
        headers: { 'Content-Type': 'application/json' }
    });

    check(resRegister, {
        'registration successful': (r) => r.status === 201,
        'registration take less than 1 s': (r) => r.timings.duration < 1000,
        'registration failed': (r) => r.status !== 201
    });

    sleep(1); // Simulate user think time

    check(resLogin, {
        'login successful': (r) => r.status === 200,
        'login take less than 1000 ms': (r) => r.timings.duration < 1000,
        'login failed': (r) => r.status !== 200
    });

    sleep(1); // Simulate user think time
}