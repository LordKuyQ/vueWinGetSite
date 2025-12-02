const express = require('express');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const app = express();
const port = 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') {
    res.sendStatus(200);
  } else {
    next();
  }
});

class Package {
  constructor(id, name, version, publisher, description, tags = []) {
    this.id = id;
    this.name = name;
    this.version = version;
    this.publisher = publisher;
    this.description = description;
    this.tags = tags;
  }
}

let packages = [];
try {
  const data = fs.readFileSync('./packages.json', 'utf8');
  const packageData = JSON.parse(data);
  packages = packageData.map(pkg => new Package(
    pkg.id,
    pkg.name,
    pkg.version,
    pkg.publisher,
    pkg.description,
    pkg.tags
  ));
} catch (error) {
  console.log('Файл packages.json не найден или поврежден, используем пустой список пакетов');
  packages = [];
}

app.get('/api/packages/search', (req, res) => {
  const { query, tags } = req.query;
  let results = [...packages];

  if (query) {
    const lowerQuery = query.toLowerCase();
    results = results.filter(pkg =>
      pkg.name.toLowerCase().includes(lowerQuery) ||
      pkg.id.toLowerCase().includes(lowerQuery) ||
      pkg.publisher.toLowerCase().includes(lowerQuery) ||
      pkg.description.toLowerCase().includes(lowerQuery) ||
      pkg.tags.some(tag => tag.toLowerCase().includes(lowerQuery))
    );
  }

  if (tags) {
    const tagList = tags.split(',');
    results = results.filter(pkg =>
      tagList.every(tag =>
        pkg.tags.includes(tag.trim())
      )
    );
  }

  res.json(results);
});

app.get('/api/packages', (req, res) => {
  res.json(packages);
});

app.get('/api/packages/:id', (req, res) => {
  const pkg = packages.find(p => p.id === req.params.id);
  if (pkg) {
    res.json(pkg);
  } else {
    res.status(404).json({ error: 'Package not found' });
  }
});

app.listen(port, () => {
  console.log(`Сервер API запущен на http://localhost:${port}`);
  console.log('Доступные эндпоинты:');
  console.log('- GET /api/packages/search?q={query} - поиск пакетов');
  console.log('- GET /api/packages - получить все пакеты');
  console.log('- POST /api/packages/update - обновить базу пакетов');
});