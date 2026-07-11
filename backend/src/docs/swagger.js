const swaggerJsdoc = require("swagger-jsdoc");
const swaggerUi = require("swagger-ui-express");

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "NexJork API",
      version: "1.0.0",
      description: "NexJork Job Board Platform — REST API Documentation",
      contact: { name: "NexJork Team", email: "dev@nexjork.io" },
    },
    servers: [
      { url: "http://localhost:5000", description: "Development" },
      { url: "https://api.nexjork.io", description: "Production" },
    ],
    components: {
      securitySchemes: {
        bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
      },
      schemas: {
        User: {
          type: "object",
          properties: {
            _id: { type: "string" },
            name: { type: "string" },
            email: { type: "string" },
            role: { type: "string", enum: ["jobseeker", "employer", "admin"] },
            avatar: { type: "string" },
            isVerified: { type: "boolean" },
          },
        },
        Job: {
          type: "object",
          properties: {
            _id: { type: "string" },
            title: { type: "string" },
            slug: { type: "string" },
            type: { type: "string", enum: ["full-time", "part-time", "contract", "freelance", "internship"] },
            workMode: { type: "string", enum: ["onsite", "remote", "hybrid"] },
            status: { type: "string", enum: ["draft", "pending", "active", "closed", "expired"] },
          },
        },
        Error: {
          type: "object",
          properties: {
            success: { type: "boolean", example: false },
            message: { type: "string" },
          },
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ["./src/routes/*.js", "./src/controllers/*.js"],
};

const specs = swaggerJsdoc(options);

exports.setupSwagger = (app) => {
  app.use(
    "/api-docs",
    swaggerUi.serve,
    swaggerUi.setup(specs, {
      customCss: ".swagger-ui .topbar { background: #1a1a2e; }",
      customSiteTitle: "NexJork API Docs",
      swaggerOptions: { persistAuthorization: true },
    })
  );
  app.get("/api-docs.json", (req, res) => res.json(specs));
};
