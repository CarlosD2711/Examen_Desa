# Chat App – Series I, II y III

Este proyecto implementa las tres series del examen:

- **Serie I:** Autenticación (login) contra la API oficial.
- **Serie II:** Envío de mensajes protegido con Token Bearer.
- **Serie III:** Visualización cronológica de mensajes conectándose directamente a SQL Server (a través de un backend Node.js propio).

---

## 1. Estructura del proyecto

```text
.
├── index.html       # Interfaz principal (login + chat)
├── style.css        # Estilos del formulario y del chat
├── app.js           # Lógica del frontend (Series I, II, III)
└── backend/
    ├── server.js    # API Node.js que lee la tabla Chat_Mensaje en SQL Server
    └── package.json # Dependencias (express, mssql, cors)

/probar api
http://localhost:3001/api/chat-mensajes
