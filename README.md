# OpenHub - University Student Social Platform

A modern social media platform designed specifically for university students to connect with peers from their own university and network with students from other institutions worldwide.

## Features

- **University-based Authentication**: Verify students with their university email
- **Dual Networking**: Connect with students from your university and other institutions
- **Real-time Messaging**: Chat with friends and groups
- **University Groups**: Join communities based on your interests and university
- **Event Management**: Create and discover university events
- **Academic Collaboration**: Find study partners and project collaborators
- **Cross-University Exchange**: Connect with international students

## Tech Stack

- **Frontend**: React 18 + Vite + Tailwind CSS
- **Backend**: Node.js + Express + Socket.io
- **Database**: SQLite (development) / PostgreSQL (production)
- **Authentication**: JWT + University email verification
- **Real-time**: Socket.io for messaging and notifications

## Quick Start

1. Install dependencies:
   ```bash
   npm run install-all
   ```

2. Start development servers:
   ```bash
   npm run dev
   ```

3. Open your browser to `http://localhost:5173`

## Project Structure

```
open-hub/
├── client/          # React frontend
├── server/          # Express backend
├── shared/          # Shared utilities and types
└── docs/           # Documentation
```

## Development

- Frontend runs on port 5173
- Backend runs on port 3001
- Database file: `server/database.sqlite`

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

MIT License - see LICENSE file for details