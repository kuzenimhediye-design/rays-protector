RAYS PROTECTOR

Lua Source Hosting & Obfuscation Platform

RAYS PROTECTOR is a Node.js-based platform for uploading, hosting and obfuscating Lua source files.

Features

- Lua and TXT file uploads
- Source hosting with unique IDs
- Loadstring URL generation
- Lua source obfuscation
- API-based file management
- Rate limiting
- Railway deployment support

Project Structure

rays-protector/
├── public/
├── server.js
├── obfuscator.js
├── package.json
├── package-lock.json
├── railway.json
└── Dockerfile

Requirements

- Node.js 20+
- npm
- Railway or another Node.js hosting provider

Installation

Install dependencies:

npm install

Start the server:

npm start

The application uses the port provided by the hosting environment.

API Endpoints

Method| Endpoint| Description
POST| "/api/upload"| Upload Lua/TXT source
POST| "/api/obfuscate"| Obfuscate Lua source
GET| "/api/raw?id=ID"| Retrieve hosted source
GET| "/api/health"| Health check

Configuration

Default data directory:

/data/scripts

You can override it with the "DATA_DIR" environment variable.

Make sure persistent storage is configured when deploying to Railway.

Railway Deployment

1. Connect your GitHub repository to Railway.
2. Select the Node.js service.
3. Configure a persistent volume mounted at "/data".
4. Deploy the project.
5. Check "/api/health" to verify that the application is running.

Security Notes

- Upload size is limited to 1 MB.
- Uploaded files receive random IDs.
- API rate limiting is enabled.
- Raw source requests require a Roblox User-Agent.
- User-Agent checks are not a guarantee against source extraction.

Project

RAYS PROTECTOR

Built with Node.js, Express and JavaScript.

---

Copyright © RAYS PROTECTOR. All rights reserved.
