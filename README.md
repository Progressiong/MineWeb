# MineWeb

A browser-based voxel sandbox built with Three.js and Vite.

## Current alpha

- Procedurally arranged block terrain and simple trees
- First-person camera with WASD movement and mouse look
- Remove blocks with left click and place selected blocks with right click
- Six selectable block types
- Responsive landing page and room-code UI prototype

**Multiplayer is not connected yet.** The room-code controls are currently UI prototypes; they do not create or join networked rooms.

## Run locally

```bash
npm install
npm run dev
```

## Stack

- Vite + JavaScript
- Three.js for 3D rendering
- Planned: persistent room storage with PostgreSQL (Neon) and realtime multiplayer server using Socket.IO

Copy `.env.example` to `.env` when configuring the backend. Never commit real secrets.

## Deployment

The frontend is configured as a Vite project on Vercel and connected to this GitHub repository.
