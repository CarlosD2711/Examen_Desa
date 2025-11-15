const express = require('express');
const sql = require('mssql');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

const dbConfig = {
  user: 'usr_DesaWebDevUMG',
  password: '!ngGuast@360',
  server: 'svr-sql-ctezo.southcentralus.cloudapp.azure.com',
  database: 'db_DesaWebDevUMG',
  options: {
    encrypt: true,
    trustServerCertificate: true
  }
};

// GET /api/chat-mensajes → lee la tabla Chat_Mensaje
app.get('/api/chat-mensajes', async (req, res) => {
  try {
    await sql.connect(dbConfig);

    const result = await sql.query(`
      SELECT TOP (1000)
          ID_Mensaje,
          Cod_Sala,
          Login_Emisor,
          Contenido,
          Fecha_Envio,
          Estado
      FROM [dbo].[Chat_Mensaje]
      ORDER BY Fecha_Envio ASC  -- cronológico
    `);

    res.json(result.recordset);
  } catch (err) {
    console.error('Error consultando SQL:', err);
    res.status(500).json({ message: 'Error consultando la base de datos' });
  }
});

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`API local escuchando en http://localhost:${PORT}`);
});
