const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const fs = require("fs");

const app = express();
app.use(cors());
app.use(bodyParser.json());

const PORT = 5000;
const SECRET_KEY = "rahasia123";

// Fungsi bantu untuk baca & tulis file JSON
const readData = (file) => {
  if (!fs.existsSync(file)) fs.writeFileSync(file, "[]");
  const data = fs.readFileSync(file);
  return JSON.parse(data);
};

const writeData = (file, data) => {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
};

// REGISTER
app.post("/api/auth/register", async (req, res) => {
  const users = readData("users.json");
  const { name, email, password } = req.body;

  if (users.find((u) => u.email === email)) {
    return res.status(400).json({ message: "Email sudah terdaftar" });
  }

  const hashed = await bcrypt.hash(password, 10);
  users.push({ name, email, password: hashed });
  writeData("users.json", users);

  res.json({ message: "Registrasi berhasil" });
});

// LOGIN
app.post("/api/auth/login", async (req, res) => {
  const users = readData("users.json");
  const { email, password } = req.body;
  const user = users.find((u) => u.email === email);

  if (!user) return res.status(400).json({ message: "User tidak ditemukan" });

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) return res.status(400).json({ message: "Email atau password salah" });

  const token = jwt.sign({ email }, SECRET_KEY, { expiresIn: "2h" });
  res.json({ token });
});

// MIDDLEWARE AUTENTIKASI
function verifyToken(req, res, next) {
  const authHeader = req.headers["authorization"];
  if (!authHeader) return res.status(401).json({ message: "Token tidak ada" });

  const token = authHeader.split(" ")[1];
  jwt.verify(token, SECRET_KEY, (err, decoded) => {
    if (err) return res.status(403).json({ message: "Token tidak valid" });
    req.user = decoded;
    next();
  });
}

// GET SEMUA ITEM
app.get("/api/items", verifyToken, (req, res) => {
  const items = readData("items.json");
  res.json(items);
});

// ➕ TAMBAH ITEM
app.post("/api/items", verifyToken, (req, res) => {
  const items = readData("items.json");
  const { title, description } = req.body;
  const newItem = { id: Date.now(), title, description };
  items.push(newItem);
  writeData("items.json", items);
  res.json(newItem);
});

// EDIT ITEM
app.put("/api/items/:id", verifyToken, (req, res) => {
  const items = readData("items.json");
  const { id } = req.params;
  const { title, description } = req.body;

  const index = items.findIndex((item) => item.id == id);
  if (index === -1) return res.status(404).json({ message: "Item tidak ditemukan" });

  items[index] = { ...items[index], title, description };
  writeData("items.json", items);
  res.json(items[index]);
});

// HAPUS ITEM
app.delete("/api/items/:id", verifyToken, (req, res) => {
  let items = readData("items.json");
  const { id } = req.params;

  const index = items.findIndex((item) => item.id == id);
  if (index === -1) return res.status(404).json({ message: "Item tidak ditemukan" });

  items = items.filter((item) => item.id != id);
  writeData("items.json", items);
  res.json({ message: "Item dihapus" });
});

// TES ENDPOINT
app.get("/api", (req, res) => {
  res.json({ message: "API running 🚀" });
});

app.listen(PORT, () => console.log(`✅ Server running on http://localhost:${PORT}`));
