// server.js
const express = require('express');
const path = require('path');
const fs = require('fs').promises;

const DB_PATH = path.join(__dirname, 'contacts.json');
const PORT = process.env.PORT || 3000;

const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Helper: read DB
async function readDB() {
  try {
    const txt = await fs.readFile(DB_PATH, 'utf8');
    return JSON.parse(txt || '[]');
  } catch (e) {
    if (e.code === 'ENOENT') return [];
    throw e;
  }
}

// Helper: write DB
async function writeDB(data) {
  await fs.writeFile(DB_PATH, JSON.stringify(data, null, 2), 'utf8');
}

// Utility: generate ID
function genId() {
  return Date.now().toString();
}

// RESTful routes

// GET /api/contacts - list all
app.get('/api/contacts', async (req, res) => {
  const contacts = await readDB();
  res.json(contacts);
});

// GET /api/contacts/:id - get one
app.get('/api/contacts/:id', async (req, res) => {
  const { id } = req.params;
  const contacts = await readDB();
  const contact = contacts.find(c => c.id === id);
  if (!contact) return res.status(404).json({ error: 'Contact not found' });
  res.json(contact);
});

// POST /api/contacts - create
app.post('/api/contacts', async (req, res) => {
  const { name, email, phone, company } = req.body;
  if (!name) return res.status(400).json({ error: 'Name is required' });

  const contacts = await readDB();
  const newContact = {
    id: genId(),
    name,
    email: email || '',
    phone: phone || '',
    company: company || ''
  };
  contacts.push(newContact);
  await writeDB(contacts);
  res.status(201).json(newContact);
});

// PUT /api/contacts/:id - update
app.put('/api/contacts/:id', async (req, res) => {
  const { id } = req.params;
  const { name, email, phone, company } = req.body;
  const contacts = await readDB();
  const idx = contacts.findIndex(c => c.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Contact not found' });

  const updated = Object.assign(contacts[idx], { name, email, phone, company });
  contacts[idx] = updated;
  await writeDB(contacts);
  res.json(updated);
});

// DELETE /api/contacts/:id - remove
app.delete('/api/contacts/:id', async (req, res) => {
  const { id } = req.params;
  const contacts = await readDB();
  const idx = contacts.findIndex(c => c.id === id);
  if (idx === -1) return res.status(404).json({ error: 'Contact not found' });

  const removed = contacts.splice(idx, 1)[0];
  await writeDB(contacts);
  res.json(removed);
});

// Fallback: serve index.html for any unknown path (optional)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
