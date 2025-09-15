# 📝 API de Tareas (Express + MongoDB + JWT)

API RESTful para gestionar usuarios y tareas (to-do).  
Autenticación con **JWT**, contraseñas hasheadas con **bcryptjs** y persistencia en **MongoDB**.

---

## 🔧 Requisitos
- Node.js (recomendado v14+)
- MongoDB (local o Atlas)
- Tener las variables de entorno configuradas (ver `.env`)

---

## 🚀 Instalación

1. Clona el repositorio:
```bash
git clone https://github.com/calventeramirez/tareasBackend.git
cd tareasBackend
```

2. Instala dependencias:
```bash
pnpm install
```


3. Crea un archivo .env en la raíz con al menos estas variables:
```bash
PORT=5000
MONGODB_URI=mongodb://localhost:27017/tareasdb
JWT_SECRET=tu_clave_secreta
CORS_ORIGIN=tu_ip_frontend
```
4. Inicia la aplicación:
```bash
pnpm start
```
El servidor por defecto escucha en http://localhost:5000 (si no se cambia PORT).

## 📚 Endpoints
### Autenticación

POST /api/registrar — Registrar usuario

GET /api/verificar — Verifica token y devuelve datos del usuario.
Requiere header: Authorization: Bearer <token>

GET /api/tareas — Obtener todas las tareas del usuario.

PUT /api/tareas/:id — Actualizar título/descripcion de una tarea

PATCH /api/tareas/:id/toggle — Alternar completado (true/false)

DELETE /api/tareas/:id — Eliminar tarea

## 🗂️ Modelos (Mongoose)

### Usuario

- email — String, required, unique, lowercase, trim

- password — String (hash), required, minlength 8

### Tarea

- titulo — String, required, trim

- descripcion — String, trim

- completado — Boolean, default false

- usuarioId — ObjectId (ref Usuario), required

- creado — Date, default Date.now

## 🔐 Seguridad y comportamiento relevante

- Contraseñas hasheadas con bcryptjs usando 10 salt rounds (variable en el código contadorSaltos = 10).

- Tokens JWT generados con JWT_SECRET y expiración de 3 días.

- Middleware authToken busca el token en Authorization: Bearer <token> y añade req.userId.

- Validación básica de email con regex y controles de longitud de contraseña (mín. 8 caracteres).

- Conexión a MongoDB con manejo de errores y logs de estado (consola muestra host, puerto y nombre de BD).

## 🛠️ Logs y manejo de errores

- La app imprime en consola el estado de la conexión a MongoDB y errores al conectar.

- En endpoints se retorna 500 con message: "Error del servidor" y error: error.message en caso de excepción.

## ✅ Buenas prácticas / mejoras sugeridas

- Añadir validación más robusta (p. ej. express-validator).

- Separar rutas, controladores y modelos en carpetas (routes/, controllers/, models/).

- Añadir tests y CI.

- Limitar la tasa de peticiones (rate limiting) y hardening de CORS según origenes permitidos.

- Añadir refresco / revocación de tokens si se necesita.

## 📄 Licencia

Proyecto con licencia MIT.