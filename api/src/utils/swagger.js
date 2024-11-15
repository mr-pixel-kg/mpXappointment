const swaggerJsDoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');

const swaggerOptions = {
    definition: {
        openapi: '3.0.0',
        info: {
            title: 'mpXappointment API',
            version: '0.1.0',
            description: 'API Documentation',
        },
        servers: [
            {
                url: process.env.API_URL,
            },
        ],
        components: {
            schemas: {}
        },
    },
    apis: ['./src/*/*.js'],
};

const swaggerDocs = swaggerJsDoc(swaggerOptions);


const setupSwagger = (app) => {
    app.get('/docs/openapi.json', (req, res) => {
        res.setHeader('Content-Type', 'application/json');
        res.send(swaggerDocs);
    });

    app.use('/docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs, {
        swaggerOptions: {
            docExpansion: 'none',
        },
        customSiteTitle: "mpXappointment API",
        customCss: `
            .topbar { display: none; }
            .swagger-ui .topbar { display: none; }
            .swagger-ui .link { font-size: 24px; color: #333; }
            .swagger-ui .info { font-size: 28px; font-weight: bold; }
            .swagger-ui .info h1 { content: "HayaseDB"; }
        `,

    }));
};

module.exports = setupSwagger;