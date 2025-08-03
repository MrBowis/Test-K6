const express = require('express');
const { set } = require('./server');
const app = express();
const PORT = 3000;
app.use(express.json());
//Ruta Get para simular una respuesta simple
app.get('/api/hello', async (req, res) => {
   setTimeout(() => {
        res.status(200).json({
            message: 'Hola Mundo',
        });
    }, Math.random() * 500);
});
//Ruta POST para recibir datos y responder con lo recibido
app.post('/api/data', async (req, res) => {
    const data = req.body;
    setTimeout(() => {
        res.status(200).json(
            {
                recieved: data,
            }
        );
    }, Math.random() * 800);
});
//Inicializamos el servidor
app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});

