// // const WebSocket = require("ws");

// // const wss = new WebSocket.Server({ port: 3000 });
// // console.log("WebRTC signaling server running on ws://localhost:3000");

// // wss.on("connection", (ws) => {
// //   console.log("New client connected");

// //   ws.on("message", (message) => {
// //     wss.clients.forEach((client) => {
// //       if (client !== ws && client.readyState === WebSocket.OPEN) {
// //         client.send(message.toString());
// //       }
// //     });
// //   });

// //   ws.on("close", () => console.log("Client disconnected"));
// // });


// // server.js
// const WebSocket = require("ws");
// const server = new WebSocket.Server({ port: 3000 });

// let rooms = {};

// server.on("connection", (socket) => {
//   socket.on("message", (msg) => {
//     let data;
//     try {
//       data = JSON.parse(msg);
//     } catch {
//       return;
//     }

//     const { type, room } = data;

//     if (type === "join") {
//       if (!rooms[room]) rooms[room] = [];
//       rooms[room].push(socket);
//       console.log(`User joined room: ${room}`);
//       return;
//     }

//     // Broadcast message to everyone else in the same room
//     if (room && rooms[room]) {
//       rooms[room].forEach((client) => {
//         if (client !== socket && client.readyState === WebSocket.OPEN) {
//           client.send(JSON.stringify(data));
//         }
//       });
//     }
//   });

//   socket.on("close", () => {
//     for (const room in rooms) {
//       rooms[room] = rooms[room].filter((c) => c !== socket);
//     }
//   });
// });

// console.log("✅ WebRTC signaling server running on ws://localhost:3000");


// server.js
const WebSocket = require('ws');

const PORT = 3000;
const wss = new WebSocket.Server({ port: PORT });

/**
 * rooms: Map<roomId, Set<WebSocket>>
 */
const rooms = new Map();

wss.on('connection', (ws) => {
  ws._rooms = new Set(); // track rooms this socket joined

  ws.on('message', (raw) => {
    let data;
    try {
      data = JSON.parse(raw);
    } catch (err) {
      console.warn('Invalid JSON received:', raw);
      return;
    }

    const { type, room } = data;

    if (type === 'join') {
      if (!room) return;
      if (!rooms.has(room)) rooms.set(room, new Set());
      rooms.get(room).add(ws);
      ws._rooms.add(room);
      console.log(`Client joined room ${room} — members: ${rooms.get(room).size}`);
      return;
    }

    // Broadcast to all OTHER clients in same room
    if (room && rooms.has(room)) {
      for (const client of rooms.get(room)) {
        if (client !== ws && client.readyState === WebSocket.OPEN) {
          client.send(JSON.stringify(data));
        }
      }
    }
  });

  ws.on('close', () => {
    // remove socket from all rooms
    for (const room of ws._rooms) {
      const set = rooms.get(room);
      if (!set) continue;
      set.delete(ws);
      if (set.size === 0) rooms.delete(room);
      else rooms.set(room, set);
      console.log(`Client left room ${room} — members: ${set.size}`);
    }
  });

  ws.on('error', (err) => {
    console.error('WebSocket error:', err);
  });
});

console.log(`✅ WebRTC signaling server running on ws://localhost:${PORT}`);
