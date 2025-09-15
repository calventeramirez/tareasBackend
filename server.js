const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const app = express();
const port = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET;

//CORS
app.use(cors());
app.use(express.json());

//MongoDB
// Conexión a MongoDB con mejor manejo de errores
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log(
      `✅ MongoDB conectado: ${conn.connection.host}:${conn.connection.port}`
    );
    console.log(`📊 Base de datos: ${conn.connection.name}`);
  } catch (error) {
    console.error("❌ Error conectando a MongoDB:", error.message);
    console.error("🔍 URI de conexión:", process.env.MONGODB_URI);
    process.exit(1);
  }
};

// Eventos de conexión de MongoDB
mongoose.connection.on("connected", () => {
  console.log("🟢 Mongoose conectado a MongoDB");
});

mongoose.connection.on("error", (err) => {
  console.error("🔴 Error de conexión de Mongoose:", err);
});

mongoose.connection.on("disconnected", () => {
  console.log("🟡 Mongoose desconectado de MongoDB");
});

// Llamar a la función de conexión
connectDB();

//types
const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  password: {
    type: String,
    required: true,
    minlength: 8,
  },
});

const taskSchema = new mongoose.Schema({
  titulo: {
    type: String,
    required: true,
    trim: true,
  },
  descripcion: {
    type: String,
    trim: true,
  },
  completado: {
    type: Boolean,
    default: false,
  },
  usuarioId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Usuario",
    required: true,
  },
  creado: {
    type: Date,
    default: Date.now,
  },
});

const Usuario = mongoose.model("Usuario", userSchema);
const Tarea = mongoose.model("Tarea", taskSchema);

//Autenticacion en el Middleware
const authToken = async (req, res, next) => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    return res.status(401).json({ message: "Token de acceso requerido" });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch (error) {
    return res.status(403).json({ message: "Token invalido" });
  }
};

//Validar email
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

//RUTAS
app.post("/api/registrar", async (req, res) => {
  try {
    const { email, password } = req.body;

    //Validaciones
    if (!email || !password)
      return res
        .status(400)
        .json({ message: "Email y contraseña son requeridos" });
    if (!isValidEmail(email))
      return res.status(400).json({ message: "Email invalido" });
    if (password.length < 8)
      return res
        .status(400)
        .json({ message: "La contraseña debe tener al menos 8 caracteres" });

    //Verificar si el usuario ya existe
    const existe = await Usuario.findOne({ email });
    if (existe)
      return res.status(400).json({ message: "El usuario ya existe" });

    //Ofuscar contraseña
    const contadorSaltos = 10;
    const constrasenaHash = await bcrypt.hash(password, contadorSaltos);

    //Usuario
    const usuario = new Usuario({
      email,
      password: constrasenaHash,
    });

    await usuario.save();

    //token
    const token = jwt.sign({ userId: usuario._id }, JWT_SECRET, {
      expiresIn: "3d",
    });

    res.status(201).json({
      message: "Usuario registrado exitosamente",
      token,
      usuario: {
        id: usuario._id,
        email: usuario.email,
      },
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error del servidor", error: error.message });
  }
});

//Login
app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    //Validaciones
    if (!email || !password)
      return res
        .status(400)
        .json({ message: "Email y contraseña son requeridos" });

    if (!isValidEmail(email))
      return res.status(400).json({ message: "Email invalido" });

    //Buscar Usuario
    const usuario = await Usuario.findOne({ email: email.toLowerCase() });
    if (!usuario)
      return res.status(400).json({ message: "Credenciales invalidas" });

    //Verificar contraseña
    const esValido = await bcrypt.compare(password, usuario.password);
    if (!esValido)
      return res.status(400).json({ message: "Credenciales invalidas" });

    //token
    const token = jwt.sign({ userId: usuario._id }, JWT_SECRET, {
      expiresIn: "3d",
    });

    res.status(200).json({
      message: "Login exitoso",
      token,
      usuario: {
        id: usuario._id,
        email: usuario.email,
      },
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error del servidor", error: error.message });
  }
});

//Rutas para tareas
//Obtener todas las tareas
app.get("/api/tareas", authToken, async (req, res) => {
  try {
    const tareas = await Tarea.find({ usuarioId: req.userId }).sort({
      creado: -1,
    });
    res.status(200).json(tareas);
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error del servidor", error: error.message });
  }
});

//Crear una nueva tarea
app.post("/api/tareas", authToken, async (req, res) => {
  try {
    const { titulo, descripcion } = req.body;

    //Validaciones
    if (!titulo || titulo.trim() === "")
      return res.status(400).json({ message: "Titulo es requerido" });

    //Crear tarea
    const tarea = new Tarea({
      titulo: titulo.trim(),
      descripcion: descripcion ? descripcion.trim() : "",
      usuarioId: req.userId,
    });

    await tarea.save();

    res.status(201).json({
      message: "Tarea creada exitosamente",
      tarea,
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error del servidor", error: error.message });
  }
});

//Actualizacion de tarea
app.put("/api/tareas/:id", authToken, async (req, res) => {
  try {
    const { titulo, descripcion, completado } = req.body;
    const { id } = req.params;

    //Verificar que la tarea pertenece al usuario
    const task = await Tarea.findOne({ _id: id, usuarioId: req.userId });
    if (!task) return res.status(404).json({ message: "Tarea no encontrada" });

    //Validaciones
    if ((!titulo || titulo.trim() === "") && titulo !== undefined)
      return res.status(400).json({ message: "Titulo es requerido" });

    //Actualizar tarea
    if (titulo !== undefined) task.titulo = titulo.trim();
    if (descripcion !== undefined) task.descripcion = descripcion.trim();

    await task.save();

    res.status(200).json({
      message: "Tarea actualizada exitosamente",
      tarea: task,
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error del servidor", error: error.message });
  }
});

//Actualizar solo el completado
app.patch("/api/tareas/:id/toggle", authToken, async (req, res) => {
  try {
    const { id } = req.params;
    const task = await Tarea.findOne({ _id: id, usuarioId: req.userId });
    if (!task) return res.status(404).json({ message: "Tarea no encontrada" });

    task.completado = !task.completado;
    await task.save();
    res.status(200).json({
      message: "Estado de completado actualizado exitosamente",
      tarea: task,
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error del servidor", error: error.message });
  }
});

//Eliminar tarea
app.delete("/api/tareas/:id", authToken, async (req, res) => {
  try {
    const { id } = req.params;

    const task = await Tarea.findOneAndDelete({
      _id: id,
      usuarioId: req.userId,
    });
    if (!task) return res.status(404).json({ message: "Tarea no encontrada" });

    res.status(200).json({
      message: "Tarea eliminada exitosamente",
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error del servidor", error: error.message });
  }
});

//Ruta de verificacion del token
app.get("/api/verificar", authToken, async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.userId).select("-password");
    res.status(200).json({
      message: "Token verificado exitosamente",
      usuario: {
        id: usuario._id,
        email: usuario.email,
      },
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Error del servidor", error: error.message });
  }
});

//Iniciar el servidor
app.listen(port, () => {
  console.log(`Servidor corriendo en el puerto ${port}`);
  console.log(
    `Conectado a MongoDB: ${mongoose.connection.readyState === 1 ? "Sí" : "No"}`
  );
});
